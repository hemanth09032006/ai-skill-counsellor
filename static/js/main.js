// ---------- buttons ----------
$("resume").onchange = async () => {
  const file = $("resume").files[0];
  resumeText = "";
  if (!file) return;
  $("resumeStatus").textContent = "Reading your resume...";
  $("start").disabled = true;
  const form = new FormData(); form.append("file", file);
  try {
    const res = await fetch("/resume", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    resumeText = data.text;
    $("resumeStatus").textContent = "✅ VarAI has read your resume";
  } catch (e) { $("resumeStatus").textContent = e.message; }
  $("start").disabled = false;
};
document.querySelectorAll(".card[data-mode]").forEach(b => b.onclick = () => openMode(b.dataset.mode));
$("goHome").onclick = $("logo").onclick = () => { if (!$("welcome").hidden || !$("name").hidden) return; hangUp(); show("home"); };
$("goProgress").onclick = () => { hangUp(); progress(); };
$("language").onchange = () => { if (call) call.language = $("language").value; };
$("start").onclick = startCall;
$("done").onclick = () => call && call.finish && call.finish();
$("end").onclick = endCall;
$("better").onclick = hearBetter;
$("sendHome").onclick = sendHome;
$("shareBrain").onclick = shareCard;
$("orb").onclick = () => { if (call && call.source) { try { call.source.stop(); } catch (e) {} } };

fetch("/config").then(r => r.json()).then(cfg => {
  names = cfg.languages;
  const own = { "te-IN":"తెలుగు","hi-IN":"हिन्दी","en-IN":"English","ta-IN":"தமிழ்","kn-IN":"ಕನ್ನಡ","ml-IN":"മലയാളം","mr-IN":"मराठी","bn-IN":"বাংলা","gu-IN":"ગુજરાતી","pa-IN":"ਪੰਜਾਬੀ","od-IN":"ଓଡ଼ିଆ" };
  Object.entries(own).forEach(([code, label]) => {
    const o = el("option", label); o.value = code; $("language").appendChild(o);
    const b = el("button", label);
    b.onclick = () => { $("language").value = code; askName(); };
    $("langs").appendChild(b);
  });
  cfg.voices.forEach(v => addVoice(v.id, v.label));
  if (myVoiceId()) { addVoice("mine", "My voice"); $("voice").value = "mine"; $("forget").hidden = false; }
});
