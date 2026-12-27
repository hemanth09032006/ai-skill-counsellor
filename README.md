# VarAI: Learn it. Teach it. Prove it.

*Var* means a gift, and *AI* is artificial intelligence.

**Other chats give you an answer. VarAI asks you to explain it back.**

Call VarAI in your own language, receive your gift, a personal roadmap, plus a small task for today. On the next call, explain what you learned and get a score out of 10.

Built for the Sarvam Year-End Hackathon. Track: Learn a New Skill.

## Try it
**Live demo:** https://ai-skill-counsellor.onrender.com/ 
**Demo video:** https://www.youtube.com/watch?v=4Eg4rIXYGp0

(The free server may take a minute to wake up.)

## Screenshots
![Home screen](screenshots/home.png)
![Skill Brain](screenshots/skill-brain.png)
![Concept animation 1](screenshots/animation%201.png)
![Concept animation 2](screenshots/animation%202.png)
![Roadmap](screenshots/roadmap.png)

## Skill Brain (the core idea)
Chatbots remember what you asked. VarAI tracks what you can explain.

- Hear a better answer spoken in your chosen or cloned voice, then say it yourself
- Shows your first score against your latest one
- Share your Skill Brain as an image
- Mock interview by role: Java, AI/ML or web
- A map of 12 DSA concepts and their prerequisites
- Each spoken answer is graded, then mastery is updated with Bayesian Knowledge Tracing
- One lucky answer never turns a concept green
- Mastery fades with time, so VarAI says what to revise
- A weak concept sends VarAI to check its foundation first
- Slow starts and long pauses are pointed out

The model is in `brain.py` (tests: `python test_brain.py`). Its parameters are set by hand, not fitted on student data, and grading by a language model can be wrong.

## Features
- One-tap voice call with an animated assistant
- Teach VarAI: explain a topic to a curious junior and see what you really understand
- Prove my resume: a voice interview that marks each claim Proven, Shaky or Not proven
- Four named voices, or your own cloned voice recorded in the browser with spoken consent
- Concept animations: loops, searching, sorting, stacks, queues, trees and data flow, each with an everyday example
- VarAI asks your name and greets you
- Skill analyst report with scores, gaps and roadmap
- Optional cloned voice (`python clone_voice.py myvoice.wav`, your own voice only)
- 11 languages, switching automatically to the one you speak
- Resume upload for personal advice
- Live web search with source links
- Progress report with a flowchart roadmap, downloadable as a colour PDF
- Daily task, scores and streak

## Sarvam products used
| Product | Used for |
|---|---|
| Saaras | Speech to text |
| Sarvam 105B | Counselling and roadmap |
| Bulbul | VarAI's voice |
| Mayura | Translation |
| Transliterate | Reading replies in English letters |
| Sarvam Vision (Document AI) | Reading resumes |
| Voice Cloning | Optional custom voice |

## How it works
Voice -> Saaras -> web search -> Sarvam 105B -> Bulbul -> voice

## Run
    python -m pip install -r requirements.txt
    python app.py

Put `SARVAM_API_KEY=...` in a `.env` file, then open http://127.0.0.1:5000

## Privacy
The server does not save audio or resumes. A cloned voice is created only from a live recording with spoken consent, is stored by Sarvam, and can be deleted from the app. Emails and phone numbers are removed from resume text before counselling. Your journey is kept in your own browser.