// Slide 16: The Future: Multimodal TFMs
// Purely conceptual Apple-keynote vision slide: progressive multi-modality sharpening
// with per-modality Pretrained Encoders feeding the Unified Table and Frozen 2D TFM.
// 3 states = 2 presenter clicks (await s.next() twice):
//   Step 0: Tabular -> Pretrained Encoder -> Unified Table -> 2D TFM -> broad bimodal p(y | tabular)
//   Click 1: + Images & Time Series -> Encoders -> Table/TFM -> mode collapses & peak narrows
//   Click 2: + Spectra & Text -> Encoders -> Table/TFM -> razor-sharp high-confidence peak on y_true
// Strict bounding box: all mobjects inside x in [-6.55, 6.55], y in [-3.30, 2.35].

import {
  Arrow, Axes, Circle, COLORS, DashedLine, Dot, Ellipse, FadeIn, FadeOut,
  GrowArrow, LaggedStart, LEFT, Line, ParametricCurve, PI, Polygon, Polyline,
  Rectangle, ShowCreation, ShowPassingFlash, Tex, TexText, Transform, VGroup,
  VMobject, lerp, makeSmooth, rotateVector, smooth,
} from "../motion/index.js";

// Merge same-color glyph VMobjects of static Tex/TexText into 1 VMobject per color.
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

// Smooth Hermite S-curve between two points (horizontal tangents at both ends).
function makeFlowCurve(p0, p1, style) {
  return new ParametricCurve(
    (t) => {
      const s = t * t * (3 - 2 * t);
      return [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], s)];
    },
    { tRange: [0, 1, 0.05], ...style },
  );
}

// Single merged VMobject for a dashed curve on Axes (1 <path> DOM node total).
function makeMergedDashedCurve(axes, fn, {
  xMin, xMax, nDashes = 24, duty = 0.56, color = COLORS.GREY_C, strokeWidth = 2.1,
}) {
  const vm = new VMobject({
    strokeColor: color,
    strokeWidth,
    strokeOpacity: 0.85,
    fillOpacity: 0,
  });
  const step = (xMax - xMin) / nDashes;
  const dashSpan = step * duty;
  for (let i = 0; i < nDashes; i++) {
    const a = xMin + i * step;
    const b = Math.min(xMax, a + dashSpan);
    vm.startNewPath(axes.c2p(a, fn(a)));
    for (let k = 1; k <= 3; k++) {
      const x = a + (b - a) * (k / 3);
      vm.addLineTo(axes.c2p(x, fn(x)));
    }
  }
  return vm;
}

// Fixed-grid smooth curve & fill polygon helpers (exact matching point counts for Transform).
function makeCurveOnGrid(axes, fn, xs, style) {
  const pts = xs.map((x) => axes.c2p(x, fn(x)));
  return makeSmooth(new Polyline(pts, { fillOpacity: 0, ...style }));
}

function makeFillOnGrid(axes, fn, xs, style) {
  const pts = [
    axes.c2p(xs[0], 0),
    ...xs.map((x) => axes.c2p(x, fn(x))),
    axes.c2p(xs[xs.length - 1], 0),
  ];
  return new Polygon(pts, { strokeWidth: 0, ...style });
}

// 1. Tabular vignette: photometric ugriz micro-bars echoing Slide 1
function makeTabularIcon(center) {
  const [cx, cy] = center;
  const w = 0.84;
  const x0 = cx - w / 2;
  const y0 = cy - 0.18;
  const g = new VGroup();

  const bandColors = [
    COLORS.PURPLE,
    COLORS.GREEN,
    COLORS.RED,
    COLORS.RED_E,
    COLORS.GREY_A,
  ];
  const heights = [0.15, 0.25, 0.36, 0.31, 0.22];
  const barW = 0.115;
  const step = 0.165;

  g.add(new Line([x0, y0], [x0 + w, y0], {
    strokeColor: COLORS.GREY_C,
    strokeWidth: 1.15,
  }));

  for (let i = 0; i < 5; i++) {
    const bh = heights[i];
    g.add(new Rectangle({
      width: barW,
      height: bh,
      fillColor: bandColors[i],
      fillOpacity: 0.85,
      strokeWidth: 0,
    }).moveTo([x0 + 0.09 + i * step, y0 + bh / 2]));
  }
  return g;
}

