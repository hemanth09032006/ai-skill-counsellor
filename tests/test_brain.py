"""Run:  python test_brain.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from varai import brain

now = 1_000_000.0
s = brain.update({}, "loops", 1, now)
assert brain.status(s["loops"], now) == "shaky", "one answer must not turn green"
s = brain.update(s, "loops", 1, now)
assert brain.status(s["loops"], now) == "solid"
assert brain.mastery(s["loops"], now + 30 * brain.DAY) < brain.mastery(s["loops"], now)
assert brain.view(s, now + 30 * brain.DAY)["nodes"][1]["revise"]
w = brain.update({}, "recursion", 0, now)
assert brain.status(w["recursion"], now) == "weak"
assert brain.next_concept(w, now)[0] == "functions", "check the foundation first"
assert brain.clean({"loops": {"p": "x"}, "hack": {}}) == {}
print("All Skill Brain tests passed")
