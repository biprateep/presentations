// Slide 12: Results — 40x Sample Efficiency (Representative LSST DESC DC1)
// 3 states (2 clicks):
//   Step 0: Plain-meaning metric headers (no equations) + dual-panel log-x axes + legend
//   Click 1: Bespoke Optuna-tuned baselines (dashed) + grey plateau lines on BOTH panels
//   Click 2: Frozen TFMs (solid) + dark-grey/black 1k & 43k callouts on BOTH panels
import {
  Arrow, Circle, COLORS, FadeIn, GrowArrow, Line, Polyline, Rectangle,
  ShowCreation, SurroundingRectangle, Tex, TexText, VGroup, VMobject,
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

// Exact published DC1 representative scaling curves (Paper Fig. 1 & Table 1)
const N_TRAIN = [1, 5, 10, 15, 20, 30, 43.486];

const BESPOKE = [
  {
    name: "FlexZBoost",
    colorKey: "BLUE",
    marker: "v",
    cde: [-6.60, -8.40, -9.20, -9.75, -10.00, -10.45, -10.87],
    sig: [2.36, 1.96, 1.80, 1.80, 1.76, 1.70, 1.67],
  },
  {
    name: "CMNN",
    colorKey: "ORANGE",
    marker: "d",
    cde: [-6.65, -8.80, -9.60, -10.10, -10.45, -10.85, -11.23],
    sig: [2.66, 2.03, 1.92, 1.84, 1.79, 1.72, 1.72],
  },
  {
    name: "GPz",
    colorKey: "GREEN",
    marker: "s",
    cde: [-5.20, -8.20, -9.50, -10.15, -10.40, -10.85, -11.21],
    sig: [3.30, 2.36, 2.07, 1.96, 1.93, 1.87, 1.82],
  },
];

const TFMS = [
  {
    name: "LimiX-2",
    colorKey: "RED",
    marker: "o",
    cde: [-11.62, -13.78, -14.42, -14.72, -14.90, -15.05, -15.15],
    sig: [1.67, 1.46, 1.41, 1.38, 1.37, 1.36, 1.35],
  },
  {
    name: "TabPFN-3.5",
    colorKey: "PURPLE",
    marker: "s",
    cde: [-11.21, -13.52, -14.22, -14.60, -14.85, -15.10, -15.30],
    sig: [1.73, 1.51, 1.44, 1.42, 1.41, 1.39, 1.38],
  },
  {
    name: "Kumo",
    colorKey: "MAROON",
    marker: "^",
    cde: [-11.30, -13.38, -13.98, -14.30, -14.50, -14.76, -14.95],
    sig: [1.70, 1.51, 1.45, 1.43, 1.42, 1.41, 1.40],
  },
];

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

async function buildLogPanel({
  xLeft, xRight, yBot, yTop,
  xTicks, yTicks, yMin, yMax, logY = false,
  yAxisTex, xAxisLabel,
}) {
  const padX = 0.24;
  const maxN = N_TRAIN[N_TRAIN.length - 1];
  const logMax = Math.log10(maxN);
  const xOf = (n) => xLeft + padX + (Math.log10(n) / logMax) * (xRight - xLeft - 2 * padX);
  const yOf = (v) => {
    const frac = logY
      ? (Math.log10(v) - Math.log10(yMin)) / (Math.log10(yMax) - Math.log10(yMin))
      : (v - yMin) / (yMax - yMin);
    return yBot + frac * (yTop - yBot);
  };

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
      fontSize: 20, color: COLORS.GREY_B,
    })).moveTo([xOf(val), yBot - 0.22]));
    labels.add(lbl);
  }
  for (const [val, txt] of yTicks) {
    const lbl = flattenTex((await Tex.create(txt, {
      fontSize: 20, color: COLORS.GREY_B,
    })).moveTo([xLeft - 0.30, yOf(val)]));
    labels.add(lbl);
  }

  const xTitle = flattenTex((await TexText.create(xAxisLabel, {
    fontSize: 21, color: COLORS.WHITE,
  })).moveTo([cx, yBot - 0.52]));
  labels.add(xTitle);

  const yTitle = flattenTex((await Tex.create(yAxisTex, {
    fontSize: 24, color: COLORS.WHITE,
  })).rotate(Math.PI / 2).moveTo([xLeft - 0.86, cy]));
  labels.add(yTitle);

  return { frame, grid, ticks, labels, xOf, yOf };
}