// 2. Images vignette: silky-smooth spiral galaxy icon (56-sample makeSmooth arms, COLORS.PURPLE)
function makeGalaxyIcon(center) {
  const [cx, cy] = center;
  const tilt = -0.26;
  const g = new VGroup();
  const toWorld = (lx, ly) => {
    const [rx, ry] = rotateVector([lx, ly * 0.62], tilt);
    return [cx + rx, cy + ry];
  };

  const makeArmRibbon = ({ theta0, r0, rSpan, twist, maxHalfW, nSteps = 56, style }) => {
    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i <= nSteps; i++) {
      const t = i / nSteps;
      const r = r0 + rSpan * t;
      const a = theta0 + twist * t;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = r * ca;
      const y = r * sa;
      const dx = rSpan * ca - r * twist * sa;
      const dy = rSpan * sa + r * twist * ca;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const swell = 0.45 + 0.55 * Math.sin(Math.min(1, t / 0.25) * (PI / 2));
      const hw = maxHalfW * swell * ((1 - t) ** 1.15) + 0.004;
      leftPts.push(toWorld(x + hw * nx, y + hw * ny));
      rightPts.push(toWorld(x - hw * nx, y - hw * ny));
    }
    return makeSmooth(new Polygon([...leftPts, ...rightPts.reverse()], style));
  };

  g.add(
    new Ellipse({
      width: 0.84,
      height: 0.48,
      nComponents: 32,
      fillColor: COLORS.PURPLE_A,
      fillOpacity: 0.22,
      strokeColor: COLORS.PURPLE_B,
      strokeWidth: 0.95,
      strokeOpacity: 0.60,
    }).rotate(tilt).moveTo(center),
    new Ellipse({
      width: 0.48,
      height: 0.27,
      nComponents: 32,
      fillColor: COLORS.PURPLE_B,
      fillOpacity: 0.24,
      strokeColor: COLORS.PURPLE,
      strokeWidth: 0.85,
      strokeOpacity: 0.50,
    }).rotate(tilt).moveTo(center),
  );

  for (let arm = 0; arm < 2; arm++) {
    const theta0 = arm * PI + 0.25;
    g.add(
      makeArmRibbon({
        theta0,
        r0: 0.05,
        rSpan: 0.37,
        twist: 2.90,
        maxHalfW: 0.048,
        nSteps: 56,
        style: { fillColor: COLORS.PURPLE_B, fillOpacity: 0.34, strokeWidth: 0 },
      }),
      makeArmRibbon({
        theta0,
        r0: 0.05,
        rSpan: 0.36,
        twist: 2.90,
        maxHalfW: 0.024,
        nSteps: 56,
        style: { fillColor: COLORS.PURPLE_D, fillOpacity: 0.78, strokeWidth: 0 },
      }),
      new ParametricCurve(
        (t) => {
          const r = 0.05 + 0.36 * t;
          const a = theta0 + 2.90 * t;
          return toWorld(r * Math.cos(a), r * Math.sin(a));
        },
        {
          tRange: [0, 1, 1 / 56],
          strokeColor: COLORS.PURPLE_E,
          strokeWidth: 1.3,
          strokeOpacity: 0.85,
        },
      ),
    );
  }

  g.add(
    new Ellipse({
      width: 0.14,
      height: 0.09,
      nComponents: 24,
      fillColor: COLORS.PURPLE_D,
      fillOpacity: 0.65,
      strokeWidth: 0,
    }).rotate(tilt).moveTo(center),
    new Dot({ point: center, radius: 0.042, fillColor: COLORS.PURPLE_E }),
    new Dot({ point: [cx + 0.37, cy + 0.14], radius: 0.020, fillColor: COLORS.PURPLE_B }),
    new Dot({ point: [cx - 0.37, cy - 0.13], radius: 0.017, fillColor: COLORS.PURPLE_B }),
  );
  return g;
}

// 3. Time Series vignette: multi-band supernova light curve (COLORS.BLUE)
function makeLightCurveIcon(center) {
  const [cx, cy] = center;
  const w = 0.84;
  const h = 0.38;
  const x0 = cx - w / 2;
  const y0 = cy - 0.18;
  const g = new VGroup();

  g.add(new Line([x0, y0], [x0 + w, y0], {
    strokeColor: COLORS.GREY_D,
    strokeWidth: 1.05,
  }));

  const lc1 = (u) => {
    const rise = 1 / (1 + Math.exp(-(u - 0.22) / 0.055));
    const decay = Math.exp(-Math.max(0, u - 0.22) * 2.55);
    return rise * decay;
  };
  const lc2 = (u) => {
    const rise = 1 / (1 + Math.exp(-(u - 0.26) / 0.065));
    const decay = Math.exp(-Math.max(0, u - 0.26) * 2.05);
    return 0.68 * rise * decay;
  };

  g.add(
    new ParametricCurve(
      (u) => [x0 + u * w, y0 + 0.03 + lc2(u) * h],
      { tRange: [0.02, 0.98, 0.04], strokeColor: COLORS.TEAL, strokeWidth: 1.7, strokeOpacity: 0.85 },
    ),
    new ParametricCurve(
      (u) => [x0 + u * w, y0 + 0.03 + lc1(u) * h],
      { tRange: [0.02, 0.98, 0.04], strokeColor: COLORS.BLUE, strokeWidth: 2.1 },
    ),
  );

  const epochs = [0.14, 0.24, 0.38, 0.55, 0.74, 0.90];
  for (const u of epochs) {
    const px = x0 + u * w;
    const py = y0 + 0.03 + lc1(u) * h;
    g.add(
      new Line([px, py - 0.040], [px, py + 0.040], { strokeColor: COLORS.BLUE_D, strokeWidth: 0.95 }),
      new Dot({ point: [px, py], radius: 0.025, fillColor: COLORS.BLUE_E }),
    );
  }
  return g;
}

