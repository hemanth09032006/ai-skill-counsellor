"""VarAI server. Run: python app.py"""
import time

from flask import Flask, jsonify, request

from varai.config import API_KEY, HOURLY_LIMIT, ROOT
from varai.routes import BLUEPRINTS

app = Flask(__name__, static_folder=str(ROOT / "static"))
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024
recent_requests = []


@app.before_request
def guard():
    if request.method != "POST" or request.path == "/brain":  # /brain uses no credits
        return
    if not API_KEY or API_KEY == "paste_your_key_here":
        return jsonify(error="API key missing. Check your .env file."), 500
    now = time.time()
    recent_requests[:] = [t for t in recent_requests if now - t < 3600]
    if len(recent_requests) >= HOURLY_LIMIT:
        return jsonify(error="VarAI is busy. Please try again later."), 429
    recent_requests.append(now)


for blueprint in BLUEPRINTS:
    app.register_blueprint(blueprint)

if __name__ == "__main__":
    app.run(port=5000)
