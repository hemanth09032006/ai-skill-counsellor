# How VarAI is organised

    app.py               starts the server and limits requests
    varai/config.py      settings, languages and voices
    varai/sarvam.py      every call to Sarvam
    varai/prompts.py     what VarAI is told in each mode
    varai/brain.py       the student model (Bayesian Knowledge Tracing)
    varai/grading.py     grades spoken answers
    varai/search.py      web search
    varai/routes/        one file per feature
    templates/           the page
    static/css, static/js   styles and screen logic
    tests/               Skill Brain tests

## One spoken turn
Voice -> Saaras -> Sarvam 105B -> Bulbul -> voice. Each sentence is spoken as soon as it is ready.
