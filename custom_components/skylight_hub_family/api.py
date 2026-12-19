"""API de Skylight V2.

Toutes les données de l'application vivent ici, dans un fichier de l'intégration.
Aucune entité Home Assistant n'est créée : les profils, tâches, récompenses,
repas et étoiles sont des objets de l'application, servis à ses écrans par
WebSocket.
"""

from __future__ import annotations

import json
import logging
import unicodedata
import uuid
from datetime import date, datetime, timezone, timedelta
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import plan as plan_mod
from .const import BACKUP_KEY, DOMAIN, STORAGE_KEY, VERSION

_LOGGER = logging.getLogger(__name__)
DATA = f"{DOMAIN}_store"

DEFAULTS: dict[str, Any] = {
    "onboarding_done": False,
    "family_name": "Ma famille",
    "initial": "M",
    "kiosk": False,
    "theme": "skylight",
    "stars_per_task": 10,
    "evening_from": 16,
    "profiles": [],
    "lists": {},
    "meals": {},
    "stars": {},
    "star_log": [],
    "order": 0,
}

STAR_LOG_MAX = 400


async def async_get_data(hass: HomeAssistant) -> dict[str, Any]:
    """Charge (une fois) l'état de l'application."""
    holder = hass.data.get(DATA)
    if holder:
        return holder
    store: Store = Store(hass, 1, STORAGE_KEY)
    raw = await store.async_load() or {}
    backup: Store = Store(hass, 1, BACKUP_KEY)
    has_backup = bool(await backup.async_load())
    data = {**DEFAULTS, **raw}
    for key in ("profiles", "lists", "meals", "stars"):
        data[key] = raw.get(key) or {}
        if key == "profiles":
            data[key] = raw.get(key) or []
    data["star_log"] = list(raw.get("star_log") or [])
    holder = {"store": store, "data": data, "has_backup": has_backup}
    hass.data[DATA] = holder
    changed = _ensure_routines(data)
    if _clean_meals(data):
        changed = True
    # Repas datés : conversion unique des repas rangés par jour de la semaine.
    if plan_mod.migrate(data):
        changed = True
    if changed:
        await store.async_save(data)
    return holder


def _data(hass: HomeAssistant) -> dict[str, Any]:
    return hass.data[DATA]["data"]


SIGNAL_CHANGED = f"{DOMAIN}_changed"


async def _save(hass: HomeAssistant) -> None:
    holder = hass.data[DATA]
    await holder["store"].async_save(holder["data"])
    # Prévient tout de suite les écrans ouverts (les deux thèmes, tous les appareils).
    holder["rev"] = holder.get("rev", 0) + 1
    async_dispatcher_send(hass, SIGNAL_CHANGED, holder["rev"])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection, msg) -> None:
    """Abonnement : un message à chaque enregistrement des données de l'application."""

    @callback
    def forward(rev: int) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], {"rev": rev}))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_CHANGED, forward)
    connection.send_result(msg["id"])


def _slug(text: str) -> str:
    normalised = unicodedata.normalize("NFD", text)
    ascii_only = "".join(c for c in normalised if unicodedata.category(c) != "Mn")
    out: list[str] = []
    for char in ascii_only.lower():
        if char.isalnum():
            out.append(char)
        elif out and out[-1] != "_":
            out.append("_")
    return "".join(out).strip("_") or f"p{uuid.uuid4().hex[:4]}"


MEAL_KEYS = {
    # Semaine 2 (sélecteur S1/S2 de la carte repas) : mêmes jours, suffixe 2.
    "input_text.repas_lundi2",
    "input_text.repas_mardi2",
    "input_text.repas_mercredi2",
    "input_text.repas_jeudi2",
    "input_text.repas_vendredi2",
    "input_text.repas_samedi2",
    "input_text.repas_dimanche2",
    "input_text.repas_lundi",
    "input_text.repas_mardi",
    "input_text.repas_mercredi",
    "input_text.repas_jeudi",
    "input_text.repas_vendredi",
    "input_text.repas_samedi",
    "input_text.repas_dimanche",
    "input_text.repas_lignes",
    "input_text.repas_couleurs",
    "input_text.repas_report",
}


def _clean_meals(data: dict[str, Any]) -> bool:
    """Retire les clés de repas qui ne sont pas des clés connues (valeurs
    écrites par erreur comme entité)."""
    meals = data.get("meals") or {}
    cleaned = {k: v for k, v in meals.items() if k in MEAL_KEYS}
    if cleaned != meals:
        data["meals"] = cleaned
        return True
    return False


def _ensure_routines(data: dict[str, Any]) -> bool:
    """Garantit une liste de routines par profil — sans elle, la carte Tâches
    affiche « ce profil n'a pas de liste de routines »."""
    lists = data.setdefault("lists", {})
    changed = False
    for item in lists.get("todo.profils") or []:
        try:
            meta = json.loads(item.get("description") or "{}") or {}
        except ValueError:
            meta = {}
        if not isinstance(meta, dict):
            meta = {}
        ident = meta.get("i") or _slug(item.get("summary") or "")
        key = meta.get("r") or ("todo.routines_" + ident)
        if key not in lists:
            lists[key] = []
            changed = True
        if meta.get("r") != key:
            meta["r"] = key
            item["description"] = json.dumps(meta, ensure_ascii=False)
            changed = True
    return changed


