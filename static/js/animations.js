// ---------- concept animations ----------
let visualTimer = null;
function clearVisual() { clearInterval(visualTimer); $("visual").hidden = true; $("visual").textContent = ""; }
const boxes = (values, cls) => values.map((v, i) => el("div", v, "box " + (cls ? cls(i) : "")));

// every builder returns a list of frames: { caption, draw(scene) }
const builders = {
  mindmap(v) {
    const list = v.branches.slice(0, 5);
    return list.map((branch, at) => ({ caption: branch.name, draw: s => {
      const hub = el("div", null, "hub"), row = el("div", null, "branches");
      hub.append(el("b", v.center || v.title), row);
      list.slice(0, at + 1).forEach((b, i) => {
        const card = el("div", null, "branch" + (i === at ? " hot pop" : ""));
        card.append(el("span", b.emoji), el("b", b.name));
        (b.items || []).slice(0, 4).forEach(x => card.appendChild(el("small", x)));
        row.appendChild(card);
      });
      s.appendChild(hub);
    } }));
  },
  loop(v) {
    const items = v.items.slice(0, 6), out = [];
    return items.map((x, i) => {
      out.push(String(v.body || "print({x})").split("{x}").join(x));
      const text = out.join("\n");
      return { caption: (v.code || "for each item") + "  →  round " + (i + 1) + " of " + items.length,
        draw: s => s.append(...boxes(items, n => n === i ? "hot" : n < i ? "dim" : ""), el("div", text, "out")) };
    });
  },
  search(v) {
    const binary = v.method !== "linear", a = v.values.slice(0, 9).map(Number), t = Number(v.target), frames = [];
    if (binary) a.sort((x, y) => x - y);
    const add = (caption, cls) => frames.push({ caption, draw: s => s.append(...boxes(a, cls)) });
    add("🎯 " + t);
    let lo = 0, hi = a.length - 1;
    while (lo <= hi) {
      const m = binary ? Math.floor((lo + hi) / 2) : lo, l = lo, h = hi;
      add(a[m] === t ? "✅ " + a[m] + " = " + t : a[m] + (a[m] < t ? " < " : " > ") + t + (binary ? (a[m] < t ? "  →  right half" : "  →  left half") : "  →  next"),
        i => i === m ? (a[m] === t ? "good" : "hot") : (i < l || i > h) ? "dim" : "");
      if (a[m] === t) break;
      if (!binary || a[m] < t) lo = m + 1; else hi = m - 1;
    }
    return frames;
  },
  sort(v) {
    const a = v.values.slice(0, 7).map(Number), frames = [];
    const add = (caption, cls) => { const copy = [...a]; frames.push({ caption, draw: s => s.append(...boxes(copy, cls)) }); };
    add("Start");
    for (let end = a.length - 1; end > 0; end--)
      for (let i = 0; i < end; i++) {
        const swap = a[i] > a[i + 1];
        add(a[i] + (swap ? " > " + a[i + 1] + "  →  swap 🔄" : " ≤ " + a[i + 1] + "  →  keep"), n => n === i || n === i + 1 ? "hot" : n > end ? "good" : "");
        if (swap) [a[i], a[i + 1]] = [a[i + 1], a[i]];
      }
    add("✅ Sorted", () => "good");
    return frames;
  },
  pile(v, isQueue) {
    const have = [];
    return v.ops.slice(0, 7).map(o => {
      let caption;
      if (o.op === "remove") caption = (isQueue ? "dequeue() → " : "pop() → ") + (isQueue ? have.shift() : have.pop()) + (isQueue ? "  (first in, first out)" : "  (last in, first out)");
      else { have.push(o.value); caption = (isQueue ? "enqueue(" : "push(") + o.value + ")"; }
      const copy = [...have], added = o.op !== "remove";
      return { caption, draw: s => { const p = el("div", null, isQueue ? "line" : "pile");
        p.append(...boxes(copy, n => added && n === copy.length - 1 ? "hot pop" : "")); s.appendChild(p); } };
    });
  },
  stack(v) { return builders.pile(v, false); },
  queue(v) { return builders.pile(v, true); },
  tree(v) {
    const nodes = [], values = v.values.slice(0, 8).map(Number), frames = [];
    const svg = (tag, attrs, parent) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
      Object.entries(attrs).forEach(([k, x]) => e.setAttribute(k, x)); parent.appendChild(e); return e; };
    const picture = (path, fresh) => { const copy = [...nodes]; return s => {
      const root = svg("svg", { viewBox: "0 0 400 260", width: "100%" }, s);
      copy.forEach(n => n.parent && svg("line", { x1: n.parent.x, y1: n.parent.y, x2: n.x, y2: n.y }, root));
      copy.forEach(n => { svg("circle", { cx: n.x, cy: n.y, r: 19, class: n === fresh ? "good" : path.includes(n) ? "hot" : "" }, root);
        svg("text", { x: n.x, y: n.y }, root).textContent = n.value; });
    }; };
    values.forEach(value => {
      let at = nodes[0], parent = null, depth = 0, x = 200, side = "";
      const path = [];
      while (at) { path.push(at); parent = at; side = value < at.value ? "left" : "right"; depth++;
        x += (side === "left" ? -1 : 1) * 200 / 2 ** depth; at = at[side]; }
      const node = { value, parent, x, y: 30 + depth * 60 };
      if (parent) parent[side] = node;
      nodes.push(node);
      frames.push({ caption: parent ? value + (side === "left" ? " < " : " ≥ ") + parent.value + "  →  " + side : value + "  →  root", draw: picture(path, node) });
    });
    return frames;
  },
  flow(v) {
    const n = v.nodes.slice(0, 5), centre = i => (Math.max(0, Math.min(n.length - 1, Number(i) || 0)) + .5) / n.length * 100;
    return v.steps.slice(0, 7).map(step => ({ caption: step.text, draw: s => {
      const row = el("div", null, "nodes");
      n.forEach((node, i) => { const b = el("div", node.name, "box " + (i === Number(step.to) ? "hot" : "")); b.prepend(el("span", node.emoji)); row.appendChild(b); });
      const rail = el("div", null, "rail"), packet = el("div", "📦", "packet");
      packet.style.left = centre(step.from) + "%"; rail.appendChild(packet);
      s.append(row, rail);
      if (step.example) s.appendChild(el("div", step.example, "out"));
      setTimeout(() => packet.style.left = centre(step.to) + "%", 80);
    } }));
  }
};

