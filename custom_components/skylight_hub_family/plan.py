"""Repas DATÉS — une seule source pour les deux thèmes.

Le planning est rangé par date réelle (« 2026-12-14 »), et non plus par jour
de la semaine :

    data["plan"]  = {"AAAA-MM-JJ": {"<créneau>": [plat, …]}}
    plat          = {"t": "Gratin", "e": "🧀", "w": ["mateo"], "l": "…"}
                     t titre · e emoji · w personnes (vide = toute la famille)
                     l restes (titre du plat d'origine)
    data["slots"] = [{"id": "midi", "n": "Midi", "h": "12:30", "c": "#FF9500",
                      "ic": "i-sun", "on": True, "main": True}, …]
                     les créneaux (lignes de la grille), dans l'ordre

Le thème Apple lit et écrit ce planning directement (`plan_get`, `plan_set`,
`slots_set`). La vue Repas de Skylight y accède par le panneau, qui lui
présente chaque date comme une ligne de texte « plat midi|plat soir »
(`plan_text`, `slots_text`).

Mise à jour d'une ancienne installation : les repas rangés par jour de la
semaine (`repas_lundi`, `repas_lundi2`…) sont convertis UNE fois en dates
(semaine en cours et suivante). Rien n'est perdu ; les anciennes clés restent.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import DOMAIN

DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
SEP = " + "  # plusieurs plats dans une même case, vus par Skylight

DEFAULT_SLOTS: list[dict[str, Any]] = [
    {"id": "midi", "n": "Midi", "h": "12:30", "c": "#FF9500", "ic": "i-sun", "on": True, "main": True},
    {"id": "soir", "n": "Soir", "h": "19:30", "c": "#5856D6", "ic": "i-moon", "on": True, "main": True},
]


def _slug(text: str) -> str:
    from .api import _slug as api_slug  # même règle que les identifiants de profil

    return api_slug(text) or "repas"


def monday(today: date | None = None) -> date:
    d = today or dt_util.now().date()
    return d - timedelta(days=d.weekday())


def slots(data: dict[str, Any]) -> list[dict[str, Any]]:
    value = data.get("slots")
    if not isinstance(value, list) or not value:
        value = [dict(s) for s in DEFAULT_SLOTS]
        data["slots"] = value
    return value


def _clean_dish(d: Any) -> dict[str, Any] | None:
    if isinstance(d, str):
        d = {"t": d}
    if not isinstance(d, dict):
        return None
    title = str(d.get("t") or "").strip()
    if not title:
        return None
    out: dict[str, Any] = {"t": title[:120]}
    if d.get("e"):
        out["e"] = str(d["e"])[:16]
    if isinstance(d.get("w"), list) and d["w"]:
        out["w"] = [str(x) for x in d["w"]][:20]
    if d.get("l"):
        out["l"] = str(d["l"])[:120]
    return out


def _set_cell(data: dict[str, Any], day: str, slot: str, dishes: list[Any]) -> None:
    plan = data.setdefault("plan", {})
    clean = [x for x in (_clean_dish(d) for d in dishes or []) if x]
    cell = plan.setdefault(day, {})
    if clean:
        cell[slot] = clean
    else:
        cell.pop(slot, None)
    if not cell:
        plan.pop(day, None)


# ------------------------------------------------------------- migration
def migrate(data: dict[str, Any]) -> bool:
    """Convertit les repas par jour de la semaine en repas datés (une fois)."""
    if isinstance(data.get("plan"), dict):
        return False
    data["plan"] = {}
    meals = data.get("meals") or {}
    rows_raw = str(meals.get("input_text.repas_lignes") or "").strip()
    sl: list[dict[str, Any]] = []
    if rows_raw:
        for part in rows_raw.split(","):
            name, _, shown = part.partition("=")
            name = name.strip()
            if not name:
                continue
            base = next((s for s in DEFAULT_SLOTS if s["n"].lower() == name.lower()), None)
            slot = dict(base) if base else {"id": _slug(name), "n": name, "h": "", "c": "#8E8E93", "ic": "", "on": True, "main": False}
            slot["on"] = shown.strip() != "0"
            ids = {s["id"] for s in sl}
            while slot["id"] in ids:
                slot["id"] += "_"
            sl.append(slot)
    data["slots"] = sl or [dict(s) for s in DEFAULT_SLOTS]
    mon = monday()
    for week, suffix in ((0, ""), (1, "2")):
        for i, name in enumerate(DAYS):
            raw = str(meals.get(f"input_text.repas_{name}{suffix}") or "")
            if not raw.strip():
                continue
            day = (mon + timedelta(days=week * 7 + i)).isoformat()
            for idx, seg in enumerate(raw.split("|")):
                if idx < len(data["slots"]) and seg.strip():
                    _set_cell(data, day, data["slots"][idx]["id"], [{"t": t} for t in seg.split(SEP)])
    return True


# ------------------------------------------- vue « texte » pour Skylight
def day_text(data: dict[str, Any], day: str) -> str:
    cell = (data.get("plan") or {}).get(day) or {}
    return "|".join(SEP.join(d["t"] for d in cell.get(s["id"], [])) for s in slots(data))


def rows_text(data: dict[str, Any]) -> str:
    return ",".join(f"{s['n']}={1 if s.get('on', True) else 0}" for s in slots(data))


def window_text(data: dict[str, Any], weeks: int = 2) -> dict[str, str]:
    mon = monday()
    return {(mon + timedelta(days=i)).isoformat(): day_text(data, (mon + timedelta(days=i)).isoformat()) for i in range(7 * weeks)}


def set_day_text(data: dict[str, Any], day: str, value: str) -> None:
    """Une ligne « midi|soir » écrite par Skylight. Une case dont le texte n'a
    pas changé garde ses plats tels quels (emoji, personnes, restes)."""
    segs = (value or "").split("|")
    cell = (data.get("plan") or {}).get(day) or {}
    for idx, slot in enumerate(slots(data)):
        text = segs[idx].strip() if idx < len(segs) else ""
        current = cell.get(slot["id"], [])
        if SEP.join(d["t"] for d in current) == text:
            continue
        olds = {d["t"]: d for d in current}
        _set_cell(data, day, slot["id"], [olds.get(t.strip(), {"t": t.strip()}) for t in text.split(SEP)] if text else [])


def set_rows_text(data: dict[str, Any], value: str) -> None:
    """« Midi=1,Goûter=0,Soir=1 » écrit par Skylight : créneaux dans cet ordre."""
    current = {s["n"].lower(): s for s in slots(data)}
    out: list[dict[str, Any]] = []
    for part in (value or "").split(","):
        name, _, shown = part.partition("=")
        name = name.strip()
        if not name:
            continue
        slot = current.get(name.lower())
        if slot is None:
            slot = {"id": _slug(name), "n": name, "h": "", "c": "#8E8E93", "ic": "", "on": True, "main": False}
            ids = {s["id"] for s in out} | {s["id"] for s in current.values()}
            while slot["id"] in ids:
                slot["id"] += "_"
        slot = dict(slot)
        slot["on"] = shown.strip() != "0"
        out.append(slot)
    if out:
        data["slots"] = out


def _clean_slot(s: Any) -> dict[str, Any] | None:
    if not isinstance(s, dict) or not str(s.get("id") or "").strip() or not str(s.get("n") or "").strip():
        return None
    return {
        "id": str(s["id"])[:40], "n": str(s["n"])[:40], "h": str(s.get("h") or "")[:5],
        "c": str(s.get("c") or "#8E8E93")[:9], "ic": str(s.get("ic") or "")[:30],
        "on": s.get("on") is not False, "main": bool(s.get("main")),
    }


# ------------------------------------------------------------- commandes
def _api():
    from . import api

    return api


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/plan_get", vol.Optional("start"): cv.string, vol.Optional("end"): cv.string}
)
@websocket_api.async_response
async def ws_plan_get(hass, connection, msg):
    data = _api()._data(hass)
    plan = data.get("plan") or {}
    start, end = msg.get("start") or "", msg.get("end") or "9999"
    connection.send_result(msg["id"], {"plan": {k: v for k, v in plan.items() if start <= k <= end}, "slots": slots(data)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/plan_set",
        vol.Required("date"): cv.string,
        vol.Required("slot"): cv.string,
        vol.Required("dishes"): list,
    }
)
@websocket_api.async_response
async def ws_plan_set(hass, connection, msg):
    try:
        date.fromisoformat(msg["date"])
    except ValueError:
        connection.send_error(msg["id"], "invalid_date", msg["date"])
        return
    data = _api()._data(hass)
    _set_cell(data, msg["date"], msg["slot"], msg["dishes"])
    await _api()._save(hass)
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/slots_set", vol.Required("slots"): list})
@websocket_api.async_response
async def ws_slots_set(hass, connection, msg):
    clean = [x for x in (_clean_slot(s) for s in msg["slots"]) if x]
    if not clean:
        connection.send_error(msg["id"], "invalid_slots", "Au moins un créneau.")
        return
    data = _api()._data(hass)
    data["slots"] = clean
    await _api()._save(hass)
    connection.send_result(msg["id"], {"slots": clean})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/plan_text", vol.Required("date"): cv.string, vol.Required("value"): vol.Any(str, None)}
)
@websocket_api.async_response
async def ws_plan_text(hass, connection, msg):
    try:
        date.fromisoformat(msg["date"])
    except ValueError:
        connection.send_error(msg["id"], "invalid_date", msg["date"])
        return
    data = _api()._data(hass)
    set_day_text(data, msg["date"], msg.get("value") or "")
    await _api()._save(hass)
    connection.send_result(msg["id"], {"ok": True, "value": day_text(data, msg["date"])})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/slots_text", vol.Required("value"): cv.string})
@websocket_api.async_response
async def ws_slots_text(hass, connection, msg):
    data = _api()._data(hass)
    set_rows_text(data, msg["value"])
    await _api()._save(hass)
    connection.send_result(msg["id"], {"ok": True, "value": rows_text(data)})


COMMANDS = (ws_plan_get, ws_plan_set, ws_slots_set, ws_plan_text, ws_slots_text)