def _profiles(hass: HomeAssistant) -> list[dict[str, Any]]:
    """Les profils, stockés comme n'importe quelle liste de l'application."""
    items = (_data(hass).get("lists") or {}).get("todo.profils") or []
    out: list[dict[str, Any]] = []
    for item in items:
        try:
            meta = json.loads(item.get("description") or "{}") or {}
        except ValueError:
            meta = {}
        if not isinstance(meta, dict):
            meta = {}
        name = item.get("summary") or ""
        # Plusieurs calendriers par personne : `kk` est la source, `k` reste le
        # premier pour les anciennes données et les cartes non migrées.
        cals = meta.get("kk")
        if not isinstance(cals, list) or not cals:
            cals = [meta["k"]] if meta.get("k") else []
        cals = [c for c in cals if isinstance(c, str) and c.startswith("calendar.")]
        out.append(
            {
                "id": meta.get("i") or _slug(name),
                "name": name or meta.get("i") or "",
                "color": meta.get("c") or "#DDE3EA",
                "accent": meta.get("a") or "#7A8596",
                "photo": meta.get("p") or "",
                "calendar": cals[0] if cals else "",
                "calendars": cals,
                "stars": meta.get("s") is not False,
                "routine": meta.get("r") or "",
                "ord": meta.get("ord") or 0,
            }
        )
    out.sort(key=lambda p: p.get("ord") or 0)
    return out


def payload(hass: HomeAssistant) -> dict[str, Any]:
    data = _data(hass)
    return {
        "version": VERSION,
        "onboarding_done": bool(data.get("onboarding_done")),
        "family_name": data.get("family_name"),
        "initial": data.get("initial"),
        "kiosk": bool(data.get("kiosk")),
        "theme": data.get("theme") or "skylight",
        "stars_per_task": data.get("stars_per_task"),
        "evening_from": data.get("evening_from"),
        "profiles": _profiles(hass),
        "lists": {
            "chores": "todo.taches_famille",
            "profiles": "todo.profils",
            "rewards": "todo.recompenses",
            "recipes": "todo.plats",
        },
        "meals": data.get("meals") or {},
        # repas datés : créneaux, et les 14 jours affichés par la vue Repas de Skylight
        "slots": plan_mod.slots(data),
        "plan_text": plan_mod.window_text(data),
        "plan_rows": plan_mod.rows_text(data),
        "stars": data.get("stars") or {},
        "star_log": (data.get("star_log") or [])[-STAR_LOG_MAX:],
        # rappels des rendez-vous (HA ne les enregistre pas dans les calendriers)
        "cal_alerts": data.get("cal_alerts") or {},
        "cal_countdowns": data.get("cal_countdowns") or {},
        # tutoriels déjà vus (« thème:vue »), et sauvegarde d'avant la v0.6
        "tours": data.get("tours") or {},
        "has_backup": bool(hass.data.get(DATA, {}).get("has_backup")),
        "order": data.get("order") or 0,
        "existing": bool((data.get("lists") or {}).get("todo.profils")),
        "reset_at": int(data.get("reset_at") or 0),
    }


def _parse_when(value):
    """Date ISO (AAAA-MM-JJ) ou datetime ISO -> date/datetime."""
    if not value:
        return None
    text = str(value).strip()
    if len(text) == 10:
        try:
            return date.fromisoformat(text)
        except ValueError:
            return None
    try:
        return dt_util.parse_datetime(text) or datetime.fromisoformat(text)
    except ValueError:
        return None


def _entity_label(hass, entity_id, reg):
    if reg is not None and reg.name:
        return reg.name
    if reg is not None and reg.original_name:
        return reg.original_name
    state = hass.states.get(entity_id)
    return (state.attributes.get("friendly_name") if state else "") or ""


