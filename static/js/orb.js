// ---------- orb ----------
const ctx = $("orb").getContext("2d");
const colours = { idle: ["#6c5cff","#ff6ad5"], listening: ["#22d39a","#2aa8ff"], thinking: ["#ffb13d","#ff5f6d"], speaking: ["#ff6ad5","#8c8cff"] };
function draw(t) {
  ctx.clearRect(0, 0, 480, 480);
  const [a, b] = colours[state];
  for (let ring = 3; ring >= 0; ring--) {
    const g = ctx.createLinearGradient(90, 90, 390, 390);
    g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.fillStyle = g; ctx.globalAlpha = ring ? .16 : 1; ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const angle = i / 90 * Math.PI * 2;
      const wave = Math.sin(angle * 3 + t / 500 + ring) + Math.sin(angle * 5 - t / 700);
      const r = 105 + ring * 24 + wave * (5 + level * 80) + level * 110;
      ctx.lineTo(240 + Math.cos(angle) * r, 240 + Math.sin(angle) * r);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

function loudness(analyser) {
  const s = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(s);
  return Math.sqrt(s.reduce((sum, v) => sum + v * v, 0) / s.length);
}
function setState(name, text) { state = name; $("status").textContent = text; }

function addMessage(who, text) {
  const d = el("div", text, "msg " + who);
  $("chat").appendChild(d); $("chat").scrollTop = $("chat").scrollHeight;
  return d;
}
async function romanize(bubble, text, language) {
  if (!$("roman").checked || language === "en-IN") return;
  try { bubble.appendChild(el("small", (await api("/romanize", { text, language })).text)); } catch (e) { console.log(e); }
}
function addSources(box, list) {
  (list || []).forEach(s => {
    if (!/^https?:\/\//.test(s.url)) return;
    const a = el("a", "🔗 " + s.title);
    a.href = s.url; a.target = "_blank"; a.rel = "noopener";
    box.appendChild(a);
  });
}
