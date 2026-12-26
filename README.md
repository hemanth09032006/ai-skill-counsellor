# VarAI: your skill counsellor

*Var* means a gift, and *AI* is artificial intelligence.

**Other chats give you an answer. VarAI asks you to explain it back.**

Call VarAI in your own language, get a roadmap to the end of 2027, and receive one small task (your gift). On the next call, explain what you learned and get a score out of 10.

Built for the Sarvam Year-End Hackathon. Track: Learn a New Skill.

## Features
- One-tap voice call with an animated assistant
- Teach VarAI: explain a topic to a curious junior and see what you really understand
- Skill analyst report with scores, gaps and roadmap
- Optional cloned voice (`python clone_voice.py myvoice.wav`, your own voice only)
- 11 languages
- Resume upload for personal advice
- Live web search with source links
- Downloadable roadmap
- Daily task, explain-back score and streak

## Sarvam products used
| Product | Used for |
|---|---|
| Saaras | Speech to text |
| Sarvam 105B | Counselling and roadmap |
| Bulbul | VarAI's voice |
| Mayura | Translation |
| Sarvam Vision (Document AI) | Reading resumes |
| Voice Cloning | Optional custom voice |

## How it works
Voice -> Saaras -> web search -> Sarvam 105B -> Bulbul -> voice

## Run
    python -m pip install -r requirements.txt
    python app.py

Put `SARVAM_API_KEY=...` in a `.env` file, then open http://127.0.0.1:5000

## Privacy
The server does not save audio or resumes. Emails and phone numbers are removed from resume text before counselling. Your journey is kept in your own browser.