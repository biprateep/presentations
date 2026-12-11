// Slide 11: "Controlled Experiment: LSST DESC DC1"
// Apple-keynote benchmark architecture diagram; strictly inside x in [-6.4, 6.4], y in [-3.20, 2.25].
// 3 states (2 clicks):
//   Step 0 (Left): LSST DESC DC1 simulated catalog card (Slide-1 photometry style: i + 5 colors + errors, 43,486 train / 390,990 test, z in [0, 2])
//   Click 1 (Center): Symmetric controlled branching — Top: Optuna-tuned Bespoke Baselines (dashed BLUE/ORANGE/GREEN); Bottom: Frozen TFMs (solid RED/PURPLE/MAROON)
//   Click 2 (Right): Convergence onto same 4,000-bin PDF grid p(z | x_test) under Representative (1k-43k) & Selection-Biased (35k HSC + 0-10k cal) regimes
import {
  Arrow, Axes, COLORS, DashedLine, Dot, FadeIn, GrowArrow, LaggedStart, Line,
  Polygon, Rectangle, ShowCreation, Tex, TexText, VGroup, VMobject, makeSmooth,
} from "../motion/index.js";

// Merge same-color glyph VMobjects of static Tex/TexText into 1 VMobject per color
function flattenTex(mob) {
  const byColor = new Map();
  for (const g of mob.familyMembersWithPoints()) {
    const key = g.getFillColor();
    if (!byColor.has(key)) {
      byColor.set(key, new VMobject({
        fillColor: key,
        fillOpacity: g.fillOpacity,
        strokeWidth: 0,
        strokeColor: key,
      }));
    }
    const merged = byColor.get(key);
    if (merged.points.length) {
      merged.points.push([...merged.points[merged.points.length - 1]]);
    }
    for (const p of g.points) merged.points.push([...p]);
  }
  const out = new VGroup(...byColor.values());
  if (mob.latex) out.latex = mob.latex;
  return out;
}

// Crisp single-VMobject horizontal dashed swatch (fast SVG, scalar strokeWidth)
function makeDashedSwatch(x0, x1, y, color, strokeWidth = 3.2, nDashes = 4) {
  const mob = new VMobject({ strokeColor: color, strokeWidth, fillOpacity: 0 });
  const total = x1 - x0;
  const step = total / nDashes;
  const dash = step * 0.62;
  for (let i = 0; i < nDashes; i++) {
    const a = [x0 + i * step, y];
    const b = [Math.min(x1, x0 + i * step + dash), y];
    if (mob.points.length) mob.startNewPath(a);
    else mob.points = [a];
    mob.addLineTo(b);
  }
  return mob;
}

