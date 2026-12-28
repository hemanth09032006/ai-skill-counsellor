"""Skill Brain, better answers and animations."""
import json
from flask import Blueprint, jsonify, request
from varai import brain
from varai.config import LANGUAGES, MODEL, STYLE
from varai.grading import brain_reply, grade
from varai.sarvam import call_sarvam, text_to_speech

bp = Blueprint("skills", __name__)


@bp.post("/brain")
def brain_view():
    return jsonify(brain.view((request.get_json() or {}).get("state")))


@bp.post("/grade")
def grade_turn():
    """Lets Teach and Prove answers update the same map."""
    data = request.get_json()
    language = data.get("language")
    if language not in LANGUAGES:
        return jsonify(error="Bad request."), 400
    result = grade(str(data.get("question", "")), str(data.get("answer", "")))
    if not result:
        return jsonify(graded=None)
    return jsonify(brain_reply(data.get("state"), result, language)[1])


@bp.post("/better")
def better():
    data = request.get_json()
    language = data.get("language")
    if language not in LANGUAGES or not data.get("answer"):
        return jsonify(error="Answer a question first."), 400
    style = STYLE.get(language, f"Use simple spoken {LANGUAGES[language]}.")
    try:
        out = call_sarvam("/v1/chat/completions", json={
            "model": MODEL, "max_tokens": 250, "temperature": 0.3,
            "messages": [{"role": "user", "content":
                          "Rewrite the student's answer as a strong, correct interview answer that they "
                          "can say themselves, in first person, at most three short sentences. Do not "
                          f"invent projects or experience they did not mention. {style} Return only the "
                          f"answer.\nQuestion: {str(data.get('question', ''))[:500]}\n"
                          f"Student's answer: {str(data.get('answer', ''))[:800]}"}]})
        text = out["choices"][0]["message"]["content"].strip()
        return jsonify(reply=text, audio=text_to_speech(text, language, str(data.get("voice", "vara"))))
    except Exception as e:
        print(e)
        return jsonify(error="Could not prepare an answer."), 500


# ---------- Animated explanation ----------
@bp.post("/visual")
def visual():
    data = request.get_json()
    language = data.get("language")
    if language not in LANGUAGES:
        return jsonify(error="Bad request."), 400
    lang = LANGUAGES[language]
    prompt = (
        "You design animated diagrams for students. Decide if this exchange is about a technical "
        "or study concept. Greetings, career chat and personal questions are not.\n"
        'Return only JSON. If not: {"show": false}. If yes use {"show": true, "title": "", '
        '"analogy": {"emoji": "", "text": ""}, "type": "", ...fields of that type}.\n'
        "Every technical question gets a diagram, including follow ups.\n"
        "Types, pick the closest:\n"
        '"mindmap": for "types of", "algorithms in", "parts of" or "what is" a broad topic: '
        '"center": "", "branches": 2 to 5 items {"emoji": "", "name": "", "items": up to 4 short names}\n'
        '"loop": "items": up to 6 values visited, "code": the loop line, "body": the line run each time using {x}\n'
        '"search": "method": "binary" or "linear", "values": up to 9 numbers, "target": a number in values\n'
        '"sort": "values": up to 7 numbers (bubble sort only)\n'
        '"stack" or "queue": "ops": up to 7 items like {"op": "add", "value": "A"} or {"op": "remove"}\n'
        '"tree": "values": up to 8 numbers inserted into a binary search tree\n'
        '"flow": for anything else, "nodes": 2 to 5 items {"emoji": "", "name": ""}, '
        '"steps": up to 7 items {"from": node index, "to": node index, "text": "", "example": ""}\n'
        f"Write title, analogy text, node names and step text in {lang}, keeping technical terms in "
        "English. Keep them short. The analogy is one everyday example from student life in India. "
        "Use correct facts even if the student was wrong.\n"
        f"Earlier in the call: {str(data.get('context', ''))[:600]}\n"
        f"Draw a diagram for this new question: {str(data.get('said', ''))[:600]}")
    for attempt in (1, 2):  # a second try if the JSON comes back broken
        try:
            out = call_sarvam("/v1/chat/completions", json={
                "model": MODEL, "max_tokens": 1800, "temperature": 0.1 * attempt,
                "messages": [{"role": "user", "content": prompt}]})
            text = out["choices"][0]["message"]["content"]
            return jsonify(json.loads(text[text.index("{"):text.rindex("}") + 1]))
        except Exception as e:
            print(f"diagram attempt {attempt} failed:", e)
    return jsonify(show=False)