async function buildLegend(yRow1, yRow2) {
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

export async function resultsRepresentative(s) {
  // =========================================================================
  // STEP 0: Plain-Meaning Metric Headers + Dual-Panel Log-X Axes + Legend
  // =========================================================================
  const cxL = -2.92;
  const cxR = 3.58;

  const hdrLeftTop = flattenTex((await Tex.create(
    String.raw`\mathcal{L}_{\mathrm{CDE}}^*`,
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

  const yBot = -1.62;
  const yTop = 1.38;
  const xTicks = [[1, "1k"], [5, "5k"], [10, "10k"], [20, "20k"], [43.486, "43k"]];

  const leftPanel = await buildLogPanel({
    xLeft: -5.32, xRight: -0.52, yBot, yTop,
    xTicks,
    yTicks: [[-15, "-15"], [-10, "-10"], [-5, "-5"]],
    yMin: -16.3, yMax: -4.4, logY: false,
    yAxisTex: String.raw`\mathcal{L}_{\mathrm{CDE}}`,
    xAxisLabel: "Training Set Size",
  });

  const rightPanel = await buildLogPanel({
    xLeft: 1.18, xRight: 5.98, yBot, yTop,
    xTicks,
    yTicks: [[1.5, "1.5"], [2, "2"], [2.5, "2.5"], [3, "3"]],
    yMin: 1.15, yMax: 3.55, logY: true,
    yAxisTex: String.raw`\sigma_{\mathrm{IQR}}\;[10^{-2}]`,
    xAxisLabel: "Training Set Size",
  });

  // Kept strictly above y = -3.05 so HTML footnote at top: 1000px has generous room
  const legend = await buildLegend(-2.54, -2.88);

  await s.play(
    new FadeIn(hdrLeftTop, { shift: [0, 0.08] }),
    new FadeIn(hdrLeftSub, { shift: [0, 0.06] }),
    new FadeIn(hdrRightTop, { shift: [0, 0.08] }),
    new FadeIn(hdrRightSub, { shift: [0, 0.06] }),
    new ShowCreation(leftPanel.frame),
    new ShowCreation(rightPanel.frame),
    new FadeIn(leftPanel.grid),
    new FadeIn(rightPanel.grid),
    new FadeIn(leftPanel.ticks),
    new FadeIn(rightPanel.ticks),
    new FadeIn(leftPanel.labels),
    new FadeIn(rightPanel.labels),
    new FadeIn(legend, { shift: [0, 0.08] }),
    { runTime: 0.85 },
  );

  // =========================================================================
  // CLICK 1: Bespoke Optuna-Tuned Baselines + Neutral Grey Plateau Lines
  // =========================================================================
  await s.next();

  const bespokeCurves = [];
  const bespokeMarkers = [];
  for (const m of BESPOKE) {
    const col = COLORS[m.colorKey];
    const ptsL = N_TRAIN.map((n, i) => [leftPanel.xOf(n), leftPanel.yOf(m.cde[i])]);
    const ptsR = N_TRAIN.map((n, i) => [rightPanel.xOf(n), rightPanel.yOf(m.sig[i])]);
    bespokeCurves.push(makeMergedDashed(ptsL, col, 2.5, 0.22, 0.13));
    bespokeCurves.push(makeMergedDashed(ptsR, col, 2.5, 0.22, 0.13));
    bespokeMarkers.push(makeMergedMarkers(m.marker, ptsL, col, 0.068));
    bespokeMarkers.push(makeMergedMarkers(m.marker, ptsR, col, 0.068));
  }

  // Neutral grey horizontal dashed plateau lines at best full-catalog bespoke baselines
  // Left: CMNN -11.23 | Right: FlexZBoost 1.67
  const plateauYL = leftPanel.yOf(-11.23);
  const plateauLineL = makeMergedDashed(
    [[-5.32, plateauYL], [-0.52, plateauYL]],
    COLORS.GREY_B, 1.7, 0.22, 0.14, 0.78,
  );
  const plateauTagL = flattenTex((await Tex.create("-11.23", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([leftPanel.xOf(3.8), plateauYL + 0.18]));

  const plateauYR = rightPanel.yOf(1.67);
  const plateauLineR = makeMergedDashed(
    [[1.18, plateauYR], [5.98, plateauYR]],
    COLORS.GREY_B, 1.7, 0.22, 0.14, 0.78,
  );
  const plateauTagR = flattenTex((await Tex.create("1.67", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([rightPanel.xOf(3.4), plateauYR + 0.18]));

  await s.play(
    ...bespokeCurves.map((c) => new ShowCreation(c)),
    ...bespokeMarkers.map((mk) => new FadeIn(mk)),
    { runTime: 0.95 },
  );
  await s.play(
    new ShowCreation(plateauLineL),
    new FadeIn(plateauTagL, { shift: [0, 0.05] }),
    new ShowCreation(plateauLineR),
    new FadeIn(plateauTagR, { shift: [0, 0.05] }),
    { runTime: 0.50 },
  );

  // =========================================================================
  // CLICK 2: Frozen TFMs (Solid) + Dark-Grey/Black Callouts on BOTH Panels
  // =========================================================================
  await s.next();

  const tfmCurves = [];
  const tfmMarkers = [];
  const tfm1kPtsL = [];
  const tfm1kPtsR = [];
  for (const m of TFMS) {
    const col = COLORS[m.colorKey];
    const ptsL = N_TRAIN.map((n, i) => [leftPanel.xOf(n), leftPanel.yOf(m.cde[i])]);
    const ptsR = N_TRAIN.map((n, i) => [rightPanel.xOf(n), rightPanel.yOf(m.sig[i])]);
    tfmCurves.push(new Polyline(ptsL, { strokeColor: col, strokeWidth: 3.5 }));
    tfmCurves.push(new Polyline(ptsR, { strokeColor: col, strokeWidth: 3.5 }));
    tfmMarkers.push(makeMergedMarkers(m.marker, ptsL, col, 0.072));
    tfmMarkers.push(makeMergedMarkers(m.marker, ptsR, col, 0.072));
    tfm1kPtsL.push(ptsL[0]);
    tfm1kPtsR.push(ptsR[0]);
  }

  // Left panel 1k highlight box + 40x callout (dark grey / black — never red!)
  const box1kL = new SurroundingRectangle(
    new Polyline(tfm1kPtsL, { strokeWidth: 0, fillOpacity: 0 }),
    { buff: 0.16, color: COLORS.WHITE, strokeWidth: 2.4 },
  );
  const effL1 = await TexText.create(
    String.raw`\textbf{1k TFM} $\approx$ 43k bespoke`,
    { fontSize: 18, color: COLORS.WHITE },
  );
  const effL2 = await TexText.create(
    String.raw`\textbf{40$\times$ less data}`,
    { fontSize: 18, color: COLORS.GREY_A },
  );
  effL2.nextTo(effL1, [0, -1], { buff: 0.05 });
  const effLabelL = flattenTex(new VGroup(effL1, effL2).moveTo([-4.12, -1.32]));
  const effArrowL = new Arrow(
    [box1kL.getBottom()[0] + 0.08, effLabelL.getTop()[1] + 0.04],
    [box1kL.getBottom()[0] + 0.02, box1kL.getBottom()[1] - 0.04],
    { buff: 0.02, thickness: 2.1, fillColor: COLORS.GREY_A },
  );

  // Left panel 43k endpoint highlight (-15.30) in dark grey / black
  const ptBestL = [leftPanel.xOf(43.486), leftPanel.yOf(-15.30)];
  const ringBestL = new Circle({
    radius: 0.14, arcCenter: ptBestL,
    strokeColor: COLORS.WHITE, strokeWidth: 2.2, fillOpacity: 0,
  });
  const tagBestL = flattenTex((await Tex.create(String.raw`\mathbf{-15.30}`, {
    fontSize: 20, color: COLORS.WHITE,
  })).moveTo([leftPanel.xOf(21), leftPanel.yOf(-12.70)]));
  const arrowBestL = new Arrow(
    [tagBestL.getBottom()[0] + 0.12, tagBestL.getBottom()[1] - 0.04],
    [ptBestL[0] - 0.09, ptBestL[1] + 0.12],
    { buff: 0.02, thickness: 1.9, fillColor: COLORS.GREY_A },
  );

  // Right panel matching 1k highlight box + 40x callout (dark grey / black!)
  const box1kR = new SurroundingRectangle(
    new Polyline(tfm1kPtsR, { strokeWidth: 0, fillOpacity: 0 }),
    { buff: 0.15, color: COLORS.WHITE, strokeWidth: 2.4 },
  );
  const effR1 = await TexText.create(
    String.raw`\textbf{1k TFM} $\approx$ 43k bespoke`,
    { fontSize: 18, color: COLORS.WHITE },
  );
  const effR2 = await TexText.create(
    String.raw`\textbf{40$\times$ less data}`,
    { fontSize: 18, color: COLORS.GREY_A },
  );
  effR2.nextTo(effR1, [0, -1], { buff: 0.05 });
  const effLabelR = flattenTex(new VGroup(effR1, effR2).moveTo([2.36, -1.32]));
  const effArrowR = new Arrow(
    [box1kR.getBottom()[0] + 0.08, effLabelR.getTop()[1] + 0.04],
    [box1kR.getBottom()[0] + 0.02, box1kR.getBottom()[1] - 0.04],
    { buff: 0.02, thickness: 2.1, fillColor: COLORS.GREY_A },
  );

  // Right panel 43k endpoint highlight (1.35, -20% spread) in dark grey / black
  const ptBestR = [rightPanel.xOf(43.486), rightPanel.yOf(1.35)];
  const ringBestR = new Circle({
    radius: 0.14, arcCenter: ptBestR,
    strokeColor: COLORS.WHITE, strokeWidth: 2.2, fillOpacity: 0,
  });
  const tagBestR = flattenTex((await TexText.create(
    String.raw`\textbf{1.35} ($-$20\% spread)`,
    { fontSize: 18, color: COLORS.WHITE },
  )).moveTo([4.76, -1.44]));

  await s.play(
    ...tfmCurves.map((c) => new ShowCreation(c)),
    ...tfmMarkers.map((mk) => new FadeIn(mk)),
    { runTime: 0.90 },
  );
  await s.play(
    new ShowCreation(box1kL),
    new GrowArrow(effArrowL),
    new FadeIn(effLabelL, { shift: [0, 0.06] }),
    new ShowCreation(ringBestL),
    new GrowArrow(arrowBestL),
    new FadeIn(tagBestL, { shift: [0, 0.05] }),
    new ShowCreation(box1kR),
    new GrowArrow(effArrowR),
    new FadeIn(effLabelR, { shift: [0, 0.06] }),
    new ShowCreation(ringBestR),
    new FadeIn(tagBestR, { shift: [0, 0.05] }),
    { runTime: 0.65 },
  );
}
