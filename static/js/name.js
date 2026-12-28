// ---------- name ----------
let yourName = stored("varaiName", "");
function userName() { return yourName; }

async function askName() {
  show("name");
  $("nameInput").value = yourName; $("nameStatus").textContent = "";
  await audioContext.resume();
  try {
    const d = await api("/ask-name", { language: $("language").value, voice: chosenVoice() });
    $("nameQuestion").textContent = d.reply;
    const buffer = await audioContext.decodeAudioData(Uint8Array.from(atob(d.audio), x => x.charCodeAt(0)).buffer);
    if ($("name").hidden) return;
    const source = audioContext.createBufferSource();
    source.buffer = buffer; source.connect(audioContext.destination); source.start();
  } catch (e) { console.log(e); }
}

$("sayName").onclick = async () => {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { $("nameStatus").textContent = "Microphone blocked. Please type your name."; return; }
  const chunks = [], rec = new MediaRecorder(stream);
  rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = async () => {
    stream.getTracks().forEach(t => t.stop());
    $("nameStatus").textContent = "Just a moment...";
    const form = new FormData(); form.append("audio", new Blob(chunks, { type: "audio/webm" }), "name.webm");
    try {
      const res = await fetch("/hear-name", { method: "POST", body: form });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      $("nameInput").value = d.name;
      $("nameStatus").textContent = "Check the spelling, then press Continue.";
    } catch (e) { $("nameStatus").textContent = e.message; }
    $("sayName").disabled = false;
  };
  $("sayName").disabled = true;
  $("nameStatus").textContent = "🔴 Listening for 4 seconds...";
  rec.start(); setTimeout(() => rec.stop(), 4000);
};

function enter() {
  yourName = $("nameInput").value.trim().slice(0, 30);
  store("varaiName", yourName);
  $("hello").textContent = "👋 Hi " + (yourName || "there") + ", what shall we do today?";
  show("home");
}
$("nameNext").onclick = enter;
$("nameInput").onkeydown = e => { if (e.key === "Enter") enter(); };
