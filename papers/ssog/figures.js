/* ==========================================================================
   SSoG paper page — interactive figures.
   Each function below draws one figure into a  { type: "widget", name: "..." }
   block of content.js. The Gaussians are computed with the paper's eq. (2)-(3).
   Numbers in the results figures come from the arXiv paper (2611.08236).
   ========================================================================== */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const C = { q: "#1a73e8", mu: "#e8710a", sig: "#9334e6", lam: "#188038", dense: "#5f6368", grid: "#d7d7d4", ink: "#3c4043" };
  let uid = 0;

  /* ---------- helpers ---------- */
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(p, x, y, s, attrs) { const t = el("text", Object.assign({ x, y, "font-size": 13, fill: C.ink }, attrs), p); t.textContent = s; return t; }
  function svg(parent, w, h, wide) { const s = el("svg", { viewBox: `0 0 ${w} ${h}`, class: wide ? "wide" : null }, parent); return s; }
  function clear(s) { while (s.firstChild) s.removeChild(s.firstChild); }
  function defs(s) {
    const d = el("defs", {}, s), id = "w" + (++uid);
    for (const [k, col] of Object.entries({ q: C.q, mu: C.mu, d: C.dense, ink: C.ink })) {
      const m = el("marker", { id: `${id}${k}`, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, d);
      el("path", { d: "M0,0 L10,5 L0,10 z", fill: col }, m);
    }
    return { d, id };
  }
  function arrow(p, D, x1, y1, x2, y2, col, key, w) { return el("line", { x1, y1, x2, y2, stroke: col, "stroke-width": w || 2, "marker-end": `url(#${D.id}${key})` }, p); }
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  const fmt = (n) => n.toLocaleString("en-US");
  function seg(parent, labels, onPick, start) {
    const wrap = document.createElement("span"); wrap.className = "seg";
    labels.forEach((l, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = l; if (i === (start || 0)) b.className = "on";
      b.onclick = () => { wrap.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); onPick(i); }; wrap.appendChild(b); });
    parent.appendChild(wrap); return wrap;
  }
  function bar(parent, title) { const d = document.createElement("div"); d.className = "wbar"; d.innerHTML = `<span>${title}</span>`; parent.appendChild(d); return d; }

  /* Gaussian atom along one axis, eq. (2)-(3): softmax over sources s of  log G(q - s) / tau */
  function axisWeights(n, q, mu, sig, tau) {
    tau = tau || 1;
    const lg = []; for (let s = 0; s < n; s++) { const d = q - s; lg.push((-Math.log(sig) - (d - mu) ** 2 / (2 * sig * sig)) / tau); }
    const m = Math.max(...lg), e = lg.map((v) => Math.exp(v - m)), Z = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / Z);
  }
  function kernel2d(n, qx, qy, atoms) {
    const K = Array.from({ length: n }, () => new Array(n).fill(0));
    for (const a of atoms) {
      const ax = axisWeights(n, qx, a.mx, a.sx), ay = axisWeights(n, qy, a.my, a.sy);
      for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) K[j][k] += (a.lam == null ? 1 : a.lam) * ay[j] * ax[k];
    }
    return K;
  }
  function heat(p, x0, y0, cell, K, qx, qy) {
    const n = K.length; let mx = 0; K.forEach((r) => r.forEach((v) => (mx = Math.max(mx, v))));
    for (let j = 0; j < n; j++) for (let k = 0; k < n; k++)
      el("rect", { x: x0 + k * cell, y: y0 + j * cell, width: cell - 1, height: cell - 1, rx: 1.5, fill: rgba(C.q, 0.07 + 0.93 * K[j][k] / mx) }, p);
    if (qx != null) el("rect", { x: x0 + qx * cell - 1, y: y0 + qy * cell - 1, width: cell + 1, height: cell + 1, rx: 2, fill: "none", stroke: C.q, "stroke-width": 2.5 }, p);
    el("rect", { x: x0 - 2, y: y0 - 2, width: n * cell + 3, height: n * cell + 3, rx: 4, fill: "none", stroke: C.grid }, p);
  }

  const W = (window.PAPER_WIDGETS = window.PAPER_WIDGETS || {});

  /* ---------- teaser: dense attention vs a few Gaussian windows ---------- */
  W.teaser = function (root) {
    const s = svg(root, 760, 232, true), D = defs(s);
    const n = 8, cell = 22, x0 = 40, y0 = 22, qx = 5, qy = 5;
    for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) el("rect", { x: x0 + k * cell, y: y0 + j * cell, width: cell - 2, height: cell - 2, rx: 2, fill: "#e8e8e6" }, s);
    const cx = x0 + qx * cell + cell / 2 - 1, cy = y0 + qy * cell + cell / 2 - 1;
    for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if (j !== qy || k !== qx)
      el("line", { x1: cx, y1: cy, x2: x0 + k * cell + cell / 2 - 1, y2: y0 + j * cell + cell / 2 - 1, stroke: C.dense, "stroke-width": 0.6, opacity: 0.55 }, s);
    el("rect", { x: x0 + qx * cell - 1, y: y0 + qy * cell - 1, width: cell, height: cell, rx: 3, fill: "#fff", stroke: C.q, "stroke-width": 2.5 }, s);
    txt(s, x0 + n * cell / 2, 222, "dense attention: N² scores", { "text-anchor": "middle", "font-weight": 700, fill: C.dense });
    txt(s, 290, 118, "→", { "font-size": 34, "text-anchor": "middle" });
    txt(s, 290, 145, "replace", { "text-anchor": "middle", "font-size": 12, fill: C.dense });
    const atoms = [{ mx: 3, my: 0.5, sx: 0.9, sy: 1.3, lam: 0.55 }, { mx: -0.5, my: 3, sx: 2.2, sy: 0.8, lam: 0.3 }, { mx: 0, my: 0, sx: 0.7, sy: 0.7, lam: 0.15 }];
    const x1 = 360; heat(s, x1, y0, cell, kernel2d(n, qx, qy, atoms), qx, qy);
    const qcx = x1 + qx * cell + cell / 2 - 1, qcy = y0 + qy * cell + cell / 2 - 1;
    arrow(s, D, qcx - 4, qcy, qcx - 3 * cell + 6, qcy - 0.5 * cell, C.mu, "mu", 2.2);
    arrow(s, D, qcx, qcy - 4, qcx + 0.5 * cell, qcy - 3 * cell + 8, C.mu, "mu", 2.2);
    txt(s, x1 + n * cell / 2, 222, "SSoG: a few Gaussian windows", { "text-anchor": "middle", "font-weight": 700, fill: C.q });
    [["query patch", C.q, true], ["learned offsets μ", C.mu], ["weight: darker = more", rgba(C.q, 0.7)]].forEach(([l, c, outline], i) => {
      el("rect", { x: 575, y: 60 + i * 30, width: 14, height: 14, rx: 3, fill: outline ? "#fff" : c, stroke: c, "stroke-width": outline ? 2.5 : 0 }, s);
      txt(s, 597, 72 + i * 30, l, { "font-size": 12.5 });
    });
  };

  /* ---------- cost vs resolution ---------- */
  W.cost = function (root) {
    const top = bar(root, "Input resolution");
    const stats = document.createElement("div"); stats.className = "wrow"; root.appendChild(stats);
    stats.innerHTML = `<div class="wcard stat"><div class="big" data-k="N"></div><div class="lbl">patch tokens N</div></div>
      <div class="wcard stat"><div class="big c-d" data-k="dense"></div><div class="lbl">dense weights per head, N²</div></div>
      <div class="wcard stat"><div class="big c-q" data-k="sep"></div><div class="lbl">SSoG mixing steps per head, R·N·(n<sub>x</sub>+n<sub>y</sub>), R = 4</div></div>`;
    const bars = document.createElement("div"); bars.style.marginTop = "12px"; root.appendChild(bars);
    function show(res) {
      const n = res / 16, N = n * n, dense = N * N, sep = 4 * N * (2 * n);
      stats.querySelector('[data-k="N"]').textContent = fmt(N);
      stats.querySelector('[data-k="dense"]').textContent = fmt(dense);
      stats.querySelector('[data-k="sep"]').textContent = fmt(sep);
      const line = (l, v, c, extra) => `<div style="display:flex;align-items:center;gap:10px;margin:6px 0">
          <b style="width:52px;color:${c}">${l}</b><div class="mbar" style="flex:1;height:16px;border-radius:8px"><span style="width:${Math.max(1, 100 * v / dense)}%;background:${c};border-radius:8px"></span></div>
          <b style="width:86px;color:${c}">${extra}</b></div>`;
      bars.innerHTML = line("dense", dense, C.dense, "") + line("SSoG", sep, C.q, `${(dense / sep).toFixed(1)}× fewer`) +
        `<div class="cap" style="margin-top:0">Bars relative to dense at this resolution: the gap grows with the image side.</div>`;
    }
    const res = [224, 512, 1024]; seg(top, res.map(String), (i) => show(res[i])); show(224);
  };

  /* ---------- step 1: one atom along one axis ---------- */
  W.axis1d = function (root) {
    const s = svg(root, 740, 236, true);
    const ctl = document.createElement("div"); root.appendChild(ctl);
    ctl.innerHTML = `<div class="ctl"><label class="c-mu">center μ</label><input type="range" min="-6" max="6" step="0.5" value="3"><output></output></div>
      <div class="ctl"><label class="c-sig">spread σ</label><input type="range" min="0.4" max="5" step="0.1" value="1.2"><output></output></div>
      <p class="cap"></p>`;
    const [mu, sg] = ctl.querySelectorAll("input"), [mo, so] = ctl.querySelectorAll("output"), cap = ctl.querySelector(".cap");
    const n = 14, q = 9, cell = 44, x0 = 62, base = 190;
    function draw() {
      const m = +mu.value, sigma = +sg.value; mo.textContent = m; so.textContent = sigma;
      clear(s); const D = defs(s);
      const w = axisWeights(n, q, m, sigma), mx = Math.max(...w);
      let d = ""; for (let i = 0; i <= 260; i++) { const sx = -0.5 + i * n / 260, off = q - sx, g = Math.exp(-((off - m) ** 2) / (2 * sigma * sigma));
        d += (i ? "L" : "M") + (x0 + sx * cell + cell / 2).toFixed(1) + "," + (base - 8 - 120 * g).toFixed(1); }
      el("path", { d, fill: "none", stroke: C.sig, "stroke-width": 2, opacity: 0.85 }, s);
      for (let k = 0; k < n; k++) {
        const h = 120 * w[k] / mx;
        el("rect", { x: x0 + k * cell + 8, y: base - 8 - h, width: cell - 16, height: h, rx: 3, fill: rgba(C.q, 0.25 + 0.6 * w[k] / mx) }, s);
        el("rect", { x: x0 + k * cell + 2, y: base, width: cell - 4, height: 22, rx: 4, fill: k === q ? "#fff" : "#e8e8e6", stroke: k === q ? C.q : null, "stroke-width": 2.5 }, s);
        txt(s, x0 + k * cell + cell / 2, base + 15, String(k), { "text-anchor": "middle", "font-size": 11, fill: "#777" });
      }
      const px = x0 + (q - m) * cell + cell / 2, qx = x0 + q * cell + cell / 2;
      if (Math.abs(m) > 0.2) arrow(s, D, qx, 30, px, 30, C.mu, "mu", 2.5);
      txt(s, (px + qx) / 2, 22, `μ = ${m}`, { "text-anchor": "middle", "font-weight": 700, fill: C.mu });
      const yh = base - 8 - 120 * Math.exp(-0.5);
      el("line", { x1: px - sigma * cell, y1: yh, x2: px + sigma * cell, y2: yh, stroke: C.sig, "stroke-width": 1.5, "stroke-dasharray": "4 3" }, s);
      txt(s, px + sigma * cell + 6, yh + 4, "±σ", { fill: C.sig, "font-weight": 700 });
      txt(s, qx, base + 38, "query q", { "text-anchor": "middle", fill: C.q, "font-weight": 700, "font-size": 12 });
      txt(s, 0, base + 15, "source s", { "font-size": 11.5, fill: "#777" });
      const dir = m > 0 ? `${m} cells to the left` : m < 0 ? `${-m} cells to the right` : "on itself";
      cap.innerHTML = `Bars: the softmax weights a(δ) over the 14 source positions; they sum to 1. With δ = q − s, a center μ = ${m} makes patch q gather from around s = q − μ, i.e. <b>${dir}</b>. A larger σ spreads the weight further.`;
    }
    mu.oninput = sg.oninput = draw; draw();
  };

  /* ---------- step 2: one atom in 2-D ---------- */
  W.atom2d = function (root) {
    const presets = [{ mx: 3, my: 0, sx: 0.9, sy: 0.9 }, { mx: 0, my: 3.5, sx: 2.6, sy: 0.8 }, { mx: 0, my: 0, sx: 0.8, sy: 0.8 }];
    let A = 0, qx = 8, qy = 7; const n = 12, cell = 22, x0 = 150, y0 = 62;
    const top = bar(root, "Atom"); seg(top, ["look left", "look up, wide", "local"], (i) => { A = i; draw(); });
    const s = svg(root, 740, 336, true); s.style.cursor = "pointer";
    const g = (q, sp, mu, sg) => Math.exp(-((q - sp - mu) ** 2) / (2 * sg * sg));
    function draw() {
      clear(s); const D = defs(s), a = presets[A];
      const ax = axisWeights(n, qx, a.mx, a.sx), ay = axisWeights(n, qy, a.my, a.sy);
      heat(s, x0, y0, cell, ay.map((vy) => ax.map((vx) => vy * vx)), qx, qy);
      let d = `M${x0},${y0 - 8}`; for (let i = 0; i <= 200; i++) { const sp = -0.5 + i * n / 200; d += `L${(x0 + (sp + 0.5) * cell).toFixed(1)},${(y0 - 8 - 40 * g(qx, sp, a.mx, a.sx)).toFixed(1)}`; }
      el("path", { d: d + `L${x0 + n * cell},${y0 - 8}Z`, fill: rgba(C.sig, 0.15), stroke: C.sig, "stroke-width": 2 }, s);
      d = `M${x0 - 8},${y0}`; for (let i = 0; i <= 200; i++) { const sp = -0.5 + i * n / 200; d += `L${(x0 - 8 - 40 * g(qy, sp, a.my, a.sy)).toFixed(1)},${(y0 + (sp + 0.5) * cell).toFixed(1)}`; }
      el("path", { d: d + `L${x0 - 8},${y0 + n * cell}Z`, fill: rgba(C.sig, 0.15), stroke: C.sig, "stroke-width": 2 }, s);
      txt(s, x0 + n * cell + 8, y0 - 14, "along x", { fill: C.sig, "font-size": 12, "font-weight": 700 });
      txt(s, x0 - 60, y0 + n * cell + 20, "along y", { fill: C.sig, "font-size": 12, "font-weight": 700 });
      const cx = x0 + qx * cell + cell / 2 - 1, cy = y0 + qy * cell + cell / 2 - 1;
      if (a.mx || a.my) arrow(s, D, cx, cy, cx - a.mx * cell, cy - a.my * cell, C.mu, "mu", 2.6);
      const R = x0 + n * cell + 50;
      [[`μ = (${a.mx}, ${a.my})`, C.mu, "where the window sits, relative to the query"],
       [`σ = (${a.sx}, ${a.sy})`, C.sig, "how wide it is along x and along y"],
       ["weights", C.q, "a(y)[j] · a(x)[k]: they sum to 1 over the grid"],
       ["click the grid", "#777", "to move the query patch"]].forEach(([h, c, t], i) => {
        txt(s, R, 100 + i * 56, h, { fill: c, "font-weight": 700, "font-size": 15 }); txt(s, R, 118 + i * 56, t, { "font-size": 12, fill: "#555" }); });
    }
    s.addEventListener("click", (e) => {
      const p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = p.matrixTransform(s.getScreenCTM().inverse());
      const k = Math.floor((m.x - x0) / cell), j = Math.floor((m.y - y0) / cell);
      if (k >= 0 && k < n && j >= 0 && j < n) { qx = k; qy = j; draw(); }
    });
    draw();
  };

  /* ---------- step 3: a head mixes R atoms ---------- */
  W.mixture = function (root) {
    const s = svg(root, 740, 236, true);
    const n = 9, cell = 13, qx = 5, qy = 5, y0 = 30;
    const atoms = [{ mx: 3, my: 0, sx: 0.8, sy: 0.9, lam: 0.55, name: "left" }, { mx: 0, my: 3, sx: 2.0, sy: 0.7, lam: 0.30, name: "up, wide" }, { mx: 0, my: 0, sx: 0.7, sy: 0.7, lam: 0.15, name: "local" }];
    atoms.forEach((a, i) => {
      const x0 = 10 + i * 150; heat(s, x0, y0, cell, kernel2d(n, qx, qy, [Object.assign({}, a, { lam: 1 })]), qx, qy);
      txt(s, x0 + n * cell / 2, y0 - 10, `atom ${i + 1}: ${a.name}`, { "text-anchor": "middle", "font-size": 12, "font-weight": 700 });
      el("rect", { x: x0, y: y0 + n * cell + 14, width: n * cell, height: 10, rx: 5, fill: "#e4e4e2" }, s);
      el("rect", { x: x0, y: y0 + n * cell + 14, width: n * cell * a.lam, height: 10, rx: 5, fill: C.lam }, s);
      txt(s, x0 + n * cell / 2, y0 + n * cell + 42, `λ = ${a.lam.toFixed(2)}`, { "text-anchor": "middle", fill: C.lam, "font-weight": 700 });
      if (i < 2) txt(s, x0 + n * cell + 15, y0 + n * cell / 2 + 6, "+", { "font-size": 22 });
    });
    txt(s, 465, y0 + n * cell / 2 + 6, "=", { "font-size": 26 });
    const big = 22, xb = 500; heat(s, xb, 14, big, kernel2d(n, qx, qy, atoms), qx, qy);
    txt(s, xb + n * big / 2, 14 + n * big + 20, "the head's kernel", { "text-anchor": "middle", "font-weight": 700, fill: C.q });
    txt(s, 10, 228, "λ = softmax over the R atoms, so the shares always add up to 1", { "font-size": 12, fill: "#555" });
  };

  /* ---------- step 4: separable = two thin passes ---------- */
  W.separable = function (root) {
    const s = svg(root, 740, 190, true), D = defs(s);
    const n = 6, cell = 20, y0 = 40, cols = ["#8ab4f8", "#fdd663", "#81c995", "#f28b82", "#c58af9", "#78d9ec"];
    function grid(x0, mode) {
      for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
        const f = mode === "V" ? cols[(j * 2 + k) % 6] : mode === "U" ? cols[k % 6] : rgba(C.q, 0.25 + 0.5 * Math.exp(-((j - 3) ** 2 + (k - 2) ** 2) / 8));
        el("rect", { x: x0 + k * cell, y: y0 + j * cell, width: cell - 2, height: cell - 2, rx: 2, fill: f, opacity: mode === "U" ? 0.75 : 1 }, s);
      }
    }
    grid(20, "V"); txt(s, 80, 28, "V: values on the grid", { "text-anchor": "middle", "font-size": 12, "font-weight": 700 });
    arrow(s, D, 150, y0 + 60, 205, y0 + 60, C.ink, "ink");
    grid(220, "U"); txt(s, 280, 28, "① mix each column", { "text-anchor": "middle", "font-size": 12, "font-weight": 700 });
    for (let k = 0; k < n; k++) arrow(s, D, 220 + k * cell + 9, y0 + 4, 220 + k * cell + 9, y0 + n * cell - 8, C.mu, "mu", 1.6);
    txt(s, 280, y0 + n * cell + 20, "U = A_y V", { "text-anchor": "middle", "font-size": 12, fill: "#555" });
    arrow(s, D, 350, y0 + 60, 405, y0 + 60, C.ink, "ink");
    grid(420, "Z"); txt(s, 480, 28, "② mix each row", { "text-anchor": "middle", "font-size": 12, "font-weight": 700 });
    for (let j = 0; j < n; j++) arrow(s, D, 424, y0 + j * cell + 9, 420 + n * cell - 8, y0 + j * cell + 9, C.mu, "mu", 1.6);
    txt(s, 480, y0 + n * cell + 20, "Z = U A_xᵀ", { "text-anchor": "middle", "font-size": 12, fill: "#555" });
    [["Each pass multiplies by a", 70], ["small n × n matrix.", 88], ["No pair of patches is", 118], ["ever scored directly.", 136]].forEach(([t, y]) => txt(s, 575, y, t, { "font-size": 12.5 }));
    txt(s, 575, 166, "Repeat for each of the", { "font-size": 12.5 }); txt(s, 575, 184, "R atoms, weighted by λ.", { "font-size": 12.5, fill: C.lam, "font-weight": 700 });
    const t = document.createElement("div"); root.appendChild(t);
    t.innerHTML = `<table class="mini" style="margin-top:10px">
      <tr><th>14 × 14 grid (224 px)</th><th class="num">numbers stored per head</th><th class="num">cost in N</th></tr>
      <tr><td class="c-d">Dense attention</td><td class="num">196 × 196 = 38,416</td><td class="num">O(N² D)</td></tr>
      <tr><td class="c-q">SSoG, R = 4</td><td class="num">4 × (14×14 + 14×14) = 1,568</td><td class="num">O(R N<sup>3/2</sup> D)</td></tr></table>`;
  };

  /* ---------- steered SSoG + Table 1 ---------- */
  W.steer = function (root) {
    const row = document.createElement("div"); row.className = "wrow"; root.appendChild(row);
    const left = document.createElement("div"), right = document.createElement("div"); right.className = "wcard"; row.append(left, right);
    const s = svg(left, 360, 322), D = defs(s);
    const n = 12, cell = 22, x0 = 48, y0 = 22, qx = 8, qy = 7;
    const base = { mx: 5, my: 1, sx: 0.9, sy: 0.9 }, steered = { mx: 4, my: 2.5, sx: 1.3, sy: 0.8 };
    heat(s, x0, y0, cell, kernel2d(n, qx, qy, [steered]), qx, qy);
    const cx = x0 + qx * cell + cell / 2 - 1, cy = y0 + qy * cell + cell / 2 - 1;
    const bx = cx - base.mx * cell, by = cy - base.my * cell, sx = cx - steered.mx * cell, sy = cy - steered.my * cell;
    el("ellipse", { cx: bx, cy: by, rx: base.sx * cell * 1.6, ry: base.sy * cell * 1.6, fill: "none", stroke: C.dense, "stroke-width": 1.8, "stroke-dasharray": "5 4" }, s);
    el("circle", { cx: bx, cy: by, r: 2 * cell, fill: "none", stroke: C.mu, "stroke-width": 1.2, "stroke-dasharray": "2 4" }, s);
    el("line", { x1: cx, y1: cy, x2: bx, y2: by, stroke: C.dense, "stroke-width": 1.2, "stroke-dasharray": "3 3" }, s);
    arrow(s, D, bx, by, sx - 2, sy - 4, C.mu, "mu", 2.6);
    txt(s, bx - 40, by + 2.5 * cell, "max shift αμM", { fill: C.mu, "font-size": 11.5, "font-weight": 700 });
    txt(s, x0, y0 + n * cell + 22, "shared atom (dashed) → steered by this patch", { "font-size": 12, fill: "#555" });
    const rows = [["Fixed", "–", 74.22], ["Width only", "σ", 74.01], ["Mixture only", "λ", 73.87], ["Center only", "μ", 73.33], ["Center + width", "μ σ", 71.21], ["Full", "μ σ λ", 70.89]];
    right.innerHTML = `<div style="font-weight:700;margin-bottom:6px">What should be steered? Continuous-depth model, CIFAR-100</div>
      <table class="mini"><tr><th>variant</th><th>steered</th><th class="num">top-1</th><th style="width:34%"></th></tr>${rows.map(([v, st, a]) =>
      `<tr><td>${v}</td><td>${st}</td><td class="num"><b>${a.toFixed(2)}</b></td><td><div class="mbar"><span style="width:${((a - 68) / 7 * 100).toFixed(0)}%;background:${a > 73.5 ? C.lam : a > 72 ? "#f9ab00" : "#d93025"}"></span></div></td></tr>`).join("")}</table>
      <p class="cap">Paper, Table 1 (NFE 12, R = 4).</p>`;
  };

  /* ---------- why fixed SSoG makes the ODE well posed (illustration) ---------- */
  W.lipschitz = function (root) {
    const row = document.createElement("div"); row.className = "wrow"; root.appendChild(row);
    [["Dense attention", C.dense, false], ["Fixed SSoG", C.q, true]].forEach(([title, col, stable]) => {
      const box = document.createElement("div"); box.className = "wcard"; row.appendChild(box);
      const s = svg(box, 360, 232), D = defs(s);
      const X0 = 40, Y0 = 190, Wd = 290, H = 150;
      el("line", { x1: X0, y1: Y0, x2: X0 + Wd, y2: Y0, stroke: "#999" }, s); el("line", { x1: X0, y1: Y0, x2: X0, y2: Y0 - H, stroke: "#999" }, s);
      txt(s, X0 + Wd, Y0 + 16, "t = 1", { "text-anchor": "end", "font-size": 11, fill: "#777" }); txt(s, X0, Y0 + 16, "t = 0", { "font-size": 11, fill: "#777" });
      txt(s, X0 + Wd / 2, 18, title, { "text-anchor": "middle", "font-weight": 700, fill: col });
      const f = (t, d) => 95 + 30 * Math.sin(3.2 * t) + (stable ? d * Math.exp(1.1 * t) : d * Math.exp(4.2 * t * t));
      if (stable) { let up = "", lo = ""; for (let i = 0; i <= 50; i++) { const t = i / 50, x = X0 + t * Wd; up += (i ? "L" : "M") + x + "," + (Y0 - f(t, 14)); lo = "L" + x + "," + (Y0 - f(t, -14)) + lo; }
        el("path", { d: up + lo + "Z", fill: rgba(C.q, 0.12) }, s); }
      const cp = el("clipPath", { id: D.id + "clip" }, D.d); el("rect", { x: X0, y: Y0 - H, width: Wd, height: H }, cp);
      const g = el("g", { "clip-path": `url(#${D.id}clip)` }, s);
      [[5, "#1a1a1a"], [-5, "#777"]].forEach(([d, c]) => {
        let p = ""; for (let i = 0; i <= 80; i++) { const t = i / 80; p += (i ? "L" : "M") + (X0 + t * Wd) + "," + (Y0 - f(t, d)).toFixed(1); }
        el("path", { d: p, fill: "none", stroke: c, "stroke-width": 2, "stroke-dasharray": d < 0 ? "5 3" : null }, g);
      });
      el("circle", { cx: X0 + 1, cy: Y0 - f(0, 0), r: 4, fill: col }, s);
      txt(s, X0 + 8, Y0 - f(0, 0) + 22, "two nearby starts", { "font-size": 11, fill: "#555" });
      if (!stable) txt(s, X0 + Wd, Y0 - H - 6, "↑ may leave any bounded region", { "text-anchor": "end", "font-size": 11, fill: col });
      const cap = txt(s, X0 + Wd / 2, Y0 + 34, stable ? "drift ≤ e" : "no global bound: only local guarantees", { "text-anchor": "middle", "font-size": 11.5, fill: col, "font-weight": 700 });
      if (stable) { const sup = el("tspan", { "baseline-shift": "super", "font-size": 9 }, cap); sup.textContent = "Lt"; const rest = el("tspan", {}, cap); rest.textContent = " × initial gap: unique solution on [0, 1]"; }
    });
  };

  /* ---------- results at a glance ---------- */
  W.results = function (root) {
    const row = document.createElement("div"); row.className = "wrow"; root.appendChild(row);
    const a = document.createElement("div"), b = document.createElement("div"); a.className = b.className = "wcard"; row.append(a, b);
    a.innerHTML = `<div style="font-weight:700">Speed: SSoG vs dense, throughput gain</div>`;
    const s = svg(a, 360, 196);
    const rows = [["Continuous (ODE)", 11.0, 154.5], ["Discrete ViT-B/16", -22.6, 30.1], ["Looped", 2.9, 33.1]];
    const X = (v) => 130 + (v + 30) / 190 * 215;
    el("line", { x1: X(0), y1: 22, x2: X(0), y2: 150, stroke: "#aaa", "stroke-dasharray": "3 3" }, s);
    txt(s, X(0), 170, "0%", { "text-anchor": "middle", "font-size": 11, fill: "#777" }); txt(s, X(150), 170, "+150%", { "text-anchor": "middle", "font-size": 11, fill: "#777" });
    rows.forEach(([l, v0, v1], i) => {
      const y = 42 + i * 44; txt(s, 0, y + 4, l, { "font-size": 12, "font-weight": 700 });
      el("line", { x1: X(v0), y1: y, x2: X(v1), y2: y, stroke: rgba(C.q, 0.4), "stroke-width": 4 }, s);
      el("circle", { cx: X(v0), cy: y, r: 6, fill: "#fff", stroke: C.q, "stroke-width": 2 }, s);
      el("circle", { cx: X(v1), cy: y, r: 6, fill: C.q }, s);
      txt(s, X(v0), y + 20, (v0 > 0 ? "+" : "") + v0 + "%", { "text-anchor": "middle", "font-size": 10.5, fill: "#555" });
      txt(s, X(v1), y - 11, "+" + v1 + "%", { "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: C.q });
    });
    el("circle", { cx: 150, cy: 186, r: 5, fill: "#fff", stroke: C.q, "stroke-width": 2 }, s); txt(s, 160, 190, "224 px", { "font-size": 11 });
    el("circle", { cx: 220, cy: 186, r: 5, fill: C.q }, s); txt(s, 230, 190, "1024 px", { "font-size": 11 });
    const p = document.createElement("p"); p.className = "cap"; p.textContent = "Mean over batch sizes 8–512, NVIDIA A40, FP16 (paper, §3.3)."; a.appendChild(p);
    const r = [["Continuous", 63.04, 64.02], ["Discrete", 76.47, 77.89], ["Looped", 73.72, 73.37]];
    b.innerHTML = `<div style="font-weight:700;margin-bottom:4px">ImageNet-1k top-1, D = 768</div>
      <table class="mini"><tr><th>setting</th><th class="num">dense</th><th class="num">SSoG</th><th class="num">Δ</th></tr>${r.map(([l, x, y]) => {
        const d = y - x; return `<tr><td>${l}</td><td class="num">${x.toFixed(2)}</td><td class="num"><b>${y.toFixed(2)}</b></td><td class="num" style="color:${d >= 0 ? C.lam : "#d93025"};font-weight:700">${d >= 0 ? "+" : ""}${d.toFixed(2)}</td></tr>`; }).join("")}</table>
      <p class="cap">Paper, Table 2. On CIFAR-100 at 224 px: +2.2 to +4.1 points (discrete, continuous) with 8.8–16.6% fewer parameters, and +5.4 to +8.1 in the looped setting.</p>`;
  };
})();
