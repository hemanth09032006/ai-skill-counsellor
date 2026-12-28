// ---------- Skill Brain ----------
const brainState = () => { try { return JSON.parse(stored("varaiBrain", "{}")); } catch (e) { return {}; } };
const PLACES = { variables:[260,30], loops:[150,105], functions:[380,105], complexity:[65,185], arrays:[200,185], recursion:[420,185],
  searching:[55,275], sorting:[165,275], stacks:[275,275], linked:[385,275], queues:[310,358], trees:[450,358] };

function drawMap(v, current) {
  const svg = $("map"); svg.textContent = "";
  const add = (tag, attrs, parent) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, x]) => e.setAttribute(k, x)); parent.appendChild(e); return e; };
  v.nodes.forEach(n => n.needs.forEach(need => add("line", { x1: PLACES[need][0], y1: PLACES[need][1], x2: PLACES[n.id][0], y2: PLACES[n.id][1] }, svg)));
  v.nodes.forEach(n => {
    const [x, y] = PLACES[n.id], g = add("g", { class: n.status + (n.id === current ? " now" : "") }, svg);
    add("rect", { x: x - 52, y: y - 22, width: 104, height: 44, rx: 12 }, g);
    add("text", { x, y: y - 7 }, g).textContent = n.name + (n.revise ? " ⏰" : "");
    add("text", { x, y: y + 10 }, g).textContent = n.status === "new" ? "–" : n.mastery + "%";
  });
  const revise = v.nodes.filter(n => n.revise).map(n => n.name);
  $("nextUp").textContent = (revise.length ? "⏰ Revise today: " + revise.join(", ") + ". " : "") + "👉 Next: " + v.next.name + " (" + v.next.why + ")";
}

async function refreshBrain(current) {
  try { drawMap(await api("/brain", { state: brainState() }), current); } catch (e) { $("graded").textContent = e.message; }
}

function applyBrain(d, c) {
  if (!d.graded) return;
  store("varaiBrain", JSON.stringify(d.state));
  let first = {};
  try { first = JSON.parse(stored("varaiFirst", "{}")); } catch (e) {}
  const before = first[d.graded.name];
  if (before == null) { first[d.graded.name] = d.graded.score; store("varaiFirst", JSON.stringify(first)); }
  if (c.mode !== "brain") return;
  let note = d.graded.name + ": " + d.graded.score + "/100" + (before != null && d.graded.score > before ? " · 📈 First try " + before + " → now " + d.graded.score : "") + (d.graded.missed ? " · Missed: " + d.graded.missed : "");
  if (c.slow) note += " · ⏳ You took a while or paused a lot, so practise saying it aloud.";
  $("graded").textContent = note;
  drawMap(d.view, c.concept);
}
$("resetBrain").onclick = () => { store("varaiBrain", "{}"); store("varaiFirst", "{}"); $("graded").textContent = ""; refreshBrain(); };
