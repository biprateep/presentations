// Slide 19: "Summary: TFMs for Photometric Redshifts"
// 5 crisp states (4 await s.next() clicks), house light theme.
// Bullets animate in one by one on the left, each paired with a live animated
// visual cue on the right mirroring the talk's main slides (Slides 1, 9, 12-16)
// and disappearing cleanly when the bullet is finalized.
// All mobjects strictly inside x in [-6.3, 6.3], y in [-2.45, 2.05]
// (leaving y < -2.75 completely clear for the HTML .summary-closing footer).
import {
  Arrow, Axes, Circle, COLORS, DashedLine, Dot, FadeIn, FadeOut, GrowArrow,
  LaggedStart, Line, ParametricCurve, Polygon, Rectangle, ShowCreation,
  ShowPassingFlash, Tex, TexText, VGroup, VMobject, interpolateColor,
  makeSmooth,
} from "../motion/index.js";

// Flatten a single-color static Tex/TexText VGroup into 1 SVG path for 60 fps playback.
function flattenTex(tex) {
  const members = tex.familyMembersWithPoints();
  if (!members.length) return tex;
  const first = members[0];
  const merged = new VMobject({
    fillColor: first.getFillColor(),
    fillOpacity: first.fillOpacity,
    strokeColor: first.getStrokeColor(),
    strokeWidth: first.strokeWidth,
    strokeOpacity: first.strokeOpacity,
  });
  for (const m of members) {
    for (const sp of m.getSubpaths()) {
      if (sp.length >= 3) merged.addSubpath(sp);
    }
  }
  return merged;
}

// Left-aligns a mobject so its left bounding edge sits cleanly at xLeft.
function alignLeftAt(mob, xLeft, yCenter, maxWidth = 7.25) {
  if (mob.getWidth() > maxWidth) mob.setWidth(maxWidth);
  mob.moveTo([xLeft + mob.getWidth() / 2, yCenter]);
  return mob;
}

// Builds a single left-column summary bullet (dot + bold title + concise sub-line).
async function buildBullet({ y, titleLatex, subText = null, subLatex = null }) {
  const dot = new Dot({
    point: [-6.04, y],
    radius: 0.09,
    fillColor: COLORS.BLUE,
  });
  const title = alignLeftAt(
    flattenTex(await Tex.create(titleLatex, { fontSize: 28, color: COLORS.WHITE })),
    -5.76,
    y,
    7.20,
  );
  const subRaw = subLatex !== null
    ? await Tex.create(subLatex, { fontSize: 21, color: COLORS.GREY_B })
    : await TexText.create(subText, { fontSize: 21, color: COLORS.GREY_B });
  const sub = alignLeftAt(flattenTex(subRaw), -5.76, y - 0.42, 7.25);
  const group = new VGroup(dot, title, sub);
  return { group, dot, title, sub };
}

// Smooth PDF curve + filled area helper on an Axes object (high-res makeSmooth).
function buildPdfCurve(
  axes,
  fn,
  { xMin = 0.04, xMax = 1.96, n = 56, color = COLORS.BLUE, fillOpacity = 0.34, strokeWidth = 3.2 } = {},
) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = xMin + (i / n) * (xMax - xMin);
    pts.push(axes.c2p(x, fn(x)));
  }
  const curve = new VMobject({ strokeColor: color, strokeWidth, fillOpacity: 0 });
  curve.setPointsAsCorners(pts);
  makeSmooth(curve);
  const area = new Polygon(
    [axes.c2p(xMin, 0), ...pts, axes.c2p(xMax, 0)],
    { fillColor: COLORS.BLUE_A, fillOpacity, strokeWidth: 0 },
  );
  return { curve, area };
}

// Single-path dashed curve (1 SVG <path> for ultra-fast playback!).
function buildDashedCurve(axes, fn, { xMin = 0.04, xMax = 1.96, nDashes = 16, color = COLORS.GREY_B, strokeWidth = 1.8 } = {}) {
  const merged = new VMobject({ strokeColor: color, strokeWidth, fillOpacity: 0 });
  const span = xMax - xMin;
  for (let i = 0; i < nDashes; i++) {
    const t0 = i / nDashes;
    const t1 = (i + 0.58) / nDashes;
    const x0 = xMin + t0 * span;
    const x1 = xMin + t1 * span;
    const xm = 0.5 * (x0 + x1);
    const seg = new VMobject();
    seg.setPointsAsCorners([axes.c2p(x0, fn(x0)), axes.c2p(xm, fn(xm)), axes.c2p(x1, fn(x1))]);
    merged.addSubpath(seg.points);
  }
  return merged;
}

