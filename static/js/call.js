// ---------- call ----------
async function api(url, body) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function play(c, base64) {
  if (c !== call) return;
  const bytes = Uint8Array.from(atob(base64), x => x.charCodeAt(0));
  const buffer = await audioContext.decodeAudioData(bytes.buffer);
  if (c !== call) return;
  setState("speaking", "VarAI is speaking (tap the orb to skip)");
  const source = c.source = audioContext.createBufferSource();
  const analyser = audioContext.createAnalyser();
  source.buffer = buffer; source.connect(analyser); analyser.connect(audioContext.destination);
  const meter = setInterval(() => level = loudness(analyser), 60);
  await new Promise(done => { source.onended = done; source.start(); });
  clearInterval(meter); level = 0;
}

async function startCall() {
  if (mode === "prove" && !resumeText) { $("resumeStatus").textContent = "Please add your resume first."; return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) { $("status").textContent = "Please allow microphone access."; return; }
  await audioContext.resume();
  const analyser = audioContext.createAnalyser(), input = audioContext.createMediaStreamSource(stream);
  input.connect(analyser);
  const c = call = { stream, analyser, input, mode, history: [], language: $("language").value, topic: $("topic").value.trim() };
  $("setup").hidden = true; $("controls").hidden = false; $("chat").textContent = ""; clearVisual(); resetAmma();
  setState("thinking", "Connecting...");
  try {
    const d = await api("/greet", { language: c.language, mode: c.mode, topic: c.topic, voice: chosenVoice(), name: userName(), state: brainState() });
    if (c !== call) return;
    if (d.concept) { c.concept = d.concept; refreshBrain(c.concept); }
    romanize(addMessage("ai", d.reply), d.reply, c.language);
    c.history.push({ role: "assistant", content: d.reply });
    await play(c, d.audio);
  } catch (e) { addMessage("ai", "Error: " + e.message); }
  listen(c);
}

// records until you stop talking
function listen(c) {
  if (c !== call) return;
  setState("listening", "Listening in " + names[c.language] + "...");
  const chunks = [], recorder = c.recorder = new MediaRecorder(c.stream), began = Date.now();
  let spoke = false, lastVoice = Date.now(), firstVoice = 0, pauses = 0, quiet = false;
  const patience = c.mode === "brain" ? 2000 : 700;
  const watch = setInterval(() => {
    const v = loudness(c.analyser); level = v;
    if (v > .025) { if (quiet) pauses++; quiet = false; firstVoice = firstVoice || Date.now(); spoke = true; lastVoice = Date.now(); }
    else if (spoke && Date.now() - lastVoice > 700) quiet = true;
    c.slow = firstVoice - began > 4000 || pauses >= 2;
    if ((spoke && Date.now() - lastVoice > patience) || Date.now() - began > 25000) recorder.stop();
  }, 80);
  c.finish = () => { spoke = true; if (recorder.state === "recording") recorder.stop(); };
  recorder.ondataavailable = e => chunks.push(e.data);
  recorder.onstop = () => {
    clearInterval(watch); level = 0; c.finish = null; c.quietAt = lastVoice;
    if (c !== call || c.paused) return;
    spoke ? send(c, new Blob(chunks, { type: "audio/webm" })) : listen(c);
  };
  recorder.start();
}

async function send(c, blob) {
  setState("thinking", "Thinking...");
  const form = new FormData();
  Object.entries({ audio: blob, language: c.language, mode: c.mode, topic: c.topic, resume: c.mode === "prove" ? resumeText : "",
    history: JSON.stringify(c.history.slice(-10)), voice: chosenVoice(), name: userName(), concept: c.concept || "", role: c.mode === "prove" ? $("role").value : "", who: $("who").value, state: JSON.stringify(brainState()) }).forEach(([k, v]) => form.append(k, v));
  let said = "", reply = "", bubble, queue = Promise.resolve();
  const handle = line => {
    if (!line.trim() || c !== call) return;
    const d = JSON.parse(line);
    if (d.error) addMessage("ai", d.error);
    if (d.sources) addSources($("chat"), d.sources);
    if (d.brain) applyBrain(d.brain, c);
    if (d.concept) { c.concept = d.concept; refreshBrain(c.concept); }
    if (d.said) {
      said = d.said;
      c.language = $("language").value = d.language;   // follow the language you speak
      addMessage("you", said);
      if (c.mode === "coach" || c.mode === "teach") requestVisual(c, said);
    }
    if (d.reply) {
      if (!reply) {   // time to first sound, counted from the student's last word
        const quietAt = c.quietAt;
        queue = queue.then(() => { $("ttfs").textContent = "⚡ Reply started " + ((Date.now() - quietAt) / 1000).toFixed(1) + " s after you stopped"; });
      }
      bubble = bubble || addMessage("ai", "");
      reply += (reply ? " " : "") + d.reply;
      bubble.textContent = reply;
      queue = queue.then(() => play(c, d.audio)).catch(e => console.log(e));
    }
  };
  try {
    const res = await fetch("/talk", { method: "POST", body: form });
    if (!res.ok) throw new Error((await res.json()).error);
    const reader = res.body.getReader(), decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      lines.forEach(handle);
    }
    if (reply) {
      c.history.push({ role: "user", content: said }, { role: "assistant", content: reply });
      romanize(bubble, reply, c.language);
      if (c.mode === "amma") { checkAmma(c); $("sendHome").hidden = false; }
      const asked = [...c.history].slice(0, -2).reverse().find(m => m.role === "assistant");
      if (c.mode === "teach" || c.mode === "prove")   // the same map learns from these too
        api("/grade", { language: c.language, question: (c.mode === "teach" && c.topic ? "Topic: " + c.topic + ". " : "") + (asked ? asked.content : ""), answer: said, state: brainState() })
          .then(d => applyBrain(d, c)).catch(e => console.log(e));
    }
    if (reply && ["brain","teach","prove"].includes(c.mode)) {
      const asked = c.history.slice(0, -2).reverse().find(m => m.role === "assistant");
      c.last = { question: (c.mode === "teach" && c.topic ? "Explain " + c.topic + ". " : "") + (asked ? asked.content : ""), answer: said };
      $("better").hidden = false;
    }
    await queue;
  } catch (e) { addMessage("ai", "Error: " + e.message); }
  listen(c);
}

// stops listening, so VarAI does not record its own sample answer
async function hearBetter() {
  const c = call;
  if (!c || !c.last || c.paused || state !== "listening") return;
  c.paused = true; $("better").disabled = true;
  if (c.recorder.state === "recording") c.recorder.stop();
  setState("thinking", "Preparing a better answer...");
  try {
    const d = await api("/better", { language: c.language, voice: chosenVoice(), ...c.last });
    if (c !== call) return;
    addMessage("ai", "🗣️ You could say: " + d.reply);
    await play(c, d.audio);
    addMessage("ai", "Now say it in your own words. 👇");
  } catch (e) { addMessage("ai", "Error: " + e.message); }
  finally { $("better").disabled = false; }
  if (c !== call) return;
  setTimeout(() => { c.paused = false; listen(c); }, 200);
}

function hangUp() {
  const c = call; if (!c) return null; call = null;
  if (c.source) { try { c.source.stop(); } catch (e) {} }
  if (c.recorder && c.recorder.state === "recording") c.recorder.stop();
  c.stream.getTracks().forEach(t => t.stop()); c.input.disconnect();
  level = 0; setState("idle", "Ready when you are");
  $("setup").hidden = false; $("controls").hidden = true; $("better").hidden = $("sendHome").hidden = true;
  return c;
}
