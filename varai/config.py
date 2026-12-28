"""Settings, languages and voices."""
from pathlib import Path
from dotenv import load_dotenv
from datetime import datetime, timedelta, timezone
import os
import unicodedata

ROOT = Path(__file__).resolve().parent.parent


load_dotenv(ROOT / ".env", encoding="utf-8-sig")
API_KEY = os.getenv("SARVAM_API_KEY", "").strip()


VOICE_ID = os.getenv("VARA_VOICE_ID", "").strip()  # your cloned voice (see clone_voice.py)


VOICE_PACE = float(os.getenv("VOICE_PACE", "1.0"))  # higher is faster


BASE = "https://api.sarvam.ai"


HEADERS = {"api-subscription-key": API_KEY}


MODEL = "sarvam-105b-conversations"


LANGUAGES = {
    "te-IN": "Telugu", "hi-IN": "Hindi", "en-IN": "English", "ta-IN": "Tamil",
    "kn-IN": "Kannada", "ml-IN": "Malayalam", "mr-IN": "Marathi", "bn-IN": "Bengali",
    "gu-IN": "Gujarati", "pa-IN": "Punjabi", "od-IN": "Odia",
}


# Named voices. Telugu, Hindi and English use conversational bulbul:v4-flash speakers;
# other languages, and any failure, use the bulbul:v3 speaker.
VOICES = {
    "vara": {"name": "Vara", "about": "warm, female", "other": "priya",
             "te-IN": "kavitha_te_conversation", "hi-IN": "roopa_hi_companion", "en-IN": "sanchita_en_companion"},
    "sesi": {"name": "Sesi", "about": "lively, female", "other": "kavya",
             "te-IN": "pooja_te_conversation", "hi-IN": "kavya_hi_conversational", "en-IN": "aparna_en_companion"},
    "sai": {"name": "Sai", "about": "calm, male", "other": "shubh",
            "te-IN": "tarun_te_narration", "hi-IN": "kabir_hi_conversational", "en-IN": "dev_en_conversational"},
    "shiva": {"name": "Shiva", "about": "confident, male", "other": "aditya",
              "hi-IN": "amit_hi_conversational", "en-IN": "deven_en_conversation"},
}


PACE = float(os.getenv("PACE", "1.0"))  # 1.0 is normal speed, lower is slower


STYLE = {
    "te-IN": "Talk like a friendly Telugu college senior on a phone call, in Telugu script, using "
             "polite మీరు. Very short spoken sentences. Keep words like course, skill, project, coding "
             "in English. Never use bookish Telugu or translate English sentence structure. "
             "Sound like this: 'సరే, మీరు చెప్పండి.' 'ఓకే, బాగుంది! coding ఎప్పుడైనా try చేశారా?' "
             "'పర్లేదు, నేను help చేస్తాను.'",
    "hi-IN": "Speak everyday spoken Hindi in Devanagari, keeping common tech words in English.",
}


HOURLY_LIMIT = int(os.getenv("HOURLY_LIMIT", "150"))  # protects your credits


def today():
    """Today's date in India, so plans never start in the past."""
    ist = timezone(timedelta(hours=5, minutes=30))
    return datetime.now(ist).strftime("%d %B %Y")


def clean_name(value):
    """Keeps letters (any script) and spaces only."""
    kept = "".join(c for c in str(value or "") if c == " " or unicodedata.category(c)[0] in "LM")
    return " ".join(kept.split())[:30]