// Single-path dashed polyline across control points (1 SVG <path>!).
function buildDashedPolyline(pts, { color, strokeWidth = 2.0, nDashesPerSeg = 4 } = {}) {
  const merged = new VMobject({ strokeColor: color, strokeWidth, fillOpacity: 0 });
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, y0] = pts[k];
    const [x1, y1] = pts[k + 1];
    for (let d = 0; d < nDashesPerSeg; d++) {
      const a = d / nDashesPerSeg;
      const b = (d + 0.58) / nDashesPerSeg;
      const seg = new VMobject();
      seg.setPointsAsCorners([
        [x0 + (x1 - x0) * a, y0 + (y1 - y0) * a],
        [x0 + (x1 - x0) * b, y0 + (y1 - y0) * b],
      ]);
      merged.addSubpath(seg.points);
    }
  }
  return merged;
}

// Smooth cubic Hermite S-curve between two horizontal-tangent endpoints.
function buildSCurve(p0, p1, { color, strokeWidth = 1.8, strokeOpacity = 0.78 } = {}) {
  const [x0, y0] = p0;
  const [x1, y1] = p1;
  return new ParametricCurve(
    (t) => {
      const s = 3 * t * t - 2 * t * t * t;
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * s];
    },
    { tRange: [0, 1, 0.04], strokeColor: color, strokeWidth, strokeOpacity },
  );
}

// Exact Version 3 (29x29, EC=M) QR code matrix for https://lazy-tfm.readthedocs.io
// generated via Python qrcode-8.2.
const LAZY_DOCS_QR = [
  "#######..#..#..######.#######",
  "#.....#....#......#...#.....#",
  "#.###.#.#####.#.#.#.#.#.###.#",
  "#.###.#.##.##...##..#.#.###.#",
  "#.###.#.##.#####..###.#.###.#",
  "#.....#.#.##.####.....#.....#",
  "#######.#.#.#.#.#.#.#.#######",
  "........###..#.#....#........",
  "#.#####...#.#.##.#....#####..",
  "........#.#.#..##.#####.#...#",
  ".##.#.#.##..........#.###....",
  "....#...#####.#.#.#......#.#.",
  ".##...###.###...##.....#.##..",
  "...#.#..#..#.###.####.###...#",
  "###...#.#....#####..#....##..",
  "#.#..#.#...#.#.#....##.....#.",
  ".###..##.##...##.#.....#.##..",
  "##.#...####....##.#######.#.#",
  "#.##.###.##.#....##....##.#..",
  "#..##...#.....#.#..#.##.#..#.",
  "#..#..#....##....#..#####.###",
  "........###..###...##...#####",
  "#######..#.##########.#.###..",
  "#.....#.#.#..#..#..##...#...#",
  "#.###.#.#.###.#..##.#####.#.#",
  "#.###.#.#..#....###.#....##..",
  "#.###.#.##...#.###.#########.",
  "#.....#..#.#.###..#.#.#.##.#.",
  "#######.#.##.....#.....#..#..",
];

// Renders a real QR matrix as a single merged jet-black VMobject (1 SVG path)
// inside a crisp pure-white quiet zone (COLORS.BLACK = white, COLORS.WHITE = black).
function buildQrCode({ center, size = 2.60, quietPad = 0.24, rows = LAZY_DOCS_QR }) {
  const [cx, cy] = center;
  const n = rows.length;
  const mod = size / n;
  const x0 = cx - size / 2;
  const yTop = cy + size / 2;
  const padOverlap = mod * 0.04;

  const bg = new Rectangle({
    width: size + 2 * quietPad,
    height: size + 2 * quietPad,
    fillColor: COLORS.BLACK,
    fillOpacity: 1.0,
    strokeColor: COLORS.GREY_D,
    strokeWidth: 1.4,
  }).moveTo(center);

  // Merge horizontally contiguous dark modules per row into crisp single-path subpaths
  const modules = new VMobject({
    fillColor: COLORS.WHITE,
    fillOpacity: 1.0,
    strokeWidth: 0,
  });
  for (let r = 0; r < n; r++) {
    const row = rows[r];
    let c = 0;
    while (c < n) {
      if (row[c] !== "#") { c += 1; continue; }
      const start = c;
      while (c < n && row[c] === "#") c += 1;
      const rx0 = x0 + start * mod;
      const rx1 = x0 + c * mod;
      const ry1 = yTop - r * mod + padOverlap * 0.5;
      const ry0 = yTop - (r + 1) * mod - padOverlap * 0.5;
      const rect = new VMobject();
      rect.setPointsAsCorners([
        [rx0, ry0], [rx1, ry0], [rx1, ry1], [rx0, ry1], [rx0, ry0],
      ]);
      modules.addSubpath(rect.points);
    }
  }
  return new VGroup(bg, modules);
}