def _caldav_work(hass, reg, msg):
    """Prépare l'opération CalDAV directe (identifiants déjà dans HA)."""
    entry = hass.config_entries.async_get_entry(reg.config_entry_id)
    if entry is None or entry.domain != "caldav":
        raise ValueError("Entrée CalDAV introuvable pour ce calendrier.")
    label = _entity_label(hass, msg["entity_id"], reg)
    data = entry.data

    def _do():
        import caldav

        client = caldav.DAVClient(url=data["url"], username=data["username"], password=data["password"])
        principal = client.principal()
        wanted = (label or "").strip().casefold()
        calendar = None
        for candidate in principal.calendars():
            if (candidate.name or "").strip().casefold() == wanted:
                calendar = candidate
                break
        if calendar is None:
            raise ValueError(f"Calendrier CalDAV « {label} » introuvable.")
        uid = (msg.get("uid") or "").strip()
        if uid:
            event = None
            try:
                event = calendar.event_by_uid(uid)
            except Exception as first:
                # iCloud renvoie 412 sur la recherche par UID ; on liste et on matche.
                try:
                    events = calendar.events()
                except Exception:
                    events = []
                for candidate in events:
                    try:
                        if str(candidate.vobject_instance.vevent.uid.value) == uid:
                            event = candidate
                            break
                    except Exception:
                        continue
                if event is None:
                    raise ValueError("Événement introuvable dans le calendrier CalDAV.") from first
            vevent = event.vobject_instance.vevent
        else:
            # Home Assistant n'expose pas l'uid des événements CalDAV : on
            # retrouve l'événement par son titre, puis par son début si
            # plusieurs portent le même nom.
            wanted = (msg.get("match_summary") or "").strip().casefold()
            wanted_start = _parse_when(msg.get("match_start"))
            if not wanted and wanted_start is None:
                raise ValueError("Événement non identifiable (ni uid, ni titre).")
            try:
                events = calendar.events()
            except Exception:
                events = []
            found = []
            for candidate in events:
                try:
                    cand_ev = candidate.vobject_instance.vevent
                    cand_summary = str(getattr(getattr(cand_ev, "summary", None), "value", "") or "").strip().casefold()
                except Exception:
                    continue
                if wanted and cand_summary != wanted:
                    continue
                found.append((candidate, cand_ev))
            if not found:
                raise ValueError("Événement introuvable : il a peut-être été renommé ou supprimé.")
            if len(found) > 1 and wanted_start is not None:
                exact = []
                for candidate, cand_ev in found:
                    dtstart = cand_ev.dtstart.value
                    when = wanted_start
                    if isinstance(dtstart, datetime):
                        if not isinstance(when, datetime):
                            when = datetime.combine(when, dtstart.timetz())
                        elif when.tzinfo is None:
                            when = when.replace(tzinfo=dt_util.DEFAULT_TIME_ZONE)
                        if dtstart.tzinfo is not None:
                            when = when.astimezone(dtstart.tzinfo)
                        same = when == dtstart
                    else:
                        same = getattr(when, "date", lambda: when)() == dtstart
                    if same:
                        exact.append((candidate, cand_ev))
                if exact:
                    found = exact
            if len(found) > 1:
                raise ValueError("Plusieurs événements portent ce titre : précise l'heure ou agis depuis iCloud.")
            event, vevent = found[0]
        if msg["op"] == "delete":
            recurrence_id = msg.get("recurrence_id")
            if recurrence_id and getattr(vevent, "rrule", None) is not None:
                # Une seule occurrence : on exclut la date (EXDATE) au lieu de
                # supprimer la série entière. La date envoyée par la carte est
                # locale et sans fuseau : on la replace dans le fuseau de HA,
                # puis dans celui du DTSTART (iCloud stocke souvent en UTC).
                when = _parse_when(recurrence_id)
                if when is None:
                    raise ValueError("Occurrence invalide.")
                dtstart = vevent.dtstart.value
                if isinstance(dtstart, datetime):
                    if not isinstance(when, datetime):
                        when = datetime.combine(when, dtstart.timetz())
                    elif when.tzinfo is None:
                        when = when.replace(tzinfo=dt_util.DEFAULT_TIME_ZONE)
                    if dtstart.tzinfo is not None:
                        when = when.astimezone(dtstart.tzinfo)
                existing = vevent.contents.get("exdate") or []
                if existing:
                    existing[0].value = list(existing[0].value) + [when]
                else:
                    vevent.add("exdate").value = [when]
                event.save()
                return True
            event.delete()
            return True
        recurrence_id = msg.get("recurrence_id")
        if recurrence_id and getattr(vevent, "rrule", None) is not None:
            # Modification d'une seule occurrence : on ajoute une exception
            # (VEVENT du même UID + RECURRENCE-ID) dans le même objet CalDAV.
            # La série et les autres occurrences ne bougent pas.
            rid = _parse_when(recurrence_id)
            if rid is None:
                raise ValueError("Occurrence invalide.")
            if isinstance(rid, datetime) and rid.tzinfo is None:
                rid = rid.replace(tzinfo=dt_util.DEFAULT_TIME_ZONE)
            comp = event.vobject_instance
            sub = comp.add("vevent")
            sub.add("uid").value = str(vevent.uid.value)
            # vobject ne sait pas deviner un TZID pour un datetime UTC : on
            # exprime toutes les dates dans le fuseau du DTSTART du maître.
            master_start = vevent.dtstart.value
            tz = master_start.tzinfo if isinstance(master_start, datetime) else None

            def _same_tz(value):
                if isinstance(value, datetime) and tz is not None and value.tzinfo is not None:
                    return value.astimezone(tz)
                return value

            rid = _same_tz(rid)
            sub.add("dtstamp").value = datetime.now(tz) if tz is not None else datetime.now()
            sub.add("recurrence-id").value = rid
            if msg.get("summary") is not None:
                sub.add("summary").value = msg["summary"]
            start = _same_tz(_parse_when(msg.get("start")))
            end = _same_tz(_parse_when(msg.get("end")))
            all_day = bool(msg.get("allday"))
            if start is not None:
                if all_day and isinstance(start, datetime):
                    sub.add("dtstart").value = start.date()
                else:
                    sub.add("dtstart").value = start
            if end is not None:
                if all_day and isinstance(end, datetime):
                    sub.add("dtend").value = end.date()
                else:
                    sub.add("dtend").value = end
            event.save()
            return True
        if msg.get("summary") is not None:
            vevent.summary.value = msg["summary"]
        start = _parse_when(msg.get("start"))
        end = _parse_when(msg.get("end"))
        all_day = bool(msg.get("allday"))
        current_start = vevent.dtstart.value
        current_end = vevent.dtend.value if getattr(vevent, "dtend", None) is not None else None
        if start is not None:
            if all_day and isinstance(start, datetime):
                vevent.dtstart.value = start.date()
            elif isinstance(start, datetime) and isinstance(current_start, datetime) and current_start.tzinfo is not None:
                vevent.dtstart.value = start.astimezone(current_start.tzinfo)
            else:
                vevent.dtstart.value = start
        if end is not None:
            if all_day and isinstance(end, datetime):
                vevent.dtend.value = end.date()
            elif isinstance(end, datetime) and isinstance(current_end, datetime) and current_end.tzinfo is not None:
                vevent.dtend.value = end.astimezone(current_end.tzinfo)
            else:
                vevent.dtend.value = end
        if msg.get("location") is not None:
            for old in list(vevent.contents.get("location") or []):
                vevent.remove(old)
            if msg["location"].strip():
                vevent.add("location").value = msg["location"].strip()
        if msg.get("rrule") is not None:
            for old in list(vevent.contents.get("rrule") or []):
                vevent.remove(old)
            if msg["rrule"].strip():
                vevent.add("rrule").value = msg["rrule"].strip()
        event.save()
        return True

    return _do


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/cal_event",
        vol.Required("op"): vol.In(("delete", "update")),
        vol.Required("entity_id"): cv.string,
        vol.Optional("uid", default=""): cv.string,
        vol.Optional("match_summary", default=""): cv.string,
        vol.Optional("match_start", default=""): cv.string,
        vol.Optional("summary"): cv.string,
        vol.Optional("start"): cv.string,
        vol.Optional("end"): cv.string,
        vol.Optional("allday", default=False): cv.boolean,
        vol.Optional("recurrence_id"): cv.string,
        # lieu et répétition (RRULE, "" pour retirer) : série entière seulement
        vol.Optional("location"): cv.string,
        vol.Optional("rrule"): cv.string,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_cal_event(hass, connection, msg):
    """Supprime/modifie un événement, même quand l'intégration HA l'interdit.

    - CalDAV (Apple/iCloud) : accès direct au serveur avec l'entrée CalDAV de HA.
    - Local : méthodes natives de l'entité calendrier.
    - Google : méthodes de l'entité (si l'intégration les expose) ; le direct
      Google pourra être ajouté de la même façon avec son jeton OAuth.
    """
    reg = er.async_get(hass).async_get(msg["entity_id"])
    if reg is None:
        raise ValueError("Entité calendrier inconnue.")
    if reg.platform == "caldav":
        work = _caldav_work(hass, reg, msg)
        await hass.async_add_executor_job(work)
    else:
        component = hass.data.get("calendar")
        entity = component.get_entity(msg["entity_id"]) if component is not None and hasattr(component, "get_entity") else None
        if entity is None:
            raise ValueError("Calendrier introuvable.")
        if not (msg.get("uid") or "").strip():
            # Ces calendriers passent par l'entité HA : sans uid, on ne peut
            # pas désigner l'événement (contrairement à CalDAV, où on le
            # retrouve par titre + début).
            raise ValueError("Ce calendrier a besoin de l'identifiant de l'événement, absent de Home Assistant.")
        if msg["op"] == "delete":
            await entity.async_delete_event(msg["uid"])
        else:
            start = _parse_when(msg.get("start"))
            end = _parse_when(msg.get("end"))
            if start is None or end is None:
                raise ValueError("Dates invalides.")
            # HA attend un dictionnaire (comme sa propre commande calendar/event/update)
            event = {"summary": msg.get("summary") or "", "dtstart": start, "dtend": end}
            if msg.get("location") is not None and msg["location"].strip():
                event["location"] = msg["location"].strip()
            if msg.get("rrule") is not None and msg["rrule"].strip():
                event["rrule"] = msg["rrule"].strip()
            await entity.async_update_event(
                msg["uid"],
                event,
                recurrence_id=msg.get("recurrence_id") or None,
                recurrence_range=None,
            )
    await hass.services.async_call("homeassistant", "update_entity", {"entity_id": msg["entity_id"]}, blocking=True)
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/cal_test",
        vol.Required("action"): vol.In(("create", "cleanup")),
        vol.Optional("name", default="Test SKY direct"): cv.string,
        vol.Optional("rrule", default=""): cv.string,
        vol.Optional("count", default=5): vol.Coerce(int),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_cal_test(hass, connection, msg):
    """Création/nettoyage du calendrier CalDAV temporaire (test uniquement)."""
    # Aucun compte nominatif en dur : on prend le premier compte CalDAV
    # configuré. L'appel est réservé aux administrateurs et ne sert qu'aux tests.
    entry = next(iter(hass.config_entries.async_entries("caldav")), None)
    if entry is None:
        raise ValueError("Aucun compte CalDAV configuré.")
    data = entry.data
    name = msg["name"]

    def _do():
        import caldav

        client = caldav.DAVClient(url=data["url"], username=data["username"], password=data["password"])
        principal = client.principal()
        calendar = next((c for c in principal.calendars() if (c.name or "").strip() == name), None)
        if msg["action"] == "cleanup":
            if calendar is not None:
                calendar.delete()
                return {"deleted": True, "name": name}
            return {"deleted": False, "name": name}
        if calendar is None:
            calendar = principal.make_calendar(name=name)
        start = datetime.now().astimezone().replace(hour=15, minute=0, second=0, microsecond=0) + timedelta(days=1)
        end = start + timedelta(hours=1)
        if msg.get("rrule"):
            # Événement récurrent en UTC : sert à tester la suppression d'une
            # seule occurrence (EXDATE) sans toucher à un vrai calendrier.
            fmt = "%Y%m%dT%H%M%SZ"
            uid = uuid.uuid4().hex
            ics = (
                "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Skylight//Test//FR\r\n"
                "BEGIN:VEVENT\r\n"
                f"UID:{uid}\r\n"
                f"DTSTAMP:{datetime.now().astimezone().astimezone(timezone.utc).strftime(fmt)}\r\n"
                f"DTSTART:{start.astimezone(timezone.utc).strftime(fmt)}\r\n"
                f"DTEND:{end.astimezone(timezone.utc).strftime(fmt)}\r\n"
                "SUMMARY:Test SKY récurrent\r\n"
                f"RRULE:{msg['rrule']}\r\n"
                "END:VEVENT\r\nEND:VCALENDAR\r\n"
            )
            # La signature de `save_event` varie selon la version de caldav :
            # premier argument positionnel, sinon `ical=`.
            try:
                calendar.save_event(ics)
            except TypeError:
                calendar.save_event(ical=ics)
        else:
            event = calendar.save_event(dtstart=start, dtend=end, summary="Test SKY event")
            uid = event.vobject_instance.vevent.uid.value
        return {"name": name, "url": str(calendar.url), "uid": uid, "start": start.isoformat(), "end": end.isoformat()}

    result = await hass.async_add_executor_job(_do)
    connection.send_result(msg["id"], result)


