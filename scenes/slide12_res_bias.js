// Slide 13: Results — Under Selection Bias (Paper Fig. 3 Morph -> Fig. 4 Scaling)
// 4 states (3 clicks):
//   Step 0: Representative Train (blue) & Test (orange) distributions matching (n(z) + (i, g-z))
//   Click 1: Smoothly morph ONLY Train -> HSC PDR2 selection-biased distribution (Test fixed)
//   Click 2: Transition to Slide-12-style dual-panel scaling plots + Bespoke baselines & grey plateaus
//   Click 3: Frozen TFMs tightly clustered (0.29-unit spread) + dark-grey/black annotations
import {
  Arrow, Circle, COLORS, FadeIn, FadeOut, GrowArrow, Line, makeSmooth,
  Polygon, Polyline, Rectangle, ShowCreation, Tex, TexText, Transform,
  VGroup, VMobject,
} from "../motion/index.js";

// Merge same-color glyph VMobjects of a static Tex/TexText into 1 VMobject per color
function flattenTex(mob) {
  const buckets = new Map();
  for (const leaf of mob.getFamily()) {
    if (!(leaf instanceof VMobject) || leaf.points.length < 3) continue;
    const key = leaf.fillRgb.map((v) => Math.round(v * 255)).join(",");
    if (!buckets.has(key)) {
      const m = new VMobject({ strokeWidth: 0, fillOpacity: leaf.fillOpacity });
      m.fillRgb = [...leaf.fillRgb];
      buckets.set(key, m);
    }
    const target = buckets.get(key);
    if (target.points.length) target.points.push([...target.points[target.points.length - 1]]);
    for (const p of leaf.points) target.points.push([...p]);
  }
  const merged = [...buckets.values()];
  if (merged.length === 1) {
    merged[0].latex = mob.latex;
    return merged[0];
  }
  const grp = new VGroup(...merged);
  grp.latex = mob.latex;
  return grp;
}

// ===========================================================================
// Exact Paper Fig. 3 Distributions (selection_samples.png)
// ===========================================================================
// 22 normalized redshift bins across z in [0.0, 2.0]
const NZ_REP = [
  0.008, 0.036, 0.070, 0.085, 0.107, 0.088, 0.103, 0.105, 0.077, 0.066, 0.062,
  0.047, 0.036, 0.028, 0.025, 0.021, 0.012, 0.009, 0.006, 0.005, 0.003, 0.002,
];
const NZ_BIASED = [
  0.028, 0.083, 0.101, 0.125, 0.147, 0.107, 0.123, 0.107, 0.064, 0.048, 0.032,
  0.017, 0.007, 0.004, 0.003, 0.001, 0.0005, 0.0002, 0.0, 0.0, 0.0, 0.0,
];

// 3 nested 16-point closed (i, g-z) density contours (exact matched vertex counts for smooth Transform)
const CM_REP = [
  // Outer (~86%)
  [
    [21.0, 2.60], [21.8, 3.20], [22.8, 3.40], [23.3, 4.10],
    [24.2, 4.25], [25.0, 4.10], [25.3, 3.20], [25.55, 2.10],
    [25.6, 1.10], [25.35, 0.35], [24.9, 0.05], [23.9, 0.35],
    [22.6, 0.60], [21.8, 1.10], [21.6, 1.80], [21.3, 2.30],
  ],
  // Middle (~68%)
  [
    [22.0, 1.60], [22.6, 2.20], [23.3, 2.60], [24.0, 2.95],
    [24.7, 2.95], [25.25, 2.50], [25.45, 1.80], [25.45, 1.10],
    [25.2, 0.60], [24.6, 0.35], [23.9, 0.45], [23.2, 0.65],
    [22.6, 0.85], [22.1, 1.05], [21.95, 1.30], [21.95, 1.45],
  ],
  // Inner (~39%)
  [
    [23.4, 1.55], [23.8, 1.95], [24.3, 2.18], [24.8, 2.25],
    [25.2, 2.05], [25.35, 1.65], [25.35, 1.25], [25.15, 0.88],
    [24.75, 0.72], [24.25, 0.80], [23.8, 1.00], [23.5, 1.20],
    [23.35, 1.35], [23.35, 1.42], [23.37, 1.48], [23.38, 1.52],
  ],
];

