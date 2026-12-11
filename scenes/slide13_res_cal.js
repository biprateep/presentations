// Slide 14: Results — In-Context Calibration (LimiX-2 vs. CMNN 7x5 Heatmaps)
// 3 states (2 clicks):
//   Step 0: Concise in-context prompt schematic ([Biased] + [Tiny Cal] -> TFM ≈ Unbiased)
//   Click 1: 3-panel 7x5 Paper Fig. 2 heatmaps (LimiX-2, CMNN, LimiX-2 - CMNN, 35/35 wins)
//   Click 2: Dark-grey/black highlights showing BOTH 1k+1k beats 35k+10k AND recovery of unbiased ceiling
import {
  Arrow, clip, COLORS, colorToRgb, FadeIn, FadeOut, GrowArrow,
  interpolateColor, Rectangle, ShowCreation, Tex, TexText,
  VGroup, VMobject,
} from "../motion/index.js";

const N_TRAIN_LABELS = ["1", "5", "10", "15", "20", "30", "35"];
const N_CAL_LABELS = ["0", "1", "2", "5", "10"];

// Exact published cell values from Paper Fig. 2 (matrix_limix_vs_cmnn.png)
// Rows ordered bottom-to-top: N_cal = 0, 1, 2, 5, 10k
// Cols ordered left-to-right: N_train = 1, 5, 10, 15, 20, 30, 35k
const LIMIX_GRID = [
  [-11.7, -13.9, -14.5, -14.8, -15.1, -15.2, -15.3],
  [-13.3, -14.4, -14.8, -15.0, -15.2, -15.3, -15.3],
  [-13.8, -14.6, -15.0, -15.1, -15.3, -15.4, -15.4],
  [-14.4, -14.9, -15.1, -15.3, -15.4, -15.5, -15.5],
  [-14.7, -15.1, -15.2, -15.4, -15.4, -15.5, -15.6],
];

const CMNN_GRID = [
  [-7.1, -9.1, -10.6, -11.1, -11.5, -11.9, -12.1],
  [-8.0, -9.5, -10.7, -11.2, -11.5, -12.0, -12.1],
  [-8.4, -9.7, -10.8, -11.2, -11.6, -12.0, -12.1],
  [-9.0, -10.0, -10.9, -11.3, -11.7, -12.0, -12.2],
  [-9.4, -10.3, -11.1, -11.4, -11.7, -12.1, -12.2],
];

const DIFF_GRID = [
  [-4.7, -4.8, -3.9, -3.7, -3.6, -3.2, -3.2],
  [-5.3, -4.9, -4.1, -3.8, -3.6, -3.3, -3.2],
  [-5.4, -4.9, -4.2, -3.9, -3.7, -3.4, -3.3],
  [-5.4, -4.8, -4.2, -3.9, -3.7, -3.4, -3.3],
  [-5.4, -4.8, -4.1, -4.0, -3.7, -3.4, -3.4],
];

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

// Clean geometric vector stroke numerals (0-9, -, .) merged into 2 VMobjects/panel
const GLYPH_STROKES = {
  "-": [[[0.10, 0.50], [0.90, 0.50]]],
  ".": [[[0.50, 0.00], [0.50, 0.13]]],
  "0": [[[0.22, 1.0], [0.78, 1.0], [0.92, 0.76], [0.92, 0.24], [0.78, 0.0], [0.22, 0.0], [0.08, 0.24], [0.08, 0.76], [0.22, 1.0]]],
  "1": [[[0.24, 0.80], [0.56, 1.0], [0.56, 0.0]]],
  "2": [[[0.10, 0.80], [0.30, 1.0], [0.76, 1.0], [0.92, 0.72], [0.08, 0.0], [0.94, 0.0]]],
  "3": [[[0.12, 0.90], [0.86, 1.0], [0.86, 0.62], [0.42, 0.52], [0.90, 0.36], [0.90, 0.12], [0.68, 0.0], [0.10, 0.08]]],
  "4": [[[0.72, 0.0], [0.72, 1.0], [0.06, 0.30], [0.96, 0.30]]],
  "5": [[[0.88, 1.0], [0.14, 1.0], [0.14, 0.56], [0.78, 0.56], [0.92, 0.34], [0.76, 0.0], [0.10, 0.06]]],
  "6": [[[0.80, 1.0], [0.12, 0.66], [0.12, 0.0], [0.88, 0.0], [0.88, 0.52], [0.12, 0.52]]],
  "7": [[[0.08, 1.0], [0.92, 1.0], [0.34, 0.0]]],
  "8": [[[0.14, 0.52], [0.14, 1.0], [0.86, 1.0], [0.86, 0.52], [0.14, 0.52], [0.10, 0.0], [0.90, 0.0], [0.86, 0.52]]],
  "9": [[[0.20, 0.0], [0.88, 0.34], [0.88, 1.0], [0.12, 1.0], [0.12, 0.48], [0.88, 0.48]]],
};

