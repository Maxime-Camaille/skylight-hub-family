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
# « Repartir de zéro » (Réglages) met les données de côté ici ; « Récupérer mes
# anciennes données » les remet en place. Nom gardé pour les installations 0.6.0.
BACKUP_KEY = f"{DOMAIN}.data.avant_0_6"