const CM_BIASED = [
  // Outer (~86%, bright i ~ 18-24)
  [
    [17.9, 1.80], [18.8, 2.60], [19.8, 3.30], [21.0, 3.70],
    [22.1, 4.20], [22.9, 4.15], [23.2, 3.40], [23.8, 2.30],
    [24.2, 1.50], [24.0, 0.90], [23.3, 0.55], [22.1, 0.38],
    [20.9, 0.48], [20.2, 0.85], [19.7, 1.30], [18.7, 1.35],
  ],
  // Middle (~68%)
  [
    [19.3, 2.50], [20.1, 3.10], [21.1, 3.45], [22.1, 3.55],
    [22.8, 3.10], [23.3, 2.40], [23.65, 1.70], [23.5, 1.15],
    [23.0, 0.75], [22.2, 0.58], [21.3, 0.75], [20.7, 1.20],
    [20.2, 1.65], [19.7, 2.00], [19.35, 2.20], [19.25, 2.38],
  ],
  // Inner (~39%)
  [
    [21.2, 1.65], [21.5, 2.05], [22.0, 2.22], [22.5, 2.15],
    [22.9, 1.85], [23.0, 1.45], [22.85, 1.08], [22.4, 0.88],
    [21.85, 0.92], [21.45, 1.15], [21.25, 1.35], [21.18, 1.45],
    [21.17, 1.52], [21.17, 1.56], [21.18, 1.60], [21.19, 1.63],
  ],
];

// ===========================================================================
// Exact Published Selection-Biased Scaling Curves (Paper Fig. 2, Fig. 4 & Table 1)
// ===========================================================================
const N_TRAIN = [1, 5, 10, 15, 20, 30, 35.011];

const BESPOKE = [
  {
    name: "FlexZBoost",
    colorKey: "BLUE",
    marker: "v",
    cde: [-4.25, -5.30, -5.20, -5.60, -6.15, -6.45, -6.66],
    sig: [2.74, 2.15, 2.02, 1.88, 1.86, 1.84, 1.82],
  },
  {
    name: "CMNN",
    colorKey: "ORANGE",
    marker: "d",
    cde: [-7.10, -9.10, -10.60, -11.10, -11.50, -11.90, -12.07],
    sig: [2.76, 2.19, 1.92, 1.87, 1.79, 1.75, 1.72],
  },
  {
    name: "GPz",
    colorKey: "GREEN",
    marker: "s",
    cde: [-4.40, -7.25, -8.70, -9.20, -9.70, -10.40, -10.62],
    sig: [4.05, 2.98, 2.54, 2.38, 2.28, 2.06, 2.02],
  },
];

const TFMS = [
  {
    name: "LimiX-2",
    colorKey: "RED",
    marker: "o",
    cde: [-11.74, -13.93, -14.50, -14.80, -15.10, -15.20, -15.26],
    sig: [1.82, 1.58, 1.52, 1.47, 1.44, 1.43, 1.43],
  },
  {
    name: "TabPFN-3.5",
    colorKey: "PURPLE",
    marker: "s",
    cde: [-11.45, -13.69, -14.28, -14.62, -14.85, -15.08, -15.16],
    sig: [1.95, 1.65, 1.58, 1.54, 1.53, 1.50, 1.49],
  },
  {
    name: "Kumo",
    colorKey: "MAROON",
    marker: "^",
    cde: [-11.65, -13.68, -14.22, -14.50, -14.70, -14.92, -14.97],
    sig: [1.84, 1.61, 1.56, 1.54, 1.52, 1.50, 1.48],
  },
];

function makeStepHistogram(counts, xOf, yOf, { strokeColor, strokeWidth = 2.6, fillOpacity = 0 }) {
  const n = counts.length;
  const dz = 2.0 / n;
  const pts = [[xOf(0), yOf(0)]];
  for (let i = 0; i < n; i++) {
    const zl = i * dz;
    const zr = zl + dz;
    pts.push([xOf(zl), yOf(counts[i])], [xOf(zr), yOf(counts[i])]);
  }
  pts.push([xOf(2.0), yOf(0)]);
  const fill = new Polygon(pts, { fillColor: strokeColor, fillOpacity, strokeWidth: 0 });
  const outline = new Polyline(pts, { strokeColor, strokeWidth, fillOpacity: 0 });
  return { fill, outline };
}

