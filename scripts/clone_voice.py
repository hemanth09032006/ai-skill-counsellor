"""Clone YOUR OWN voice once.   Usage:  python clone_voice.py myvoice.wav

Record 10 to 15 seconds of clear speech in a quiet room.
"""
import os
import sys

from dotenv import load_dotenv
from sarvamai import SarvamAI

load_dotenv(encoding="utf-8-sig")

if len(sys.argv) != 2:
    sys.exit(__doc__)

client = SarvamAI(api_subscription_key=os.getenv("SARVAM_API_KEY", "").strip())
with open(sys.argv[1], "rb") as audio:
    result = client.voice_cloning.create_voice(
        file=audio, name="VarAI", language="te-IN", style="conversational",
        remove_background_noise=True)

print("\nDone! Add this line to your .env file:\n")
print("VARA_VOICE_ID=" + result.data.voice_id)