@callback
def async_register(hass: HomeAssistant) -> None:
    for cmd in (ws_config, ws_onboard, ws_settings, ws_list, ws_todo, ws_stars, ws_text, ws_listcreate, ws_reset, ws_cal_event, ws_cal_test, ws_wipe, ws_calendars, ws_cal_alert, ws_tour, ws_fresh_start, ws_subscribe):
        websocket_api.async_register_command(hass, cmd)
    for cmd in plan_mod.COMMANDS:
        websocket_api.async_register_command(hass, cmd)
    async_start_schedule(hass)


@callback
def async_start_schedule(hass: HomeAssistant) -> None:
    """Remise à zéro quotidienne, côté application (ex-automatisation 4 h)."""
    from homeassistant.helpers.event import async_track_time_change

    async def _tick(now) -> None:
        await _daily_reset(hass)

    async_track_time_change(hass, lambda now: hass.async_create_task(_tick(now)), hour=4, minute=0, second=0)


async def _daily_reset(hass: HomeAssistant) -> None:
    data = _data(hass)
    lists = data.get("lists") or {}
    for key in list(lists.keys()):
        if key.startswith("todo.routines_"):
            for item in lists[key]:
                if item.get("status") == "completed":
                    item["status"] = "needs_action"
        elif key == "todo.taches_famille":
            # une tâche « répétée » (thème Apple, champ `rep`) revient le lendemain
            kept = []
            for item in lists[key]:
                if item.get("status") != "completed":
                    kept.append(item)
                    continue
                try:
                    meta = json.loads(item.get("description") or "{}") or {}
                except ValueError:
                    meta = {}
                if isinstance(meta, dict) and meta.get("rep"):
                    item["status"] = "needs_action"
                    kept.append(item)
            lists[key] = kept
    await _save(hass)