// 4. Spectra vignette: 1D emission + absorption galaxy spectrum (COLORS.GREEN)
function makeSpectrumIcon(center) {
  const [cx, cy] = center;
  const w = 0.84;
  const h = 0.38;
  const x0 = cx - w / 2;
  const y0 = cy - 0.18;
  const g = new VGroup();

  const specFn = (u) => {
    const cont = 0.32 + 0.14 * Math.sin(u * PI * 1.15);
    const abs1 = -0.18 * Math.exp(-0.5 * ((u - 0.26) / 0.022) ** 2);
    const em1 = 0.44 * Math.exp(-0.5 * ((u - 0.50) / 0.020) ** 2);
    const em2 = 0.56 * Math.exp(-0.5 * ((u - 0.76) / 0.018) ** 2);
    return Math.max(0.06, cont + abs1 + em1 + em2);
  };

  const pts = [];
  const fillPts = [[x0, y0]];
  for (let i = 0; i <= 54; i++) {
    const u = i / 54;
    const pt = [x0 + u * w, y0 + specFn(u) * h];
    pts.push(pt);
    fillPts.push(pt);
  }
  fillPts.push([x0 + w, y0]);

  g.add(
    new Polygon(fillPts, { fillColor: COLORS.GREEN_A, fillOpacity: 0.24, strokeWidth: 0 }),
    new Line([x0, y0], [x0 + w, y0], { strokeColor: COLORS.GREY_D, strokeWidth: 1.05 }),
    new Polyline(pts, { strokeColor: COLORS.GREEN_D, strokeWidth: 1.9, fillOpacity: 0 }),
  );
  return g;
}

// 5. Text vignette: crisp minimal horizontal text-token bars (COLORS.ORANGE)
function makeTextTokensIcon(center) {
  const [cx, cy] = center;
  const w = 0.84;
  const x0 = cx - w / 2;
  const g = new VGroup();

  const rows = [
    { y: cy + 0.125, segs: [[0.00, 0.24, COLORS.ORANGE, 0.90], [0.29, 0.34, COLORS.ORANGE, 0.56], [0.68, 0.16, COLORS.GREY_C, 0.50]] },
    { y: cy, segs: [[0.00, 0.37, COLORS.ORANGE, 0.62], [0.42, 0.21, COLORS.ORANGE, 0.92], [0.68, 0.14, COLORS.ORANGE, 0.38]] },
    { y: cy - 0.125, segs: [[0.00, 0.18, COLORS.GREY_C, 0.55], [0.23, 0.41, COLORS.ORANGE, 0.84]] },
  ];

  for (const row of rows) {
    for (const [dx, bw, col, op] of row.segs) {
      g.add(new Rectangle({
        width: bw,
        height: 0.075,
        fillColor: col,
        fillOpacity: op,
        strokeWidth: 0,
      }).moveTo([x0 + dx + bw / 2, row.y]));
    }
  }
  return g;
}

