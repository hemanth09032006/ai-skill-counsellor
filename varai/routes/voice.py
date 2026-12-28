"""Voice cloning with spoken consent."""
import os
import random
from flask import Blueprint, jsonify, request
from varai.config import LANGUAGES
from varai.sarvam import call_sarvam, client

bp = Blueprint("voice", __name__)


CODE_WORDS = ["mango", "river", "tiger", "banana", "school", "orange"]


MAX_CLONES = int(os.getenv("MAX_CLONES", "5"))  # voices visitors may create


clones_made = []


issued_codes = set()


@bp.get("/code")
def code():
    word = f"{random.choice(CODE_WORDS)} {random.choice(CODE_WORDS)}"
    issued_codes.add(word)
    return jsonify(code=word)


@bp.post("/clone")
def clone():
    """Clones a voice from a live recording in which the speaker gives consent."""
    word = request.form.get("code", "")
    language = request.form.get("language")
    if word not in issued_codes or language not in LANGUAGES or "audio" not in request.files:
        return jsonify(error="Please record again."), 400
    if len(clones_made) >= MAX_CLONES:
        return jsonify(error="Voice creation limit reached. Please pick a named voice."), 429
    audio = request.files["audio"].read()
    try:
        heard = call_sarvam("/speech-to-text",
                            files={"file": ("consent.wav", audio, "audio/wav")},
                            data={"model": "saaras:v3", "mode": "translate", "language_code": "unknown"})
        said = heard.get("transcript", "").lower()
        if not any(w in said for w in word.split()):
            return jsonify(error="I didn't hear your code words. Read the whole sentence."), 400
        made = client().voice_cloning.create_voice(
            file=("voice.wav", audio, "audio/wav"), name="VarAI user", language=language,
            style="conversational", remove_background_noise=True)
    except Exception as e:
        print(e)
        return jsonify(error=f"Could not create your voice: {str(e)[:220]}"), 500
    issued_codes.discard(word)
    clones_made.append(made.data.voice_id)
    return jsonify(voiceId=made.data.voice_id)


@bp.post("/forget-voice")
def forget_voice():
    voice_id = (request.get_json() or {}).get("voiceId", "")
    if voice_id not in clones_made:
        return jsonify(ok=True)
    try:
        client().voice_cloning.delete_voice(voice_id)
    except Exception as e:
        print(e)
        return jsonify(error="Could not delete the voice."), 500
    return jsonify(ok=True)
