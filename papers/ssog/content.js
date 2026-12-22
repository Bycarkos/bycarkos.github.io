/* ==========================================================================
   PAPER PAGE CONTENT — SSoG
   Title, authors, year, venue and links come from content/data.js
   (the entry whose  page: "papers/ssog/").

   Each section has:  kicker (small blue label), name (the one-sentence claim)
   and blocks. Block types: text, math, terms (formula with labels under each
   term), widget (an interactive figure drawn in figures.js), html.
   ========================================================================== */

window.PAPER = {
  slug: "ssog",

  // Links shown under the title in addition to the ones in data.js (relative to this folder)
  extraLinks: { explorer: "explorer.html" },

  // "Accepted at ..." button under the authors. Remove it to show plain "ICLR 2027" instead.
  badge: { text: "Accepted at ICLR 2027", logo: "../../assets/img/iclr-mark-white.svg", href: "https://iclr.cc/Conferences/2027", color: "#35414d" },

  // Draws the  { type: "widget" }  figures below
  scripts: ["figures.js"],

  tldr: "Instead of comparing every patch with every other patch, each head looks through *a few learned Gaussians*: cheaper, no N × N matrix, and a continuous-depth ViT that is provably well posed.",

  // The abstract is shown after the explanation, before the artifacts
  abstractAtEnd: true,
  abstract: [
    "We propose SSoG, a separable sum-of-Gaussians operator that replaces dense self-attention with a learned mixture of axis-factorized Gaussian kernels over token offsets, making the per-layer cost subquadratic in the number of tokens.",
    "With fixed kernels SSoG is globally Lipschitz, so its continuous-depth (Neural ODE) variant has a unique solution over the whole integration interval, a guarantee dense attention lacks in general.",
    "On CIFAR-100 at 224×224, SSoG improves Top-1 accuracy by 2.2–4.1 points across three widths with 8.8–16.6% fewer parameters, and by 5.4–8.1 points in a looped-Transformer setting. At inputs up to 1024×1024 the Neural ODE variant reaches up to 154% higher throughput and over 60% lower peak memory than dense attention.",
  ],

  sections: [
    {
      kicker: "In one picture", id: "overview",
      name: "Dense attention scores every pair of patches. SSoG gathers from a few Gaussian windows.",
      blocks: [
        { type: "widget", name: "teaser", caption: "Left: dense attention scores the query (blue) against every patch. Right: SSoG mixes a few Gaussian windows placed at learned offsets μ (orange) from the query." },
      ],
    },
    {
      kicker: "The problem", id: "problem",
      name: "Attention compares every patch with every other patch, so its cost grows with N².",
      blocks: [
        { type: "text", body: ["With 16 × 16-pixel patches an image has N = (side / 16)² tokens, and dense attention computes one weight for every pair. SSoG never scores pairs: it mixes along rows and columns with R Gaussian atoms per head."] },
        { type: "widget", name: "cost", caption: "Counts per head and channel, for intuition. Measured on an A40 at 1024 × 1024, the continuous-depth model runs up to <b>154% faster</b> with <b>over 60% less</b> peak memory (paper, Fig. 4)." },
      ],
    },
    {
      kicker: "Step 1", id: "method",
      name: "Along one axis, an atom is a Gaussian over the offset between query and source.",
      blocks: [
        { type: "math", tex: "a(\\delta) \\;=\\; \\operatorname{softmax}_s\\!\\Big(\\tfrac{1}{\\tau}\\Big[-\\log {\\color{#9334e6}\\sigma} \\;-\\; \\frac{(\\delta-{\\color{#e8710a}\\mu})^2}{2\\,{\\color{#9334e6}\\sigma}^2}\\Big]\\Big)" },
        { type: "terms", small: true, items: [
          ["$a(\\delta)$", "weight of source s", "q"],
          ["$\\delta = q - s$", "offset query → source", "q"],
          ["$\\mu$", "center: where to look", "mu"],
          ["$\\sigma$", "spread: how far", "sig"],
          ["$\\tau$", "temperature", ""],
        ]},
        { type: "widget", name: "axis1d" },
      ],
    },
    {
      kicker: "Step 2", id: "atom",
      name: "The 2-D window is a Gaussian on each axis, multiplied together.",
      blocks: [
        { type: "text", body: ["Each axis has its own <span class=\"c-mu\">center</span> and <span class=\"c-sig\">spread</span>, so a window can be wide horizontally and narrow vertically."] },
        { type: "widget", name: "atom2d", caption: "The curves on the edges are the two 1-D weights. The shaded grid is their product. The orange arrow is the center offset μ." },
      ],
    },
    {
      kicker: "Step 3", id: "mixture",
      name: "A head mixes R atoms, with weights λ that sum to 1.",
      blocks: [
        { type: "terms", items: [
          ["$K$", "head kernel", ""],
          ["$=\\ \\sum_{r=1}^{R}$", "", ""],
          ["$\\lambda_r$", "share of atom r", "lam"],
          ["$a^{(y)}_r \\otimes a^{(x)}_r$", "atom r window", ""],
        ]},
        { type: "widget", name: "mixture", caption: "A toy head with R = 3. In the paper, 2–4 atoms per head are enough: an 8-atom head effectively uses only about 3.4 of them." },
      ],
    },
    {
      kicker: "Step 4", id: "separable",
      name: "Separable means two thin passes, never the N × N matrix.",
      blocks: [
        { type: "terms", items: [
          ["$Z\\ =\\ \\sum_{r}$", "", ""],
          ["$\\lambda_r$", "share", "lam"],
          ["$A_{r,y}$", "mix each column", ""],
          ["$V$", "values on the grid", ""],
          ["$A_{r,x}^{\\top}$", "mix each row", ""],
        ]},
        { type: "widget", name: "separable" },
      ],
    },
    {
      kicker: "Steered variant", id: "steered",
      name: "Each patch can nudge its own Gaussians, within a bounded radius.",
      blocks: [
        { type: "terms", items: [
          ["$\\mu(x_q)$", "new center", "mu"],
          ["$=$", "", ""],
          ["$\\mu$", "learned center", "mu"],
          ["$+\\ \\alpha_\\mu M$", "max shift", ""],
          ["$\\tanh(W_\\mu x_q)$", "from the patch content, in (−1, 1)", "q"],
        ]},
        { type: "widget", name: "steer", caption: "Dashed: the shared atom. Filled: the atom after steering. The center moves at most α<sub>μ</sub>M cells (dotted circle); σ and λ are rescaled in the same bounded way. Steering the width or the mixture alone is harmless; steering center and width together hurts the continuous-depth model. In the discrete and looped models, full steering helps (paper, Table 7)." },
      ],
    },
    {
      kicker: "Why it matters for ODE depth", id: "lipschitz",
      name: "Weights that depend only on offsets make the ODE well posed on the whole interval.",
      blocks: [
        { type: "text", body: ["In dense attention the weights come from content, q · k, which is unbounded: the operator is not globally Lipschitz, and tokens compete for weight (attention sinks). In fixed SSoG the weights come from offsets only, so the token mixer is a fixed linear map. It is globally Lipschitz, and by the Picard–Lindelöf theorem the continuous-depth model has a unique solution on all of t ∈ [0, 1]."] },
        { type: "widget", name: "lipschitz", caption: "An illustration, not measured trajectories. With a Lipschitz constant L, two nearby starts drift apart at most by a factor e<sup>Lt</sup> (shaded band)." },
      ],
    },
    {
      kicker: "Results", id: "results",
      name: "Same depth and recipe: more accurate, fewer parameters, and faster as images grow.",
      blocks: [
        { type: "widget", name: "results" },
      ],
    },
    {
      kicker: "Explore", id: "explorer",
      name: "See the learned kernels on real images.",
      blocks: [
        { type: "text", body: [
          "The <a href=\"explorer.html\">SSoG Attention Explorer</a> shows the learned Gaussian kernels on real CIFAR-100 and ImageNet validation images. Click any patch to see where it attends, step through depth, compare fixed and steered kernels, and look through the efficiency, patch-size robustness, width-scaling, ablation and attention-sink results.",
          "It is a single self-contained page (about 10 MB) that runs entirely in your browser, with no network requests.",
        ]},
      ],
    },
  ],

  artifacts: [
    { kind: "Explorer", label: "SSoG Attention Explorer (interactive supplementary)", href: "explorer.html", note: "~10 MB, runs offline in the browser" },
    { kind: "Paper",    label: "Full text on arXiv", href: "https://arxiv.org/abs/2611.08236", note: "arXiv:2611.08236 · cs.LG, cs.CV" },
    { kind: "PDF",      label: "Download PDF",       href: "https://arxiv.org/pdf/2611.08236" },
  ],

  bibtex: `
@inproceedings{boned2027ssog,
  title     = {Beyond Quadratic Attention: Separable Gaussian Operators for ODE Vision Transformers},
  author    = {Boned Riera, Carlos and Romero Sanchez, David and Ramos Terrades, Oriol},
  booktitle = {International Conference on Learning Representations (ICLR)},
  year      = {2027}
}`,
};