function refineClosedLoop(coords, iterations = 1) {
  let pts = coords;
  for (let it = 0; it < iterations; it++) {
    const next = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    pts = next;
  }
  return pts;
}

function makeClosedContour(coords, xOf, yOf, { strokeColor, strokeWidth = 2.2, fillOpacity = 0 }) {
  const smoothCoords = refineClosedLoop(coords, 1);
  const pts = smoothCoords.map(([xi, yi]) => [xOf(xi), yOf(yi)]);
  const poly = new Polygon(pts, {
    strokeColor, strokeWidth,
    fillColor: strokeColor, fillOpacity,
  });
  return makeSmooth(poly);
}

function markerVertices(kind, pt, size) {
  const [x, y] = pt;
  if (kind === "o") {
    const verts = [];
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      verts.push([x + size * Math.cos(a), y + size * Math.sin(a)]);
    }
    return verts;
  }
  if (kind === "s") {
    const r = size * 0.88;
    return [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
  }
  if (kind === "d") {
    return [[x, y + size * 1.22], [x + size * 1.08, y], [x, y - size * 1.22], [x - size * 1.08, y]];
  }
  if (kind === "^") {
    return [[x, y + size * 1.22], [x + size * 1.12, y - size * 0.88], [x - size * 1.12, y - size * 0.88]];
  }
  return [[x, y - size * 1.22], [x + size * 1.12, y + size * 0.88], [x - size * 1.12, y + size * 0.88]];
}

function makeMergedMarkers(kind, pts, color, size = 0.068) {
  const vm = new VMobject({ fillColor: color, fillOpacity: 1, strokeWidth: 0 });
  for (const pt of pts) {
    const verts = markerVertices(kind, pt, size);
    vm.startNewPath(verts[0]);
    for (let i = 1; i < verts.length; i++) vm.addLineTo(verts[i]);
    vm.addLineTo(verts[0]);
  }
  return vm;
}

function makeMergedDashed(pts, color, strokeWidth = 2.5, dashLen = 0.22, gapLen = 0.13, strokeOpacity = 1) {
  const vm = new VMobject({ strokeColor: color, strokeWidth, strokeOpacity, fillOpacity: 0 });
  const period = dashLen + gapLen;
  let offset = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const segLen = Math.hypot(x1 - x0, y1 - y0);
    if (segLen < 1e-6) continue;
    const ux = (x1 - x0) / segLen;
    const uy = (y1 - y0) / segLen;
    let d = -offset;
    while (d < segLen) {
      const a = Math.max(0, d);
      const b = Math.min(segLen, d + dashLen);
      if (b - a > 1e-4) {
        vm.startNewPath([x0 + ux * a, y0 + uy * a]);
        vm.addLineTo([x0 + ux * b, y0 + uy * b]);
      }
      d += period;
    }
    offset = (offset + segLen) % period;
  }
  return vm;
}

function makeVerticalBracket(x, yLo, yHi, color, strokeWidth = 2.4, capW = 0.09) {
  const vm = new VMobject({ strokeColor: color, strokeWidth, fillOpacity: 0 });
  vm.startNewPath([x - capW, yLo]);
  vm.addLineTo([x, yLo]);
  vm.addLineTo([x, yHi]);
  vm.addLineTo([x - capW, yHi]);
  return vm;
}