# --------------------------------------------------------------------------
# lecture / réglages
# --------------------------------------------------------------------------


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/config"})
@websocket_api.async_response
async def ws_config(hass, connection, msg):
    connection.send_result(msg["id"], payload(hass))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/settings",
        vol.Optional("kiosk"): cv.boolean,
        vol.Optional("theme"): vol.In(("skylight", "apple")),
        vol.Optional("order"): vol.Coerce(int),
        vol.Optional("evening_from"): vol.Coerce(int),
        vol.Optional("family_name"): cv.string,
    }
)
@websocket_api.async_response
async def ws_settings(hass, connection, msg):
    data = _data(hass)
    for key in ("kiosk", "theme", "stars_per_task", "evening_from", "family_name", "order"):
        if key in msg:
            data[key] = msg[key]
    if "family_name" in msg:
        # vide = pas de nom : l'app affiche alors la date en titre
        data["family_name"] = str(msg["family_name"]).strip()
        if data["family_name"]:
            data["initial"] = data["family_name"][:1].upper()
    await _save(hass)
    connection.send_result(msg["id"], payload(hass))


# --------------------------------------------------------------------------
# accueil : crée les profils, relie ou crée les calendriers
# --------------------------------------------------------------------------

PERSON = vol.Schema(
    {
        vol.Required("name"): cv.string,
        vol.Optional("color"): cv.string,
        vol.Optional("face"): cv.string,
        vol.Optional("calendar"): cv.string,
        vol.Optional("create_calendar", default=False): cv.boolean,
    }
)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/onboard",
        vol.Required("family_name"): cv.string,
        vol.Optional("people", default=list): vol.All(cv.ensure_list, [PERSON]),
        vol.Optional("keep", default=False): cv.boolean,
    }
)
@websocket_api.async_response
async def ws_onboard(hass, connection, msg):
    data = _data(hass)
    family = str(msg["family_name"]).strip()
    data["family_name"] = family
    data["initial"] = (family[:1] or "M").upper()

    created: list[str] = []
    if not msg.get("keep"):
        for index, person in enumerate(msg.get("people") or []):
            name = str(person.get("name") or "").strip()
            if not name:
                continue
            ident = _slug(name)
            calendar = str(person.get("calendar") or "")
            if person.get("create_calendar") and not calendar:
                calendar = await _create_calendar(hass, name) or ""
            items = data.setdefault("lists", {}).setdefault("todo.profils", [])
            routine = "todo.routines_" + ident
            data.setdefault("lists", {}).setdefault(routine, [])
            meta = {
                "i": ident,
                "c": person.get("color") or "#DDE3EA",
                "a": person.get("color") or "#7A8596",
                "p": str(person.get("face") or ""),
                "s": True,
                "r": routine,
                "k": calendar,
                "kc": "created" if person.get("create_calendar") and calendar else "",
                "ord": index + 1,
            }
            description = json.dumps(
                {k: v for k, v in meta.items() if v not in (None, "")}, ensure_ascii=False
            )
            current = next((it for it in items if _slug(it.get("summary", "")) == ident), None)
            if current:
                current["summary"] = name
                current["description"] = description
            else:
                items.append(
                    {
                        "uid": uuid.uuid4().hex,
                        "summary": name,
                        "description": description,
                        "status": "needs_action",
                    }
                )
            created.append(ident)

    data["onboarding_done"] = True
    await _save(hass)
    connection.send_result(msg["id"], {"ok": True, "created": created, "config": payload(hass)})


