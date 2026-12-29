"""Progress report and resume reading."""
import io
import json
import re
import requests
import time
import zipfile
from flask import Blueprint, jsonify, request
from varai.config import LANGUAGES, MODEL, today
from varai.sarvam import call_sarvam, client, translate, workers
from varai.search import links, web_notes, web_search

bp = Blueprint("report", __name__)


# ---------- Skill analyst report ----------
REPORT_FORMAT = """Return only JSON:
{"headline": "one honest sentence", "score": 0-100,
 "skills": [{"name": "", "level": 0-100, "note": "evidence from the call"}],
 "strengths": [""], "gaps": [""],
 "improve": [{"area": "", "how": "one concrete action"}],
 "roadmap": [{"when": "", "focus": "", "learn": ["topic"], "project": "", "done_when": "how to know this step is finished"}],
 "task": "one small task for today, under 20 words"}
Use 3 to 6 skills, 2 or 3 strengths, gaps and improve items, 2 to 4 learn topics per step, 4 roadmap steps up to the end of 2027.
The first step starts today. Every "when" is today or later, in order. Never use past dates.
Judge only from evidence. If there is little evidence, give low levels and say so."""


def translate_all(value, language, key=""):
    if isinstance(value, dict):
        return {k: translate_all(v, language, k) for k, v in value.items()}
    if isinstance(value, list):
        return [translate_all(v, language, key) for v in value]
    if isinstance(value, str) and value and key != "name":
        return workers.submit(translate, value, "en-IN", language)
    return value


def resolve(value):
    if isinstance(value, dict):
        return {k: resolve(v) for k, v in value.items()}
    if isinstance(value, list):
        return [resolve(v) for v in value]
    return value.result() if hasattr(value, "result") else value


@bp.post("/report")
def report():
    data = request.get_json()
    language, history = data.get("language"), data.get("history")
    if language not in LANGUAGES or not history:
        return jsonify(error="Talk to VarAI first."), 400
    teach = data.get("mode") == "teach"
    topic = (data.get("topic") or "")[:80] or "the topic in the conversation"
    transcript = "\n".join(f"{m['role']}: {m['content']}" for m in history)
    try:
        results = []
        if data.get("mode") == "amma":
            brief = (f"The user explained '{topic}' in everyday words to a parent or grandparent who "
                     "never studied it. Analyse how clearly and correctly they explained it. Skills "
                     "are clarity, correctness, everyday examples and explaining jargon. The roadmap "
                     "is how to explain it better.")
        elif teach:
            brief = (f"The user taught the topic '{topic}' to a junior. Analyse how well the user "
                     "understands it. Skills are the sub-topics. The roadmap is how to fix the gaps.")
        elif data.get("mode") == "brain":
            brief = "This was a spoken DSA quiz. Skills are the DSA topics that were asked."
        elif data.get("mode") == "prove":
            brief = ("This was a resume defence interview. Skills are the claims that were actually "
                     "questioned. Start each note with Proven, Shaky or Not proven, then the evidence "
                     "and a better way to answer. Do not score claims that were never questioned. "
                     "The roadmap is how to prove the weak claims.")
        else:
            brief = ("You are an expert skill analyst. Analyse this student's skills from the call. Follow the "
                     "field and goal they actually want, never assume software. 'project' means a practical "
                     "activity in that field.")
            said = " ".join(m["content"] for m in history if m["role"] == "user")[:300]
            if language != "en-IN":
                said = translate(said, language, "en-IN")
            results = web_search(said[:150] + " skills roadmap 2027 India")
        out = call_sarvam("/v1/chat/completions", json={
            "model": MODEL, "max_tokens": 3000, "temperature": 0.2,
            "messages": [{"role": "user", "content":
                          f"{brief}\nToday is {today()}.\nWrite in English.\n{REPORT_FORMAT}\n\nCall:\n{transcript}\n"
                          f"Resume: {(data.get('resume') or 'none')[:2000]}{web_notes(results)}"}]})
        text = out["choices"][0]["message"]["content"]
        result = json.loads(text[text.index("{"):text.rindex("}") + 1])
        if language != "en-IN":
            result = resolve(translate_all(result, language))
    except Exception as e:
        print(e)
        return jsonify(error="Could not build the report. Please try again."), 500
    return jsonify(report=result, sources=links(results))


# ---------- Resume ----------
def read_resume(name, content):
    """Sarvam Vision turns a resume PDF or photo into text."""
    sarvam = client()
    job = sarvam.doc_ai.parse(file=[(name, content)], language="en-IN", output_format="md")
    for _ in range(30):
        status = sarvam.doc_ai.get_status(job_id=job.job_id).status
        if status in ("completed", "partially_completed"):
            break
        if status in ("failed", "rejected"):
            raise RuntimeError("Could not read this file.")
        time.sleep(3)
    else:
        raise RuntimeError("Reading took too long. Please try again.")
    url = sarvam.doc_ai.get_download_url(job_id=job.job_id).url
    return unpack(requests.get(url, timeout=60).content)


def unpack(data):
    if not data.startswith(b"PK"):
        return data.decode("utf-8", "replace")
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        return "\n".join(z.read(n).decode("utf-8", "replace")
                         for n in z.namelist() if n.endswith(".md"))


@bp.post("/resume")
def resume():
    upload = request.files.get("file")
    ext = upload.filename.rsplit(".", 1)[-1].lower() if upload else ""
    if ext not in ("pdf", "png", "jpg", "jpeg"):
        return jsonify(error="Upload a PDF, JPG or PNG."), 400
    try:
        text = read_resume("resume." + ext, upload.read()).strip()
    except Exception as e:
        print(e)
        return jsonify(error=str(e)[:200]), 500
    text = re.sub(r"\S+@\S+|\+?\d[\d ()-]{8,}\d", "", text)  # drop emails and phone numbers
    if not text.strip():
        return jsonify(error="No text found in this file."), 400
    return jsonify(text=text[:2000])
