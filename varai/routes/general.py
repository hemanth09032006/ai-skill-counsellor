"""Home page and settings."""
from flask import Blueprint, jsonify, send_file
from varai.config import LANGUAGES, VOICES, VOICE_ID
from varai.config import ROOT

bp = Blueprint("general", __name__)


@bp.get("/")
def home():
    return send_file(ROOT / "templates" / "index.html")


@bp.get("/config")
def config():
    voices = [{"id": k, "label": f"{v['name']} ({v['about']})"} for k, v in VOICES.items()]
    if VOICE_ID:
        voices.append({"id": "creator", "label": "Creator's voice"})
    return jsonify(languages=LANGUAGES, voices=voices)