async function buildPanel({
  xLeft, xRight, yBot, yTop,
  xOf, yOf, xTicks, yTicks,
  yAxisTex, xAxisTex, isTexX = false, isTexY = true,
}) {
  const w = xRight - xLeft;
  const h = yTop - yBot;
  const cx = (xLeft + xRight) / 2;
  const cy = (yBot + yTop) / 2;

  const frame = new Rectangle({
    width: w, height: h,
    strokeColor: COLORS.WHITE, strokeWidth: 2.0, fillOpacity: 0,
  }).moveTo([cx, cy]);

  const grid = new VMobject({
    strokeColor: COLORS.GREY_E, strokeWidth: 0.9, strokeOpacity: 0.70, fillOpacity: 0,
  });
  const ticks = new VMobject({
    strokeColor: COLORS.WHITE, strokeWidth: 1.6, fillOpacity: 0,
  });
  const tickLen = 0.075;

  for (const [val] of xTicks) {
    const px = xOf(val);
    grid.startNewPath([px, yBot]);
    grid.addLineTo([px, yTop]);
    ticks.startNewPath([px, yBot]);
    ticks.addLineTo([px, yBot + tickLen]);
    ticks.startNewPath([px, yTop]);
    ticks.addLineTo([px, yTop - tickLen]);
  }

  for (const [val] of yTicks) {
    const py = yOf(val);
    grid.startNewPath([xLeft, py]);
    grid.addLineTo([xRight, py]);
    ticks.startNewPath([xLeft, py]);
    ticks.addLineTo([xLeft + tickLen, py]);
    ticks.startNewPath([xRight, py]);
    ticks.addLineTo([xRight - tickLen, py]);
  }

  const labels = new VGroup();
  for (const [val, txt] of xTicks) {
    const lbl = flattenTex((await TexText.create(txt, {
      fontSize: 19, color: COLORS.GREY_B,
    })).moveTo([xOf(val), yBot - 0.22]));
    labels.add(lbl);
  }
  for (const [val, txt] of yTicks) {
    const lbl = flattenTex((await Tex.create(txt, {
      fontSize: 19, color: COLORS.GREY_B,
    })).moveTo([xLeft - 0.34, yOf(val)]));
    labels.add(lbl);
  }

  const xTitle = flattenTex(
    (isTexX
      ? await Tex.create(xAxisTex, { fontSize: 22, color: COLORS.WHITE })
      : await TexText.create(xAxisTex, { fontSize: 21, color: COLORS.WHITE })
    ).moveTo([cx, yBot - 0.54]),
  );
  labels.add(xTitle);

  const yTitle = flattenTex(
    (isTexY
      ? await Tex.create(yAxisTex, { fontSize: 24, color: COLORS.WHITE })
      : await TexText.create(yAxisTex, { fontSize: 21, color: COLORS.WHITE })
    ).rotate(Math.PI / 2).moveTo([xLeft - 0.92, cy]),
  );
  labels.add(yTitle);

  return { frame, grid, ticks, labels, xOf, yOf };
}

async function buildScalingLegend(yRow1, yRow2) {
  const group = new VGroup();
  const cols = [-2.55, 0.35, 3.05];
  const rowHdrX = -4.55;

  const hdr1 = flattenTex((await TexText.create("Bespoke", {
    fontSize: 20, color: COLORS.GREY_B,
  })).moveTo([rowHdrX, yRow1]));
  const hdr2 = flattenTex((await TexText.create(String.raw`\textbf{TFM}`, {
    fontSize: 20, color: COLORS.WHITE,
  })).moveTo([rowHdrX, yRow2]));
  group.add(hdr1, hdr2);

  for (let i = 0; i < 3; i++) {
    const m = BESPOKE[i];
    const col = COLORS[m.colorKey];
    const x0 = cols[i] - 0.85;
    const x1 = cols[i] - 0.25;
    const mid = (x0 + x1) / 2;
    group.add(makeMergedDashed([[x0, yRow1], [x1, yRow1]], col, 2.6, 0.16, 0.10));
    group.add(makeMergedMarkers(m.marker, [[mid, yRow1]], col, 0.062));
    const txt = flattenTex((await TexText.create(m.name, {
      fontSize: 19, color: COLORS.GREY_A,
    })).nextTo([x1 + 0.08, yRow1], [1, 0], { buff: 0.04 }));
    group.add(txt);
  }

  for (let i = 0; i < 3; i++) {
    const m = TFMS[i];
    const col = COLORS[m.colorKey];
    const x0 = cols[i] - 0.85;
    const x1 = cols[i] - 0.25;
    const mid = (x0 + x1) / 2;
    group.add(new Line([x0, yRow2], [x1, yRow2], {
      strokeColor: col, strokeWidth: 3.4,
    }));
    group.add(makeMergedMarkers(m.marker, [[mid, yRow2]], col, 0.062));
    const txt = flattenTex((await TexText.create(m.name, {
      fontSize: 19, color: COLORS.WHITE,
    })).nextTo([x1 + 0.08, yRow2], [1, 0], { buff: 0.04 }));
    group.add(txt);
  }

  return group;
}

