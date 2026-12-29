# VarAI: Learn it. Teach it. Prove it.

**A voice skill counsellor in 11 Indian languages that checks whether you can explain what you learned.**

Students watch tutorials and feel they understand, then freeze when an interviewer asks "why?". VarAI makes you say it out loud, corrects you, and tracks which concepts you can really explain.

*Var* means a gift in Telugu. Built by Hemanth Addepalli for the Sarvam Year-End Hackathon. Track: Learn a New Skill.

**Live demo:** https://ai-skill-counsellor.onrender.com/

**Demo video:** https://www.youtube.com/watch?v=4Eg4rIXYGp0

The free server may take a minute to wake up. Use Chrome and allow the microphone.

## Teach Amma: the idea
Many of us study in English and speak another language at home. In **Teach Amma**, you explain what you learned to your mother, father or grandparent in your own language. VarAI plays them:
- It stops you when you use a term you never explained.
- A meter shows how much someone at home would understand.
- It turns your explanation into a short voice message for your family, in your own cloned voice if you like.

![Teach Amma](screenshots/teach-amma.png)

Choose who you are explaining to (Amma, Nanna or a grandparent). VarAI plays that person, and the voice message is written for them.

In every mode, VarAI asks what you want to work on. You choose the topic.

## Try it in one minute
1. Pick your language and say your name.
2. Open **Learn** and ask "How does binary search work?" to hear and see it explained.
3. Open **Teach Amma**, type a topic and explain it using a jargon word. Amma asks what it means.
4. Open **Skill Brain**, answer a question, and watch the concept map change.
5. Press **End and see my report** for your scores, gaps and roadmap.

## Screenshots
![Home screen](screenshots/home.png)
![Skill Brain](screenshots/skill-brain.png)
![Concept animation 1](screenshots/animation%201.png)
![Concept animation 2](screenshots/animation%202.png)
![Roadmap](screenshots/roadmap.png)

## What you can do
| Mode | What happens |
|---|---|
| Teach Amma | Explain it to your family in your own language, then send them a voice message. |
| Learn | Ask about any field or goal, from binary search to becoming a doctor. Animations explain concepts. |
| Teach | VarAI plays a curious junior. You teach, it catches mistakes. |
| Prove | Upload your resume and defend it in a mock interview (General, Java, AI/ML or web). |
| Skill Brain | A voice quiz on 12 DSA concepts that picks what to ask next. |

Also:
- Hear a better version of your answer, then say it yourself
- Progress report with a roadmap starting today, downloadable as a colour PDF
- Before and after scores, a day streak and a Skill Brain share card
- Named voices, or your own voice cloned with spoken consent
- Replies can be shown in English letters
- Web search with source links for career, exam and roadmap questions
- Each sentence is spoken as soon as it is ready, and the screen shows how long the reply took to start

## How the Skill Brain works
Chatbots remember what you asked. VarAI tracks what you can explain.

1. Your spoken answer is graded from 0 to 1.
2. Mastery is updated with Bayesian Knowledge Tracing.
3. Mastery fades with time, so VarAI says what to revise.
4. If a concept is weak, VarAI checks its foundation first.
5. One lucky answer never turns a concept green.

The model is in `varai/brain.py`. Its parameters are set by hand, not fitted on student data, and grading by a language model can be wrong.

## Sarvam products used
| Product | Used for |
|---|---|
| Saaras v3 | Speech to text and language detection |
| Sarvam 105B | Conversation, grading answers, reports and roadmaps |
| Bulbul v4-flash and v3 | VarAI's voices |
| Mayura | Translating reports and feedback |
| Transliterate | Showing replies in English letters |
| Document AI | Reading resumes |
| Voice Cloning | Your own voice (optional) |

## How it works
    Your voice -> Saaras -> Sarvam 105B (+ web search when needed) -> Bulbul -> spoken reply
                                  |
                                  +-> grading -> Skill Brain -> next question

Backend: Python and Flask. Frontend: HTML, CSS and JavaScript with no framework. See [docs/architecture.md](docs/architecture.md).

## Setup
1. Install Python 3.10 or newer.
2. Clone and install:

        git clone https://github.com/hemanth09032006/ai-skill-counsellor.git
        cd ai-skill-counsellor
        python -m pip install -r requirements.txt

3. Create a file named `.env` containing `SARVAM_API_KEY=your_key`.
4. Run `python app.py` and open http://127.0.0.1:5000

Test the Skill Brain (no key needed): `python tests/test_brain.py`

To deploy on Render, use build command `pip install -r requirements.txt`, start command `gunicorn app:app --threads 8 --timeout 200`, and add `SARVAM_API_KEY` under Environment.

## Privacy
The server does not save audio or resumes. A cloned voice is created only from a live recording with spoken consent, is stored by Sarvam, and can be deleted from the app. Emails and phone numbers are removed from resume text before counselling. Your journey is kept in your own browser.
