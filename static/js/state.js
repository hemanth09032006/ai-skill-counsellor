const $ = id => document.getElementById(id);
let mode = "coach", call = null, resumeText = "", level = 0, state = "idle", names = {};
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
const MODES = {
  coach: ["📘 Learn", "Ask anything, like \"What is a for loop?\" or \"How do I prepare for placements?\""],
  teach: ["🧑‍🏫 Teach", "Type a topic, then explain it in your own words."],
  brain: ["🧠 Skill Brain", "Answer in your own words. Take your time, and say \"I don't know\" if you don't."],
  amma: ["👩‍👦 Teach Amma", "Type a topic. Explain it so someone at home would understand it."],
  prove: ["🛡️ Prove", "Add your resume, then back up what you wrote in it."]
};

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const stored = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const load = () => { try { return JSON.parse(stored("varaJourney", "[]")); } catch (e) { return []; } };

function show(page) {
  ["welcome","name","home","session","report","progress"].forEach(p => $(p).hidden = p !== page);
  $("nav").hidden = page === "welcome" || page === "name";
  window.scrollTo(0, 0);
}

function openMode(m) {
  mode = m;
  $("title").textContent = MODES[m][0];
  $("hint").textContent = MODES[m][1];
  $("topic").hidden = m !== "teach" && m !== "amma";
  $("whoBox").hidden = $("ammaBox").hidden = m !== "amma";
  $("sendHome").hidden = true; resetAmma();
  $("resumeBox").hidden = $("roleBox").hidden = m !== "prove";
  $("better").hidden = true;
  $("chat").textContent = ""; $("resumeStatus").textContent = "";
  clearVisual();
  $("brainBox").hidden = m !== "brain"; $("graded").textContent = "";
  if (m === "brain") refreshBrain();
  show("session");
}
