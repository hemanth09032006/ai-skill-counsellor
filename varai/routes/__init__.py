"""The web routes, grouped by feature."""
from varai.routes import amma, conversation, general, report, skills, voice

BLUEPRINTS = [m.bp for m in (general, conversation, skills, amma, voice, report)]
