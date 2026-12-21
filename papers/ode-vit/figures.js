/* ==========================================================================
   ODE-ViT paper page — interactive figures.
   Each function below draws one figure into a  { type: "widget", name: "..." }
   block of content.js.
   - euler and newton are toy illustrations (2-D / 1-D), not the trained model.
   - ablation, steps and results use the numbers of the TPAMI manuscript
     (Table I, Fig. 4 and Tables II-III). Fig. 4 curves were read off the
     vector plot in the PDF.
   ========================================================================== */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const C = { q: "#1a73e8", mu: "#e8710a", sig: "#9334e6", lam: "#188038", dense: "#5f6368", red: "#c5221f", grid: "#d7d7d4", ink: "#3c4043" };
  let uid = 0;

  /* ---------- helpers ---------- */
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(p, x, y, s, attrs) { const t = el("text", Object.assign({ x, y, "font-size": 13, fill: C.ink }, attrs), p); t.textContent = s; return t; }
  function svg(parent, w, h, wide) { return el("svg", { viewBox: `0 0 ${w} ${h}`, class: wide ? "wide" : null }, parent); }
  function clear(s) { while (s.firstChild) s.removeChild(s.firstChild); }
  function defs(s) {
    const d = el("defs", {}, s), id = "o" + (++uid);
    for (const [k, col] of Object.entries({ q: C.q, mu: C.mu, d: C.dense, ink: C.ink, g: "#9aa0a6" })) {
      const m = el("marker", { id: `${id}${k}`, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" }, d);
      el("path", { d: "M0,0 L10,5 L0,10 z", fill: col }, m);
    }
    return { d, id };
  }
  function arrow(p, D, x1, y1, x2, y2, col, key, w) { return el("line", { x1, y1, x2, y2, stroke: col, "stroke-width": w || 2, "marker-end": `url(#${D.id}${key})` }, p); }
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function seg(parent, labels, onPick, start) {
    const wrap = document.createElement("span"); wrap.className = "seg";
    labels.forEach((l, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = l; if (i === (start || 0)) b.className = "on";
      b.onclick = () => { wrap.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); onPick(i); }; wrap.appendChild(b); });
    parent.appendChild(wrap); return wrap;
  }
  function bar(parent, title) { const d = document.createElement("div"); d.className = "wbar"; d.innerHTML = `<span>${title}</span>`; parent.appendChild(d); return d; }
  function slider(parent, label, cls, min, max, step, val, onInput) {
    const d = document.createElement("div"); d.className = "ctl";
    d.innerHTML = `<label class="${cls || ""}">${label}</label><input type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output></output>`;
    parent.appendChild(d);
    const inp = d.querySelector("input"), out = d.querySelector("output");
    inp.oninput = () => onInput(+inp.value, out); onInput(+inp.value, out);
    return inp;
  }
  function note(parent) { const d = document.createElement("div"); d.className = "cap"; if (parent) parent.appendChild(d); return d; }
  const pathOf = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");

  const W = (window.PAPER_WIDGETS = window.PAPER_WIDGETS || {});

  /* ---------- Step 1: Euler steps of one field vs a looped block ---------- */
  W.euler = function (root) {
    // Toy field: a slow rotation about c plus a drift; x(0) → x(T) ends inside "class 2".
    const c = [250, 330], w = 0.9, T = 1, x0 = [70, 190];
    const f = (p) => [-(p[1] - c[1]) * w, (p[0] - c[0]) * w]; // rotation about c
    const rk = (p, h) => { const a = f(p), b = f([p[0] + h / 2 * a[0], p[1] + h / 2 * a[1]]), d = f([p[0] + h / 2 * b[0], p[1] + h / 2 * b[1]]), e = f([p[0] + h * d[0], p[1] + h * d[1]]);
      return [p[0] + h / 6 * (a[0] + 2 * b[0] + 2 * d[0] + e[0]), p[1] + h / 6 * (a[1] + 2 * b[1] + 2 * d[1] + e[1])]; };
    const exact = (t1) => { const pts = [x0.slice()]; let p = x0.slice(); const n = 200; for (let i = 0; i < n; i++) { p = rk(p, t1 / n); pts.push(p); } return pts; };
    const ex = exact(T), xT = ex[ex.length - 1];
    let mode = 0, N = 12;
    const ctl = bar(root, "Model");
    seg(ctl, ["ODE-ViT: x + Δt·ψ(x)", "looped block: F(x)"], (i) => { mode = i; draw(); });
    const s = svg(root, 560, 330), D = defs(s);
    const steps = [2, 3, 4, 6, 8, 12, 16, 24, 48], cap = note();
    slider(root, "steps N", "c-q", 0, steps.length - 1, 1, 5, (v, out) => { N = steps[v]; out.textContent = N; draw(); });
    root.appendChild(cap);
    function draw() {
      clear(s); const D2 = defs(s);
      const cp = el("clipPath", { id: D2.id + "clip" }, D2.d); el("rect", { x: 0, y: 0, width: 560, height: 330, rx: 10 }, cp);
      const g = el("g", { "clip-path": `url(#${D2.id}clip)` }, s);
      el("rect", { x: 0, y: 0, width: 560, height: 330, rx: 10, fill: "#f3efe7" }, g);
      for (let y = 25; y < 330; y += 38) for (let x = 25; x < 560; x += 38) { const v = f([x, y]), m = Math.hypot(v[0], v[1]) || 1, L = 11;
        arrow(g, D2, x - v[0] / m * L / 2, y - v[1] / m * L / 2, x + v[0] / m * L / 2, y + v[1] / m * L / 2, "#9aa0a6", "g", 1.1); }
      // class regions
      el("ellipse", { cx: xT[0], cy: xT[1], rx: 52, ry: 36, fill: rgba(C.lam, 0.14), stroke: C.lam, "stroke-dasharray": "5 4", "stroke-width": 1.6 }, g);
      txt(g, xT[0], xT[1] - 42, "class 2", { "text-anchor": "middle", fill: C.lam, "font-weight": 700, "font-size": 12 });
      el("ellipse", { cx: 470, cy: 250, rx: 50, ry: 34, fill: rgba(C.red, 0.1), stroke: C.red, "stroke-dasharray": "5 4", "stroke-width": 1.6 }, g);
      txt(g, 470, 210, "class 5", { "text-anchor": "middle", fill: C.red, "font-weight": 700, "font-size": 12 });
      // exact flow
      el("path", { d: pathOf(ex), fill: "none", stroke: rgba(C.q, 0.35), "stroke-width": 7, "stroke-linecap": "round" }, g);
      // discrete iterates: ODE-ViT uses Δt = T/N; the looped block always moves by the step it was trained with (T/12)
      const h = mode === 0 ? T / N : T / 12;
      let p = x0.slice(); const it = [p];
      for (let i = 0; i < N; i++) { const v = f(p); p = [p[0] + h * v[0], p[1] + h * v[1]]; it.push(p); }
      const col = mode === 0 ? C.q : C.mu;
      el("path", { d: pathOf(it), fill: "none", stroke: col, "stroke-width": 1.8 }, g);
      it.forEach((q, i) => el("circle", { cx: q[0], cy: q[1], r: i === it.length - 1 ? 6 : 3, fill: i === it.length - 1 ? col : "#fff", stroke: col, "stroke-width": 1.8 }, g));
      el("rect", { x: x0[0] - 7, y: x0[1] - 7, width: 14, height: 14, fill: "#174ea6" }, g);
      txt(g, x0[0], x0[1] + 24, "[CLS] x(0)", { "font-size": 12, "text-anchor": "middle", "font-weight": 700 });
      txt(g, xT[0] + 10, xT[1] + 22, "exact x(T)", { "font-size": 12, fill: C.q });
      const end = it[it.length - 1], err = Math.hypot(end[0] - xT[0], end[1] - xT[1]);
      const inside = ((end[0] - xT[0]) / 52) ** 2 + ((end[1] - xT[1]) / 36) ** 2 <= 1;
      const verdict = inside ? `<b style="color:${C.lam}">lands in class 2</b>` : `<b style="color:${C.red}">misses class 2</b>`;
      cap.innerHTML = mode === 0
        ? `Toy 2-D field. ODE-ViT with N = ${N}: each step moves by Δt = T/${N}, so every N integrates the same time T. End-point error ${err.toFixed(1)} px, ${verdict}. Doubling N roughly halves the error: the Euler maps converge to one flow (Corollary 1).`
        : `Toy 2-D field. Looped block applied ${N} times: it has no step size, so each application moves as far as during training (12 loops). ${N} loops cover ${(N / 12).toFixed(2).replace(/\.?0+$/, "")}× the trained time. End-point error ${err.toFixed(1)} px, ${verdict}.`;
    }
    draw();
  };

  /* ---------- Step 2: which pieces matter (Table I) ---------- */
  W.ablation = function (root) {
    const REF = 72.3;
    const groups = [
      ["Stabilizers", [["LayerNorm instead of CenterNorm", 69.9, 1], ["JaSMin loss off", 70.1, 1], ["GELU instead of ELU", 71.2, 1], ["Norm gain and bias removed", 71.9, 0], ["QK-norm added", 72.2, 0], ["Truncated-normal init", 72.3, 0], ["Strang splitting", 72.7, 0]]],
      ["Horizon & gain", [["Learned T, start at 1", 69.8, 0], ["Learned T, start at 8", 71.1, 0], ["T = 1, fixed gain 4", 69.2, 0], ["T = 1, fixed gain 8", 69.6, 0], ["T = 1, fixed gain 16", 70.5, 0], ["T = 1, learnable gain", 71.7, 0]]],
      ["Steps & time", [["Fixed 6 steps", 70.9, 0], ["Fixed 8 steps", 71.6, 0], ["Fixed 12 steps", 72.3, 0], ["Fixed 16 steps", 72.2, 0], ["No time conditioning", 72.0, 0], ["TimeFiLM", 71.0, 0]]],
    ];
    const ctl = bar(root, "Change");
    const s = svg(root, 560, 250);
    seg(ctl, groups.map((g) => g[0]), (i) => draw(i));
    const cap = note(root);
    cap.innerHTML = `CIFAR-100 top-1, one change at a time from the final model (<b>${REF}%</b>). <b>Bold</b>: stabilizers taken from the Lipschitz-transformer literature. Paper, Table I.`;
    function draw(gi) {
      clear(s); const rows = groups[gi][1], x0 = 222, zero = 440, k = 62, rh = 30;
      el("line", { x1: zero, y1: 14, x2: zero, y2: 22 + rows.length * rh, stroke: C.ink, "stroke-width": 1.2 }, s);
      txt(s, zero, 12, `final model (${REF}%)`, { "text-anchor": "middle", "font-size": 11, fill: "#666" });
      txt(s, 556, 12, "top-1", { "text-anchor": "end", "font-size": 11, fill: "#666" });
      for (let t = -3; t <= 1; t++) { const x = zero + t * k; el("line", { x1: x, y1: 18, x2: x, y2: 22 + rows.length * rh, stroke: "#e6e6e3" }, s);
        txt(s, x, 36 + rows.length * rh, (t > 0 ? "+" : "") + t, { "text-anchor": "middle", "font-size": 11, fill: "#888" }); }
      rows.forEach(([name, acc, lit], i) => {
        const y = 24 + i * rh, d = +(acc - REF).toFixed(1), col = d > 0 ? C.lam : d < 0 ? C.red : "#9aa0a6";
        txt(s, x0 - 10, y + 15, name, { "text-anchor": "end", "font-weight": lit ? 700 : 400, "font-size": 12 });
        el("rect", { x: Math.min(zero, zero + d * k), y: y + 3, width: Math.max(2, Math.abs(d) * k), height: 18, rx: 4, fill: rgba(col, 0.85) }, s);
        txt(s, d < 0 ? zero + d * k - 6 : zero + Math.max(2, d * k) + 6, y + 16, `${d > 0 ? "+" : ""}${d.toFixed(1)}`, { "text-anchor": d < 0 ? "end" : "start", "font-size": 12, fill: col, "font-weight": 700 });
        txt(s, 556, y + 16, acc.toFixed(1), { "text-anchor": "end", "font-size": 12, fill: "#666" });
      });
      s.setAttribute("viewBox", `0 0 560 ${44 + rows.length * rh}`);
    }
    draw(0);
  };

  /* ---------- Step 3: accuracy vs test-time steps (Fig. 4) ---------- */
  W.steps = function (root) {
    const E = { x: [2, 3, 4, 6, 8, 10, 12, 16, 24, 32, 48, 64], s: {
      random: [12.4, 33.3, 66.1, 71.6, 72.5, 72.7, 72.4, 72.3, 72.0, 71.7, 71.6, 71.3],
      f6: [3.0, 8.4, 45.4, 71.0, 63.8, 61.6, 60.9, 56.6, 54.3, 52.9, 51.6, 51.1],
      f8: [2.1, 3.2, 9.0, 65.8, 71.9, 68.6, 67.0, 66.5, 63.7, 62.6, 61.4, 60.9],
      f12: [1.8, 3.7, 5.3, 29.8, 65.5, 70.5, 72.3, 71.2, 70.0, 69.0, 68.1, 67.7],
      f16: [1.2, 2.3, 4.4, 27.9, 55.5, 69.1, 70.9, 72.5, 71.7, 71.1, 70.5, 70.2] } };
    const R = { x: [1, 2, 3, 6, 12, 24], s: {
      random: [1.1, 1.8, 44.6, 71.0, 71.1, 71.1], f6: [1.3, 1.3, 25.5, 49.5, 49.0, 49.2], f8: [1.2, 1.3, 6.5, 59.4, 59.2, 59.2],
      f12: [1.3, 1.2, 2.8, 65.0, 66.0, 66.2], f16: [1.3, 1.3, 3.1, 67.6, 69.2, 69.1] } };
    const SER = [["random", "random 4–16", C.q, null], ["f6", "fixed 6", C.mu, 6], ["f8", "fixed 8", C.lam, 8], ["f12", "fixed 12", C.red, 12], ["f16", "fixed 16", C.sig, 16]];
    let data = E, solver = 0, pick = 6;
    const ctl = bar(root, "Solver at test time");
    seg(ctl, ["Euler", "RK4 (4 evaluations / step)"], (i) => { solver = i; data = i ? R : E; pick = i ? 4 : 6; build(); });
    const s = svg(root, 560, 300);
    const cap = note(root);
    cap.innerHTML = "CIFAR-100. Solid blue: one model trained with a random number of Euler steps (4 to 16) per batch. Dashed: models trained on one fixed grid; the ring marks the grid each was trained on. Click the plot to read the values at a step count. Values read off Fig. 4 of the paper.";
    const X0 = 46, X1 = 384, Y0 = 20, Y1 = 260;
    const yv = (a) => Y1 - (a / 80) * (Y1 - Y0);
    let xv;
    function build() {
      const xs = data.x, l0 = Math.log2(xs[0]), l1 = Math.log2(xs[xs.length - 1]);
      xv = (n) => X0 + (Math.log2(n) - l0) / (l1 - l0) * (X1 - X0);
      draw();
    }
    function draw() {
      clear(s); const xs = data.x;
      for (let a = 0; a <= 80; a += 20) { el("line", { x1: X0, y1: yv(a), x2: X1, y2: yv(a), stroke: "#e6e6e3" }, s); txt(s, X0 - 8, yv(a) + 4, a, { "text-anchor": "end", "font-size": 11, fill: "#888" }); }
      txt(s, 12, (Y0 + Y1) / 2, "top-1 (%)", { "font-size": 11, fill: "#888", transform: `rotate(-90 12 ${(Y0 + Y1) / 2})`, "text-anchor": "middle" });
      xs.forEach((n) => txt(s, xv(n), Y1 + 16, n, { "text-anchor": "middle", "font-size": 11, fill: "#888" }));
      txt(s, (X0 + X1) / 2, Y1 + 34, solver ? "RK4 steps at test time" : "Euler steps at test time", { "text-anchor": "middle", "font-size": 12, fill: "#666" });
      const px = xs[pick];
      el("line", { x1: xv(px), y1: Y0 - 6, x2: xv(px), y2: Y1, stroke: C.ink, "stroke-dasharray": "3 3", opacity: 0.5 }, s);
      SER.forEach(([k, , col, tr]) => {
        const v = data.s[k];
        el("path", { d: pathOf(xs.map((n, i) => [xv(n), yv(v[i])])), fill: "none", stroke: col, "stroke-width": k === "random" ? 3 : 1.8, "stroke-dasharray": k === "random" ? null : "6 3" }, s);
        xs.forEach((n, i) => el("circle", { cx: xv(n), cy: yv(v[i]), r: 2.6, fill: col }, s));
        if (tr && !solver) { const i = xs.indexOf(tr); el("circle", { cx: xv(tr), cy: yv(v[i]), r: 7, fill: "none", stroke: col, "stroke-width": 1.6 }, s); }
      });
      // values at the picked step count
      const rows = SER.map(([k, name, col]) => [name, col, data.s[k][pick]]).sort((a, b) => b[2] - a[2]);
      const lx = 402; txt(s, lx, 34, `${px} ${solver ? "RK4" : "Euler"} step${px > 1 ? "s" : ""}`, { "font-weight": 700 });
      rows.forEach(([name, col, v], i) => { const y = 60 + i * 26;
        el("line", { x1: lx, y1: y - 4, x2: lx + 18, y2: y - 4, stroke: col, "stroke-width": name.startsWith("random") ? 3 : 2, "stroke-dasharray": name.startsWith("random") ? null : "5 3" }, s);
        txt(s, lx + 24, y, name, { "font-size": 12 }); txt(s, 556, y, v.toFixed(1), { "text-anchor": "end", "font-size": 12, "font-weight": 700, fill: col }); });
      el("rect", { x: X0, y: Y0 - 10, width: X1 - X0, height: Y1 - Y0 + 10, fill: "transparent", style: "cursor:pointer" }, s)
        .addEventListener("click", (e) => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width;
          let best = 0; data.x.forEach((n, i) => { if (Math.abs(xv(n) - x) < Math.abs(xv(data.x[best]) - x)) best = i; }); pick = best; draw(); });
    }
    build();
  };

  /* ---------- Step 4: one inverse step with Newton's method (toy 1-D) ---------- */
  W.newton = function (root) {
    // S(x) = x + Δt·ψ(x) with ψ(x) = -a·tanh(2x): an attractor at 0 whose pull grows with a.
    // S'(0) = 1 - 2a, so the step folds (is no longer one-to-one) once Δt·‖J‖ = 2a ≥ 1.
    const xt = 0.6; let a = 0.3;
    const s = svg(root, 560, 300), cap = note();
    const X0 = 40, X1 = 540, Y0 = 20, Y1 = 280, xr = [-2, 2], yr = [-1.6, 1.6];
    const px = (x) => X0 + (x - xr[0]) / (xr[1] - xr[0]) * (X1 - X0), py = (y) => Y1 - (y - yr[0]) / (yr[1] - yr[0]) * (Y1 - Y0);
    function draw() {
      clear(s); const D2 = defs(s);
      const S = (x) => x - a * Math.tanh(2 * x), dS = (x) => 1 - 2 * a / Math.cosh(2 * x) ** 2, y = S(xt);
      el("rect", { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: "#fafaf9", stroke: C.grid, rx: 6 }, s);
      el("line", { x1: px(0), y1: Y0, x2: px(0), y2: Y1, stroke: "#e2e2df" }, s);
      el("line", { x1: X0, y1: py(0), x2: X1, y2: py(0), stroke: "#e2e2df" }, s);
      const fold = 2 * a >= 1;
      const pts = []; for (let x = xr[0]; x <= xr[1] + 1e-9; x += 0.02) pts.push([px(x), py(S(x))]);
      el("path", { d: pathOf(pts), fill: "none", stroke: fold ? C.red : C.q, "stroke-width": 2.6 }, s);
      txt(s, X1 - 8, py(S(1.9)) - 8, "S(x) = x + Δt ψ(x)", { "text-anchor": "end", fill: fold ? C.red : C.q, "font-weight": 700, "font-size": 12 });
      el("line", { x1: X0, y1: py(y), x2: X1, y2: py(y), stroke: C.ink, "stroke-dasharray": "5 4" }, s);
      txt(s, X0 + 6, py(y) + 16, "known output xₖ₊₁", { "font-size": 12, stroke: "#fafaf9", "stroke-width": 4, "paint-order": "stroke" });
      // all preimages of y
      const roots = []; for (let x = xr[0]; x < xr[1]; x += 0.001) if ((S(x) - y) * (S(x + 0.001) - y) <= 0) roots.push(x);
      roots.forEach((r) => el("circle", { cx: px(r), cy: py(y), r: 6, fill: "none", stroke: fold ? C.red : C.lam, "stroke-width": 2 }, s));
      el("circle", { cx: px(xt), cy: py(y), r: 4, fill: C.lam }, s);
      txt(s, px(xt), py(y) + 22, "true xₖ", { "text-anchor": "middle", fill: C.lam, "font-weight": 700, "font-size": 12, stroke: "#fafaf9", "stroke-width": 4, "paint-order": "stroke" });
      // Newton from the backward-Euler predictor
      let x = y + a * Math.tanh(2 * y); const its = [x];
      for (let m = 0; m < 8; m++) { const d = dS(x); if (Math.abs(d) < 1e-6 || Math.abs(S(x) - y) < 1e-9) break; x = x - (S(x) - y) / d; its.push(x); }
      for (let m = 0; m < its.length - 1; m++) {
        const xa = its[m], xb = its[m + 1]; if (Math.abs(xa) > 2.2 || Math.abs(xb) > 2.2) break;
        el("line", { x1: px(xa), y1: py(y), x2: px(xa), y2: py(S(xa)), stroke: C.mu, "stroke-width": 1, "stroke-dasharray": "2 2" }, s);
        arrow(s, D2, px(xa), py(S(xa)), px(xb), py(y), C.mu, "mu", 1.6);
      }
      el("circle", { cx: px(its[0]), cy: py(y), r: 4, fill: "#fff", stroke: C.mu, "stroke-width": 2 }, s);
      const fin = its[its.length - 1], ok = Math.abs(fin - xt) < 1e-3;
      cap.innerHTML = fold
        ? `Δt·‖J‖ ≥ 1: the step <b style="color:${C.red}">folds</b>. ${roots.length} different inputs give the same output (red rings), so the step cannot be undone; Newton (orange) ends at x = ${fin.toFixed(2)} instead of ${xt}.`
        : `Δt·‖J‖ < 1: S is monotone, the output has <b style="color:${C.lam}">one</b> preimage and Newton (orange, from the backward-Euler guess) reaches the true x<sub>k</sub> in ${its.length - 1} steps.`;
    }
    slider(root, "pull Δt·‖J‖", "c-mu", 0.3, 2.4, 0.05, 0.6, (v, out) => { a = v / 2; out.textContent = v.toFixed(2); draw(); });
    root.appendChild(cap);
  };

  /* ---------- Results (Tables II and III) ---------- */
  W.results = function (root) {
    const M = [["ODE-ViT", C.q], ["ViT-Base", C.dense], ["Looped ViT", C.mu], ["ViT-Tiny", C.sig]];
    const T = {
      "From scratch": [["ImageNet-1k", [72.24, .56], [76.50, .63], [73.72, .46], [71.96, .59]], ["Oxford Pets", [25.24, 3.50], [26.38, 2.41], [25.78, 1.10], [25.18, 1.87]],
        ["Flowers-102", [44.54, 1.27], [42.69, 1.94], [42.67, 1.43], [40.25, 1.84]], ["RVL-CDIP", [89.33, .61], [90.26, .57], [89.81, .56], [89.50, .50]],
        ["CIFAR-100", [74.24, .93], [75.05, 1.23], [72.30, 1.17], [70.61, 1.68]], ["Food-101", [74.78, .92], [72.89, 1.06], [68.58, 1.32], [72.50, 1.03]]],
      "Fine-tuning": [["CIFAR-100", [87.49, .74], [88.19, .95], [81.23, 1.14], [82.45, 1.41]], ["Oxford Pets", [90.41, .98], [83.37, 1.64], [86.78, 1.58], [85.88, 1.30]],
        ["Flowers-102", [86.29, .90], [67.39, 2.19], [64.21, 1.00], [38.12, 2.01]], ["Food-101", [86.52, .79], [89.03, .57], [80.97, .65], [82.83, .59]],
        ["RVL-CDIP", [90.21, .57], [90.94, .32], [85.87, .69], [90.76, .41]]],
      "Linear probe": [["CIFAR-100", [76.04, 1.27], [73.30, 1.36], [76.24, 1.25], [69.58, 1.61]], ["Oxford Pets", [89.75, 1.88], [85.53, 1.60], [88.99, 1.55], [87.87, 1.56]],
        ["Flowers-102", [82.84, 1.02], [75.00, 1.59], [78.79, 1.17], [66.71, 2.75]], ["Food-101", [70.25, .98], [64.34, .72], [69.90, .78], [61.66, 1.06]],
        ["RVL-CDIP", [70.21, .74], [71.72, .90], [66.08, .77], [61.85, .67]]],
    };
    const NOTE = {
      "From scratch": "Trained from scratch at D = 768. ViT-Base has 12 independent blocks (about 8× the parameters); looped ViT and ViT-Tiny have a similar parameter count to ODE-ViT. Paper, Table II.",
      "Fine-tuning": "Pre-trained on ImageNet-1k, then fine-tuned for 100 epochs. Paper, Table III.",
      "Linear probe": "Pre-trained on ImageNet-1k, frozen backbone, linear classifier trained for 50 epochs. Paper, Table III.",
    };
    const ctl = bar(root, "Setting");
    const keys = Object.keys(T);
    seg(ctl, keys, (i) => draw(keys[i]));
    const leg = document.createElement("div"); leg.className = "cap"; leg.style.marginTop = "4px";
    leg.innerHTML = M.map(([n, c]) => `<span style="white-space:nowrap;margin-right:14px"><b style="color:${c}">●</b> ${n}</span>`).join("");
    root.appendChild(leg);
    const s = svg(root, 560, 300);
    const cap = note(root);
    function draw(k) {
      clear(s); const rows = T[k], rh = 44, X0 = 104, X1 = 430;
      rows.forEach(([name, ...vals], i) => {
        const y = 14 + i * rh, lo = Math.min(...vals.map((v) => v[0] - v[1])), hi = Math.max(...vals.map((v) => v[0] + v[1]));
        const pad = Math.max(1, (hi - lo) * 0.12), a = lo - pad, b = hi + pad, xv = (v) => X0 + (v - a) / (b - a) * (X1 - X0);
        const best = vals.reduce((m, v, j) => (v[0] > vals[m][0] ? j : m), 0), bl = vals[best][0] - vals[best][1];
        el("rect", { x: X0 - 6, y: y - 2, width: X1 - X0 + 12, height: rh - 8, rx: 6, fill: i % 2 ? "#fff" : "#f7f7f6" }, s);
        txt(s, X0 - 12, y + 22, name, { "text-anchor": "end", "font-weight": 700, "font-size": 12 });
        vals.forEach(([m, sd], j) => { const yy = y + 7 + j * 7, col = M[j][1], top = m + sd >= bl;
          el("line", { x1: xv(m - sd), y1: yy, x2: xv(m + sd), y2: yy, stroke: col, "stroke-width": 2, opacity: top ? 1 : 0.45 }, s);
          el("circle", { cx: xv(m), cy: yy, r: 3.6, fill: col, opacity: top ? 1 : 0.45 }, s); });
        const o = vals[0], tied = o[0] + o[1] >= bl;
        txt(s, 556, y + 16, `${o[0].toFixed(1)} ± ${o[1].toFixed(1)}`, { "text-anchor": "end", "font-weight": 700, fill: C.q, "font-size": 12 });
        txt(s, 556, y + 31, best === 0 ? "best" : tied ? "tied with best" : `best: ${M[best][0]}`, { "text-anchor": "end", "font-size": 11, fill: best === 0 || tied ? C.lam : "#888" });
      });
      s.setAttribute("viewBox", `0 0 560 ${8 + rows.length * rh}`);
      cap.innerHTML = `Top-1 (%), mean ± std over 10 disjoint folds of the test split. Each row has its own scale, zoomed on its models; faded: outside the interval of the best model. ${NOTE[k]}`;
    }
    draw(keys[0]);
  };

  /* ---------- Inversion: an image as the initial condition (illustration) ----------
     The photo is x(0). Moving forward, it follows a toy vector field to the "otter"
     region; its pixels are swirled, re-coloured per patch and mixed with a fixed noise
     field, all smoothly in t. Every step is invertible, so dragging back to t = 0
     recovers the photo exactly. A visual stand-in for the hidden state, not the model. */
  W.otterflow = function (root) {
    const VW = 560, VH = 340, c = [330, 360], r0 = [-240, -110], A = 1.5, N = 24, n = 128, P = 16;
    const CLS = [["otter", 423, 113, C.lam], ["beaver", 110, 95, C.mu], ["seal", 470, 262, C.sig], ["cat", 245, 292, C.red]];
    const pos = (s) => { const a = A * s; return [c[0] + r0[0] * Math.cos(a) - r0[1] * Math.sin(a), c[1] + r0[0] * Math.sin(a) + r0[1] * Math.cos(a)]; };
    let s = 0, prev = 0, playing = false, raf = 0, src = null;

    const ctl = bar(root, "Flow of the hidden state");
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "seg"; btn.style.cssText = "border:0;cursor:pointer;padding:6px 14px;font:inherit;font-weight:700;color:" + C.q;
    ctl.appendChild(btn);

    // manifold + the image travelling on it
    const stage = document.createElement("div"); stage.style.position = "relative"; root.appendChild(stage);
    const sv = svg(stage, VW, VH), D = defs(sv);
    el("path", { d: "M28,58 L536,18 L548,300 L14,332 Z", fill: "#f3efe7", stroke: "#9aa0a6", "stroke-width": 1.2 }, sv);
    for (let y = 40; y < 330; y += 36) for (let x = 40; x < 540; x += 40) {
      if (y < 58 - (x - 28) * 40 / 508 + 8 || y > 332 - (x - 14) * 32 / 534 - 8) continue;
      const v = [-(y - c[1]), x - c[0]], m = Math.hypot(v[0], v[1]) || 1;
      arrow(sv, D, x - v[0] / m * 6, y - v[1] / m * 6, x + v[0] / m * 6, y + v[1] / m * 6, "#9aa0a6", "g", 1.1);
    }
    CLS.forEach(([name, x, y, col]) => {
      el("ellipse", { cx: x, cy: y, rx: 58, ry: 36, fill: rgba(col, 0.12), stroke: col, "stroke-dasharray": "5 4", "stroke-width": 1.6 }, sv);
      txt(sv, x, y - 42, name, { "text-anchor": "middle", fill: col, "font-weight": 700, "font-size": 12 });
    });
    const full = []; for (let i = 0; i <= 120; i++) full.push(pos(i / 120));
    el("path", { d: pathOf(full), fill: "none", stroke: rgba(C.q, 0.25), "stroke-width": 6, "stroke-linecap": "round" }, sv);
    const trail = el("path", { fill: "none", stroke: C.q, "stroke-width": 3, "stroke-linecap": "round" }, sv);
    for (let k = 0; k <= N; k++) { const p = pos(k / N); el("circle", { cx: p[0], cy: p[1], r: 2.2, fill: "#fff", stroke: C.q, "stroke-width": 1.2 }, sv); }
    const p0 = pos(0), pT = pos(1);
    txt(sv, p0[0], p0[1] + 52, "x(0): the image", { "text-anchor": "middle", "font-size": 12, "font-weight": 700 });
    txt(sv, pT[0] + 66, pT[1] + 52, "x(T)", { "text-anchor": "middle", "font-size": 12, "font-weight": 700 });
    const thumb = document.createElement("canvas"); thumb.width = thumb.height = n;
    thumb.style.cssText = "position:absolute;width:12%;transform:translate(-50%,-50%);border:2px solid " + C.q + ";border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,.25);background:#ddd";
    stage.appendChild(thumb);

    // big view of the state, classifier read-out, slider
    const row = document.createElement("div"); row.style.cssText = "display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:8px";
    const big = document.createElement("canvas"); big.width = big.height = n; big.style.cssText = "width:150px;height:150px;border-radius:6px;border:1px solid " + C.grid;
    const info = document.createElement("div"); info.style.cssText = "flex:1 1 220px;min-width:200px";
    row.appendChild(big); row.appendChild(info); root.appendChild(row);
    const sl = slider(root, "time t", "c-q", 0, 1000, 1, 0, (v, out) => { s = v / 1000; out.textContent = (s).toFixed(2) + " T"; render(); });
    sl.addEventListener("pointerdown", stop);
    const cap = note(root);
    cap.innerHTML = "An illustration, not the trained model: the photo plays the role of x(0), and its pixels are swirled, re-coloured per patch and mixed with a fixed noise field as it moves along a toy field. Every step is invertible, so dragging back to t = 0 returns the exact photo, which is what ODE-ViT achieves on real images (Fig. 7 below). Photo: Mike Pennington, <a href=\"https://commons.wikimedia.org/wiki/File:Otter_(Lutra_lutra),_Westing_-_geograph.org.uk_-_3747431.jpg\">CC BY-SA 2.0</a>, cropped and transformed.";

    // fixed noise field and per-patch colour angles (seeded, so the map is the same every time)
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const noise = new Float32Array(n * n * 3); for (let i = 0; i < noise.length; i++) noise[i] = (rnd() + rnd() + rnd() - 1.5) * 1.6;
    const ang = new Float32Array((n / P) ** 2); for (let i = 0; i < ang.length; i++) ang[i] = (rnd() - 0.5) * 2 * Math.PI;
    const g = big.getContext("2d"), img = g.createImageData(n, n);

    function stateImage() {
      const out = img.data, sw = 3.2 * s, mix = 0.6 * Math.pow(s, 1.15), h = n / 2;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dx = x - h + 0.5, dy = y - h + 0.5, r = Math.hypot(dx, dy) / (h * 1.42), th = Math.atan2(dy, dx) - sw * (1 - r) * (1 - r);
        const sx = Math.min(n - 1, Math.max(0, Math.round(h - 0.5 + Math.cos(th) * r * h * 1.42))), sy = Math.min(n - 1, Math.max(0, Math.round(h - 0.5 + Math.sin(th) * r * h * 1.42)));
        const si = (sy * n + sx) * 4; let R = src[si], G = src[si + 1], B = src[si + 2];
        // rotate the colour around the grey axis, by a per-patch angle that grows with t
        const a = ang[((y / P) | 0) * (n / P) + ((x / P) | 0)] * s, ca = Math.cos(a), sa = Math.sin(a), k = (1 - ca) / 3, q = Math.sqrt(1 / 3) * sa;
        const R2 = R * (ca + k) + G * (k - q) + B * (k + q), G2 = R * (k + q) + G * (ca + k) + B * (k - q), B2 = R * (k - q) + G * (k + q) + B * (ca + k);
        const o = (y * n + x) * 4, z = (y * n + x) * 3;
        out[o] = (1 - mix) * R2 + mix * (128 + 70 * noise[z]); out[o + 1] = (1 - mix) * G2 + mix * (128 + 70 * noise[z + 1]); out[o + 2] = (1 - mix) * B2 + mix * (128 + 70 * noise[z + 2]); out[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
    function render() {
      const p = pos(s), back = s < prev - 1e-9; prev = s;
      const tr = []; for (let i = 0; i <= 120 * s; i++) tr.push(pos(i / 120)); tr.push(p); trail.setAttribute("d", pathOf(tr));
      thumb.style.left = (p[0] / VW * 100) + "%"; thumb.style.top = (p[1] / VH * 100) + "%";
      if (src) { stateImage(); thumb.getContext("2d").drawImage(big, 0, 0); }
      // linear classifier on [CLS]: softmax of (negative) squared distance to each class centre
      const l = CLS.map(([, x, y]) => -((p[0] - x) ** 2 + (p[1] - y) ** 2) / (2 * 85 * 85)), m = Math.max(...l), e = l.map((v) => Math.exp(v - m)), Z = e.reduce((a, b) => a + b, 0);
      const k = Math.round(s * N);
      info.innerHTML = `<div style="font-weight:700;margin-bottom:4px">${s === 0 ? "t = 0: the input image" : s === 1 ? "t = T: hidden state read by the classifier" : back ? `Running backwards: Newton inverts step ${k + 1} → ${k}` : `Forward Euler step ${k} of ${N}`}</div>` +
        CLS.map(([name, , , col], i) => `<div style="display:flex;align-items:center;gap:8px;margin:3px 0;font-size:13px"><span style="width:52px">${name}</span>
          <div class="mbar" style="flex:1;height:10px;border-radius:5px"><span style="width:${(100 * e[i] / Z).toFixed(1)}%;background:${col};border-radius:5px"></span></div>
          <b style="width:40px;text-align:right;color:${col}">${Math.round(100 * e[i] / Z)}%</b></div>`).join("") +
        `<div class="cap" style="margin-top:4px">${s === 0 ? "Recovered exactly: every step can be undone." : "Classifier on [CLS] at this point of the trajectory."}</div>`;
      btn.textContent = playing ? "❚❚ pause" : s >= 1 ? "◀ invert back to the image" : "▶ play forward";
    }
    // play: forward to T, pause, back to 0, pause, repeat (like a looping GIF)
    let dir = 1, hold = 0, last = 0;
    function tick(now) {
      const dt = Math.min(50, now - (last || now)); last = now;
      if (hold > 0) hold -= dt; else { s = Math.min(1, Math.max(0, s + dir * dt / 3200)); if (s === 1 || s === 0) { dir = -dir; hold = 900; } }
      sl.value = Math.round(s * 1000); sl.oninput();
      if (playing) raf = requestAnimationFrame(tick);
    }
    function start() { if (playing) return; playing = true; last = 0; dir = s >= 1 ? -1 : 1; raf = requestAnimationFrame(tick); render(); }
    function stop() { playing = false; cancelAnimationFrame(raf); render(); }
    btn.onclick = () => (playing ? stop() : start());

    const im = new Image();
    im.onload = () => { const t = document.createElement("canvas"); t.width = t.height = n; const tg = t.getContext("2d"); tg.drawImage(im, 0, 0, n, n);
      src = tg.getImageData(0, 0, n, n).data; render();
      if ("IntersectionObserver" in window) { let auto = true; new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && auto) { auto = false; start(); } }), { threshold: 0.5 }).observe(stage); } };
    im.src = "img/otter.jpg";
    render();
  };
})();