export async function multimodalFuture(s) {
  // =========================================================================
  // 4-COLUMN HORIZONTAL ARCHITECTURE (strictly inside x in [-6.55, 6.55], y in [-3.30, 2.35]):
  //   Col 1: Modality Cards        x in [-6.52, -3.86] (width 2.66)
  //   Conn:  Short Connectors      x in [-3.83, -3.45]
  //   Col 2: Pretrained Encoders   x in [-3.45, -2.35] (width 1.10, encCx = -2.90)
  //   Flow:  Hermite S-curves      x in [-2.32, -1.42]
  //   Col 3: Unified Table + TFM   x in [-1.38, +1.72] (width 3.10, tblCx = +0.17)
  //   Out:   Output Arrow          x in [+1.80, +2.32]
  //   Col 4: Posterior Plot        x in [+2.44, +6.32] (width 3.88, plotCx = +4.38)
  // =========================================================================
  const cardLeft = -6.52;
  const cardRight = -3.86;
  const cardW = cardRight - cardLeft; // 2.66
  const cardCx = (cardLeft + cardRight) / 2; // -5.19
  const cardH = 0.68;
  // Five rows spaced cleanly below the "Pretrained Encoders" header (top at y = 2.26)
  const modYs = [1.38, 0.50, -0.38, -1.26, -2.14];

  const modalities = [
    { name: "Tabular", short: "Tab", color: COLORS.GREY_A, icon: makeTabularIcon },
    { name: "Images", short: "Img", color: COLORS.PURPLE, icon: makeGalaxyIcon },
    { name: "Time Series", short: "TS", color: COLORS.BLUE, icon: makeLightCurveIcon },
    { name: "Spectra", short: "Sp", color: COLORS.GREEN, icon: makeSpectrumIcon },
    { name: "Text", short: "Txt", color: COLORS.ORANGE, icon: makeTextTokensIcon },
  ];

  // Build 5 modality cards
  const modCardList = [];
  for (let i = 0; i < modalities.length; i++) {
    const m = modalities[i];
    const cy = modYs[i];
    const bg = new Rectangle({
      width: cardW,
      height: cardH,
      fillColor: COLORS.GREY_E,
      fillOpacity: 0.24,
      strokeColor: COLORS.GREY_D,
      strokeWidth: 1.0,
      strokeOpacity: 0.65,
    }).moveTo([cardCx, cy]);

    const accent = new Rectangle({
      width: 0.07,
      height: cardH,
      fillColor: m.color,
      fillOpacity: 0.92,
      strokeWidth: 0,
    }).moveTo([cardLeft + 0.035, cy]);

    const graphic = m.icon([cardLeft + 0.62, cy]);
    const label = flattenTex((await TexText.create(m.name, {
      fontSize: 21,
      color: COLORS.GREY_A,
    })).moveTo([cardLeft + 1.22, cy], { alignedEdge: LEFT }));

    modCardList.push(new VGroup(bg, accent, graphic, label));
  }

  // =========================================================================
  // Col 2: Pretrained Encoders (color-coded compression trapezoids)
  // =========================================================================
  const encLeft = -3.45;
  const encRight = -2.35;
  const encCx = (encLeft + encRight) / 2; // -2.90
  const encHL = 0.60;
  const encHR = 0.36;

  const encHeaderTop = flattenTex((await TexText.create("Pretrained", {
    fontSize: 19,
    color: COLORS.GREY_A,
  })).moveTo([encCx, 2.18]));
  const encHeaderBot = flattenTex((await TexText.create("Encoders", {
    fontSize: 19,
    color: COLORS.GREY_A,
  })).moveTo([encCx, 1.92]));
  const encHeader = new VGroup(encHeaderTop, encHeaderBot);

  const inConnList = [];
  const encoderList = [];
  for (let i = 0; i < modalities.length; i++) {
    const m = modalities[i];
    const cy = modYs[i];

    // Short horizontal input connector from modality card into encoder trapezoid
    const conn = new VGroup(
      new Line([cardRight + 0.03, cy], [encLeft - 0.03, cy], {
        strokeColor: m.color,
        strokeWidth: 2.1,
        strokeOpacity: 0.85,
      }),
      new Dot({ point: [encLeft - 0.03, cy], radius: 0.038, fillColor: m.color }),
    );
    inConnList.push(conn);

    // Compression trapezoid (wider left -> narrower right)
    const trap = new Polygon(
      [
        [encLeft, cy + encHL / 2],
        [encRight, cy + encHR / 2],
        [encRight, cy - encHR / 2],
        [encLeft, cy - encHL / 2],
      ],
      {
        fillColor: m.color,
        fillOpacity: 0.14,
        strokeColor: m.color,
        strokeWidth: 1.8,
        strokeOpacity: 0.92,
      },
    );
    const encLbl = flattenTex((await TexText.create("Encoder", {
      fontSize: 16,
      color: m.color,
    })).moveTo([encCx - 0.03, cy]));
    encoderList.push(new VGroup(trap, encLbl));
  }

  // =========================================================================
  // Col 3 (Top): Unified Multimodal Table (x in [-1.38, +1.72], width 3.10)
  // =========================================================================
  const tblLeft = -1.38;
  const tblRight = 1.72;
  const tblW = tblRight - tblLeft; // 3.10
  const tblCx = (tblLeft + tblRight) / 2; // 0.17
  const colXs = [-1.08, -0.64, -0.20, 0.24, 0.68];
  const yDivX = 0.98;
  const yColX = 1.35;
  const hdrY = 1.78;
  const rowH = 0.27;
  const rowGap = 0.065;
  const firstRowY = 1.34;
  const tblBottomY = firstRowY - 3 * (rowH + rowGap) - rowH / 2; // 0.20

  const tblTitle = flattenTex((await TexText.create("Unified Table", {
    fontSize: 23,
    color: COLORS.GREY_A,
  })).moveTo([tblCx, 2.14]));

  const yHdr = flattenTex((await Tex.create("y", {
    fontSize: 23,
    color: COLORS.WHITE,
  })).moveTo([yColX, hdrY]));

  const hdrRule = new Line([tblLeft + 0.05, 1.56], [tblRight - 0.05, 1.56], {
    strokeColor: COLORS.GREY_D,
    strokeWidth: 1.3,
  });

  const yDiv = new Line([yDivX, hdrY + 0.12], [yDivX, tblBottomY], {
    strokeColor: COLORS.GREY_D,
    strokeWidth: 1.3,
  });

  const rowProfiles = [
    { vals: [0.72, 0.78, 0.56, 0.88, 0.64], yPos: 0.28, query: false },
    { vals: [0.58, 0.52, 0.86, 0.48, 0.80], yPos: 0.62, query: false },
    { vals: [0.84, 0.88, 0.64, 0.70, 0.52], yPos: 0.82, query: false },
    { vals: [0.66, 0.70, 0.82, 0.90, 0.74], yPos: null, query: true },
  ];

  const tblBase = new VGroup(tblTitle, yHdr, hdrRule, yDiv);
  const trackHalfW = 0.24;
  for (let r = 0; r < rowProfiles.length; r++) {
    const ry = firstRowY - r * (rowH + rowGap);
    const isQ = rowProfiles[r].query;

    tblBase.add(new Rectangle({
      width: tblW,
      height: rowH,
      fillColor: isQ ? COLORS.GREY_D : COLORS.GREY_E,
      fillOpacity: isQ ? 0.34 : (r % 2 === 0 ? 0.30 : 0.14),
      strokeWidth: 0,
    }).moveTo([tblCx, ry]));

    if (isQ) {
      tblBase.add(
        new Rectangle({
          width: 0.06,
          height: rowH,
          fillColor: COLORS.WHITE,
          fillOpacity: 0.95,
          strokeWidth: 0,
        }).moveTo([tblLeft + 0.03, ry]),
        flattenTex((await Tex.create(String.raw`\mathbf{?}`, {
          fontSize: 25,
          color: COLORS.WHITE,
        })).moveTo([yColX, ry])),
      );
    } else {
      const trackY = ry - 0.08;
      const tL = yColX - trackHalfW;
      const tR = yColX + trackHalfW;
      const px = tL + rowProfiles[r].yPos * (2 * trackHalfW);
      tblBase.add(
        new Line([tL, trackY], [tR, trackY], { strokeColor: COLORS.GREY_C, strokeWidth: 1.3 }),
        new Line([px, trackY], [px, trackY + 0.155], { strokeColor: COLORS.WHITE, strokeWidth: 2.1 }),
        new Dot({ point: [px, trackY + 0.155], radius: 0.032, fillColor: COLORS.WHITE }),
      );
    }
  }

  // Per-modality table columns (header + color cap + 4 row tiles)
  const tblColGroups = [];
  for (let c = 0; c < 5; c++) {
    const colGrp = new VGroup();
    colGrp.add(
      flattenTex((await TexText.create(modalities[c].short, {
        fontSize: 17,
        color: modalities[c].color,
      })).moveTo([colXs[c], hdrY])),
      new Rectangle({
        width: 0.33,
        height: 0.045,
        fillColor: modalities[c].color,
        fillOpacity: 0.90,
        strokeWidth: 0,
      }).moveTo([colXs[c], hdrY - 0.16]),
    );
    const maxTileH = 0.18;
    const tileW = 0.29;
    for (let r = 0; r < rowProfiles.length; r++) {
      const ry = firstRowY - r * (rowH + rowGap);
      const isQ = rowProfiles[r].query;
      const th = Math.max(0.05, rowProfiles[r].vals[c] * maxTileH);
      colGrp.add(new Rectangle({
        width: tileW,
        height: th,
        fillColor: modalities[c].color,
        fillOpacity: isQ ? 0.92 : 0.72,
        strokeWidth: 0,
      }).moveTo([colXs[c], ry - maxTileH / 2 + th / 2]));
    }
    tblColGroups.push(colGrp);
  }

  // Smooth non-crossing Hermite S-curves from Encoder right edge -> Unified Table left edge
  const entryYs = [1.46, 1.18, 0.90, 0.62, 0.34];
  const flowCurveList = [];
  const flowFlashList = [];
  const entryDotList = [];
  for (let i = 0; i < 5; i++) {
    const pStart = [encRight + 0.03, modYs[i]];
    const pEnd = [tblLeft - 0.04, entryYs[i]];
    const curve = makeFlowCurve(pStart, pEnd, {
      strokeColor: modalities[i].color,
      strokeWidth: 2.2,
      strokeOpacity: 0.80,
    });
    flowCurveList.push(curve);
    flowFlashList.push(curve.copy().setStroke(modalities[i].color, 4.0, 1));
    entryDotList.push(new Dot({
      point: pEnd,
      radius: 0.042,
      fillColor: modalities[i].color,
    }));
  }

  // =========================================================================
  // Col 3 (Bottom): Compact Sculptural Crisscross 2D Transformer
  // =========================================================================
  const planeW = 2.98;
  const planeH = 1.66;
  const planeCx = tblCx - 0.03; // 0.14
  const planeCy = -1.16; // spans y in [-1.99, -0.33]
  const planeTopY = planeCy + planeH / 2; // -0.33
  const latTopY = -0.56;
  const latStep = 0.31;
  const allCols = [...colXs, yColX];
  const nodePos = (r, c) => [allCols[c], latTopY - r * latStep];

  const tfmShell = new VGroup();
  for (const cfg of [
    { dx: 0.13, dy: -0.09, fillOp: 0.05, strokeOp: 0.30, sw: 0.95 },
    { dx: 0.065, dy: -0.045, fillOp: 0.09, strokeOp: 0.48, sw: 1.05 },
    { dx: 0.00, dy: 0.00, fillOp: 0.12, strokeOp: 0.72, sw: 1.25 },
  ]) {
    tfmShell.add(new Rectangle({
      width: planeW,
      height: planeH,
      fillColor: COLORS.GREY_E,
      fillOpacity: cfg.fillOp,
      strokeColor: COLORS.GREY_D,
      strokeWidth: cfg.sw,
      strokeOpacity: cfg.strokeOp,
    }).moveTo([planeCx + cfg.dx, planeCy + cfg.dy]));
  }

  const mlpY = -1.82;
  tfmShell.add(new Rectangle({
    width: planeW - 0.26,
    height: 0.12,
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.20,
    strokeColor: COLORS.GREY_C,
    strokeWidth: 1.0,
    strokeOpacity: 0.62,
  }).moveTo([planeCx, mlpY]));

  const tfmCaption = flattenTex((await TexText.create("Frozen 2D TFM", {
    fontSize: 20,
    color: COLORS.GREY_C,
  })).moveTo([tblCx, -2.32]));

  const targetDrop = new DashedLine([yColX, tblBottomY - 0.04], [yColX, planeTopY], {
    dashLength: 0.08,
    strokeColor: COLORS.GREY_B,
    strokeWidth: 1.4,
  });
  const targetColVert = new VGroup();
  for (let r = 0; r < 3; r++) {
    targetColVert.add(new Line(nodePos(r, 5), nodePos(3, 5), {
      pathArc: -0.32,
      strokeColor: COLORS.WHITE,
      strokeWidth: 2.0,
      strokeOpacity: 0.85,
    }));
  }
  const targetColNodes = new VGroup();
  for (let r = 0; r < 3; r++) {
    targetColNodes.add(new Dot({ point: nodePos(r, 5), radius: 0.046, fillColor: COLORS.BLUE_D }));
  }
  targetColNodes.add(
    new Circle({
      radius: 0.125,
      arcCenter: nodePos(3, 5),
      strokeColor: COLORS.WHITE,
      strokeWidth: 2.2,
      fillColor: COLORS.GREY_E,
      fillOpacity: 0.50,
    }),
    new Dot({ point: nodePos(3, 5), radius: 0.058, fillColor: COLORS.WHITE }),
    new Dot({ point: [yColX, mlpY], radius: 0.038, fillColor: COLORS.WHITE }),
  );

  // Per-modality Transformer column bundles
  const tfmColGroups = [];
  const tfmQueryFlashes = [];
  for (let c = 0; c < 5; c++) {
    const grp = new VGroup();
    grp.add(new DashedLine([colXs[c], tblBottomY - 0.04], [colXs[c], planeTopY], {
      dashLength: 0.08,
      strokeColor: COLORS.GREY_D,
      strokeWidth: 1.1,
    }));
    for (let r = 0; r < 3; r++) {
      grp.add(new Line(nodePos(r, c), nodePos(3, c), {
        pathArc: c % 2 === 0 ? 0.24 : -0.24,
        strokeColor: COLORS.BLUE_D,
        strokeWidth: 1.15,
        strokeOpacity: 0.44,
      }));
    }
    for (let r = 0; r < 3; r++) {
      grp.add(new Line(nodePos(r, c), nodePos(r, 5), {
        pathArc: 0.34,
        strokeColor: COLORS.BLUE_B,
        strokeWidth: 0.95,
        strokeOpacity: 0.36,
      }));
    }
    const qArc = new Line(nodePos(3, c), nodePos(3, 5), {
      pathArc: -0.34 - c * 0.03,
      strokeColor: COLORS.WHITE,
      strokeWidth: 1.5,
      strokeOpacity: 0.78,
    });
    grp.add(qArc);
    tfmQueryFlashes.push(qArc.copy().setStroke(COLORS.WHITE, 3.0, 1));

    for (let r = 0; r < 3; r++) {
      grp.add(new Dot({ point: nodePos(r, c), radius: 0.046, fillColor: modalities[c].color }));
    }
    grp.add(
      new Circle({
        radius: 0.075,
        arcCenter: nodePos(3, c),
        strokeColor: COLORS.WHITE,
        strokeWidth: 1.35,
        fillColor: COLORS.BLACK,
        fillOpacity: 1.0,
      }),
      new Dot({ point: nodePos(3, c), radius: 0.048, fillColor: modalities[c].color }),
      new Dot({ point: [colXs[c], mlpY], radius: 0.028, fillColor: modalities[c].color }),
    );
    tfmColGroups.push(grp);
  }

  // Output arrow from Frozen 2D TFM -> Posterior Plot (x in [1.80, 2.32])
  const outArrow = new Arrow([1.80, planeCy], [2.32, planeCy], {
    buff: 0,
    fillColor: COLORS.WHITE,
    thickness: 3.0,
    tipWidthRatio: 4.0,
  });

  // =========================================================================
  // Col 4: Progressive Posterior Sharpening Plot (x in [2.44, 6.32])
  // =========================================================================
  const plotCx = 4.38;
  const axes = new Axes({
    xRange: [0, 2.0, 0.5],
    yRange: [0, 1.35, 0.5],
    width: 3.88,
    height: 3.16,
    axisConfig: {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.8,
      includeTip: false,
      tickSize: 0.06,
    },
  }).moveTo([plotCx, -0.22]);

  axes.yAxis.setStroke(COLORS.GREY_C, 0, 0);

  const baseY = axes.c2p(0, 0)[1];
  const rawTicks = new VGroup();
  for (const v of [0, 0.5, 1.0, 1.5, 2.0]) {
    rawTicks.add(
      (await Tex.create(v.toFixed(1), {
        fontSize: 18,
        color: COLORS.GREY_C,
      })).moveTo([axes.c2p(v, 0)[0], baseY - 0.24]),
    );
  }
  const xTicks = flattenTex(rawTicks);
  const xAxisLabel = flattenTex((await Tex.create(
    String.raw`\text{Target}\;y`,
    { fontSize: 22, color: COLORS.GREY_A },
  )).moveTo([plotCx, baseY - 0.56]));

  // Shared 65-point x grid so every Transform between posteriors has 1:1 matched points
  const gridN = 64;
  const xs = Array.from({ length: gridN + 1 }, (_, i) => 0.02 + (1.96 * i) / gridN);

  const pdfTab = (x) =>
    0.42 * Math.exp(-0.5 * ((x - 0.84) / 0.25) ** 2) +
    0.28 * Math.exp(-0.5 * ((x - 1.48) / 0.21) ** 2);

  const pdfMid = (x) =>
    0.84 * Math.exp(-0.5 * ((x - 0.90) / 0.142) ** 2);

  const pdfAll = (x) =>
    1.28 * Math.exp(-0.5 * ((x - 0.90) / 0.076) ** 2);

  const yTrue = 0.90;
  const trueTopPt = axes.c2p(yTrue, pdfAll(yTrue));
  const trueLineFaint = new DashedLine(axes.c2p(yTrue, 0), trueTopPt, {
    dashLength: 0.11,
    strokeColor: COLORS.GREY_C,
    strokeWidth: 1.7,
    strokeOpacity: 0.72,
  });
  const trueLineCrisp = new DashedLine(axes.c2p(yTrue, 0), trueTopPt, {
    dashLength: 0.11,
    strokeColor: COLORS.WHITE,
    strokeWidth: 2.3,
  });
  const trueDot = new Dot({
    point: trueTopPt,
    radius: 0.070,
    fillColor: COLORS.WHITE,
  });
  const trueLabel = flattenTex((await Tex.create(
    String.raw`y_{\mathrm{true}}`,
    { fontSize: 20, color: COLORS.GREY_B },
  )).moveTo([trueTopPt[0] - 0.82, trueTopPt[1] - 0.08]));

  const trueLeader = new Line(
    [trueLabel.getRight()[0] + 0.07, trueTopPt[1] - 0.08],
    [trueTopPt[0] - 0.08, trueTopPt[1] - 0.04],
    { strokeColor: COLORS.GREY_C, strokeWidth: 1.2 },
  );

  const activeFill = makeFillOnGrid(axes, pdfTab, xs, {
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.28,
  });
  const activeCurve = makeCurveOnGrid(axes, pdfTab, xs, {
    strokeColor: COLORS.BLUE,
    strokeWidth: 3.6,
  });

  const midFillTarget = makeFillOnGrid(axes, pdfMid, xs, {
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.34,
  });
  const midCurveTarget = makeCurveOnGrid(axes, pdfMid, xs, {
    strokeColor: COLORS.BLUE,
    strokeWidth: 3.8,
  });

  const allFillTarget = makeFillOnGrid(axes, pdfAll, xs, {
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.40,
  });
  const allCurveTarget = makeCurveOnGrid(axes, pdfAll, xs, {
    strokeColor: COLORS.BLUE,
    strokeWidth: 4.2,
  });

  // Persistent dashed ghost of Tabular-only posterior (revealed on Click 1)
  const tabGhostFill = makeFillOnGrid(axes, pdfTab, xs, {
    fillColor: COLORS.GREY_D,
    fillOpacity: 0.16,
  });
  const tabGhostDash = makeMergedDashedCurve(axes, pdfTab, {
    xMin: 0.04,
    xMax: 1.96,
    nDashes: 24,
    duty: 0.56,
    color: COLORS.GREY_C,
    strokeWidth: 2.1,
  });
  const tabGhostLabel = flattenTex((await Tex.create(
    String.raw`\text{tabular only}`,
    { fontSize: 18, color: COLORS.GREY_C },
  )).moveTo([5.46, -0.56]));
  const tabGhostAnchor = axes.c2p(1.48, pdfTab(1.48));
  const tabGhostLeader = new Line(
    [5.38, tabGhostLabel.getBottom()[1] - 0.06],
    [tabGhostAnchor[0], tabGhostAnchor[1] + 0.06],
    { strokeColor: COLORS.GREY_C, strokeWidth: 1.2 },
  );

  // Stage posterior headers (swapped via FadeOut + FadeIn)
  const lblStep0 = flattenTex((await Tex.create(
    String.raw`p(y \mid \text{tabular})`,
    { fontSize: 24, color: COLORS.BLUE_E },
  )).moveTo([plotCx + 0.04, 1.94]));

  const lblStep1 = flattenTex((await Tex.create(
    String.raw`p(y \mid \text{tab} + \text{img} + \text{ts})`,
    { fontSize: 23, color: COLORS.BLUE_E },
  )).moveTo([plotCx + 0.04, 1.94]));

  const lblStep2 = flattenTex((await Tex.create(
    String.raw`p(y \mid \text{all modalities})`,
    { fontSize: 24, color: COLORS.BLUE_E },
  )).moveTo([plotCx + 0.04, 1.94]));

  const takeaway = flattenTex((await Tex.create(
    String.raw`\class{key}{\textbf{One frozen in-context engine}}\;\text{across every modality in physics.}`,
    {
      fontSize: 25,
      color: COLORS.GREY_A,
      t2c: { key: COLORS.WHITE },
    },
  )).moveTo([0, -2.98]));

  // =========================================================================
  // STEP 0: Tabular -> Pretrained Encoder -> Unified Table -> TFM -> Broad PDF
  // =========================================================================
  await s.play(
    new FadeIn(modCardList[0], { shift: [0.14, 0] }),
    new ShowCreation(inConnList[0]),
    new FadeIn(encHeader, { shift: [0, -0.06] }),
    new FadeIn(encoderList[0], { shift: [0.10, 0] }),
    new ShowCreation(flowCurveList[0]),
    new FadeIn(entryDotList[0], { scale: 0.5 }),
    new FadeIn(tblBase, { shift: [0, -0.06] }),
    new FadeIn(tblColGroups[0], { shift: [0, -0.06] }),
    { runTime: 0.80 },
  );

  await s.play(
    new ShowPassingFlash(flowFlashList[0], { timeWidth: 0.55 }),
    new FadeIn(tfmShell, { shift: [0, -0.06] }),
    new FadeIn(tfmCaption),
    new ShowCreation(targetDrop),
    new FadeIn(targetColVert),
    new FadeIn(targetColNodes),
    new FadeIn(tfmColGroups[0]),
    new GrowArrow(outArrow),
    new ShowCreation(axes.xAxis),
    new FadeIn(xTicks),
    new FadeIn(xAxisLabel),
    { runTime: 0.80 },
  );

  await s.play(
    new ShowPassingFlash(tfmQueryFlashes[0], { timeWidth: 0.50 }),
    new ShowCreation(trueLineFaint),
    new ShowCreation(trueLeader),
    new FadeIn(trueLabel, { shift: [-0.05, 0] }),
    new FadeIn(activeFill),
    new ShowCreation(activeCurve),
    new FadeIn(lblStep0, { shift: [0, 0.06] }),
    { runTime: 0.80 },
  );

  // =========================================================================
  // CLICK 1: + Images & Time Series -> Encoders -> Mode Collapses & Sharpens
  // =========================================================================
  await s.next();

  await s.play(
    new LaggedStart(
      new FadeIn(modCardList[1], { shift: [0.14, 0] }),
      new FadeIn(modCardList[2], { shift: [0.14, 0] }),
      { lagRatio: 0.16 },
    ),
    new ShowCreation(inConnList[1]),
    new ShowCreation(inConnList[2]),
    new FadeIn(encoderList[1], { shift: [0.10, 0] }),
    new FadeIn(encoderList[2], { shift: [0.10, 0] }),
    new ShowCreation(flowCurveList[1]),
    new ShowCreation(flowCurveList[2]),
    new FadeIn(entryDotList[1], { scale: 0.5 }),
    new FadeIn(entryDotList[2], { scale: 0.5 }),
    { runTime: 0.75 },
  );

  await s.play(
    new ShowPassingFlash(flowFlashList[1], { timeWidth: 0.50 }),
    new ShowPassingFlash(flowFlashList[2], { timeWidth: 0.50 }),
    new FadeIn(tblColGroups[1], { shift: [0, -0.08] }),
    new FadeIn(tblColGroups[2], { shift: [0, -0.08] }),
    new FadeIn(tfmColGroups[1]),
    new FadeIn(tfmColGroups[2]),
    { runTime: 0.65 },
  );
  s.bringToFront(targetColNodes);

  await s.play(
    new ShowPassingFlash(tfmQueryFlashes[1], { timeWidth: 0.50 }),
    new ShowPassingFlash(tfmQueryFlashes[2], { timeWidth: 0.50 }),
    new FadeIn(tabGhostFill),
    new FadeIn(tabGhostDash),
    new ShowCreation(tabGhostLeader),
    new FadeIn(tabGhostLabel, { shift: [0, 0.05] }),
    new Transform(activeFill, midFillTarget, { rateFunc: smooth }),
    new Transform(activeCurve, midCurveTarget, { rateFunc: smooth }),
    new FadeOut(lblStep0, { shift: [0, 0.06] }),
    new FadeIn(lblStep1, { shift: [0, -0.06] }),
    { runTime: 0.95 },
  );

  // =========================================================================
  // CLICK 2: + Spectra & Text -> Encoders -> Razor-Sharp Peak on y_true
  // =========================================================================
  await s.next();

  await s.play(
    new LaggedStart(
      new FadeIn(modCardList[3], { shift: [0.14, 0] }),
      new FadeIn(modCardList[4], { shift: [0.14, 0] }),
      { lagRatio: 0.16 },
    ),
    new ShowCreation(inConnList[3]),
    new ShowCreation(inConnList[4]),
    new FadeIn(encoderList[3], { shift: [0.10, 0] }),
    new FadeIn(encoderList[4], { shift: [0.10, 0] }),
    new ShowCreation(flowCurveList[3]),
    new ShowCreation(flowCurveList[4]),
    new FadeIn(entryDotList[3], { scale: 0.5 }),
    new FadeIn(entryDotList[4], { scale: 0.5 }),
    { runTime: 0.75 },
  );

  await s.play(
    new ShowPassingFlash(flowFlashList[3], { timeWidth: 0.50 }),
    new ShowPassingFlash(flowFlashList[4], { timeWidth: 0.50 }),
    new FadeIn(tblColGroups[3], { shift: [0, -0.08] }),
    new FadeIn(tblColGroups[4], { shift: [0, -0.08] }),
    new FadeIn(tfmColGroups[3]),
    new FadeIn(tfmColGroups[4]),
    { runTime: 0.65 },
  );
  s.bringToFront(targetColNodes);

  await s.play(
    new ShowPassingFlash(tfmQueryFlashes[3], { timeWidth: 0.50 }),
    new ShowPassingFlash(tfmQueryFlashes[4], { timeWidth: 0.50 }),
    new Transform(activeFill, allFillTarget, { rateFunc: smooth }),
    new Transform(activeCurve, allCurveTarget, { rateFunc: smooth }),
    new FadeOut(trueLineFaint),
    new FadeIn(trueLineCrisp),
    new FadeIn(trueDot, { scale: 0.5 }),
    new FadeOut(lblStep1, { shift: [0, 0.06] }),
    new FadeIn(lblStep2, { shift: [0, -0.06] }),
    new FadeIn(takeaway, { shift: [0, 0.10] }),
    { runTime: 1.00 },
  );
}