export async function summaryAnimated(s) {
  const CX = 4.22;

  // Delicate vertical hairline separating bullets (left) from live visual cues (right)
  const vDivider = new Line([1.88, 1.90], [1.88, -2.38], {
    strokeColor: COLORS.GREY_E, strokeWidth: 1.5,
  });

  // =========================================================================
  // STEP 0: Bullet 1 (What are TFMs) + Visual Cue 1 (Slide 1 / 9 Echo)
  // Mini ugriz astronomical bar table -> crisscross 2D Transformer -> bimodal p(z)
  // =========================================================================
  const b1 = await buildBullet({
    y: 1.62,
    titleLatex: String.raw`\textbf{Tabular Foundation Models}`,
    subText: "Pretrained on synthetic worlds for zero-shot Bayesian inference",
  });

  // Mini Slide-1-style ugriz astronomical photometry table (top right)
  const tblW = 3.16;
  const tblL = CX - tblW / 2;
  const bandColors = [
    COLORS.PURPLE, COLORS.GREEN, COLORS.RED, COLORS.RED_E, COLORS.GREY_A,
  ];
  const bandXs = [
    tblL + 0.30, tblL + 0.72, tblL + 1.14, tblL + 1.56, tblL + 1.98,
  ];
  const zDivX = tblL + 2.28;
  const zColX = tblL + 2.74;
  const cue1Tbl = new VGroup();
  const bandNames = ["u", "g", "r", "i", "z"];
  for (let b = 0; b < 5; b++) {
    cue1Tbl.add(flattenTex(await Tex.create(bandNames[b], {
      fontSize: 16, color: bandColors[b],
    })).moveTo([bandXs[b], 1.88]));
  }
  cue1Tbl.add(flattenTex(await Tex.create(String.raw`z_{\mathrm{spec}}`, {
    fontSize: 15, color: COLORS.GREY_B,
  })).moveTo([zColX, 1.88]));
  cue1Tbl.add(new Line([tblL + 0.04, 1.72], [tblL + tblW - 0.04, 1.72], {
    strokeColor: COLORS.GREY_D, strokeWidth: 1.2,
  }));

  const miniRows = [
    { fluxes: [0.85, 0.94, 0.66, 0.48, 0.34], zVal: 0.32, query: false },
    { fluxes: [0.36, 0.78, 0.94, 0.78, 0.62], zVal: 0.96, query: false },
    { fluxes: [0.20, 0.36, 0.64, 0.92, 0.86], zVal: 1.62, query: false },
    { fluxes: [0.42, 0.80, 0.90, 0.72, 0.56], zVal: null, query: true },
  ];
  const rH = 0.21;
  const rStep = 0.25;
  const rFirstY = 1.54;
  for (let r = 0; r < miniRows.length; r++) {
    const ry = rFirstY - r * rStep;
    const isQ = miniRows[r].query;
    cue1Tbl.add(new Rectangle({
      width: tblW, height: rH,
      fillColor: isQ ? COLORS.GREY_D : COLORS.GREY_E,
      fillOpacity: isQ ? 0.34 : (r % 2 === 0 ? 0.32 : 0.14),
      strokeWidth: 0,
    }).moveTo([CX, ry]));
    if (isQ) {
      cue1Tbl.add(new Rectangle({
        width: 0.05, height: rH,
        fillColor: COLORS.GREY_B, fillOpacity: 0.78, strokeWidth: 0,
      }).moveTo([tblL + 0.025, ry]));
    }
    const maxBH = 0.14;
    for (let b = 0; b < 5; b++) {
      const bh = Math.max(0.035, miniRows[r].fluxes[b] * maxBH);
      cue1Tbl.add(new Rectangle({
        width: 0.24, height: bh,
        fillColor: bandColors[b], fillOpacity: isQ ? 0.92 : 0.74, strokeWidth: 0,
      }).moveTo([bandXs[b], ry - maxBH / 2 + bh / 2]));
    }
    if (isQ) {
      cue1Tbl.add(flattenTex(await Tex.create(String.raw`\mathbf{?}`, {
        fontSize: 19, color: COLORS.WHITE,
      })).moveTo([zColX, ry]));
    } else {
      const ty = ry - 0.06;
      const tHalf = 0.28;
      const zx = (zColX - tHalf) + (miniRows[r].zVal / 2.0) * (2 * tHalf);
      cue1Tbl.add(
        new Line([zColX - tHalf, ty], [zColX + tHalf, ty], { strokeColor: COLORS.GREY_D, strokeWidth: 1.2 }),
        new Line([zx, ty], [zx, ty + 0.13], { strokeColor: COLORS.GREY_B, strokeWidth: 1.8 }),
        new Dot({ point: [zx, ty + 0.13], radius: 0.028, fillColor: COLORS.GREY_B }),
      );
    }
  }
  cue1Tbl.add(new Line([zDivX, 1.94], [zDivX, rFirstY - 3 * rStep - rH / 2], {
    strokeColor: COLORS.GREY_E, strokeWidth: 1.3,
  }));

  const cue1Arr1 = new Arrow([CX, 0.62], [CX, 0.30], {
    buff: 0, thickness: 1.9, fillColor: COLORS.GREY_B,
  });

  // Soft grey/blue multi-layer crisscross 2D Transformer (echoes Slide 1 & Slide 9)
  const tfmY = -0.18;
  const cue1Tfm = new VGroup();
  cue1Tfm.add(new Rectangle({
    width: 2.86, height: 0.88,
    fillColor: COLORS.GREY_E, fillOpacity: 0.34,
    strokeColor: COLORS.GREY_D, strokeWidth: 1.4,
  }).moveTo([CX, tfmY]));
  const layerXs = [CX - 0.62, CX + 0.62];
  const rowYs = [tfmY + 0.22, tfmY, tfmY - 0.22];
  const cue1Flashes = [];
  for (const lx of layerXs) {
    cue1Tfm.add(new Rectangle({
      width: 0.82, height: 0.70,
      fillColor: COLORS.BLUE_A, fillOpacity: 0.26,
      strokeColor: COLORS.BLUE_B, strokeWidth: 1.3,
    }).moveTo([lx, tfmY]));
    for (const [r1, r2] of [[0, 2], [2, 0], [0, 1], [1, 2]]) {
      const arc = new Line([lx - 0.26, rowYs[r1]], [lx + 0.26, rowYs[r2]], {
        strokeColor: r2 === 2 ? COLORS.GREY_A : COLORS.BLUE_D,
        strokeWidth: r2 === 2 ? 1.5 : 1.2,
        strokeOpacity: r2 === 2 ? 0.72 : 0.50,
      });
      cue1Tfm.add(arc);
      if (r1 === 0 && r2 === 2) cue1Flashes.push(arc.copy().setStroke(COLORS.BLUE, 2.8, 1));
    }
    for (let r = 0; r < 3; r++) {
      cue1Tfm.add(new Dot({
        point: [lx, rowYs[r]],
        radius: 0.036,
        fillColor: r === 2 ? COLORS.WHITE : COLORS.BLUE_D,
      }));
    }
  }
  const cue1TfmLbl = flattenTex(await Tex.create(String.raw`\textbf{TFM}`, {
    fontSize: 18, color: COLORS.BLUE_E,
  })).moveTo([CX - 1.82, tfmY]);

  const cue1Arr2 = new Arrow([CX, -0.68], [CX, -0.98], {
    buff: 0, thickness: 1.9, fillColor: COLORS.BLUE_D,
  });

  // Mini bimodal p(z | x_test) with crisp grey dashed z_true line
  const cue1Axes = new Axes({
    xRange: [0, 2.0, 0.5],
    yRange: [0, 1.2, 0.5],
    width: 2.94,
    height: 1.06,
    axisConfig: { strokeColor: COLORS.GREY_C, strokeWidth: 1.5, includeTip: false, tickSize: 0.04 },
  }).moveTo([CX, -1.62]);
  cue1Axes.yAxis.setStroke(COLORS.GREY_C, 0, 0);
  const cue1PdfFn = (z) =>
    1.02 * Math.exp(-0.5 * ((z - 0.66) / 0.15) ** 2) +
    0.44 * Math.exp(-0.5 * ((z - 1.42) / 0.17) ** 2);
  const cue1Pdf = buildPdfCurve(cue1Axes, cue1PdfFn);
  const zTrue1Top = cue1Axes.c2p(0.66, cue1PdfFn(0.66));
  const cue1TrueLine = new DashedLine(cue1Axes.c2p(0.66, 0), zTrue1Top, {
    strokeColor: COLORS.GREY_A, strokeWidth: 1.8, dashLength: 0.07,
  });
  const cue1TrueDot = new Dot({ point: zTrue1Top, radius: 0.048, fillColor: COLORS.GREY_A });
  const cue1PdfLbl = flattenTex(await Tex.create(String.raw`p(z \mid \mathbf{x}_{\mathrm{test}})`, {
    fontSize: 19, color: COLORS.BLUE_E,
  })).moveTo([CX + 0.84, -1.16]);

  const cue1Group = new VGroup(
    cue1Tbl, cue1Arr1, cue1Tfm, cue1TfmLbl, cue1Arr2,
    cue1Axes.xAxis, cue1Pdf.area, cue1Pdf.curve, cue1TrueLine, cue1TrueDot, cue1PdfLbl,
  );

  await s.play(
    new ShowCreation(vDivider),
    new FadeIn(b1.group, { shift: [0.16, 0] }),
    new FadeIn(cue1Tbl, { shift: [0, 0.14] }),
    { runTime: 0.72 },
  );
  await s.play(
    new GrowArrow(cue1Arr1),
    new FadeIn(cue1Tfm, { scale: 0.94 }),
    new FadeIn(cue1TfmLbl),
    ...cue1Flashes.map((f) => new ShowPassingFlash(f, { timeWidth: 0.55 })),
    new GrowArrow(cue1Arr2),
    new ShowCreation(cue1Axes.xAxis),
    new FadeIn(cue1Pdf.area),
    new ShowCreation(cue1Pdf.curve),
    new ShowCreation(cue1TrueLine),
    new FadeIn(cue1TrueDot, { scale: 0.5 }),
    new FadeIn(cue1PdfLbl),
    { runTime: 0.85 },
  );

  // =========================================================================
  // CLICK 1: Finalize Bullet 1, Exit Cue 1 -> Bullet 2 (40x Efficiency) + Cue 2
  // Mirrors Slide 12: grey dashed plateau, 3 dashed baselines, 3 solid TFMs, black 1k ≈ 43k box
  // =========================================================================
  await s.next();

  const b2 = await buildBullet({
    y: 0.44,
    titleLatex: String.raw`\textbf{40}\times\ \textbf{Sample Efficiency}`,
    subText: "1,000 galaxies in-context match 43,486-galaxy bespoke baselines",
  });

  const yPlot = (cde) => cde + 16;
  const c2Axes = new Axes({
    xRange: [0, 4, 1],
    yRange: [0, 8, 2],
    width: 3.30,
    height: 2.35,
    axisConfig: { strokeColor: COLORS.GREY_C, strokeWidth: 1.6, includeTip: false, tickSize: 0.05 },
  }).moveTo([CX + 0.14, -0.18]);

  const c2Title = flattenTex(await Tex.create(String.raw`\mathcal{L}_{\mathrm{CDE}}\ \text{(lower is better)}`, {
    fontSize: 19, color: COLORS.GREY_B,
  })).moveTo([CX + 0.14, 1.38]);
  const c2BaseY = c2Axes.c2p(0, 0)[1];
  const c2X1k = flattenTex(await TexText.create("1k", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([c2Axes.c2p(0.35, 0)[0], c2BaseY - 0.24]);
  const c2X43k = flattenTex(await TexText.create("43k", {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([c2Axes.c2p(3.75, 0)[0], c2BaseY - 0.24]);
  const c2XLbl = flattenTex(await Tex.create(String.raw`N_{\mathrm{train}}`, {
    fontSize: 19, color: COLORS.GREY_A,
  })).moveTo([c2Axes.c2p(2.05, 0)[0], c2BaseY - 0.26]);

  // Grey dashed bespoke plateau at -11.23 (exact Slide 12 style)
  const bespokePlateau = new DashedLine(
    c2Axes.c2p(0.08, yPlot(-11.23)),
    c2Axes.c2p(3.88, yPlot(-11.23)),
    { strokeColor: COLORS.GREY_B, strokeWidth: 1.7, dashLength: 0.10 },
  );

  // 3 dashed bespoke baselines (FlexZBoost BLUE, CMNN ORANGE, GPz GREEN)
  const xsLog = [0.35, 1.50, 2.65, 3.75];
  const makePts = (ys) => xsLog.map((x, i) => c2Axes.c2p(x, yPlot(ys[i])));
  const baseCurves = new VGroup(
    buildDashedPolyline(makePts([-8.8, -10.0, -10.55, -10.87]), { color: COLORS.BLUE, strokeWidth: 2.0 }),
    buildDashedPolyline(makePts([-9.1, -10.4, -10.95, -11.23]), { color: COLORS.ORANGE, strokeWidth: 2.0 }),
    buildDashedPolyline(makePts([-8.5, -10.1, -10.80, -11.21]), { color: COLORS.GREEN, strokeWidth: 2.0 }),
  );
  const bespokeLbl = flattenTex(await TexText.create("Bespoke", {
    fontSize: 17, color: COLORS.GREY_B,
  })).moveTo(c2Axes.c2p(2.90, yPlot(-9.65)));

  // 3 solid TFM curves (LimiX-2 RED, TabPFN-3.5 PURPLE, Kumo MAROON)
  const makeSolid = (ys, color) => {
    const m = new VMobject({ strokeColor: color, strokeWidth: 3.0, fillOpacity: 0 });
    m.setPointsAsCorners(makePts(ys));
    return m;
  };
  const tfmCurves = new VGroup(
    makeSolid([-11.62, -13.65, -14.65, -15.15], COLORS.RED),
    makeSolid([-11.40, -13.80, -14.85, -15.30], COLORS.PURPLE),
    makeSolid([-11.21, -13.30, -14.35, -14.95], COLORS.MAROON),
  );
  const tfmRing1k = new Circle({
    arcCenter: c2Axes.c2p(0.35, yPlot(-11.42)),
    radius: 0.24,
    strokeColor: COLORS.GREY_A,
    strokeWidth: 2.0,
    fillOpacity: 0,
  });
  const tfmLbl = flattenTex(await Tex.create(String.raw`\textbf{TFMs}`, {
    fontSize: 18, color: COLORS.WHITE,
  })).moveTo(c2Axes.c2p(2.85, yPlot(-13.35)));

  // Dark-grey / black callout box for 1k ≈ 43k (zero red/orange boxes, matching Slide 12!)
  const effBoxBg = new Rectangle({
    width: 1.92, height: 0.48,
    fillColor: COLORS.GREY_E, fillOpacity: 0.42,
    strokeColor: COLORS.GREY_A, strokeWidth: 1.6,
  }).moveTo([CX + 0.14, -2.02]);
  const effBoxTxt = flattenTex(await Tex.create(String.raw`\textbf{1k} \approx \textbf{43k}`, {
    fontSize: 22, color: COLORS.WHITE,
  })).moveTo([CX + 0.14, -2.02]);
  const effBadge = new VGroup(effBoxBg, effBoxTxt);

  const cue2Group = new VGroup(
    c2Title, c2Axes, c2X1k, c2X43k, c2XLbl, bespokePlateau, baseCurves,
    bespokeLbl, tfmCurves, tfmRing1k, tfmLbl, effBadge,
  );

  await s.play(
    new FadeOut(cue1Group, { shift: [0, -0.18] }),
    b1.dot.animate.setFill(COLORS.GREY_C, 1.0),
    new FadeIn(b2.group, { shift: [0.16, 0] }),
    new FadeIn(c2Title, { shift: [0, 0.12] }),
    new ShowCreation(c2Axes),
    new FadeIn(c2X1k),
    new FadeIn(c2X43k),
    new FadeIn(c2XLbl),
    { runTime: 0.70 },
  );
  await s.play(
    new ShowCreation(bespokePlateau),
    new ShowCreation(baseCurves, { lagRatio: 0.10 }),
    new FadeIn(bespokeLbl),
    new ShowCreation(tfmCurves, { lagRatio: 0.10 }),
    new ShowCreation(tfmRing1k),
    new FadeIn(tfmLbl),
    new FadeIn(effBadge, { shift: [0, 0.12] }),
    { runTime: 0.90 },
  );

  // =========================================================================
  // CLICK 2: Finalize Bullet 2, Exit Cue 2 -> Bullet 3 (Selection Bias) + Cue 3
  // Mirrors Slides 13-14: [Biased] + [~1k Cal] prompt pill -> Paper Fig. 2 heatmap
  // =========================================================================
  await s.next();

  const b3 = await buildBullet({
    y: -0.74,
    titleLatex: String.raw`\textbf{Robust to Selection Bias}`,
    subLatex: String.raw`\text{Beat bespoke models under shift; }\sim\!\text{1k cal recovers unbiased}`,
  });

  const pillY = 1.44;
  const pBiasedBg = new Rectangle({
    width: 1.48, height: 0.48,
    fillColor: COLORS.GREY_E, fillOpacity: 0.65,
    strokeColor: COLORS.GREY_C, strokeWidth: 1.4,
  }).moveTo([CX - 1.00, pillY]);
  const pBiasedTxt = flattenTex(await TexText.create("Biased", {
    fontSize: 18, color: COLORS.GREY_A,
  })).moveTo([CX - 1.00, pillY]);
  const pPlus = flattenTex(await Tex.create("+", {
    fontSize: 22, color: COLORS.GREY_B,
  })).moveTo([CX - 0.02, pillY]);
  const pCalBg = new Rectangle({
    width: 1.56, height: 0.48,
    fillColor: COLORS.BLUE_A, fillOpacity: 0.34,
    strokeColor: COLORS.BLUE_D, strokeWidth: 1.6,
  }).moveTo([CX + 1.00, pillY]);
  const pCalTxt = flattenTex(await Tex.create(String.raw`\sim\!\text{1k Cal}`, {
    fontSize: 18, color: COLORS.BLUE_E,
  })).moveTo([CX + 1.00, pillY]);
  const cue3Prompt = new VGroup(pBiasedBg, pBiasedTxt, pPlus, pCalBg, pCalTxt);

  const cue3Arr = new Arrow([CX, 1.12], [CX, 0.78], {
    buff: 0, thickness: 1.8, fillColor: COLORS.BLUE_D,
  });

  // Miniature Paper-Fig.-2-style 5x4 winning heatmap (teal-blue advantage ramp)
  const hmRows = 5;
  const hmCols = 4;
  const cellW = 0.68;
  const cellH = 0.40;
  const hmW = hmCols * cellW;
  const hmH = hmRows * cellH;
  const hmCx = CX + 0.16;
  const hmCy = -0.32;
  const hmCells = new VGroup();
  let hlRect = null;
  for (let r = 0; r < hmRows; r++) {
    for (let c = 0; c < hmCols; c++) {
      const intensity = 0.22 + 0.68 * ((r / (hmRows - 1)) * 0.45 + (c / (hmCols - 1)) * 0.55);
      const cxCell = hmCx - hmW / 2 + (c + 0.5) * cellW;
      const cyCell = hmCy + hmH / 2 - (r + 0.5) * cellH;
      const col = intensity < 0.5
        ? interpolateColor(COLORS.TEAL_A, COLORS.BLUE, intensity / 0.5)
        : interpolateColor(COLORS.BLUE, COLORS.BLUE_E, (intensity - 0.5) / 0.5);
      const cell = new Rectangle({
        width: cellW - 0.03,
        height: cellH - 0.03,
        fillColor: col,
        fillOpacity: 0.92,
        strokeWidth: 0,
      }).moveTo([cxCell, cyCell]);
      hmCells.add(cell);
      if (r === 0 && c === 1) {
        hlRect = new Rectangle({
          width: cellW + 0.03,
          height: cellH + 0.03,
          fillOpacity: 0,
          strokeColor: COLORS.WHITE,
          strokeWidth: 2.8,
        }).moveTo([cxCell, cyCell]);
      }
    }
  }
  const hmBorder = new Rectangle({
    width: hmW, height: hmH, fillOpacity: 0, strokeColor: COLORS.GREY_A, strokeWidth: 1.5,
  }).moveTo([hmCx, hmCy]);
  const hmYLbl = flattenTex(await Tex.create(String.raw`N_{\mathrm{train}}`, {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([hmCx - hmW / 2 - 0.46, hmCy]);
  const hmXLbl = flattenTex(await Tex.create(String.raw`N_{\mathrm{cal}}`, {
    fontSize: 18, color: COLORS.GREY_B,
  })).moveTo([hmCx, hmCy - hmH / 2 - 0.26]);
  const hmCap = flattenTex(await Tex.create(String.raw`\textbf{Wins 35/35 cells}`, {
    fontSize: 22, color: COLORS.BLUE_E,
  })).moveTo([CX + 0.10, -2.02]);

  const cue3Group = new VGroup(
    cue3Prompt, cue3Arr, hmCells, hmBorder, hlRect, hmYLbl, hmXLbl, hmCap,
  );

  await s.play(
    new FadeOut(cue2Group, { shift: [0, -0.18] }),
    b2.dot.animate.setFill(COLORS.GREY_C, 1.0),
    new FadeIn(b3.group, { shift: [0.16, 0] }),
    new FadeIn(cue3Prompt, { shift: [0, 0.14] }),
    new GrowArrow(cue3Arr),
    { runTime: 0.70 },
  );
  await s.play(
    new LaggedStart(
      ...hmCells.submobjects.map((c) => new FadeIn(c, { scale: 0.80 })),
      { lagRatio: 0.025 },
    ),
    new ShowCreation(hmBorder),
    new FadeIn(hmYLbl),
    new FadeIn(hmXLbl),
    new ShowCreation(hlRect),
    new FadeIn(hmCap, { shift: [0, 0.10] }),
    { runTime: 0.85 },
  );

  // =========================================================================
  // CLICK 3: Finalize Bullet 3, Exit Cue 3 -> Bullet 4 (LAZY + Multimodal) + Cue 4
  // Mirrors Slides 15-16: 5 exact modality chips -> S-curves -> sharp posterior + pip pill
  // =========================================================================
  await s.next();

  const b4 = await buildBullet({
    y: -1.92,
    titleLatex: String.raw`\textbf{Try LAZY Today (and Beyond)}`,
    subText: "Unified API across TFMs, with experimental multimodal support",
  });

  const modSpecs = [
    { name: "Images", color: COLORS.PURPLE, tint: COLORS.PURPLE_A, y: 1.56 },
    { name: "Time Series", color: COLORS.BLUE, tint: COLORS.BLUE_A, y: 1.00 },
    { name: "Spectra", color: COLORS.GREEN, tint: COLORS.GREEN_A, y: 0.44 },
    { name: "Text", color: COLORS.ORANGE, tint: interpolateColor(COLORS.ORANGE, COLORS.BLACK, 0.65), y: -0.12 },
    { name: "Tabular", color: COLORS.GREY_A, tint: COLORS.GREY_E, y: -0.68 },
  ];
  const chipX = 2.86;
  const chipW = 1.48;
  const chipH = 0.40;
  const modChips = new VGroup();
  const modFlows = new VGroup();
  const targetPt = [4.24, 0.44];

  for (const m of modSpecs) {
    const bg = new Rectangle({
      width: chipW, height: chipH,
      fillColor: m.tint, fillOpacity: 0.34,
      strokeColor: m.color, strokeWidth: 1.6,
    }).moveTo([chipX, m.y]);
    const txt = flattenTex(await TexText.create(m.name, {
      fontSize: 16, color: m.color,
    })).moveTo([chipX, m.y]);
    modChips.add(new VGroup(bg, txt));
    modFlows.add(buildSCurve([chipX + chipW / 2 + 0.04, m.y], targetPt, {
      color: m.color, strokeWidth: 1.85, strokeOpacity: 0.78,
    }));
  }

  // Right-side sharp multimodal posterior over faint dashed tabular ghost
  const c4Axes = new Axes({
    xRange: [0, 2.0, 0.5],
    yRange: [0, 1.35, 0.5],
    width: 1.94,
    height: 1.90,
    axisConfig: { strokeColor: COLORS.GREY_C, strokeWidth: 1.5, includeTip: false, tickSize: 0.04 },
  }).moveTo([5.24, 0.44]);
  c4Axes.yAxis.setStroke(COLORS.GREY_C, 0, 0);

  const broadGhost = buildDashedCurve(
    c4Axes,
    (v) => 0.44 * Math.exp(-0.5 * ((v - 0.85) / 0.34) ** 2) + 0.24 * Math.exp(-0.5 * ((v - 1.55) / 0.22) ** 2),
    { nDashes: 16, color: COLORS.GREY_C, strokeWidth: 1.8 },
  );
  const sharpPost = buildPdfCurve(
    c4Axes,
    (v) => 1.24 * Math.exp(-0.5 * ((v - 1.00) / 0.11) ** 2),
    { color: COLORS.BLUE, fillOpacity: 0.38, strokeWidth: 3.4 },
  );
  const c4TrueLine = new DashedLine(
    c4Axes.c2p(1.00, 0),
    c4Axes.c2p(1.00, 1.28),
    { strokeColor: COLORS.WHITE, strokeWidth: 1.8, dashLength: 0.08 },
  );
  const c4PdfLbl = flattenTex(await Tex.create(String.raw`p(y \mid \text{all})`, {
    fontSize: 19, color: COLORS.BLUE_E,
  })).moveTo([5.24, 1.66]);

  // Clean highlighted pip install pill cleanly below
  const pipY = -1.78;
  const pipBg = new Rectangle({
    width: 3.88, height: 0.62,
    fillColor: COLORS.BLUE_A, fillOpacity: 0.24,
    strokeColor: COLORS.BLUE_D, strokeWidth: 1.8,
  }).moveTo([CX + 0.06, pipY]);
  const pipTxt = flattenTex(await Tex.create(
    String.raw`\texttt{pip install 'lazy-tfm[all]'}`,
    { fontSize: 19, color: COLORS.BLUE_E },
  )).moveTo([CX + 0.06, pipY]);
  const pipPill = new VGroup(pipBg, pipTxt);

  const cue4Group = new VGroup(
    modChips, modFlows, c4Axes.xAxis, broadGhost, sharpPost.area,
    sharpPost.curve, c4TrueLine, c4PdfLbl, pipPill,
  );

  await s.play(
    new FadeOut(cue3Group, { shift: [0, -0.18] }),
    b3.dot.animate.setFill(COLORS.GREY_C, 1.0),
    new FadeIn(b4.group, { shift: [0.16, 0] }),
    new LaggedStart(
      ...modChips.submobjects.map((c) => new FadeIn(c, { shift: [0, 0.14] })),
      { lagRatio: 0.06 },
    ),
    { runTime: 0.70 },
  );
  await s.play(
    new ShowCreation(modFlows, { lagRatio: 0.06 }),
    new ShowCreation(c4Axes.xAxis),
    new ShowCreation(broadGhost),
    new FadeIn(sharpPost.area),
    new ShowCreation(sharpPost.curve),
    new ShowCreation(c4TrueLine),
    new FadeIn(c4PdfLbl),
    new FadeIn(pipPill, { shift: [0, 0.14] }),
    { runTime: 0.90 },
  );

  // =========================================================================
  // CLICK 4 - Final Settle: Cue 4 Fades Out, Scannable LAZY Docs QR Appears
  // =========================================================================
  await s.next();

  const qrCode = buildQrCode({ center: [CX, 0.28], size: 2.58, quietPad: 0.24 });
  const qrTitle = flattenTex(await Tex.create(String.raw`\textbf{LAZY Documentation}`, {
    fontSize: 22, color: COLORS.WHITE,
  })).moveTo([CX, -1.56]);
  const qrUrl = flattenTex(await Tex.create(String.raw`\texttt{lazy-tfm.readthedocs.io}`, {
    fontSize: 19, color: COLORS.BLUE_D,
  })).moveTo([CX, -1.94]);
  const qrGroup = new VGroup(qrCode, qrTitle, qrUrl);

  await s.play(
    new FadeOut(cue4Group, { shift: [0, -0.18] }),
    b4.dot.animate.setFill(COLORS.BLUE, 1.0),
    b1.dot.animate.setFill(COLORS.BLUE, 1.0),
    b2.dot.animate.setFill(COLORS.BLUE, 1.0),
    b3.dot.animate.setFill(COLORS.BLUE, 1.0),
    new FadeIn(qrGroup, { shift: [0, 0.14], scale: 0.94 }),
    { runTime: 0.75 },
  );
}
