// ---------- voices ----------
function myVoiceId() { return stored("varaiVoice", ""); }
function addVoice(id, label) { const o = el("option", label); o.value = id; $("voice").appendChild(o); }
function chosenVoice() { return $("voice").value === "mine" ? "mine:" + myVoiceId() : $("voice").value; }
let codeWords = "", cloneRecorder = null;
const say = text => $("cloneStatus").textContent = text;

$("makeVoice").onclick = async () => {
  $("cloneBox").hidden = !$("cloneBox").hidden;
  if ($("cloneBox").hidden) return;
  codeWords = (await (await fetch("/code")).json()).code;
  $("script").textContent = "I agree to VarAI copying my voice. My code is " + codeWords + ". I am a student and I want to learn new skills. Today I will start with one small step.";
  say("");
};

// Raw microphone samples are saved straight into a WAV file
function makeWav(chunks, rate) {
  const length = chunks.reduce((n, c) => n + c.length, 0), view = new DataView(new ArrayBuffer(44 + length * 2));
  const text = (at, s) => [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + length * 2, true); text(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, length * 2, true);
  let at = 44;
  chunks.forEach(c => c.forEach(v => { view.setInt16(at, Math.max(-1, Math.min(1, v)) * 32767, true); at += 2; }));
  return new Blob([view], { type: "audio/wav" });
}

async function sendVoice(wav) {
  $("record").disabled = true;
  say("⏳ Creating your voice...");
  try {
    const form = new FormData();
    form.append("audio", wav, "voice.wav");
    form.append("code", codeWords);
    form.append("language", $("language").value);
    const res = await fetch("/clone", { method: "POST", body: form });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error);
    store("varaiVoice", d.voiceId);
    if (![...$("voice").options].some(o => o.value === "mine")) addVoice("mine", "My voice");
    $("voice").value = "mine"; $("forget").hidden = false;
    say("✅ Your voice is ready. Talk to VarAI to hear it.");
  } catch (e) { say("⚠️ " + e.message); }
  $("record").disabled = false;
}

$("record").onclick = async () => {
  if (cloneRecorder) { cloneRecorder(); return; }
  if (!$("consent").checked) return say("⚠️ Please tick the consent box first.");
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { return say("⚠️ Microphone blocked (" + e.name + "). Allow it from the icon near the address bar."); }
  await audioContext.resume();
  const chunks = [], began = Date.now();
  const source = audioContext.createMediaStreamSource(stream), tap = audioContext.createScriptProcessor(4096, 1, 1);
  tap.onaudioprocess = e => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
  source.connect(tap); tap.connect(audioContext.destination);
  const timer = setInterval(() => {
    const s = Math.floor((Date.now() - began) / 1000);
    say("🔴 Recording... " + s + " s (stop after reading it all)");
    if (s >= 25) cloneRecorder();
  }, 250);
  cloneRecorder = () => {
    cloneRecorder = null; clearInterval(timer);
    tap.disconnect(); source.disconnect(); stream.getTracks().forEach(t => t.stop());
    $("record").textContent = "⏺ Start recording";
    if (Date.now() - began < 6000) return say("⚠️ Too short. Read the whole sentence.");
    sendVoice(makeWav(chunks, audioContext.sampleRate));
  };
  $("record").textContent = "⏹ Stop recording";
};

$("forget").onclick = async () => {
  try { await api("/forget-voice", { voiceId: myVoiceId() }); } catch (e) { return say(e.message); }
  store("varaiVoice", "");
  [...$("voice").options].filter(o => o.value === "mine").forEach(o => o.remove());
  $("forget").hidden = true;
  say("Your voice was removed.");
};
