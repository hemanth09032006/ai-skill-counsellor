"""Every call to Sarvam's APIs."""
from concurrent.futures import ThreadPoolExecutor
from sarvamai import SarvamAI
import json
import queue
import re
import requests
import threading
from varai.config import API_KEY, BASE, HEADERS, LANGUAGES, MODEL, PACE, VOICES, VOICE_ID, VOICE_PACE


session = requests.Session()


workers = ThreadPoolExecutor(max_workers=8)


def client():
    return SarvamAI(api_subscription_key=API_KEY)


# ---------- Sarvam helpers ----------
def call_sarvam(path, **kwargs):
    r = session.post(BASE + path, headers=HEADERS, timeout=60, **kwargs)
    if not r.ok:
        raise RuntimeError(f"{path} failed ({r.status_code}): {r.text[:300]}")
    return r.json()


def speech_to_text(audio, language):
    """Returns (text, language). Detects the language, so the student can switch mid call."""
    data = call_sarvam("/speech-to-text",
                       files={"file": ("speech.webm", audio, "audio/webm")},
                       data={"model": "saaras:v3", "mode": "transcribe", "language_code": "unknown"})
    said = data.get("transcript", "").strip()
    heard = data.get("language_code")
    # very short replies such as "ok" are not enough to change language
    if heard in LANGUAGES and len(said.split()) >= 3:
        language = heard
    return said, language


def translate(text, source, target):
    return call_sarvam("/translate", json={
        "input": text[:1000], "source_language_code": source,
        "target_language_code": target, "model": "mayura:v1"})["translated_text"]


def cloned_speech(text, language, voice_id):
    out = client().voice_cloning.convert(text=text[:1500], voice_id=voice_id,
                                         language_code=language, output_audio_codec="wav",
                                         pace=VOICE_PACE)
    return out.audio_b64


def text_to_speech(text, language, voice="vara"):
    """voice is a named voice, "creator" (from .env) or "mine:<cloned voice id>"."""
    voice_id = VOICE_ID if voice == "creator" else voice[5:] if voice.startswith("mine:") else ""
    if voice_id:
        try:
            return cloned_speech(text, language, voice_id)
        except Exception as e:
            print("cloned voice failed, using stock voice:", e)
    chosen = VOICES.get(voice, VOICES["vara"])

    def speak(model, speaker):
        return call_sarvam("/text-to-speech", json={
            "text": text[:2000], "target_language_code": language,
            "model": model, "speaker": speaker, "pace": PACE})["audios"][0]

    if language in chosen:
        try:
            return speak("bulbul:v4-flash", chosen[language])
        except Exception as e:
            print("conversational voice failed, using v3:", e)
    return speak("bulbul:v3", chosen["other"])


def speak_as_ready(sentences, speak):
    """Yields (sentence, audio) in order, each as soon as its voice is ready.

    The reply is read on a second thread, so the first sentence never waits
    for the second one to be written.
    """
    ready = queue.Queue()

    def produce():
        try:
            for sentence in sentences:
                ready.put((sentence, workers.submit(speak, sentence)))
            ready.put(None)
        except Exception as e:
            ready.put(e)

    threading.Thread(target=produce, daemon=True).start()
    while (item := ready.get()) is not None:
        if isinstance(item, Exception):
            raise item
        yield item[0], item[1].result()


def think(system, history):
    """Yields the reply one sentence at a time."""
    r = session.post(BASE + "/v1/chat/completions", headers=HEADERS, stream=True, timeout=60, json={
        "model": MODEL, "stream": True, "max_tokens": 600,
        "messages": [{"role": "system", "content": system}] + history})
    if not r.ok:
        raise RuntimeError(f"chat failed ({r.status_code}): {r.text[:300]}")
    r.encoding = "utf-8"
    buffer = ""
    for line in r.iter_lines(chunk_size=1, decode_unicode=True):
        if not line or not line.startswith("data:"):
            continue
        payload = line[5:].strip()
        if payload == "[DONE]":
            break
        choices = json.loads(payload).get("choices") or [{}]
        buffer += (choices[0].get("delta") or {}).get("content") or ""
        parts = re.split(r"(?<=[.!?\u0964])\s+", buffer)
        yield from (p.strip() for p in parts[:-1] if p.strip())
        buffer = parts[-1]
    if buffer.strip():
        yield buffer.strip()


def ask_json(prompt, max_tokens):
    out = call_sarvam("/v1/chat/completions", json={
        "model": MODEL, "max_tokens": max_tokens, "temperature": 0,
        "messages": [{"role": "user", "content": prompt}]})
    text = out["choices"][0]["message"]["content"]
    return json.loads(text[text.index("{"):text.rindex("}") + 1])
