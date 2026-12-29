// ---------- report and progress ----------
function card(title, parent) {
  const c = el("div", null, "glass");
  if (title) c.appendChild(el("h3", title));
  parent.appendChild(c);
  return c;
}

async function endCall() {
  const c = hangUp();
  if (!c || !c.history.some(m => m.role === "user")) return;
  show("report");
  const box = $("report"); box.textContent = "";
  const wait = card(null, box); wait.textContent = "🔍 VarAI is preparing your report...";
  try {
    const d = await api("/report", { language: c.language, history: c.history, mode: c.mode, topic: c.topic, resume: c.mode === "prove" ? resumeText : "" });
    const earlier = load().filter(x => x.mode === c.mode).pop();
    render(d.report, d.sources, c, earlier ? Number(earlier.score) || 0 : null);
    store("varaJourney", JSON.stringify([...load(), { day: new Date().toDateString(), mode: c.mode, topic: c.mode === "teach" || c.mode === "amma" ? c.topic : "", score: d.report.score, task: d.report.task }].slice(-30)));
  } catch (e) { wait.textContent = e.message; }
}

function render(r, sources, c, before) {
  const box = $("report"); box.textContent = "";
  const head = el("div", null, "printhead");
  head.hidden = false; head.style.display = "none";
  head.append(el("h2", "VarAI · AI Skill Counsellor"), el("p", "Progress report" + (userName() ? " for " + userName() : "") + " · " + new Date().toDateString()));
  box.appendChild(head);

  const score = Number(r.score) || 0;
  const top = card(null, box); top.className += " center";
  top.append(el("h3", "📈 Your progress report"), el("div", score + "/100", "big"), el("p", r.headline));
  if (before != null) top.appendChild(el("p", (score >= before ? "⬆️ +" : "⬇️ ") + (score - before) + " since your last session of this kind"));
  top.appendChild(el("small", "An estimate from this call, not a test result", "muted"));

  const skills = card(c.mode === "prove" ? "Your claims" : "📊 Skills", box);
  (r.skills || []).forEach(s => {
    const level = Math.max(0, Math.min(100, Number(s.level) || 0)), bar = el("div", null, "bar"), fill = el("i");
    bar.appendChild(fill);
    skills.append(el("p", s.name + " · " + level + "%"), bar, el("small", s.note, "muted"));
    setTimeout(() => fill.style.width = level + "%", 100);
    fill.dataset.level = level;
  });

  const grid = el("div", null, "grid"); box.appendChild(grid);
  [["💪 Strengths", r.strengths], ["🎯 Gaps", r.gaps]].forEach(([title, list]) => {
    const g = card(title, grid);
    (list || []).forEach(x => g.appendChild(el("p", "• " + x)));
  });

  const fix = card("🔧 Where to improve", box);
  (r.improve || []).forEach(x => { const p = el("div", null, "step"); p.append(el("b", x.area), el("p", x.how)); fix.appendChild(p); });

  const road = card("🎁 Your gift: your personal roadmap", box); road.className += " road";
  const flow = el("div", null, "flow"), colours = ["#ffb36b", "#ff7ac8", "#a99bff", "#5fd4ff", "#4fe3a8"];
  flow.appendChild(el("div", "🚀 Start: today", "goal"));
  (r.roadmap || []).forEach((x, i) => {
    const colour = colours[i % colours.length];
    const link = el("div", null, "link"), node = el("div", null, "fnode"), title = el("div", null, "fhead"), body = el("div", null, "fbody");
    link.style.setProperty("--c", colour); node.style.setProperty("--c", colour); node.style.animationDelay = i * .15 + "s";
    title.append(el("span", i + 1), el("div", x.when + " · " + x.focus));
    (x.learn || []).forEach(t => body.appendChild(el("div", t, "chip")));
    body.append(el("p", "🛠️ " + x.project), el("p", "✅ " + (x.done_when || ""), "muted"));
    node.append(title, body); flow.append(link, node);
  });
  const end = el("div", null, "link"); end.style.setProperty("--c", "#ff6a88");
  flow.append(end, el("div", "🏁 Goal reached", "goal"));
  road.appendChild(flow);

  const task = card("📝 Today's task", box);
  task.appendChild(el("p", r.task));
  addSources(task, sources);
  const print = el("button", "⬇ Download PDF", "primary");
  // fill the bars before printing, even if their animation has not run yet
  print.onclick = () => { box.querySelectorAll("[data-level]").forEach(f => f.style.width = f.dataset.level + "%"); window.print(); };
  box.appendChild(print);
}

function progress() {
  const list = load(), box = $("progress"), days = new Set(list.map(x => x.day)), d = new Date();
  let streak = 0;
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
  box.textContent = "";
  const top = card(null, box); top.className += " center";
  top.append(el("div", "🔥 " + streak, "big"), el("p", "day streak"));
  list.slice(-8).reverse().forEach(x => {
    const item = card(null, box), bar = el("div", null, "bar"), fill = el("i");
    fill.style.width = Math.max(0, Math.min(100, Number(x.score) || 0)) + "%";
    bar.appendChild(fill);
    const label = x.mode === "amma" ? "Explained " + (x.topic || "a topic") + " at home" : x.mode === "teach" ? "Taught " + (x.topic || "a topic") : x.mode === "prove" ? "Proved resume" : x.mode === "brain" ? "Skill Brain" : "Learned";
    item.append(el("b", label + " · " + x.score + "/100"), bar, el("small", x.day + " · " + x.task, "muted"));
  });
  show("progress");
}