function glyphWidth(ch, scale = 1) {
  if (ch === "-") return 0.056 * scale;
  if (ch === ".") return 0.026 * scale;
  if (ch === "1") return 0.064 * scale;
  return 0.072 * scale;
}

function appendStrokeText(vm, text, cx, cy, charH = 0.138, gap = 0.022) {
  const scale = charH / 0.138;
  const widths = [...text].map((ch) => glyphWidth(ch, scale));
  const totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, widths.length - 1) * gap;
  let xCursor = cx - totalW / 2;
  const yBase = cy - charH / 2;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const w = widths[i];
    const strokes = GLYPH_STROKES[ch] || [];
    for (const poly of strokes) {
      vm.startNewPath([xCursor + poly[0][0] * w, yBase + poly[0][1] * charH]);
      for (let k = 1; k < poly.length; k++) {
        vm.addLineTo([xCursor + poly[k][0] * w, yBase + poly[k][1] * charH]);
      }
    }
    xCursor += w + gap;
  }
}

// Multi-stop ramp interpolation over theme COLORS.* (zero raw hex)
function sampleRamp(stops, t) {
  const u = clip(t, 0, 1);
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (u <= t1 || i === stops.length - 2) {
      const local = t1 === t0 ? 0 : (u - t0) / (t1 - t0);
      return interpolateColor(c0, c1, clip(local, 0, 1));
    }
  }
  return stops[stops.length - 1][1];
}

// Piecewise-linear CDE norm matching Paper Fig. 2's quantile-stretched colorbar
const CDE_KNOTS = [-15.6, -15.2, -14.6, -12.0, -11.0, -7.1];
function normCde(val) {
  if (val <= CDE_KNOTS[0]) return 0;
  const last = CDE_KNOTS.length - 1;
  if (val >= CDE_KNOTS[last]) return 1;
  for (let i = 0; i < last; i++) {
    if (val <= CDE_KNOTS[i + 1]) {
      const frac = (val - CDE_KNOTS[i]) / (CDE_KNOTS[i + 1] - CDE_KNOTS[i]);
      return (i + frac) / last;
    }
  }
  return 1;
}

function getCdeStops() {
  return [
    [0.00, interpolateColor(COLORS.WHITE, COLORS.PURPLE_E, 0.25)],
    [0.25, COLORS.PURPLE_E],
    [0.50, COLORS.BLUE],
    [0.75, COLORS.TEAL_C],
    [1.00, interpolateColor(COLORS.GREEN_A, COLORS.BLACK, 0.62)],
  ];
}

function getDiffStops() {
  return [
    [0.00, interpolateColor(COLORS.WHITE, COLORS.PURPLE_E, 0.30)],
    [0.35, COLORS.RED_D],
    [0.70, COLORS.ORANGE],
    [1.00, interpolateColor(COLORS.ORANGE, COLORS.BLACK, 0.80)],
  ];
}