async def _create_calendar(hass: HomeAssistant, name: str) -> str | None:
    try:
        result = await hass.config_entries.flow.async_init(
            "local_calendar", context={"source": "user"}, data={"calendar_name": name}
        )
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Skylight V2 : calendrier de %s non créé", name)
        return None
    if result.get("type") != "create_entry":
        return None
    entry = result.get("result")
    entry_id = getattr(entry, "entry_id", None)
    if not entry_id:
        return None
    for _ in range(20):
        await hass.async_block_till_done()
        registry = er.async_get(hass)
        for item in er.async_entries_for_config_entry(registry, entry_id):
            if item.domain == "calendar":
                return item.entity_id
        import asyncio

        await asyncio.sleep(0.2)
    return None


# --------------------------------------------------------------------------
# listes (tâches, récompenses, routine…) — stockées dans l'application
# --------------------------------------------------------------------------


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/list", vol.Required("entity"): cv.string}
)
@websocket_api.async_response
async def ws_list(hass, connection, msg):
    items = (_data(hass).get("lists") or {}).get(msg["entity"]) or []
    connection.send_result(msg["id"], {"items": [dict(i) for i in items]})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/listcreate", vol.Required("name"): cv.string}
)
@websocket_api.async_response
async def ws_listcreate(hass, connection, msg):
    """Crée une liste de routine (identifiée comme une liste `todo`)."""
    data = _data(hass)
    lists = data.setdefault("lists", {})
    key = "todo.routines_" + _slug(msg["name"])
    lists.setdefault(key, [])
    await _save(hass)
    connection.send_result(msg["id"], {"entity_id": key})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/todo",
        vol.Required("entity"): cv.string,
        vol.Required("op"): vol.In(("add", "update", "remove", "remove_completed", "reset")),
        vol.Optional("item"): cv.string,
        vol.Optional("item_uid"): cv.string,
        vol.Optional("status"): cv.string,
        vol.Optional("description"): cv.string,
        vol.Optional("summary"): cv.string,
        vol.Optional("rename"): cv.string,
    }
)
@websocket_api.async_response
async def ws_todo(hass, connection, msg):
    data = _data(hass)
    lists = data.setdefault("lists", {})
    items = lists.setdefault(msg["entity"], [])
    op = msg["op"]
    result: dict[str, Any] = {"ok": True}

    if op == "add":
        item = {
            "uid": uuid.uuid4().hex,
            "summary": msg.get("item") or "",
            "description": msg.get("description") or "",
            "status": "needs_action",
        }
        items.append(item)
        result["item"] = dict(item)
    elif op == "update":
        uid = msg.get("item_uid") or msg.get("item")
        for item in items:
            if item["uid"] == uid or item["summary"] == uid:
                if msg.get("rename") is not None:
                    item["summary"] = msg["rename"]
                if msg.get("description") is not None:
                    item["description"] = msg["description"]
                if msg.get("status") is not None:
                    item["status"] = msg["status"]
                result["item"] = dict(item)
                break
    elif op == "remove":
        uid = msg.get("item_uid") or msg.get("item")
        lists[msg["entity"]] = [i for i in items if i["uid"] != uid and i["summary"] != uid]
    elif op == "remove_completed":
        lists[msg["entity"]] = [i for i in items if i.get("status") != "completed"]
    elif op == "reset":
        for item in items:
            if item.get("status") == "completed":
                item["status"] = "needs_action"

    await _save(hass)
    connection.send_result(msg["id"], result)


