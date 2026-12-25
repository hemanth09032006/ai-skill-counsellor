import os

import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file

# encoding="utf-8-sig" also handles .env files saved by Notepad
load_dotenv(encoding="utf-8-sig")
API_KEY = os.getenv("SARVAM_API_KEY", "").strip()
BASE = "https://api.sarvam.ai"
HEADERS = {"api-subscription-key": API_KEY}

LANGUAGES = {"te-IN": "Telugu", "en-IN": "English"}

app = Flask(__name__)


def call_sarvam(path, **kwargs):
    r = requests.post(BASE + path, headers=HEADERS, timeout=60, **kwargs)
    if not r.ok:
        raise RuntimeError(f"{path} failed ({r.status_code}): {r.text[:300]}")
    return r.json()


def speech_to_text(audio, language):
    data = call_sarvam(
        "/speech-to-text",
        files={"file": ("speech.webm", audio, "audio/webm")},
        data={"model": "saaras:v3", "mode": "transcribe", "language_code": language},
    )
    return data.get("transcript", "").strip()


def think(history, language):
    system = (
        "You are a friendly voice counsellor helping a student choose a new skill. "
        f"Reply only in simple {LANGUAGES[language]}. Keep each reply under 60 words, "
        "with no lists, symbols or emojis, because it will be spoken aloud. "
        "Ask one question at a time about their interests, current level and daily free time. "
        "Once you know these, suggest one skill and a simple plan for the first week."
    )
    data = call_sarvam(
        "/v1/chat/completions",
        json={
            "model": "sarvam-105b-conversations",
            "messages": [{"role": "system", "content": system}] + history,
            "max_tokens": 400,
        },
    )
    return data["choices"][0]["message"]["content"].strip()


def text_to_speech(text, language):
    data = call_sarvam(
        "/text-to-speech",
        json={
            "text": text[:2000],
            "target_language_code": language,
            "model": "bulbul:v3",
            "speaker": "priya",
        },
    )
    return data["audios"][0]


@app.get("/")
def home():
    return send_file("index.html")


@app.post("/talk")
def talk():
    if not API_KEY or API_KEY == "paste_your_key_here":
        return jsonify(error="API key missing. Check your .env file."), 500

    language = request.form.get("language", "te-IN")
    if language not in LANGUAGES or "audio" not in request.files:
        return jsonify(error="Bad request."), 400

    try:
        history = app.json.loads(request.form.get("history", "[]"))
        said = speech_to_text(request.files["audio"].read(), language)
        if not said:
            return jsonify(error="I couldn't hear you. Please try again."), 400
        history.append({"role": "user", "content": said})
        reply = think(history[-11:] if len(history) > 11 else history, language)
        audio = text_to_speech(reply, language)
    except Exception as e:
        print(e)
        return jsonify(error=str(e)), 500

    return jsonify(said=said, reply=reply, audio=audio)


if __name__ == "__main__":
    app.run(port=5000)
