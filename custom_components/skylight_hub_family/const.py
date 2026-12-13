"""Constantes de Skylight V2 (installation d'essai, à côté de la v1)."""

DOMAIN = "skylight_hub_family"
NAME = "Skylight Hub Family"
VERSION = "0.6.0"

PANEL_URL = "skylight"
PANEL_TITLE = "Skylight Hub Family"
PANEL_ICON = "skylight:maison"
STATIC_PATH = "/skylight-static"
FRONTEND_DIRNAME = "frontend"

STORAGE_KEY = f"{DOMAIN}.data"
# Nouveau départ de la v0.6 : les données d'avant sont mises de côté ici (une
# fois), l'application repart vierge, et Réglages permet de les récupérer.
BACKUP_KEY = f"{DOMAIN}.data.avant_0_6"
FRESH_GEN = 6