# --------------------------------------------------------------------------
# étoiles et champs texte (repas) : de simples valeurs de l'application
# --------------------------------------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/stars",
        vol.Required("profile"): cv.string,
        vol.Optional("delta"): vol.Coerce(int),
        vol.Optional("value"): vol.Coerce(int),
        # pour l'historique : la raison (titre de la tâche, récompense, mot libre) et son emoji
        vol.Optional("why"): vol.Any(None, vol.All(cv.string, vol.Length(max=80))),
        vol.Optional("em"): vol.Any(None, vol.All(cv.string, vol.Length(max=16))),
        vol.Optional("kind"): vol.Any(None, vol.In(["task", "routine", "give", "take", "reward", "undo", "set"])),
    }
)
@websocket_api.async_response
async def ws_stars(hass, connection, msg):
    data = _data(hass)
    stars = data.setdefault("stars", {})
    before = int(stars.get(msg["profile"]) or 0)
    current = before
    if "value" in msg:
        current = max(0, int(msg["value"]))
    elif "delta" in msg:
        current = max(0, current + int(msg["delta"]))
    stars[msg["profile"]] = current
    if current != before:
        # historique des étoiles : chaque gain et chaque perte, avec sa raison
        log = data.setdefault("star_log", [])
        log.append({
            "p": msg["profile"], "d": current - before, "v": current,
            "w": (msg.get("why") or "").strip() or None, "e": msg.get("em") or None,
            "k": msg.get("kind") or ("set" if "value" in msg else None),
            "t": dt_util.now().isoformat(timespec="seconds"),
        })
        del log[:-STAR_LOG_MAX]
    await _save(hass)
    connection.send_result(msg["id"], {"profile": msg["profile"], "value": current})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/text",
        vol.Required("entity"): cv.string,
        vol.Optional("value"): cv.string,
    }
)
@websocket_api.async_response
async def ws_text(hass, connection, msg):
    entity = msg["entity"]
    if entity not in MEAL_KEYS:
        connection.send_error(msg["id"], "invalid_entity", f"Clé de repas inconnue : {entity}")
        return
    data = _data(hass)
    meals = data.setdefault("meals", {})
    if "value" in msg:
        meals[entity] = msg["value"]
        await _save(hass)
    connection.send_result(msg["id"], {"entity": entity, "value": meals.get(entity, "")})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/calendars",
        vol.Required("profile"): cv.string,
        vol.Required("calendars"): [cv.string],
    }
)
@websocket_api.async_response
async def ws_calendars(hass, connection, msg):
    """Assigne la liste des calendriers d'une personne.

    `kk` porte la liste ; `k` garde le premier, pour les cartes qui ne lisent
    encore qu'un seul calendrier.
    """
    data = _data(hass)
    cals = [c for c in (msg["calendars"] or []) if isinstance(c, str) and c.startswith("calendar.")]
    found = False
    for item in data["lists"].get("todo.profils", []):
        try:
            meta = json.loads(item.get("description") or "{}") or {}
        except ValueError:
            continue
        if not isinstance(meta, dict) or meta.get("i") != msg["profile"]:
            continue
        meta["kk"] = cals
        meta["k"] = cals[0] if cals else ""
        item["description"] = json.dumps(meta, ensure_ascii=False, separators=(",", ":"))
        found = True
        break
    if not found:
        connection.send_error(msg["id"], "not_found", "Profil introuvable")
        return
    await _save(hass)
    connection.send_result(msg["id"], {"ok": True, "calendars": cals})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/cal_alert",
        vol.Required("key"): cv.string,
        vol.Optional("minutes"): vol.Any(None, vol.Coerce(int)),
        # « Compte à rebours » : le rendez-vous est affiché à l'Accueil et en veille avec les jours restants
        vol.Optional("countdown"): vol.Any(None, cv.boolean),
    }
)
@websocket_api.async_response
async def ws_cal_alert(hass, connection, msg):
    """Rappel d'un rendez-vous, en minutes avant le début (None = aucun).

    La clé décrit le rendez-vous sans dépendre du calendrier (titre + début,
    ou titre + répétition + heure) : les copies d'un rendez-vous à plusieurs
    partagent donc le même rappel.
    """
    data = _data(hass)
    alerts = data.setdefault("cal_alerts", {})
    key = msg["key"].strip()[:300]
    if msg.get("minutes") is None:
        alerts.pop(key, None)
    else:
        alerts[key] = int(msg["minutes"])
    if "countdown" in msg:
        cds = data.setdefault("cal_countdowns", {})
        if msg.get("countdown"):
            cds[key] = True
        else:
            cds.pop(key, None)
    await _save(hass)
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/tour",
        vol.Optional("key"): cv.string,
        vol.Optional("reset", default=False): cv.boolean,
    }
)
@websocket_api.async_response
async def ws_tour(hass, connection, msg):
    """Tutoriel de première visite vu (clé « thème:vue »), ou tout revoir."""
    data = _data(hass)
    if msg.get("reset"):
        data["tours"] = {}
    elif msg.get("key"):
        data.setdefault("tours", {})[msg["key"][:60]] = True
    await _save(hass)
    connection.send_result(msg["id"], {"ok": True, "tours": data.get("tours") or {}})


