"""VarAI Skill Brain: a concept map plus a student model for DSA.

Each spoken answer is graded from 0 to 1. Mastery is tracked with Bayesian
Knowledge Tracing (BKT), with forgetting over time. The parameters are set by
hand: there is no student data yet to fit them.
"""
import time

PRIOR, SLIP, GUESS, LEARN = 0.2, 0.1, 0.2, 0.15
SOLID, WEAK = 0.75, 0.4
DAY = 86400

# id: (name, needs, what a good answer covers)
CONCEPTS = {
    "variables": ("Variables", [], "a named place for a value; the value can change; has a type"),
    "loops": ("Loops", ["variables"], "repeats code; has a condition; must make progress or never ends"),
    "functions": ("Functions", ["variables"], "reusable block; inputs; returns a result"),
    "complexity": ("Big O", ["loops"], "how time or memory grows with input size; examples like O(n), O(n^2)"),
    "arrays": ("Arrays", ["loops"], "items in order; access by index in O(1); inserting in middle shifts items"),
    "recursion": ("Recursion", ["functions"], "function calls itself; base case; smaller problem; call stack"),
    "searching": ("Binary search", ["arrays", "complexity"], "needs sorted data; halves the range; O(log n)"),
    "sorting": ("Sorting", ["arrays", "complexity"], "orders data; compares and swaps or merges; typical costs"),
    "linked": ("Linked list", ["arrays"], "nodes with pointers; easy insert; access is O(n)"),
    "stacks": ("Stacks", ["arrays"], "last in first out; push and pop; example such as undo"),
    "queues": ("Queues", ["linked"], "first in first out; enqueue and dequeue; example such as printing"),
    "trees": ("Trees", ["linked", "recursion"], "root and children; no cycles; binary search tree rule"),
}


def clean(state):
    """The state comes from the browser, so keep only well formed entries."""
    out = {}
    for key, item in (state if isinstance(state, dict) else {}).items():
        try:
            if key in CONCEPTS:
                out[key] = {"p": min(max(float(item["p"]), 0.0), 1.0),
                            "n": min(max(int(item["n"]), 0), 1000), "t": float(item["t"])}
        except (KeyError, TypeError, ValueError):
            pass
    return out


def mastery(item, now):
    """Mastery today: it fades toward the starting value, more slowly after practice."""
    if not item:
        return PRIOR
    half_life = 2 * (1 + item["n"])  # days
    fade = 0.5 ** (max(now - item["t"], 0) / DAY / half_life)
    return PRIOR + (item["p"] - PRIOR) * fade if item["p"] > PRIOR else item["p"]


def update(state, concept, score, now=None):
    """One BKT step. A partial score mixes the 'right' and 'wrong' updates."""
    now = now or time.time()
    state = clean(state)
    p = mastery(state.get(concept), now)
    score = min(max(float(score), 0.0), 1.0)
    right = p * (1 - SLIP) / (p * (1 - SLIP) + (1 - p) * GUESS)
    wrong = p * SLIP / (p * SLIP + (1 - p) * (1 - GUESS))
    seen = score * right + (1 - score) * wrong
    state[concept] = {"p": seen + (1 - seen) * LEARN * score,
                      "n": state.get(concept, {}).get("n", 0) + 1, "t": now}
    return state


def status(item, now):
    if not item:
        return "new"
    p = mastery(item, now)
    if p < WEAK:
        return "weak"
    # one lucky answer is never enough to turn a concept green
    return "solid" if p >= SOLID and item["n"] >= 2 else "shaky"


def next_concept(state, now=None):
    """Returns (concept, reason)."""
    now = now or time.time()
    state = clean(state)
    open_ones = [c for c in state if status(state[c], now) in ("weak", "shaky")]
    if open_ones:
        worst = min(open_ones, key=lambda c: mastery(state[c], now))
        if status(state[worst], now) == "weak":
            for need in CONCEPTS[worst][1]:  # check the foundation first
                if status(state.get(need), now) in ("new", "weak"):
                    return need, f"{CONCEPTS[worst][0]} depends on it"
        return worst, "it needs more practice"
    for c, (_, needs, _) in CONCEPTS.items():
        if c not in state and all(n in state for n in needs):
            return c, "it is the next new topic"
    return min(CONCEPTS, key=lambda c: mastery(state.get(c), now)), "time to revise"


def view(state, now=None):
    """Everything the screen needs to draw the map."""
    now = now or time.time()
    state = clean(state)
    nodes = [{"id": c, "name": name, "needs": needs, "status": status(state.get(c), now),
              "mastery": round(mastery(state.get(c), now) * 100),
              # was solid when last practised, but has faded since
              "revise": bool(c in state and state[c]["p"] >= SOLID and mastery(state[c], now) < SOLID)}
             for c, (name, needs, _) in CONCEPTS.items()]
    concept, reason = next_concept(state, now)
    return {"nodes": nodes, "next": {"id": concept, "name": CONCEPTS[concept][0], "why": reason}}
