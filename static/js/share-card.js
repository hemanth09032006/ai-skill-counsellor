// ---------- share card ----------
async function shareCard() {
  let v;
  try { v = await api("/brain", { state: brainState() }); } catch (e) { $("graded").textContent = e.message; return; }
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
  canvas.width = canvas.height = 1080;
  const back = g.createLinearGradient(0, 0, 1080, 1080);
  back.addColorStop(0, "#1b1a4e"); back.addColorStop(1, "#4a1842");
  g.fillStyle = back; g.fillRect(0, 0, 1080, 1080);
  g.textAlign = "center"; g.fillStyle = "#fff";
  g.font = "bold 72px sans-serif"; g.fillText("VarAI · My Skill Brain", 540, 120);
  g.font = "34px sans-serif"; g.fillText((userName() || "A student") + " · " + new Date().toDateString(), 540, 180);
  const fills = { new: "#2c2d55", weak: "#a32c3c", shaky: "#98731c", solid: "#17805a" };
  v.nodes.forEach((n, i) => {
    const x = 60 + (i % 3) * 330, y = 240 + Math.floor(i / 3) * 170;
    g.fillStyle = fills[n.status]; g.beginPath(); g.roundRect(x, y, 300, 140, 24); g.fill();
    g.fillStyle = "#fff"; g.font = "bold 34px sans-serif"; g.fillText(n.name, x + 150, y + 58);
    g.font = "30px sans-serif"; g.fillText(n.status === "new" ? "not tested" : n.mastery + "% · " + n.status, x + 150, y + 105);
  });
  g.font = "bold 38px sans-serif"; g.fillText("Learn it. Teach it. Prove it.", 540, 1000);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png"); link.download = "my-varai-skill-brain.png"; link.click();
}
