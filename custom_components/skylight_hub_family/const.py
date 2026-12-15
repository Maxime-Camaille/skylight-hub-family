"""Constantes de Skylight V2 (installation d'essai, à côté de la v1)."""

DOMAIN = "skylight_hub_family"
NAME = "Skylight Hub Family"
VERSION = "0.6.29"

PANEL_URL = "skylight"
PANEL_TITLE = "Skylight Hub Family"
PANEL_ICON = "skylight:maison"
STATIC_PATH = "/skylight-static"
FRONTEND_DIRNAME = "frontend"

STORAGE_KEY = f"{DOMAIN}.data"
# Ancienne copie de côté (versions de test 0.6.0) : plus créée, seulement
# nettoyée à la désinstallation et par « Repartir de zéro ».
BACKUP_KEY = f"{DOMAIN}.data.avant_0_6"
