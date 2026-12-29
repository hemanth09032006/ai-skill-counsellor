"""Greeting and the voice conversation."""
import json
import re
from flask import Blueprint, Response, jsonify, request
from varai import brain
from varai.config import LANGUAGES, MODEL, clean_name
from varai.grading import brain_reply, grade
from varai.prompts import ABOUT, ASK_NAME, GREETINGS, LISTENERS, ROLES, amma_prompt, quiz_prompt, system_prompt
from varai.sarvam import call_sarvam, speak_as_ready, speech_to_text, text_to_speech, think, translate
from varai.search import SEARCH_WORDS, links, web_search

bp = Blueprint("conversation", __name__)


@bp.post("/greet")
def greet():
    data = request.get_json()
    language = data.get("language")
    if language not in LANGUAGES:
        return jsonify(error="Bad request."), 400
    topic = (data.get("topic") or "")[:80]
    task = (data.get("task") or "")[:300]
    mode = data.get("mode")
    kind = mode if mode in ("teach", "prove", "amma", "brain") else "back" if task else "coach"
    if kind in ("teach", "amma") and not topic:
        kind += "_any"
    try:
        if language in GREETINGS[kind]:
            text = GREETINGS[kind][language].format(topic=topic, task=task)
        else:
            text = translate(GREETINGS[kind]["en-IN"].format(topic=topic, task=task), "en-IN", language)
        name = clean_name(data.get("name"))
        if name:  # "Hi!" becomes "Hi Sai!"
            text = text.replace("!", f" {name}!", 1) if "!" in text[:25] else f"{name}, {text}"
        return jsonify(reply=text, audio=text_to_speech(text, language, str(data.get("voice", "vara"))))
    except Exception as e:
        print(e)
        return jsonify(error=str(e)), 500


@bp.post("/ask-name")
def ask_name():
    data = request.get_json()
    language = data.get("language")
    if language not in LANGUAGES:
        return jsonify(error="Bad request."), 400
    try:
        text = ASK_NAME.get(language) or translate(ASK_NAME["en-IN"], "en-IN", language)
        return jsonify(reply=text, audio=text_to_speech(text, language, str(data.get("voice", "vara"))))
    except Exception as e:
        print(e)
        return jsonify(error=str(e)), 500


@bp.post("/hear-name")
def hear_name():
    if "audio" not in request.files:
        return jsonify(error="Bad request."), 400
    try:
        heard = call_sarvam("/speech-to-text",
                            files={"file": ("name.webm", request.files["audio"].read(), "audio/webm")},
                            data={"model": "saaras:v3", "mode": "translit", "language_code": "unknown"})
        out = call_sarvam("/v1/chat/completions", json={
            "model": MODEL, "max_tokens": 30, "temperature": 0,
            "messages": [{"role": "user", "content":
                          "Reply with only the person's name from this sentence, in English "
                          "letters: " + heard.get("transcript", "")[:200]}]})
        return jsonify(name=clean_name(out["choices"][0]["message"]["content"]))
    except Exception as e:
        print(e)
        return jsonify(error="I couldn't hear that. Please type your name."), 500


# words that show which concept the student asked for, most specific first
CONCEPT_WORDS = [("trees", "tree"), ("searching", "search"), ("linked", "linked"), ("complexity", "big o"),
                 ("complexity", "complexity"), ("recursion", "recurs"), ("sorting", "sort"), ("stacks", "stack"),
                 ("queues", "queue"), ("arrays", "array"), ("loops", "loop"), ("functions", "function"),
                 ("variables", "variable")]


def chosen_concept(said, language):
    """The concept named in what the student said, or None."""
    try:
        english = said if language == "en-IN" else translate(said, language, "en-IN")
    except Exception as e:
        print("topic check skipped:", e)
        english = said
    return next((key for key, word in CONCEPT_WORDS if re.search(r"\b" + word, english.lower())), None)


@bp.post("/talk")
def talk():
    form = request.form
    language = form.get("language")
    if language not in LANGUAGES or "audio" not in request.files:
        return jsonify(error="Bad request."), 400
    audio_in = request.files["audio"].read()
    history = json.loads(form.get("history", "[]"))
    voice = form.get("voice", "vara")
    name = clean_name(form.get("name"))
    concept = form.get("concept", "")
    role = form.get("role", "")
    who = LISTENERS.get(form.get("who"), LISTENERS["amma"])
    state = json.loads(form.get("state") or "{}")
    args = (form.get("mode"), form.get("topic", "")[:80],
            form.get("task", "")[:300], form.get("resume", "")[:2000])

    def line(**data):
        return json.dumps(data) + "\n"

    def generate():
        try:
            said, spoken = speech_to_text(audio_in, language)
            if not said:
                yield line(error="I couldn't hear you. Please try again.")
                return
            yield line(said=said, language=spoken)
            results = []
            if args[0] == "coach" and any(w in said.lower() for w in SEARCH_WORDS):
                try:
                    english = said if spoken == "en-IN" else translate(said, spoken, "en-IN")
                    results = web_search(english + " 2027 India students")
                except Exception as e:
                    print("search skipped:", e)
                yield line(sources=links(results))
            messages = (history + [{"role": "user", "content": said}])[-11:]
            if args[0] == "brain" and concept not in brain.CONCEPTS:
                # first turn: the student chooses what to practise
                target = chosen_concept(said, spoken) or brain.next_concept(state)[0]
                yield line(concept=target)
                system = quiz_prompt(spoken, target, None)
            elif args[0] == "brain":
                question = history[-1]["content"] if history else ""
                result = grade(question, said, concept)
                new_state = state
                if result:
                    new_state, payload = brain_reply(state, result, spoken)
                    yield line(brain=payload)
                # the same question stays open if this was not an answer
                target = brain.next_concept(new_state)[0] if result else chosen_concept(said, spoken) or concept
                yield line(concept=target)
                system = quiz_prompt(spoken, target, result)
            else:
                system = system_prompt(spoken, *args, results)
            if args[0] == "amma":
                system = amma_prompt(spoken, who, args[1])
            system += ABOUT
            if args[0] == "prove" and role in ROLES:
                system += f"\nThis is an interview for a {ROLES[role]} role. Ask what that role needs."
            if name:
                system += f"\nThe student's name is {name}. Use it now and then."
            for text, audio in speak_as_ready(think(system, messages),
                                              lambda t: text_to_speech(t, spoken, voice)):
                yield line(reply=text, audio=audio)
        except Exception as e:
            print(e)
            yield line(error=str(e))

    return Response(generate(), mimetype="application/x-ndjson")


# ---------- Read in English letters ----------
@bp.post("/romanize")
def romanize():
    data = request.get_json()
    language = data.get("language")
    if language not in LANGUAGES:
        return jsonify(error="Bad request."), 400
    try:
        out = call_sarvam("/transliterate", json={
            "input": str(data.get("text", ""))[:1000],
            "source_language_code": language, "target_language_code": "en-IN"})
        return jsonify(text=out["transliterated_text"])
    except Exception as e:
        print(e)
        return jsonify(error=str(e)), 500
