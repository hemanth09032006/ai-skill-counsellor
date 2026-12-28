// ---------- Teach Amma ----------
function resetAmma() {
  $("ammaBar").style.width = "0"; $("ammaScore").textContent = "Start explaining.";
  ["ammaWords", "ammaMsg", "ammaShare"].forEach(id => $(id).textContent = "");
}

async function checkAmma(c) {
  try {
    const d = await api("/amma-check", { topic: c.topic, history: c.history });
    if (c !== call) return;
    $("ammaBar").style.width = d.understood + "%";
    $("ammaScore").textContent = "About " + d.understood + "% clear to someone at home";
    $("ammaWords").textContent = [d.unexplained.length ? "❓ Still a mystery: " + d.unexplained.join(", ") : "",
      d.explained.length ? "✅ You explained: " + d.explained.join(", ") : ""].filter(Boolean).join("   ");
  } catch (e) { console.log(e); }
}

// a short voice note for the family, in the chosen or cloned voice
async function sendHome() {
  const c = call;
  if (!c || c.paused || state !== "listening") return;
  c.paused = true; $("sendHome").disabled = true;
  if (c.recorder.state === "recording") c.recorder.stop();
  setState("thinking", "Writing your message home...");
  try {
    const d = await api("/send-home", { language: c.language, topic: c.topic, who: $("who").value, history: c.history, voice: chosenVoice() });
    if (c !== call) return;
    $("ammaMsg").textContent = "💌 " + d.reply;
    const file = new File([Uint8Array.from(atob(d.audio), x => x.charCodeAt(0))], "message-home.wav", { type: "audio/wav" });
    const save = el("a", "⬇ Download voice message"); save.href = URL.createObjectURL(file); save.download = file.name; save.style.color = "#ffb36b";
    $("ammaShare").textContent = ""; $("ammaShare").appendChild(save);
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      const share = el("button", "📤 Share", "primary");
      share.onclick = () => navigator.share({ files: [file], text: d.reply }).catch(() => {});
      $("ammaShare").appendChild(share);
    }
    await play(c, d.audio);
  } catch (e) { $("ammaMsg").textContent = e.message; }
  finally { $("sendHome").disabled = false; }
  if (c !== call) return;
  setTimeout(() => { c.paused = false; listen(c); }, 200);
}
