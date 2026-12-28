"""Teach Amma: explain it to someone at home."""
from flask import Blueprint, jsonify, request
from varai.config import LANGUAGES, MODEL, STYLE
from varai.prompts import LISTENERS
from varai.sarvam import ask_json, call_sarvam, text_to_speech

bp = Blueprint("amma", __name__)


def student_words(data):
    history = data.get("history") or []
    return "\n".join(f"{'Student' if m.get('role') == 'user' else 'Listener'}: {str(m.get('content', ''))[:500]}"
                     for m in history[-12:])


@bp.post("/amma-check")
def amma_check():
    data = request.get_json() or {}
    try:
        out = ask_json(
            "A student is explaining a topic to a parent who never studied it.\n"
            f"Topic: {str(data.get('topic', ''))[:80]}\n{student_words(data)}\n"
            'Return only JSON: {"understood": 0-100, "unexplained": [], "explained": []}. '
            "understood is how much such a parent would now understand, judging only the student's "
            "words. Wrong facts lower it. unexplained lists up to 5 technical words the student used "
            "and never explained in simple words. explained lists up to 5 technical words they did "
            "explain. Write the words as the student said them.", 300)
        words = lambda key: [str(w)[:30] for w in (out.get(key) or [])][:5]
        return jsonify(understood=min(max(int(out["understood"]), 0), 100),
                       unexplained=words("unexplained"), explained=words("explained"))
    except Exception as e:
        print("amma check skipped:", e)
        return jsonify(error="Could not check understanding."), 500


@bp.post("/send-home")
def send_home():
    data = request.get_json() or {}
    language = data.get("language")
    if language not in LANGUAGES or not data.get("history"):
        return jsonify(error="Explain something first."), 400
    who = LISTENERS.get(data.get("who"), "mother")
    style = STYLE.get(language, f"Use simple spoken {LANGUAGES[language]}.")
    try:
        out = call_sarvam("/v1/chat/completions", json={
            "model": MODEL, "max_tokens": 400, "temperature": 0.3,
            "messages": [{"role": "user", "content":
                          f"Write a short voice message from a student to their {who}, in first person, "
                          "telling them what the student learned today and one everyday example. Use "
                          "only what the student explained, and correct any mistake. No technical "
                          f"words. Speak to them lovingly and respectfully, calling them what children call "
                          "them at home, such as అమ్మా or नाना जी. Never write the word child. End with "
                          "one sentence on why you are glad you learned this, then a polite, warm goodbye. "
                          f"At most five short sentences. {style} Return only the message.\n"
                          f"Topic: {str(data.get('topic', ''))[:80]}\n{student_words(data)}"}]})
        text = out["choices"][0]["message"]["content"].strip()
        return jsonify(reply=text, audio=text_to_speech(text, language, str(data.get("voice", "vara"))))
    except Exception as e:
        print(e)
        return jsonify(error="Could not make the message."), 500