function isDarkFill(fillHex) {
  const [r, g, b] = colorToRgb(fillHex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 0.50;
}

// Crisp high-contrast double-stroke dark/white highlight frame (no red/orange!)
function makeContrastFrame(width, height, center, outerWidth = 4.6, innerWidth = 2.0) {
  return new VGroup(
    new Rectangle({
      width, height,
      strokeColor: COLORS.WHITE, strokeWidth: outerWidth, fillOpacity: 0,
    }).moveTo(center),
    new Rectangle({
      width: width - 0.04, height: height - 0.04,
      strokeColor: COLORS.BLACK, strokeWidth: innerWidth, fillOpacity: 0,
    }).moveTo(center),
  );
}

async function buildHeatmapPanel({
  grid, xLeft, yBot, cellW, cellH, title, colorFn, showYTicks = false,
}) {
  const nRows = grid.length;
  const nCols = grid[0].length;
  const panelW = nCols * cellW;
  const panelH = nRows * cellH;
  const cx = xLeft + panelW / 2;
  const cy = yBot + panelH / 2;

  const group = new VGroup();
  const cellCenters = Array.from({ length: nRows }, () => Array(nCols));

  const fillBuckets = new Map();
  const lightDigits = new VMobject({
    strokeColor: COLORS.BLACK, strokeWidth: 1.55, fillOpacity: 0,
  });
  const darkDigits = new VMobject({
    strokeColor: COLORS.WHITE, strokeWidth: 1.55, fillOpacity: 0,
  });

  const hw = (cellW + 0.005) / 2;
  const hh = (cellH + 0.005) / 2;

  for (let r = 0; r < nRows; r++) {
    for (let c = 0; c < nCols; c++) {
      const val = grid[r][c];
      const fill = colorFn(val);
      const px = xLeft + (c + 0.5) * cellW;
      const py = yBot + (r + 0.5) * cellH;
      cellCenters[r][c] = [px, py];

      if (!fillBuckets.has(fill)) {
        fillBuckets.set(fill, new VMobject({
          fillColor: fill, fillOpacity: 1, strokeWidth: 0,
        }));
      }
      const bucket = fillBuckets.get(fill);
      bucket.startNewPath([px - hw, py - hh]);
      bucket.addLineTo([px + hw, py - hh]);
      bucket.addLineTo([px + hw, py + hh]);
      bucket.addLineTo([px - hw, py + hh]);
      bucket.addLineTo([px - hw, py - hh]);

      appendStrokeText(isDarkFill(fill) ? lightDigits : darkDigits, val.toFixed(1), px, py);
    }
  }

  for (const bucket of fillBuckets.values()) group.add(bucket);

  const cellGrid = new VMobject({
    strokeColor: COLORS.BLACK, strokeWidth: 1.0, fillOpacity: 0,
  });
  for (let c = 1; c < nCols; c++) {
    const gx = xLeft + c * cellW;
    cellGrid.startNewPath([gx, yBot]);
    cellGrid.addLineTo([gx, yBot + panelH]);
  }
  for (let r = 1; r < nRows; r++) {
    const gy = yBot + r * cellH;
    cellGrid.startNewPath([xLeft, gy]);
    cellGrid.addLineTo([xLeft + panelW, gy]);
  }
  group.add(cellGrid);

  if (lightDigits.points.length) group.add(lightDigits);
  if (darkDigits.points.length) group.add(darkDigits);

  const border = new Rectangle({
    width: panelW, height: panelH,
    strokeColor: COLORS.WHITE, strokeWidth: 2.0, fillOpacity: 0,
  }).moveTo([cx, cy]);
  group.add(border);

  const titleMob = flattenTex((await TexText.create(title, {
    fontSize: 23, color: COLORS.WHITE,
  })).moveTo([cx, yBot + panelH + 0.22]));
  group.add(titleMob);

  const tickDigits = new VMobject({
    strokeColor: COLORS.GREY_B, strokeWidth: 1.5, fillOpacity: 0,
  });
  for (let c = 0; c < nCols; c++) {
    const px = xLeft + (c + 0.5) * cellW;
    appendStrokeText(tickDigits, N_TRAIN_LABELS[c], px, yBot - 0.20, 0.145, 0.024);
  }
  if (showYTicks) {
    for (let r = 0; r < nRows; r++) {
      const py = yBot + (r + 0.5) * cellH;
      appendStrokeText(tickDigits, N_CAL_LABELS[r], xLeft - 0.25, py, 0.145, 0.024);
    }
  }
  group.add(tickDigits);

  return { group, cellCenters };
}

async function buildColorbar({ xLeft, xRight, yMid, height, stops, ticks, labelTex }) {
  const barGroup = new VGroup();
  const nStrips = 12;
  const totalW = xRight - xLeft;
  const stripW = totalW / nStrips;

  for (let i = 0; i < nStrips; i++) {
    const t = (i + 0.5) / nStrips;
    const col = sampleRamp(stops, t);
    const strip = new Rectangle({
      width: stripW + 0.015, height,
      fillColor: col, fillOpacity: 1, strokeWidth: 0,
    }).moveTo([xLeft + (i + 0.5) * stripW, yMid]);
    barGroup.add(strip);
  }

  const outline = new Rectangle({
    width: totalW, height,
    strokeColor: COLORS.WHITE, strokeWidth: 1.5, fillOpacity: 0,
  }).moveTo([(xLeft + xRight) / 2, yMid]);
  barGroup.add(outline);

  const tickDigits = new VMobject({
    strokeColor: COLORS.GREY_B, strokeWidth: 1.4, fillOpacity: 0,
  });
  for (const [frac, txt] of ticks) {
    const px = xLeft + frac * totalW;
    appendStrokeText(tickDigits, txt, px, yMid - height / 2 - 0.16, 0.130, 0.020);
  }
  barGroup.add(tickDigits);

  const sideLbl = flattenTex((await Tex.create(labelTex, {
    fontSize: 21, color: COLORS.WHITE,
  })).moveTo([xLeft - 0.56, yMid]));
  barGroup.add(sideLbl);

  return barGroup;
}

export async function resultsInContextCal(s) {
  // =========================================================================
  // STEP 0: Concise In-Context Prompt Schematic -> ≈ Unbiased Performance
  // =========================================================================
  const py = 1.88;
  const boxH = 0.46;

  const biasedBox = new Rectangle({
    width: 2.38, height: boxH,
    fillColor: COLORS.BLUE_A, fillOpacity: 0.26,
    strokeColor: COLORS.BLUE, strokeWidth: 2.0,
  }).moveTo([-4.82, py]);
  const biasedTxt = flattenTex((await TexText.create(
    "Biased Training",
    { fontSize: 20, color: COLORS.BLUE_E },
  )).moveTo([-4.82, py]));

  const plusSign = flattenTex((await Tex.create("+", {
    fontSize: 27, color: COLORS.GREY_A,
  })).moveTo([-3.40, py]));

  const calBox = new Rectangle({
    width: 2.38, height: boxH,
    fillColor: COLORS.GREEN_A, fillOpacity: 0.28,
    strokeColor: COLORS.GREEN, strokeWidth: 2.0,
  }).moveTo([-1.98, py]);
  const calTxt = flattenTex((await TexText.create(
    "Tiny Calibration",
    { fontSize: 20, color: COLORS.GREEN_E },
  )).moveTo([-1.98, py]));

  const promptArrow = new Arrow(
    [-0.68, py], [-0.10, py],
    { buff: 0.02, thickness: 2.5, fillColor: COLORS.WHITE },
  );

  const tfmBox = new Rectangle({
    width: 1.98, height: boxH,
    fillColor: COLORS.GREY_E, fillOpacity: 0.55,
    strokeColor: COLORS.WHITE, strokeWidth: 2.2,
  }).moveTo([0.98, py]);
  const tfmTxt = flattenTex((await TexText.create(
    String.raw`\textbf{TFM (Frozen)}`,
    { fontSize: 19, color: COLORS.WHITE },
  )).moveTo([0.98, py]));

  const outcomeTxt = flattenTex((await TexText.create(
    String.raw`$\approx$ \textbf{Unbiased performance}`,
    { fontSize: 21, color: COLORS.WHITE },
  )).moveTo([4.06, py]));

  await s.play(
    new FadeIn(biasedBox, { shift: [0, 0.08] }),
    new FadeIn(biasedTxt, { shift: [0, 0.08] }),
    new FadeIn(plusSign),
    new FadeIn(calBox, { shift: [0, 0.08] }),
    new FadeIn(calTxt, { shift: [0, 0.08] }),
    new GrowArrow(promptArrow),
    new FadeIn(tfmBox, { shift: [0, 0.08] }),
    new FadeIn(tfmTxt, { shift: [0, 0.08] }),
    new FadeIn(outcomeTxt, { shift: [0, 0.08] }),
    { runTime: 0.80 },
  );

  // =========================================================================
  // CLICK 1: 3-Panel 7x5 Heatmaps (LimiX-2, CMNN, LimiX-2 - CMNN)
  // =========================================================================
  await s.next();

  const cdeStops = getCdeStops();
  const diffStops = getDiffStops();
  const cdeColor = (v) => sampleRamp(cdeStops, normCde(v));
  const diffColor = (v) => sampleRamp(diffStops, (v - (-5.4)) / ((-3.2) - (-5.4)));

  const cellW = 0.50;
  const cellH = 0.44;
  const yBot = -1.18;

  const panel1 = await buildHeatmapPanel({
    grid: LIMIX_GRID,
    xLeft: -5.42, yBot, cellW, cellH,
    title: String.raw`\textbf{LimiX-2}`,
    colorFn: cdeColor,
    showYTicks: true,
  });

  const panel2 = await buildHeatmapPanel({
    grid: CMNN_GRID,
    xLeft: -1.64, yBot, cellW, cellH,
    title: "CMNN",
    colorFn: cdeColor,
    showYTicks: false,
  });

  const panel3 = await buildHeatmapPanel({
    grid: DIFF_GRID,
    xLeft: 2.70, yBot, cellW, cellH,
    title: String.raw`LimiX-2 $-$ CMNN`,
    colorFn: diffColor,
    showYTicks: true,
  });

  const yTitle = flattenTex((await TexText.create(
    String.raw`Calibration Size [$10^3$]`,
    { fontSize: 20, color: COLORS.WHITE },
  )).rotate(Math.PI / 2).moveTo([-6.18, yBot + 2.5 * cellH]));

  const xTitleLeft = flattenTex((await TexText.create(
    String.raw`Training Set Size [$10^3$]`,
    { fontSize: 20, color: COLORS.WHITE },
  )).moveTo([-1.78, yBot - 0.52]));

  const xTitleRight = flattenTex((await TexText.create(
    String.raw`Training Set Size [$10^3$]`,
    { fontSize: 20, color: COLORS.WHITE },
  )).moveTo([4.45, yBot - 0.52]));

  const sharedBar = await buildColorbar({
    xLeft: -4.25, xRight: 0.95, yMid: -2.06, height: 0.14,
    stops: cdeStops,
    ticks: [[0.0, "-15.6"], [0.4, "-14.6"], [0.6, "-12.0"], [1.0, "-7.1"]],
    labelTex: String.raw`\mathcal{L}_{\mathrm{CDE}}`,
  });

  const diffBar = await buildColorbar({
    xLeft: 3.12, xRight: 6.08, yMid: -2.06, height: 0.14,
    stops: diffStops,
    ticks: [[0.0, "-5.4"], [0.5, "-4.3"], [1.0, "-3.2"]],
    labelTex: String.raw`\Delta\mathcal{L}_{\mathrm{CDE}}`,
  });

  const winNote = flattenTex((await TexText.create(
    String.raw`\textbf{LimiX-2 wins 35/35 cells} ($-$3.2 to $-$5.4)`,
    { fontSize: 22, color: COLORS.GREY_A },
  )).moveTo([0, -2.86]));

  await s.play(
    new FadeIn(panel1.group),
    new FadeIn(panel2.group),
    new FadeIn(panel3.group),
    new FadeIn(yTitle),
    new FadeIn(xTitleLeft),
    new FadeIn(xTitleRight),
    new FadeIn(sharedBar),
    new FadeIn(diffBar),
    new FadeIn(winNote),
    { runTime: 0.70 },
  );

  // =========================================================================
  // CLICK 2: Dark-Grey/Black Highlights — 1k+1k Beats 35k+10k & Unbiased Recovery
  // =========================================================================
  await s.next();

  // Panel 1: cell (1k biased + 1k cal) = -13.3 (-13.35)
  const limixSmallHighlight = makeContrastFrame(
    cellW + 0.06, cellH + 0.06, panel1.cellCenters[1][0],
  );

  // Panel 1: calibrated 35k column (rows 1..4: -15.3 to -15.6 -> recovers unbiased ceiling)
  const colCenter = [
    panel1.cellCenters[1][6][0],
    (panel1.cellCenters[1][6][1] + panel1.cellCenters[4][6][1]) / 2,
  ];
  const limixColHighlight = makeContrastFrame(
    cellW + 0.06, 4 * cellH + 0.06, colCenter, 3.8, 1.6,
  );

  // Panel 2: cell (35k biased + 10k cal) = -12.2 (-12.23)
  const cmnnMaxHighlight = makeContrastFrame(
    cellW + 0.06, cellH + 0.06, panel2.cellCenters[4][6],
  );

  // Concise two-line dark-grey/black summary below colorbars
  const cmpLine = flattenTex((await TexText.create(
    String.raw`\textbf{LimiX-2} (1k+1k): \textbf{$-$13.35} \quad beats \quad \textbf{CMNN} (35k+10k): \textbf{$-$12.23}`,
    { fontSize: 21, color: COLORS.WHITE },
  )).moveTo([0, -2.68]));

  const recoverLine = flattenTex((await TexText.create(
    String.raw`Calibrated \textbf{LimiX-2} (\textbf{$-$15.3} to \textbf{$-$15.6}) recovers unbiased ceiling ($-$15.15 to $-$15.30)`,
    { fontSize: 19, color: COLORS.GREY_A },
  )).moveTo([0, -3.06]));

  await s.play(
    new ShowCreation(limixSmallHighlight),
    new ShowCreation(limixColHighlight),
    new ShowCreation(cmnnMaxHighlight),
    new FadeOut(winNote),
    new FadeIn(cmpLine, { shift: [0, 0.06] }),
    new FadeIn(recoverLine, { shift: [0, 0.06] }),
    { runTime: 0.65 },
  );
}