async def async_remove_created_calendars(hass, datas) -> None:
    """Retire les calendriers locaux créés par l'application (`kc: "created"`).

    Un calendrier qui existait avant (relié, pas créé) n'est jamais touché, ni
    iCloud ni Google.
    """
    from homeassistant.helpers import entity_registry as er

    created: list[str] = []
    for raw in datas:
        for item in ((raw or {}).get("lists") or {}).get("todo.profils") or []:
            try:
                meta = json.loads(item.get("description") or "{}") or {}
            except (ValueError, AttributeError):
                continue
            if isinstance(meta, dict) and meta.get("kc") == "created":
                cals = meta.get("kk") if isinstance(meta.get("kk"), list) else [meta.get("k")]
                created += [c for c in cals[:1] if isinstance(c, str) and c.startswith("calendar.")]
    reg = er.async_get(hass)
    for ent in dict.fromkeys(created):
        rec = reg.async_get(ent)
        if rec and rec.platform == "local_calendar" and rec.config_entry_id:
            try:
                await hass.config_entries.async_remove(rec.config_entry_id)
            except Exception:  # noqa: BLE001 — on continue
                _LOGGER.warning("Skylight : calendrier %s non supprimé", ent)


async def _old_stores(hass) -> list:
    return [await Store(hass, 1, k).async_load() or {} for k in (BACKUP_KEY, f"{STORAGE_KEY}.apres_0_6")]


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/fresh_start"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_fresh_start(hass, connection, msg):
    """Repartir de zéro : tout est effacé, comme une première installation.

    Profils, tâches, routines, étoiles, récompenses, repas et réglages sont
    supprimés, ainsi que les calendriers locaux créés par l'application. Les
    calendriers qui existaient avant, iCloud et Google ne sont pas touchés.
    """
    holder = hass.data[DATA]
    await async_remove_created_calendars(hass, [holder["data"], *await _old_stores(hass)])
    for key in (BACKUP_KEY, f"{STORAGE_KEY}.apres_0_6"):
        await Store(hass, 1, key).async_remove()
    data = json.loads(json.dumps(DEFAULTS))
    for key in ("lists", "meals", "stars"):
        data[key] = {}
    data["profiles"] = []
    data["star_log"] = []
    # marque de remise à zéro : un accueil guidé commencé avant, sur un appareil, n'est pas repris
    data["reset_at"] = int(datetime.now(timezone.utc).timestamp())
    holder["data"] = data
    holder["has_backup"] = False
    await _save(hass)
    _LOGGER.info("Skylight : repartir de zéro, toutes les données effacées")
    connection.send_result(msg["id"], {"ok": True, "config": payload(hass)})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/wipe"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_wipe(hass, connection, msg):
    """Supprime tout ce que l'application a enregistré (désinstallation).

    Réservé aux administrateurs : c'est une opération irréversible, déclenchée
    uniquement par l'écran de désinstallation après confirmation écrite.
    """
    data = _data(hass)
    data.clear()
    data.update(json.loads(json.dumps(DEFAULTS)))
    data["reset_at"] = int(datetime.now(timezone.utc).timestamp())
    await _save(hass)
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/reset"})
@websocket_api.async_response
async def ws_reset(hass, connection, msg):
    """Remise à zéro à la demande (bouton de maintenance, ou test)."""
    await _daily_reset(hass)
    connection.send_result(msg["id"], {"ok": True, "config": payload(hass)})