export async function experimentSetup(s) {
  // =========================================================================
  // STEP 0 (Left): LSST DESC DC1 Catalog Card (echoing Slide 1 aesthetic)
  // =========================================================================
  const cardCx = -4.30;
  const cardCy = -0.26;
  const cardW = 3.84;
  const cardH = 4.56;  // spans x in [-6.22, -2.38], y in [-2.54, +2.02]

  const catCard = new Rectangle({
    width: cardW, height: cardH,
    fillColor: COLORS.GREY_E, fillOpacity: 0.24,
    strokeColor: COLORS.GREY_D, strokeWidth: 1.5,
  }).moveTo([cardCx, cardCy]);

  const catTitle = flattenTex((await Tex.create(String.raw`\textbf{LSST DESC DC1}`, {
    fontSize: 27, color: COLORS.WHITE,
  })).moveTo([cardCx, 1.66]));

  const catSub = flattenTex((await TexText.create("Simulated Rubin catalog", {
    fontSize: 19, color: COLORS.GREY_B,
  })).moveTo([cardCx, 1.26]));

  // Borderless 6-column feature micro-table: i + 5 adjacent colors (u-g, g-r, r-i, i-z, z-y)
  const featTex = [
    "i",
    String.raw`u\!-\!g`,
    String.raw`g\!-\!r`,
    String.raw`r\!-\!i`,
    String.raw`i\!-\!z`,
    String.raw`z\!-\!y`,
  ];
  const featColors = [
    COLORS.RED_E,   // i
    COLORS.PURPLE,  // u-g
    COLORS.GREEN,   // g-r
    COLORS.RED,     // r-i
    COLORS.RED_E,   // i-z
    COLORS.GREY_A,  // z-y
  ];
  const featXs = [-5.75, -5.17, -4.59, -4.01, -3.43, -2.85];
  const tblHdrY = 0.80;

  const tblHeaders = new VGroup();
  for (let c = 0; c < 6; c++) {
    tblHeaders.add(flattenTex((await Tex.create(featTex[c], {
      fontSize: 18, color: featColors[c],
    })).moveTo([featXs[c], tblHdrY])));
  }

  const tblRule = new Line([cardCx - 1.72, 0.59], [cardCx + 1.72, 0.59], {
    strokeColor: COLORS.GREY_D, strokeWidth: 1.2,
  });

  const sampleRows = [
    { vals: [0.56, 0.86, 0.72, 0.50, 0.36, 0.28], query: false },
    { vals: [0.76, 0.42, 0.90, 0.74, 0.60, 0.48], query: false },
    { vals: [0.92, 0.24, 0.48, 0.86, 0.88, 0.78], query: false },
    { vals: [0.70, 0.52, 0.84, 0.70, 0.56, 0.44], query: true },
  ];

  const tblRows = new VGroup();
  const rowH = 0.24;
  const rowGap = 0.06;
  const firstRowY = 0.38;
  for (let r = 0; r < sampleRows.length; r++) {
    const ry = firstRowY - r * (rowH + rowGap);
    const isQ = sampleRows[r].query;
    tblRows.add(new Rectangle({
      width: 3.48, height: rowH,
      fillColor: isQ ? COLORS.GREY_D : COLORS.GREY_E,
      fillOpacity: isQ ? 0.38 : (r % 2 === 0 ? 0.36 : 0.16),
      strokeWidth: 0,
    }).moveTo([cardCx, ry]));
    if (isQ) {
      tblRows.add(new Rectangle({
        width: 0.06, height: rowH,
        fillColor: COLORS.GREY_B, fillOpacity: 0.82, strokeWidth: 0,
      }).moveTo([cardCx - 1.74 + 0.03, ry]));
    }
    const maxBH = 0.16;
    const bw = 0.30;
    const bBase = ry - maxBH / 2;
    for (let c = 0; c < 6; c++) {
      const bh = Math.max(0.04, sampleRows[r].vals[c] * maxBH);
      tblRows.add(new Rectangle({
        width: bw, height: bh,
        fillColor: featColors[c],
        fillOpacity: isQ ? 0.90 : 0.72,
        strokeWidth: 0,
      }).moveTo([featXs[c], bBase + bh / 2]));
    }
  }

  const featNote = flattenTex((await Tex.create(
    String.raw`i + 5\ \text{colors}\ (+\ \text{errors})`,
    { fontSize: 19, color: COLORS.GREY_B },
  )).moveTo([cardCx, -0.92]));

  const statRule = new Line([cardCx - 1.62, -1.24], [cardCx + 1.62, -1.24], {
    strokeColor: COLORS.GREY_D, strokeWidth: 1.2,
  });

  const statCounts = flattenTex((await Tex.create(
    String.raw`\textbf{43,486}\ \text{train}\ \cdot\ \textbf{390,990}\ \text{test}`,
    { fontSize: 20, color: COLORS.GREY_A },
  )).moveTo([cardCx, -1.62]));

  const statRange = flattenTex((await Tex.create(
    String.raw`z \in [0,\ 2]`,
    { fontSize: 24, color: COLORS.BLUE_E },
  )).moveTo([cardCx, -2.10]));

  await s.play(
    new FadeIn(catCard, { shift: [0.10, 0] }),
    new FadeIn(catTitle, { shift: [0, -0.06] }),
    new FadeIn(catSub, { shift: [0, -0.06] }),
    new FadeIn(tblHeaders),
    new ShowCreation(tblRule),
    new FadeIn(tblRows, { shift: [0, -0.06] }),
    new FadeIn(featNote),
    new ShowCreation(statRule),
    new FadeIn(statCounts),
    new FadeIn(statRange),
    { runTime: 0.9 },
  );

  // =========================================================================
  // CLICK 1 (Center): Two Controlled Model Branches (Exact Slides 12-13 Colors)
  // Top: Bespoke Baselines (dashed BLUE/ORANGE/GREEN)
  // Bottom: Frozen TFMs (solid RED/PURPLE/MAROON)
  // =========================================================================
  await s.next();

  const midCx = 0.22;
  const branchW = 4.10;  // x in [-1.83, +2.27]
  const branchH = 2.02;
  const topCy = 0.98;    // y in [-0.03, +1.99]
  const botCy = -1.50;   // y in [-2.51, -0.49]

  const branchArrowTop = new Arrow(
    [cardCx + cardW / 2 + 0.04, 0.10],
    [midCx - branchW / 2 - 0.04, topCy],
    { buff: 0, pathArc: -0.26, fillColor: COLORS.GREY_B, thickness: 2.6, strokeWidth: 0 },
  );
  const branchArrowBot = new Arrow(
    [cardCx + cardW / 2 + 0.04, -0.62],
    [midCx - branchW / 2 - 0.04, botCy],
    { buff: 0, pathArc: 0.26, fillColor: COLORS.BLUE_D, thickness: 2.8, strokeWidth: 0 },
  );

  // Top Card: Bespoke Baselines (Optuna-tuned per size)
  const topCard = new Rectangle({
    width: branchW, height: branchH,
    fillColor: COLORS.GREY_E, fillOpacity: 0.16,
    strokeColor: COLORS.GREY_C, strokeWidth: 1.5,
  }).moveTo([midCx, topCy]);

  const topTitle = flattenTex((await Tex.create(String.raw`\textbf{Bespoke Baselines}`, {
    fontSize: 24, color: COLORS.GREY_A,
  })).moveTo([midCx, topCy + 0.68]));

  const topSub = flattenTex((await TexText.create("Optuna-tuned per size", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([midCx, topCy + 0.34]));

  const baselines = [
    { name: "FlexZBoost", color: COLORS.BLUE,   y: topCy - 0.08 },
    { name: "CMNN",       color: COLORS.ORANGE, y: topCy - 0.44 },
    { name: "GPz",        color: COLORS.GREEN,  y: topCy - 0.80 },
  ];
  const topModels = new VGroup();
  for (const m of baselines) {
    const pill = new Rectangle({
      width: 3.46, height: 0.28,
      fillColor: COLORS.BLACK, fillOpacity: 0.85,
      strokeColor: COLORS.GREY_E, strokeWidth: 1.0,
    }).moveTo([midCx, m.y]);
    const swatch = makeDashedSwatch(midCx - 1.48, midCx - 0.62, m.y, m.color, 3.2, 4);
    const lbl = flattenTex((await TexText.create(m.name, {
      fontSize: 21, color: m.color,
    })).moveTo([midCx + 0.32, m.y]));
    topModels.add(pill, swatch, lbl);
  }

  // Bottom Card: Frozen TFMs (Zero tuning, in-context)
  const botCard = new Rectangle({
    width: branchW, height: branchH,
    fillColor: COLORS.BLUE_A, fillOpacity: 0.15,
    strokeColor: COLORS.BLUE_D, strokeWidth: 1.8,
  }).moveTo([midCx, botCy]);

  const botTitle = flattenTex((await Tex.create(String.raw`\textbf{Frozen TFMs}`, {
    fontSize: 24, color: COLORS.BLUE_E,
  })).moveTo([midCx, botCy + 0.68]));

  const botSub = flattenTex((await TexText.create("Zero tuning, in-context", {
    fontSize: 18, color: COLORS.BLUE_D,
  })).moveTo([midCx, botCy + 0.34]));

  const tfms = [
    { name: "LimiX-2",    color: COLORS.RED,    y: botCy - 0.08 },
    { name: "TabPFN-3.5", color: COLORS.PURPLE, y: botCy - 0.44 },
    { name: "Kumo",       color: COLORS.MAROON, y: botCy - 0.80 },
  ];
  const botModels = new VGroup();
  for (const m of tfms) {
    const pill = new Rectangle({
      width: 3.46, height: 0.28,
      fillColor: COLORS.BLACK, fillOpacity: 0.90,
      strokeColor: COLORS.BLUE_A, strokeWidth: 1.0,
    }).moveTo([midCx, m.y]);
    const swatch = new Line([midCx - 1.48, m.y], [midCx - 0.62, m.y], {
      strokeColor: m.color, strokeWidth: 3.8,
    });
    const lbl = flattenTex((await TexText.create(m.name, {
      fontSize: 21, color: m.color,
    })).moveTo([midCx + 0.32, m.y]));
    botModels.add(pill, swatch, lbl);
  }

  const vsBadge = flattenTex((await TexText.create("vs.", {
    fontSize: 21, color: COLORS.GREY_C,
  })).moveTo([midCx, -0.26]));

  await s.play(
    new GrowArrow(branchArrowTop),
    new GrowArrow(branchArrowBot),
    new FadeIn(topCard, { shift: [0.08, 0] }),
    new FadeIn(topTitle),
    new FadeIn(topSub),
    new FadeIn(topModels, { shift: [0.06, 0] }),
    new FadeIn(botCard, { shift: [0.08, 0] }),
    new FadeIn(botTitle),
    new FadeIn(botSub),
    new FadeIn(botModels, { shift: [0.06, 0] }),
    new FadeIn(vsBadge),
    { runTime: 0.95 },
  );

  // =========================================================================
  // CLICK 2 (Right): Shared 4,000-Bin PDF Grid + Two Evaluation Regimes
  // =========================================================================
  await s.next();

  const rightCx = 4.62;
  const rightW = 3.24;  // x in [3.00, 6.24]

  const convArrowTop = new Arrow(
    [midCx + branchW / 2 + 0.04, topCy],
    [rightCx - rightW / 2 - 0.06, 0.72],
    { buff: 0, pathArc: -0.18, fillColor: COLORS.GREY_B, thickness: 2.5, strokeWidth: 0 },
  );
  const convArrowBot = new Arrow(
    [midCx + branchW / 2 + 0.04, botCy],
    [rightCx - rightW / 2 - 0.06, 0.16],
    { buff: 0, pathArc: 0.24, fillColor: COLORS.BLUE_D, thickness: 2.8, strokeWidth: 0 },
  );

  // Top-right: Same 4,000-bin PDF schematic panel
  const pdfPanel = new Rectangle({
    width: rightW, height: 2.38,
    fillColor: COLORS.GREY_E, fillOpacity: 0.14,
    strokeColor: COLORS.GREY_D, strokeWidth: 1.4,
  }).moveTo([rightCx, 0.80]);

  const pdfHdr = flattenTex((await Tex.create(String.raw`\textbf{Same 4,000-bin Grid}`, {
    fontSize: 22, color: COLORS.BLUE_E,
  })).moveTo([rightCx, 1.72]));

  const pdfAxes = new Axes({
    xRange: [0, 2.0, 1.0],
    yRange: [0, 1.25, 0.5],
    width: 2.76,
    height: 1.32,
    axisConfig: {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.6,
      includeTip: false,
      tickSize: 0.05,
    },
  }).moveTo([rightCx, 0.62]);
  pdfAxes.yAxis.setStroke(COLORS.GREY_C, 0, 0);

  const pdfFn = (z) =>
    1.00 * Math.exp(-0.5 * ((z - 0.64) / 0.15) ** 2) +
    0.36 * Math.exp(-0.5 * ((z - 1.42) / 0.18) ** 2);

  // Subtle merged fine-bin vertical ticks hinting at the 4,000-bin grid
  const binTicks = new VMobject({
    strokeColor: COLORS.BLUE_B, strokeWidth: 0.9, strokeOpacity: 0.40, fillOpacity: 0,
  });
  for (let i = 1; i <= 19; i++) {
    const z = 0.08 + (1.84 * i) / 20;
    const p0 = pdfAxes.c2p(z, 0);
    const p1 = pdfAxes.c2p(z, pdfFn(z));
    if (binTicks.points.length) binTicks.startNewPath(p0);
    else binTicks.points = [p0];
    binTicks.addLineTo(p1);
  }

  const pdfCurve = makeSmooth(pdfAxes.getGraph(pdfFn, {
    xRange: [0.04, 1.96, 0.025],
    color: COLORS.BLUE, strokeWidth: 3.4,
  }));

  const fillPts = [pdfAxes.c2p(0.04, 0)];
  for (let z = 0.04; z <= 1.961; z += 0.025) fillPts.push(pdfAxes.c2p(z, pdfFn(z)));
  fillPts.push(pdfAxes.c2p(1.96, 0));
  const pdfFill = new Polygon(fillPts, {
    fillColor: COLORS.BLUE_A, fillOpacity: 0.34, strokeWidth: 0,
  });

  const truePt = pdfAxes.c2p(0.64, pdfFn(0.64));
  const trueLine = new DashedLine(pdfAxes.c2p(0.64, 0), truePt, {
    strokeColor: COLORS.GREY_B, strokeWidth: 1.8,
  });
  const trueDot = new Dot({ point: truePt, radius: 0.055, fillColor: COLORS.GREY_B });

  const pdfEq = flattenTex((await Tex.create(String.raw`p(z \mid \mathbf{x}_{\mathrm{test}})`, {
    fontSize: 22, color: COLORS.BLUE_E,
  })).moveTo([rightCx + 0.56, 1.08]));

  const baseY = pdfAxes.c2p(0, 0)[1];
  const zTicks = new VGroup();
  for (const val of [0, 2]) {
    zTicks.add(flattenTex((await Tex.create(String(val), {
      fontSize: 17, color: COLORS.GREY_C,
    })).moveTo([pdfAxes.c2p(val, 0)[0], baseY - 0.21])));
  }
  const zLbl = flattenTex((await Tex.create("z", {
    fontSize: 20, color: COLORS.GREY_B,
  })).moveTo([rightCx, baseY - 0.21]));

  // Bottom-right: Two clean evaluation regime badges
  const repBadge = new Rectangle({
    width: rightW, height: 0.84,
    fillColor: COLORS.BLUE_A, fillOpacity: 0.16,
    strokeColor: COLORS.BLUE_D, strokeWidth: 1.5,
  }).moveTo([rightCx, -1.04]);
  const repTitle = flattenTex((await Tex.create(String.raw`\textbf{Representative}`, {
    fontSize: 21, color: COLORS.BLUE_E,
  })).moveTo([rightCx, -0.86]));
  const repSub = flattenTex((await TexText.create("1k\u201343k train", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([rightCx, -1.22]));

  const biasBadge = new Rectangle({
    width: rightW, height: 0.88,
    fillColor: COLORS.GREY_E, fillOpacity: 0.34,
    strokeColor: COLORS.GREY_B, strokeWidth: 1.5,
  }).moveTo([rightCx, -2.08]);
  const biasTitle = flattenTex((await Tex.create(String.raw`\textbf{Selection-Biased}`, {
    fontSize: 21, color: COLORS.GREY_A,
  })).moveTo([rightCx, -1.89]));
  const biasSub = flattenTex((await TexText.create("35k HSC + 0\u201310k cal", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([rightCx, -2.26]));

  await s.play(
    new GrowArrow(convArrowTop),
    new GrowArrow(convArrowBot),
    new FadeIn(pdfPanel, { shift: [0.06, 0] }),
    new FadeIn(pdfHdr),
    new ShowCreation(pdfAxes.xAxis),
    new FadeIn(zTicks),
    new FadeIn(zLbl),
    new FadeIn(binTicks),
    new FadeIn(pdfFill),
    new ShowCreation(pdfCurve),
    new ShowCreation(trueLine),
    new FadeIn(trueDot, { scale: 0.5 }),
    new FadeIn(pdfEq),
    { runTime: 0.9 },
  );
  await s.play(
    new LaggedStart(
      new FadeIn(new VGroup(repBadge, repTitle, repSub), { shift: [0, 0.08] }),
      new FadeIn(new VGroup(biasBadge, biasTitle, biasSub), { shift: [0, 0.08] }),
      { lagRatio: 0.25 },
    ),
    { runTime: 0.65 },
  );
}