let visualRequest = 0;
async function requestVisual(c, said) {
  const mine = ++visualRequest;
  clearVisual();   // never leave the previous question's diagram up
  $("visual").appendChild(el("div", "✏️ Drawing...", "drawing")); $("visual").hidden = false;
  const context = c.history.slice(-4).map(m => m.role + ": " + m.content).join("\n");
  let v = { show: false };
  try { v = await api("/visual", { language: c.language, said, context }); } catch (e) { console.log(e); }
  if (mine !== visualRequest || c !== call) return;
  clearVisual();
  drawVisual(v);
}

function drawVisual(v) {
  if (!v.show || !builders[v.type]) return;
  let frames;
  try { frames = builders[v.type](v); } catch (e) { return console.log("bad diagram", e); }
  if (!frames.length) return;
  clearVisual();
  const box = $("visual"), scene = el("div", null, "scene"), caption = el("div", null, "caption"), track = el("div", null, "track");
  box.appendChild(el("h3", "🎬 " + v.title));
  if (v.analogy && v.analogy.text) { const a = el("div", null, "analogy"); a.append(el("i", v.analogy.emoji), el("span", v.analogy.text)); box.appendChild(a); }
  box.append(scene, caption, track);
  let at = 0;
  const go = i => {
    at = i; scene.textContent = ""; frames[i].draw(scene); caption.textContent = frames[i].caption;
    [...track.children].forEach((b, n) => b.classList.toggle("done", n <= i));
  };
  const run = () => { clearInterval(visualTimer); go(0);
    visualTimer = setInterval(() => at + 1 < frames.length ? go(at + 1) : clearInterval(visualTimer), 1400); };
  frames.forEach((f, i) => { const b = el("button"); b.setAttribute("aria-label", "Step " + (i + 1)); b.onclick = () => { clearInterval(visualTimer); go(i); }; track.appendChild(b); });
  const again = el("button", "↻ Replay"); again.onclick = run; box.appendChild(again);
  box.hidden = false; run();
}
