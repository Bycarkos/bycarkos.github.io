/* ==========================================================================
   PAPER PAGE CONTENT — ODE-ViT
   Title, authors, year, venue and links come from content/data.js
   (the entry whose  page: "papers/ode-vit/").

   Each section has:  kicker (small blue label), name (the one-sentence claim)
   and blocks. Block types: text, math, terms (formula with labels under each
   term), figure (image in img/), widget (an interactive figure drawn in
   figures.js), html.
   ========================================================================== */

window.PAPER = {
  slug: "ode-vit",

  // Draws the  { type: "widget" }  figures below
  scripts: ["figures.js"],

  tldr: "The ViT encoder as *one ODE with a single shared vector field*. Train it on a random number of steps and accuracy barely depends on how many steps you use, and the learned flow can be run backwards to recover the image.",

  // The abstract is shown after the explanation, before the artifacts
  abstractAtEnd: true,
  abstract: [
    "Vision Transformers stack independently parameterized blocks whose internal computation is difficult to analyze. Interpreting residual architectures as discretizations of ordinary differential equations opens the door to tools from dynamical systems, but standard ViTs do not satisfy the conditions required for a well-posed initial value problem, and recent looped transformers, which share weights across depth, are not guaranteed to learn a continuous vector field.",
    "We propose the ODE-ViT, which reformulates the ViT encoder as a single ordinary differential equation governed by one shared vector field. The model combines Lipschitz-oriented components (CenterNorm, ELU activations and a JaSMin regularization applied only at a subset of the integration steps) with a learned integration horizon, and is trained with a randomly sampled number of solver steps.",
    "We show that robustness to the discretization depends on training rather than on the architecture: random step sampling makes accuracy nearly invariant to the number of steps used at test time, with variations below one point between 6 and 48 Euler steps, whereas fixed-step models and looped transformers degrade away from their training discretization. On six classification benchmarks, the ODE-ViT performs on par with looped transformers, outperforms ViT-Tiny on most benchmarks at a comparable parameter count, and transfers well from ImageNet-1k. Moreover, its learned flow can be inverted to recover the input image, and Lyapunov analysis explains when this inversion succeeds.",
  ],

  sections: [
    {
      kicker: "In one picture", id: "overview",
      name: "A standard ViT jumps through 12 different layers. ODE-ViT follows one learned vector field.",
      blocks: [
        { type: "figure", src: "img/overview.jpg", alt: "Overview: the [CLS] token follows a smooth trajectory through a vector field into the region of its class",
          caption: "Patches and a [CLS] token are embedded into x(0). A standard ViT moves the [CLS] token with 12 unrelated jumps (black). ODE-ViT moves it along a smooth trajectory of one learned field (blue) until time T, and a linear classifier reads x(T)." },
      ],
    },
    {
      kicker: "Step 1 · From layers to time", id: "method",
      name: "Share one block across depth and scale its update by Δt: each layer becomes an Euler step.",
      blocks: [
        { type: "terms", items: [
          ["$x_{n+1} = x_n + f(x_n, \\theta_n)$", "ResNet / ViT: a new block per layer", ""],
          ["$\\longrightarrow$", "", ""],
          ["$x_{n+1} = x_n + \\Delta t\\, \\psi_\\theta(x_n, t_n)$", "one shared field, one Euler step", "q"],
          ["$\\Delta t = T/N$", "step size", "mu"],
        ]},
        { type: "text", body: ["As the number of steps N grows, these Euler maps converge to the exact flow of $\\dot x = \\psi_\\theta(x, t)$ on $[0, T]$, at rate $O(1/N)$ (Proposition 1 and Corollary 1). A looped Transformer also shares one block, but it repeats $x \\mapsto F_\\theta(x)$ with no step size, so nothing forces its iterates to converge."] },
        { type: "widget", name: "euler" },
      ],
    },
    {
      kicker: "Step 2 · The vector field", id: "field",
      name: "Attention and MLP act in parallel on the same input, and their sum is the velocity.",
      blocks: [
        { type: "terms", items: [
          ["$\\psi_\\theta(X, t)$", "velocity of every token", "q"],
          ["$= F_\\theta(Z)$", "MLP branch", ""],
          ["$+\\ G_\\theta(Z)$", "attention branch", ""],
          ["$Z = X + \\mathbf{1}\\, e(t)^{\\top}$", "time embedding added to the input", "sig"],
          ["$T = \\exp(\\theta_T)$", "learned horizon", "mu"],
        ]},
        { type: "text", body: ["For the ODE to be well posed the field must be smooth and must not blow up. Each branch is preceded by <b>CenterNorm</b> instead of LayerNorm, the MLP uses <b>ELU</b> (smooth and 1-Lipschitz) instead of GELU, and the <b>JaSMin</b> loss keeps attention rows spread over several tokens. JaSMin is applied only at 4 of the 12 steps, since consecutive attention maps are close."] },
        { type: "widget", name: "ablation" },
      ],
    },
    {
      kicker: "Step 3 · Training", id: "training",
      name: "Draw the number of steps at random during training, and accuracy stops depending on it.",
      blocks: [
        { type: "text", body: ["At every batch the number of Euler steps is drawn uniformly from 4 to 16, so the model sees many discretizations of the same field. A model trained on one fixed grid is best at that grid and loses accuracy away from it, so step-count invariance comes from training, not from the architecture. Random steps average about 10 evaluations per forward pass, two fewer than 12 fixed steps."] },
        { type: "widget", name: "steps" },
        { type: "figure", src: "img/steps_looped.jpg", label: "Paper, Fig. 5.",
          caption: " The same test for looped ViTs (right column). A looped ViT is tied to the number of iterations it was trained with (rings) and drops sharply away from it; ODE-ViT trained with random steps (blue, left) stays accurate at both widths." },
      ],
    },
    {
      kicker: "Step 4 · Run it backwards", id: "inversion",
      name: "A flow can be reversed: undo each Euler step with Newton's method and the image comes back.",
      blocks: [
        { type: "terms", items: [
          ["$S_k(x) = x + \\Delta t\\, \\psi_\\theta(x, t_k)$", "one forward step", "q"],
          ["$=\\ x_{k+1}$", "known", ""],
          ["$\\Rightarrow\\ x_k$", "solve with Newton, k = N−1, …, 0", "mu"],
        ]},
        { type: "text", body: ["Starting from the last hidden state, each step is inverted with Newton's method (matrix-free, with GMRES), and the recovered tokens are mapped back to pixels with the pseudo-inverse of the patch embedding. A step can be undone only if it does not fold, which needs $\\Delta t\\,\\|J\\| < 1$."] },
        { type: "widget", name: "otterflow" },
        { type: "text", body: ["Why can a step fail to be undone? Below, one step in 1-D: drag the slider to make the field's pull stronger."] },
        { type: "widget", name: "newton" },
        { type: "figure", src: "img/reconstructions.jpg", label: "Paper, Fig. 7.",
          caption: " One test image per dataset, reconstructed from the final hidden state. ODE-ViT (96 Euler steps) recovers the input on all six datasets with token errors of 10<sup>−7</sup> or less. The looped ViT (12 or 96 iterations) and the dense ViT recover only Oxford Pets and Flowers-102, with errors around 2 × 10<sup>−2</sup>; elsewhere the solver stops early or returns noise. Bottom: error accumulated along the backward pass." },
      ],
    },
    {
      kicker: "Why it works", id: "lyapunov",
      name: "Inversion is governed by how fast nearby trajectories separate: the Lyapunov exponents.",
      blocks: [
        { type: "terms", items: [
          ["$\\|\\hat x_0 - x_0\\|$", "error after inverting", ""],
          ["$\\le$", "", ""],
          ["$e^{-\\Lambda_{\\min}}$", "amplification by the reversed flow", "mu"],
          ["$\\|\\eta\\|$", "error in the final state", ""],
        ]},
        { type: "text", body: ["$\\Lambda = T\\lambda$ is the total log-growth over the horizon. Measured in Lyapunov times, all datasets follow the same exponential divergence of nearby trajectories; they differ only in how many Lyapunov times the learned horizon spans, from 0.17 τ<sub>L</sub> on Flowers-102 to 3.3 τ<sub>L</sub> on ImageNet-1k."] },
      ],
    },
    {
      kicker: "Results", id: "results",
      name: "With one shared block it matches a looped ViT, beats ViT-Tiny on most benchmarks, and transfers well.",
      blocks: [
        { type: "widget", name: "results" },
        { type: "text", body: ["From scratch, ODE-ViT is within the interval of the best model on every benchmark except ImageNet-1k, where ViT-Base (roughly 8× the parameters) is 4.3 points better. After ImageNet-1k pre-training it is the best model on Flowers-102 under both protocols, 18.9 points above ViT-Base when fine-tuned."] },
      ],
    },
  ],

  artifacts: [
    { kind: "Paper", label: "Full text on arXiv (first version)", href: "https://arxiv.org/abs/2511.16501", note: "arXiv:2511.16501 · cs.LG" },
    { kind: "PDF",   label: "Download PDF",                       href: "https://arxiv.org/pdf/2511.16501" },
  ],

  bibtex: `
@article{boned2025odevit,
  title   = {ODE-ViT: Plug \\& Play Attention Layer from the Generalization of the ViT as an Ordinary Differential Equation},
  author  = {Boned Riera, Carlos and Romero Sanchez, David and Ramos Terrades, Oriol},
  journal = {arXiv preprint arXiv:2511.16501},
  year    = {2025}
}`,
};