export async function resultsSelectionBias(s) {
  const yBot = -1.62;
  const yTop = 1.38;
  const cxL = -2.92;
  const cxR = 3.58;

  // =========================================================================
  // STEP 0: Representative Distributions (Train & Test Match — Paper Fig. 3)
  // =========================================================================
  const distHdrRep = flattenTex((await TexText.create(
    String.raw`\textbf{Representative Regime}: Train \& Test Match`,
    { fontSize: 23, color: COLORS.WHITE },
  )).moveTo([0.33, 1.94]));

  const xOfZ = (z) => -5.32 + (z / 2.0) * 4.80;
  const yOfN = (n) => yBot + (n / 0.158) * (yTop - yBot);
  const nzPanel = await buildPanel({
    xLeft: -5.32, xRight: -0.52, yBot, yTop,
    xOf: xOfZ, yOf: yOfN,
    xTicks: [[0, "0.0"], [0.5, "0.5"], [1.0, "1.0"], [1.5, "1.5"], [2.0, "2.0"]],
    yTicks: [[0.05, "0.05"], [0.10, "0.10"], [0.15, "0.15"]],
    yAxisTex: "Normalized count", xAxisTex: "Redshift",
    isTexX: false, isTexY: false,
  });

  const xOfI = (mag) => 1.18 + ((mag - 17.2) / (26.5 - 17.2)) * 4.80;
  const yOfGZ = (col) => yBot + ((col - (-0.4)) / (4.8 - (-0.4))) * (yTop - yBot);
  const cmPanel = await buildPanel({
    xLeft: 1.18, xRight: 5.98, yBot, yTop,
    xOf: xOfI, yOf: yOfGZ,
    xTicks: [[18, "18"], [20, "20"], [22, "22"], [24, "24"], [26, "26"]],
    yTicks: [[0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4"]],
    yAxisTex: String.raw`g - z`, xAxisTex: String.raw`i\text{-band magnitude}`,
    isTexX: true, isTexY: true,
  });

  // Orange Test distribution (fixed across Step 0 and Click 1)
  const testHist = makeStepHistogram(NZ_REP, xOfZ, yOfN, {
    strokeColor: COLORS.ORANGE, strokeWidth: 3.2, fillOpacity: 0.10,
  });
  const testContours = new VGroup(...CM_REP.map((pts, idx) => makeClosedContour(pts, xOfI, yOfGZ, {
    strokeColor: COLORS.ORANGE, strokeWidth: 2.3 + idx * 0.25, fillOpacity: 0.06,
  })));

  // Blue Train distribution (starts matching Test identically at Step 0)
  const trainHist = makeStepHistogram(NZ_REP, xOfZ, yOfN, {
    strokeColor: COLORS.BLUE, strokeWidth: 2.6, fillOpacity: 0.14,
  });
  const trainContours = CM_REP.map((pts, idx) => makeClosedContour(pts, xOfI, yOfGZ, {
    strokeColor: COLORS.BLUE, strokeWidth: 2.1 + idx * 0.25, fillOpacity: 0.07,
  }));

  // Clean Train / Test legend at bottom
  const distLegend = new VGroup();
  const legY = -2.68;
  const swTrain = new Rectangle({
    width: 0.44, height: 0.18,
    fillColor: COLORS.BLUE, fillOpacity: 0.22, strokeColor: COLORS.BLUE, strokeWidth: 2.4,
  }).moveTo([-1.55, legY]);
  const lblTrain = flattenTex((await TexText.create("Training set", {
    fontSize: 21, color: COLORS.WHITE,
  })).nextTo(swTrain, [1, 0], { buff: 0.14 }));
  const swTest = new Rectangle({
    width: 0.44, height: 0.18,
    fillColor: COLORS.ORANGE, fillOpacity: 0.18, strokeColor: COLORS.ORANGE, strokeWidth: 2.6,
  }).moveTo([1.15, legY]);
  const lblTest = flattenTex((await TexText.create("Test set (representative)", {
    fontSize: 21, color: COLORS.WHITE,
  })).nextTo(swTest, [1, 0], { buff: 0.14 }));
  distLegend.add(swTrain, lblTrain, swTest, lblTest);

  const distAxesAll = new VGroup(
    nzPanel.frame, nzPanel.grid, nzPanel.ticks, nzPanel.labels,
    cmPanel.frame, cmPanel.grid, cmPanel.ticks, cmPanel.labels,
  );

  await s.play(
    new FadeIn(distHdrRep, { shift: [0, 0.08] }),
    new FadeIn(distAxesAll),
    new FadeIn(testHist.fill),
    new ShowCreation(testHist.outline),
    new FadeIn(testContours),
    new FadeIn(trainHist.fill),
    new ShowCreation(trainHist.outline),
    ...trainContours.map((c) => new FadeIn(c)),
    new FadeIn(distLegend, { shift: [0, 0.06] }),
    { runTime: 0.85 },
  );

  // =========================================================================
  // CLICK 1: Morph ONLY Blue Training Distribution -> HSC PDR2 Selection Bias
  // =========================================================================
  await s.next();

  const distHdrBias = flattenTex((await TexText.create(
    String.raw`\textbf{Spectroscopic Selection Bias}: Bright \& Low-$z$ Training Only (8.7\% retained)`,
    { fontSize: 22, color: COLORS.WHITE },
  )).moveTo([0.33, 1.94]));

  const trainHistBiased = makeStepHistogram(NZ_BIASED, xOfZ, yOfN, {
    strokeColor: COLORS.BLUE, strokeWidth: 2.8, fillOpacity: 0.18,
  });
  const trainContoursBiased = CM_BIASED.map((pts, idx) => makeClosedContour(pts, xOfI, yOfGZ, {
    strokeColor: COLORS.BLUE, strokeWidth: 2.3 + idx * 0.25, fillOpacity: 0.09,
  }));

  await s.play(
    new FadeOut(distHdrRep),
    new FadeIn(distHdrBias, { shift: [0, 0.06] }),
    new Transform(trainHist.fill, trainHistBiased.fill),
    new Transform(trainHist.outline, trainHistBiased.outline),
    ...trainContours.map((c, idx) => new Transform(c, trainContoursBiased[idx])),
    { runTime: 1.1 },
  );

  // =========================================================================
  // CLICK 2: Transition to Slide-12-Style Scaling Plots + Bespoke Baselines
  // =========================================================================
  await s.next();

  const distMobs = [
    distHdrBias, distAxesAll, distLegend,
    testHist.fill, testHist.outline, testContours,
    trainHist.fill, trainHist.outline, ...trainContours,
  ];

  // Slide-12-identical plain-meaning panel headers (no * footnote on Slide 13)
  const hdrLeftTop = flattenTex((await Tex.create(
    String.raw`\mathcal{L}_{\mathrm{CDE}}`,
    { fontSize: 27, color: COLORS.WHITE },
  )).moveTo([cxL, 2.02]));
  const hdrLeftSub = flattenTex((await TexText.create(
    String.raw`Calibration \& accuracy of full PDFs (lower is better)`,
    { fontSize: 18, color: COLORS.GREY_B },
  )).moveTo([cxL, 1.66]));

  const hdrRightTop = flattenTex((await Tex.create(
    String.raw`\sigma_{\mathrm{IQR}}`,
    { fontSize: 27, color: COLORS.WHITE },
  )).moveTo([cxR, 2.02]));
  const hdrRightSub = flattenTex((await TexText.create(
    "Spread of point predictions (lower is better)",
    { fontSize: 18, color: COLORS.GREY_B },
  )).moveTo([cxR, 1.66]));

  const logMax = Math.log10(N_TRAIN[N_TRAIN.length - 1]);
  const xOfL = (n) => -5.32 + 0.24 + (Math.log10(n) / logMax) * (4.80 - 0.60);
  const yOfL = (v) => yBot + ((v - (-16.3)) / (-3.5 - (-16.3))) * (yTop - yBot);
  const xOfR = (n) => 1.18 + 0.24 + (Math.log10(n) / logMax) * (4.80 - 0.50);
  const yOfR = (v) => yBot + ((Math.log10(v) - Math.log10(1.18)) / (Math.log10(4.45) - Math.log10(1.18))) * (yTop - yBot);

  const xTicksScale = [[1, "1k"], [5, "5k"], [10, "10k"], [20, "20k"], [35.011, "35k"]];

  const leftPanel = await buildPanel({
    xLeft: -5.32, xRight: -0.52, yBot, yTop,
    xOf: xOfL, yOf: yOfL,
    xTicks: xTicksScale,
    yTicks: [[-15, "-15"], [-10, "-10"], [-5, "-5"]],
    yAxisTex: String.raw`\mathcal{L}_{\mathrm{CDE}}`,
    xAxisTex: "Biased Training Set Size",
    isTexX: false, isTexY: true,
  });

  const rightPanel = await buildPanel({
    xLeft: 1.18, xRight: 5.98, yBot, yTop,
    xOf: xOfR, yOf: yOfR,
    xTicks: xTicksScale,
    yTicks: [[1.5, "1.5"], [2, "2"], [2.5, "2.5"], [3, "3"], [4, "4"]],
    yAxisTex: String.raw`\sigma_{\mathrm{IQR}}\;[10^{-2}]`,
    xAxisTex: "Biased Training Set Size",
    isTexX: false, isTexY: true,
  });

  const scalingLegend = await buildScalingLegend(-2.54, -2.88);

  const bespokeCurves = [];
  const bespokeMarkers = [];
  for (const m of BESPOKE) {
    const col = COLORS[m.colorKey];
    const ptsL = N_TRAIN.map((n, i) => [xOfL(n), yOfL(m.cde[i])]);
    const ptsR = N_TRAIN.map((n, i) => [xOfR(n), yOfR(m.sig[i])]);
    bespokeCurves.push(makeMergedDashed(ptsL, col, 2.5, 0.22, 0.13));
    bespokeCurves.push(makeMergedDashed(ptsR, col, 2.5, 0.22, 0.13));
    bespokeMarkers.push(makeMergedMarkers(m.marker, ptsL, col, 0.068));
    bespokeMarkers.push(makeMergedMarkers(m.marker, ptsR, col, 0.068));
  }

  // Neutral grey horizontal dashed plateau lines at best full-catalog bespoke baselines
  // Left: CMNN -12.07 | Right: CMNN 1.72
  const plateauYL = yOfL(-12.07);
  const plateauLineL = makeMergedDashed(
    [[-5.32, plateauYL], [-0.52, plateauYL]],
    COLORS.GREY_B, 1.7, 0.22, 0.14, 0.78,
  );
  const plateauTagL = flattenTex((await Tex.create("-12.07", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([xOfL(3.2), plateauYL + 0.18]));

  const plateauYR = yOfR(1.72);
  const plateauLineR = makeMergedDashed(
    [[1.18, plateauYR], [5.98, plateauYR]],
    COLORS.GREY_B, 1.7, 0.22, 0.14, 0.78,
  );
  const plateauTagR = flattenTex((await Tex.create("1.72", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([xOfR(2.8), plateauYR + 0.18]));

  // Vertical spread bracket between FlexZBoost (-6.66) and CMNN (-12.07) at 35k
  const brkX = -0.68;
  const yFlex = yOfL(-6.66);
  const yCmnn = yOfL(-12.07);
  const bespokeBracket = makeVerticalBracket(brkX, yCmnn, yFlex, COLORS.GREY_B, 2.4, 0.09);

  const spreadLine1 = await TexText.create(
    String.raw`\textbf{5.41-unit}`,
    { fontSize: 19, color: COLORS.GREY_B },
  );
  const spreadLine2 = await TexText.create(
    "spread",
    { fontSize: 19, color: COLORS.GREY_B },
  );
  spreadLine2.nextTo(spreadLine1, [0, -1], { buff: 0.05 });
  const bespokeSpreadLbl = flattenTex(new VGroup(spreadLine1, spreadLine2).moveTo([-1.66, 0.44]));
  const bespokePtr = new Arrow(
    [bespokeSpreadLbl.getRight()[0] + 0.05, 0.44],
    [brkX - 0.05, 0.44],
    { buff: 0.02, thickness: 1.9, fillColor: COLORS.GREY_B },
  );

  await s.play(...distMobs.map((m) => new FadeOut(m)), { runTime: 0.40 });

  await s.play(
    new FadeIn(hdrLeftTop, { shift: [0, 0.06] }),
    new FadeIn(hdrLeftSub, { shift: [0, 0.05] }),
    new FadeIn(hdrRightTop, { shift: [0, 0.06] }),
    new FadeIn(hdrRightSub, { shift: [0, 0.05] }),
    new FadeIn(leftPanel.frame),
    new FadeIn(rightPanel.frame),
    new FadeIn(leftPanel.grid),
    new FadeIn(rightPanel.grid),
    new FadeIn(leftPanel.ticks),
    new FadeIn(rightPanel.ticks),
    new FadeIn(leftPanel.labels),
    new FadeIn(rightPanel.labels),
    new FadeIn(scalingLegend),
    ...bespokeCurves.map((c) => new ShowCreation(c)),
    ...bespokeMarkers.map((mk) => new FadeIn(mk)),
    new ShowCreation(plateauLineL),
    new FadeIn(plateauTagL),
    new ShowCreation(plateauLineR),
    new FadeIn(plateauTagR),
    new ShowCreation(bespokeBracket),
    new GrowArrow(bespokePtr),
    new FadeIn(bespokeSpreadLbl),
    { runTime: 0.95 },
  );

  // =========================================================================
  // CLICK 3: Frozen TFMs Track Tightly Together (0.29-Unit Spread)
  // =========================================================================
  await s.next();

  const tfmCurves = [];
  const tfmMarkers = [];
  for (const m of TFMS) {
    const col = COLORS[m.colorKey];
    const ptsL = N_TRAIN.map((n, i) => [xOfL(n), yOfL(m.cde[i])]);
    const ptsR = N_TRAIN.map((n, i) => [xOfR(n), yOfR(m.sig[i])]);
    tfmCurves.push(new Polyline(ptsL, { strokeColor: col, strokeWidth: 3.5 }));
    tfmCurves.push(new Polyline(ptsR, { strokeColor: col, strokeWidth: 3.5 }));
    tfmMarkers.push(makeMergedMarkers(m.marker, ptsL, col, 0.072));
    tfmMarkers.push(makeMergedMarkers(m.marker, ptsR, col, 0.072));
  }

  // Tight 0.29-unit TFM spread bracket at 35k (-14.97 to -15.26) in crisp black / dark grey
  const yKumo = yOfL(-14.97);
  const yLimix = yOfL(-15.26);
  const tfmBracket = makeVerticalBracket(brkX, yLimix - 0.04, yKumo + 0.04, COLORS.WHITE, 2.5, 0.09);

  const tfmSpreadLbl = flattenTex((await TexText.create(
    String.raw`\textbf{0.29-unit spread}`,
    { fontSize: 18, color: COLORS.WHITE },
  )).moveTo([-1.78, -0.92]));
  const tfmSpreadArrow = new Arrow(
    [tfmSpreadLbl.getRight()[0] + 0.04, -0.97],
    [brkX - 0.12, (yKumo + yLimix) / 2 + 0.06],
    { buff: 0.02, thickness: 1.9, fillColor: COLORS.GREY_A },
  );
  const tagBestL = flattenTex((await Tex.create(String.raw`\mathbf{-15.26}`, {
    fontSize: 18, color: COLORS.WHITE,
  })).moveTo([xOfL(21), -1.50]));

  // Right panel: LimiX-2 1.43 endpoint highlight + learned prior callout in dark grey / black
  const ptBestR = [xOfR(35.011), yOfR(1.43)];
  const ringBestR = new Circle({
    radius: 0.14, arcCenter: ptBestR,
    strokeColor: COLORS.WHITE, strokeWidth: 2.2, fillOpacity: 0,
  });
  const tagBestR = flattenTex((await Tex.create(String.raw`\mathbf{1.43}`, {
    fontSize: 19, color: COLORS.WHITE,
  })).moveTo([xOfR(22), yOfR(1.27)]));

  const priorLine1 = await TexText.create(
    String.raw`\textbf{Learned prior} prevents`,
    { fontSize: 20, color: COLORS.WHITE },
  );
  const priorLine2 = await TexText.create(
    "catastrophic extrapolation",
    { fontSize: 20, color: COLORS.GREY_A },
  );
  priorLine2.nextTo(priorLine1, [0, -1], { buff: 0.06 });
  const priorCallout = flattenTex(new VGroup(priorLine1, priorLine2).moveTo([4.48, 0.84]));

  await s.play(
    ...tfmCurves.map((c) => new ShowCreation(c)),
    ...tfmMarkers.map((mk) => new FadeIn(mk)),
    { runTime: 0.90 },
  );
  await s.play(
    new ShowCreation(tfmBracket),
    new GrowArrow(tfmSpreadArrow),
    new FadeIn(tfmSpreadLbl, { shift: [0, 0.05] }),
    new FadeIn(tagBestL, { shift: [0, 0.04] }),
    new ShowCreation(ringBestR),
    new FadeIn(tagBestR, { shift: [0, 0.05] }),
    new FadeIn(priorCallout, { shift: [0, 0.08] }),
    { runTime: 0.65 },
  );
}
