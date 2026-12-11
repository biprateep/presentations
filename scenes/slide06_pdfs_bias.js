// Slide 7: Challenges: Degeneracies and Bias
// NeurIPS ML4PS 2026 talk (house light theme).
// Left: Malz & Hogg (2020) realistic curved degeneracy contours -> asymmetric bimodal p(z | x).
// Right: Paper Fig. 3 — Target universe vs. HSC PDR2 spectroscopic selection bias.
// All mobjects stay strictly inside x in [-6.5, 6.5], y in [-3.30, 2.30].

import {
  COLORS, DashedLine, Dot, FadeIn, FlashAround, Line, ParametricCurve, Polygon,
  Polyline, Rectangle, ShowCreation, TAU, Tex, TexText, VGroup, VMobject, clip,
  lerp, makeSmooth,
} from "../motion/index.js";

// ---------------------------------------------------------------------------
// Performance helpers: merge identical-style dots / static Tex glyphs into 1 path
// ---------------------------------------------------------------------------
function mergeDots(dots, { fillColor, fillOpacity }) {
  const merged = new VMobject({ fillColor, fillOpacity, strokeWidth: 0 });
  for (const d of dots) merged.addSubpath(d.points);
  return merged;
}

function mergeStrokes(group) {
  const kids = group.familyMembersWithPoints();
  if (kids.length <= 1) return group;
  const first = kids[0];
  const merged = new VMobject({
    strokeColor: first.getStrokeColor(),
    strokeWidth: first.getStrokeWidth(),
    strokeOpacity: first.getStrokeOpacity(),
    fillOpacity: 0,
  });
  for (const k of kids) merged.addSubpath(k.points);
  return merged;
}

function flattenTex(tex) {
  const glyphs = tex.familyMembersWithPoints();
  if (glyphs.length <= 1) return tex;
  const byColor = new Map();
  for (const g of glyphs) {
    const key = `${g.getFillColor()}|${g.getFillOpacity()}`;
    if (!byColor.has(key)) {
      byColor.set(
        key,
        new VMobject({
          fillColor: g.getFillColor(),
          fillOpacity: g.getFillOpacity(),
          strokeWidth: 0,
        }),
      );
    }
    byColor.get(key).addSubpath(g.points);
  }
  const layers = [...byColor.values()];
  if (layers.length === 1) {
    layers[0].latex = tex.latex;
    return layers[0];
  }
  const out = new VGroup(...layers);
  out.latex = tex.latex;
  return out;
}

// ---------------------------------------------------------------------------
// Deterministic Mulberry32 PRNG (scenes must be pure functions of their code)
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randn(rng) {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
}

// ---------------------------------------------------------------------------
// Smooth closed organic contour using Catmull-Rom / quadratic Bezier smoothing
// ---------------------------------------------------------------------------
function makeOrganicContour(ptsData, toPoint, {
  strokeColor,
  strokeWidth = 2.0,
  strokeOpacity = 0.90,
  fillColor = null,
  fillOpacity = 0,
}) {
  const n = ptsData.length;
  // Catmull-Rom subdivision (4 samples per control edge) + makeSmooth -> silky C1 closed loop
  const dense = [];
  const sub = 4;
  for (let i = 0; i < n; i++) {
    const p0 = ptsData[(i - 1 + n) % n];
    const p1 = ptsData[i];
    const p2 = ptsData[(i + 1) % n];
    const p3 = ptsData[(i + 2) % n];
    for (let k = 0; k < sub; k++) {
      const t = k / sub;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (
        (2 * p1[0]) +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
      );
      const y = 0.5 * (
        (2 * p1[1]) +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
      );
      dense.push(toPoint(x, y));
    }
  }
  const poly = new Polygon(dense, {
    strokeColor,
    strokeWidth,
    strokeOpacity,
    fillColor: fillColor || strokeColor,
    fillOpacity,
  });
  return makeSmooth(poly);
}

// ---------------------------------------------------------------------------
// Stepped histogram outline + translucent fill matching Paper Fig. 3
// ---------------------------------------------------------------------------
function makeStepHistogram(counts, zMin, zMax, toPoint, {
  strokeColor,
  strokeWidth = 2.6,
  fillColor,
  fillOpacity = 0.16,
}) {
  const n = counts.length;
  const dz = (zMax - zMin) / n;
  const linePts = [toPoint(zMin, 0)];
  for (let i = 0; i < n; i++) {
    const zl = zMin + i * dz;
    const zr = zl + dz;
    linePts.push(toPoint(zl, counts[i]), toPoint(zr, counts[i]));
  }
  linePts.push(toPoint(zMax, 0));

  const fill = new Polygon(linePts, {
    fillColor: fillColor || strokeColor,
    fillOpacity,
    strokeWidth: 0,
  });
  const outline = new Polyline(linePts, {
    strokeColor,
    strokeWidth,
    fillOpacity: 0,
  });
  return { fill, outline };
}

// ---------------------------------------------------------------------------
// Slide 7 Scene: Challenges: Degeneracies and Bias
// 3 crisp states = 2 await s.next() clicks.
// ---------------------------------------------------------------------------
export async function pdfsAndBias(s) {
  const rng = mulberry32(202607);

  // =========================================================================
  // STEP 0 (Left half): Realistic Malz & Hogg (2020) degeneracy -> bimodal PDF
  // =========================================================================
  const lx0 = -5.45;
  const lx1 = -0.90;
  const ly0 = -1.90;
  const ly1 = 0.68;
  const mBase = 0.96;
  const mHeight = 1.06;

  const lToP = (z, y) => [lerp(lx0, lx1, z / 2.0), lerp(ly0, ly1, y)];
  const mToP = (z, p) => [lerp(lx0, lx1, z / 2.0), mBase + p * mHeight];

  // Clean open axes for joint (true z, observed colors) panel
  const lXAxis = new Line([lx0, ly0], [lx1, ly0], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 1.9,
  });
  const lYAxis = new Line([lx0, ly0], [lx0, ly1], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 1.9,
  });

  const lTicks = new VGroup();
  const lTickLabels = new VGroup();
  for (const zv of [0.0, 0.5, 1.0, 1.5, 2.0]) {
    const tx = lerp(lx0, lx1, zv / 2.0);
    lTicks.add(
      new Line([tx, ly0], [tx, ly0 - 0.08], {
        strokeColor: COLORS.GREY_B,
        strokeWidth: 1.5,
      }),
    );
    const lbl = flattenTex(
      (
        await Tex.create(zv.toFixed(1), {
          fontSize: 18,
          color: COLORS.GREY_C,
        })
      ).moveTo([tx, ly0 - 0.22]),
    );
    lTickLabels.add(lbl);
  }

  const lXTitle = flattenTex(
    (
      await Tex.create(String.raw`\text{True redshift } z`, {
        fontSize: 22,
        color: COLORS.GREY_A,
      })
    ).moveTo([(lx0 + lx1) / 2, ly0 - 0.46]),
  );

  const lYTitle = flattenTex(
    (
      await TexText.create("Observed colors", {
        fontSize: 21,
        color: COLORS.GREY_A,
      })
    ).rotate(Math.PI / 2).moveTo([lx0 - 0.42, (ly0 + ly1) / 2]),
  );

  // Subtle 1:1 diagonal guide
  const diagGuide = mergeStrokes(
    new DashedLine(lToP(0.04, 0.05), lToP(1.94, 0.94), {
      strokeColor: COLORS.GREY_D,
      strokeWidth: 1.3,
      dashLength: 0.08,
    }),
  );

  // Curved ridge function matching Malz & Hogg's realistic wavy diagonal manifold
  const trackCenterY = (z) => 0.05 + 0.455 * z + 0.026 * Math.sin(3.8 * z) - 0.015 * Math.cos(7.2 * z);

  // 3 nested organic smooth density contours along the undulating diagonal manifold
  const trackOuter = makeOrganicContour(
    [
      [0.05, 0.14], [0.35, 0.30], [0.72, 0.48], [1.08, 0.61], [1.46, 0.79], [1.84, 0.95],
      [1.94, 0.89], [1.85, 0.78], [1.54, 0.63], [1.18, 0.45], [0.80, 0.32], [0.42, 0.15],
      [0.14, 0.03], [0.04, 0.07],
    ],
    lToP,
    {
      strokeColor: COLORS.ORANGE,
      strokeWidth: 1.3,
      strokeOpacity: 0.48,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.12,
    },
  );
  const trackMid = makeOrganicContour(
    [
      [0.09, 0.13], [0.40, 0.28], [0.76, 0.45], [1.14, 0.58], [1.48, 0.75], [1.80, 0.90],
      [1.87, 0.84], [1.56, 0.68], [1.20, 0.51], [0.82, 0.37], [0.46, 0.20], [0.16, 0.07],
    ],
    lToP,
    {
      strokeColor: COLORS.ORANGE,
      strokeWidth: 1.4,
      strokeOpacity: 0.58,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.18,
    },
  );
  const trackCore = makeOrganicContour(
    [
      [0.16, 0.14], [0.48, 0.29], [0.82, 0.44], [1.18, 0.57], [1.52, 0.73], [1.74, 0.85],
      [1.76, 0.80], [1.48, 0.67], [1.15, 0.53], [0.78, 0.39], [0.45, 0.24], [0.18, 0.10],
    ],
    lToP,
    {
      strokeColor: COLORS.MAROON,
      strokeWidth: 1.2,
      strokeOpacity: 0.45,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.24,
    },
  );

  // Realistic Lyman-Balmer degenerate outlier clump at low-z / high color (nested contours)
  const islandOuter = makeOrganicContour(
    [
      [0.09, 0.67], [0.16, 0.80], [0.30, 0.83], [0.44, 0.74],
      [0.45, 0.60], [0.32, 0.53], [0.16, 0.56],
    ],
    lToP,
    {
      strokeColor: COLORS.ORANGE,
      strokeWidth: 1.4,
      strokeOpacity: 0.52,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.14,
    },
  );
  const islandInner = makeOrganicContour(
    [
      [0.16, 0.68], [0.23, 0.75], [0.34, 0.74], [0.38, 0.64],
      [0.30, 0.59], [0.19, 0.61],
    ],
    lToP,
    {
      strokeColor: COLORS.ORANGE,
      strokeWidth: 1.4,
      strokeOpacity: 0.62,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.20,
    },
  );

  // Subtle secondary low-color outlier island around high-z (just like photoz_image62.png)
  const lowerIsland = makeOrganicContour(
    [
      [1.24, 0.13], [1.38, 0.19], [1.56, 0.17], [1.62, 0.10], [1.44, 0.08], [1.26, 0.09],
    ],
    lToP,
    {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.1,
      strokeOpacity: 0.45,
      fillColor: COLORS.GREY_D,
      fillOpacity: 0.18,
    },
  );

  // Dense realistic seeded galaxy scatter merged into 3 single-path VMobjects (60 fps)
  const ridgeDots = [];
  for (let i = 0; i < 92; i++) {
    const z = clip(0.06 + rng() * 1.86, 0.05, 1.94);
    const y = clip(trackCenterY(z) + 0.044 * randn(rng), 0.04, 0.96);
    ridgeDots.push(new Dot({ point: lToP(z, y), radius: 0.027 }));
  }
  const clumpDots = [];
  for (let i = 0; i < 28; i++) {
    const z = clip(0.27 + 0.075 * randn(rng), 0.09, 0.46);
    const y = clip(0.67 + 0.055 * randn(rng), 0.53, 0.83);
    clumpDots.push(new Dot({ point: lToP(z, y), radius: 0.028 }));
  }
  const lowDots = [];
  for (let i = 0; i < 12; i++) {
    const z = clip(1.44 + 0.10 * randn(rng), 1.22, 1.66);
    const y = clip(0.13 + 0.028 * randn(rng), 0.07, 0.21);
    lowDots.push(new Dot({ point: lToP(z, y), radius: 0.025 }));
  }
  const scatterDots = new VGroup(
    mergeDots(ridgeDots, { fillColor: COLORS.GREY_A, fillOpacity: 0.44 }),
    mergeDots(clumpDots, { fillColor: COLORS.GREY_A, fillOpacity: 0.52 }),
    mergeDots(lowDots, { fillColor: COLORS.GREY_B, fillOpacity: 0.48 }),
  );

  // Horizontal translucent blue photometric observation slice at y_obs = 0.67
  const yObs = 0.67;
  const sliceH = 0.19;
  const sliceYCenter = lerp(ly0, ly1, yObs);
  const obsSlice = new Rectangle({
    width: lx1 - lx0,
    height: sliceH,
    fillColor: COLORS.BLUE,
    fillOpacity: 0.22,
    strokeColor: COLORS.BLUE,
    strokeWidth: 1.5,
    strokeOpacity: 0.68,
  }).moveTo([(lx0 + lx1) / 2, sliceYCenter]);

  const obsTag = flattenTex(
    (
      await Tex.create(String.raw`\mathbf{x}_{\mathrm{test}}`, {
        fontSize: 20,
        color: COLORS.BLUE_E,
      })
    ).moveTo([lx1 - 0.39, sliceYCenter + 0.22]),
  );

  // Top marginal asymmetric bimodal posterior p(z | x)
  const mAxis = new Line([lx0, mBase], [lx1, mBase], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 1.7,
  });

  // Realistic skewed bimodal posterior matching the curved ridge + low-z outlier clump
  const pdfFn = (z) =>
    0.38 * Math.exp(-0.5 * ((z - 0.26) / 0.095) ** 2) +
    0.11 * Math.exp(-0.5 * ((z - 0.40) / 0.08) ** 2) +
    0.84 * Math.exp(-0.5 * ((z - 1.36) / 0.135) ** 2) +
    0.34 * Math.exp(-0.5 * ((z - 1.54) / 0.115) ** 2);

  const pdfPts = [mToP(0.0, 0)];
  for (let k = 0; k <= 96; k++) {
    const zv = lerp(0.0, 2.0, k / 96);
    pdfPts.push(mToP(zv, pdfFn(zv)));
  }
  pdfPts.push(mToP(2.0, 0));

  const pdfArea = new Polygon(pdfPts, {
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.38,
    strokeWidth: 0,
  });
  const pdfCurve = new ParametricCurve(
    (t) => {
      const zv = lerp(0.0, 2.0, t);
      return mToP(zv, pdfFn(zv));
    },
    {
      tRange: [0, 1, 1 / 84],
      strokeColor: COLORS.BLUE,
      strokeWidth: 3.1,
      fillOpacity: 0,
    },
  );

  // Vertical projection rays from both degenerate intersections up to the two peaks
  const projLow = mergeStrokes(
    new DashedLine(lToP(0.27, yObs), mToP(0.27, pdfFn(0.27)), {
      strokeColor: COLORS.BLUE_D,
      strokeWidth: 1.6,
      dashLength: 0.06,
    }),
  );
  const projHigh = mergeStrokes(
    new DashedLine(lToP(1.38, yObs), mToP(1.38, pdfFn(1.38)), {
      strokeColor: COLORS.BLUE_D,
      strokeWidth: 1.6,
      dashLength: 0.06,
    }),
  );

  const pdfTitle = flattenTex(
    (
      await Tex.create(String.raw`p(z \mid \mathbf{x}_{\mathrm{test}})`, {
        fontSize: 24,
        color: COLORS.BLUE_E,
      })
    ).moveTo([lx0 + 2.02, mBase + mHeight * 0.88]),
  );

  const leftLine1 = flattenTex(
    (
      await TexText.create("Same imaging data can be", {
        fontSize: 21,
        color: COLORS.GREY_A,
      })
    ).moveTo([(lx0 + lx1) / 2, -2.84]),
  );
  const leftLine2 = flattenTex(
    (
      await Tex.create(
        String.raw`\text{mapped to }\class{pdf}{\textbf{multiple redshifts}}`,
        {
          fontSize: 21,
          color: COLORS.GREY_A,
          t2c: { pdf: COLORS.BLUE },
        },
      )
    ).moveTo([(lx0 + lx1) / 2, -3.14]),
  );
  const leftTakeaway = new VGroup(leftLine1, leftLine2);

  await s.play(
    new ShowCreation(lXAxis),
    new ShowCreation(lYAxis),
    new FadeIn(lTicks),
    new FadeIn(lTickLabels),
    new FadeIn(lXTitle),
    new FadeIn(lYTitle),
    new ShowCreation(diagGuide),
    { runTime: 0.65 },
  );

  await s.play(
    new FadeIn(trackOuter),
    new FadeIn(trackMid),
    new FadeIn(trackCore),
    new FadeIn(islandOuter),
    new FadeIn(islandInner),
    new FadeIn(lowerIsland),
    new FadeIn(scatterDots),
    { runTime: 0.78 },
  );

  await s.play(
    new FadeIn(obsSlice, { shift: [0.30, 0] }),
    new FadeIn(obsTag),
    new ShowCreation(projLow),
    new ShowCreation(projHigh),
    new ShowCreation(mAxis),
    new FadeIn(pdfArea),
    new ShowCreation(pdfCurve),
    new FadeIn(pdfTitle, { shift: [0, 0.08] }),
    new FadeIn(leftTakeaway, { shift: [0, 0.10] }),
    { runTime: 1.05 },
  );

  // =========================================================================
  // CLICK 1 (Right half): Paper Fig. 3 Target Universe n(z) & (i, g - z)
  // =========================================================================
  await s.next();

  const splitLine = new Line([0.0, -3.05], [0.0, 2.10], {
    strokeColor: COLORS.GREY_E,
    strokeWidth: 1.6,
  });

  // Top-right panel: Redshift distribution n(z) (exact Paper Fig. 3 left panel)
  const rx0 = 1.15;
  const rx1 = 6.05;
  const nzY0 = 0.24;
  const nzY1 = 1.88;
  const nzToP = (z, c) => [lerp(rx0, rx1, z / 2.0), lerp(nzY0, nzY1, c / 0.16)];

  const nzGrid = new VGroup(
    ...[0.05, 0.10, 0.15].map((cv) =>
      new Line(nzToP(0, cv), nzToP(2.0, cv), {
        strokeColor: COLORS.GREY_E,
        strokeWidth: 1.0,
        strokeOpacity: 0.80,
      }),
    ),
  );
  const nzXAxis = new Line([rx0, nzY0], [rx1, nzY0], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 1.8,
  });
  const nzYAxis = new Line([rx0, nzY0], [rx0, nzY1], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 1.8,
  });

  const nzTicks = new VGroup();
  const nzTickLabels = new VGroup();
  for (const zv of [0.0, 0.5, 1.0, 1.5, 2.0]) {
    const tx = lerp(rx0, rx1, zv / 2.0);
    nzTicks.add(new Line([tx, nzY0], [tx, nzY0 - 0.07], { strokeColor: COLORS.GREY_B, strokeWidth: 1.4 }));
    nzTickLabels.add(
      flattenTex((await Tex.create(zv.toFixed(1), { fontSize: 17, color: COLORS.GREY_C })).moveTo([tx, nzY0 - 0.20])),
    );
  }
  const nzXLabel = flattenTex(
    (await Tex.create(String.raw`\text{Redshift } z`, { fontSize: 20, color: COLORS.GREY_A })).moveTo([(rx0 + rx1) / 2, nzY0 - 0.44]),
  );
  const nzYLabel = flattenTex(
    (await Tex.create(String.raw`n(z)`, { fontSize: 21, color: COLORS.GREY_A })).moveTo([rx0 - 0.42, (nzY0 + nzY1) / 2]),
  );

  // Paper Fig. 3 exact 20-bin normalized counts (z in [0, 2.0], bin width 0.1)
  const testCounts = [
    0.008, 0.037, 0.070, 0.085, 0.107, 0.089, 0.102, 0.105, 0.077, 0.066,
    0.063, 0.048, 0.037, 0.029, 0.026, 0.022, 0.018, 0.011, 0.008, 0.005,
  ];
  const trainCounts = [
    0.029, 0.083, 0.101, 0.125, 0.147, 0.107, 0.124, 0.108, 0.064, 0.048,
    0.032, 0.018, 0.007, 0.005, 0.003, 0.002, 0.001, 0.001, 0.000, 0.000,
  ];

  const testHist = makeStepHistogram(testCounts, 0.0, 2.0, nzToP, {
    strokeColor: COLORS.ORANGE,
    strokeWidth: 2.8,
    fillColor: COLORS.ORANGE,
    fillOpacity: 0.16,
  });

  // Clean top legend (y = 2.10, strictly inside y <= 2.30)
  const legY = 2.10;
  const targetSwatch = new Line([rx0 + 0.10, legY], [rx0 + 0.55, legY], {
    strokeColor: COLORS.ORANGE,
    strokeWidth: 3.2,
  });
  const targetLegText = flattenTex(
    (await TexText.create("Target", { fontSize: 20, color: COLORS.ORANGE })).moveTo([rx0 + 1.06, legY]),
  );

  // Bottom-right panel: Color-magnitude plane (i, g - z) (exact Paper Fig. 3 right)
  const cmY0 = -2.06;
  const cmY1 = -0.56;
  const cmToP = (imag, gz) => [
    lerp(rx0, rx1, (imag - 17.5) / 8.8),
    lerp(cmY0, cmY1, (gz + 0.2) / 4.8),
  ];

  const cmGrid = new VGroup(
    ...[1.0, 2.0, 3.0, 4.0].map((gv) =>
      new Line(cmToP(17.5, gv), cmToP(26.3, gv), {
        strokeColor: COLORS.GREY_E,
        strokeWidth: 1.0,
        strokeOpacity: 0.80,
      }),
    ),
  );
  const cmXAxis = new Line([rx0, cmY0], [rx1, cmY0], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 1.8,
  });
  const cmYAxis = new Line([rx0, cmY0], [rx0, cmY1], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 1.8,
  });

  const cmTicks = new VGroup();
  const cmTickLabels = new VGroup();
  for (const iv of [18, 20, 22, 24, 26]) {
    const tx = lerp(rx0, rx1, (iv - 17.5) / 8.8);
    cmTicks.add(new Line([tx, cmY0], [tx, cmY0 - 0.07], { strokeColor: COLORS.GREY_B, strokeWidth: 1.4 }));
    cmTickLabels.add(
      flattenTex((await Tex.create(String(iv), { fontSize: 17, color: COLORS.GREY_C })).moveTo([tx, cmY0 - 0.20])),
    );
  }
  const cmXLabel = flattenTex(
    (await Tex.create(String.raw`i\text{-band magnitude}`, { fontSize: 20, color: COLORS.GREY_A })).moveTo([(rx0 + rx1) / 2, cmY0 - 0.42]),
  );
  const cmYLabel = flattenTex(
    (await Tex.create(String.raw`g - z`, { fontSize: 20, color: COLORS.GREY_A })).moveTo([rx0 - 0.42, (cmY0 + cmY1) / 2]),
  );

  // 4-level Paper Fig. 3 realistic organic Target (Test) contours (faint i ~ 21..25.6)
  const targetL1 = makeOrganicContour(
    [
      [21.1, 2.65], [22.1, 3.20], [23.1, 3.70], [23.5, 4.22], [24.6, 4.24],
      [25.25, 3.70], [25.45, 2.75], [25.65, 1.75], [25.55, 0.72], [24.95, 0.08],
      [23.85, 0.36], [22.55, 0.65], [21.75, 1.25], [21.35, 2.00],
    ],
    cmToP,
    {
      strokeColor: COLORS.ORANGE,
      strokeWidth: 1.9,
      strokeOpacity: 0.85,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.09,
    },
  );
  const targetL2 = makeOrganicContour(
    [
      [21.95, 1.55], [22.95, 2.35], [23.95, 2.95], [24.85, 2.95],
      [25.40, 2.35], [25.50, 1.45], [25.15, 0.65], [24.25, 0.45], [23.00, 0.78],
    ],
    cmToP,
    {
      strokeColor: COLORS.ORANGE,
      strokeWidth: 2.0,
      strokeOpacity: 0.88,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.09,
    },
  );
  const targetL3 = makeOrganicContour(
    [
      [23.35, 1.65], [24.10, 2.20], [24.95, 2.22], [25.35, 1.60],
      [25.15, 0.88], [24.40, 0.78], [23.55, 1.05],
    ],
    cmToP,
    {
      strokeColor: COLORS.ORANGE,
      strokeWidth: 2.1,
      strokeOpacity: 0.92,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.11,
    },
  );
  const targetL4 = makeOrganicContour(
    [
      [24.32, 1.55], [24.65, 1.88], [25.12, 1.78], [25.18, 1.30], [24.78, 1.08], [24.36, 1.24],
    ],
    cmToP,
    {
      strokeColor: COLORS.ORANGE,
      strokeWidth: 2.2,
      strokeOpacity: 0.96,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.15,
    },
  );

  await s.play(
    new ShowCreation(splitLine),
    new FadeIn(nzGrid),
    new ShowCreation(nzXAxis),
    new ShowCreation(nzYAxis),
    new FadeIn(nzTicks),
    new FadeIn(nzTickLabels),
    new FadeIn(nzXLabel),
    new FadeIn(nzYLabel),
    new FadeIn(cmGrid),
    new ShowCreation(cmXAxis),
    new ShowCreation(cmYAxis),
    new FadeIn(cmTicks),
    new FadeIn(cmTickLabels),
    new FadeIn(cmXLabel),
    new FadeIn(cmYLabel),
    { runTime: 0.75 },
  );

  await s.play(
    new FadeIn(targetSwatch),
    new FadeIn(targetLegText),
    new FadeIn(testHist.fill),
    new ShowCreation(testHist.outline),
    new FadeIn(targetL1),
    new FadeIn(targetL2),
    new FadeIn(targetL3),
    new FadeIn(targetL4),
    { runTime: 0.95 },
  );

  // =========================================================================
  // CLICK 2: Sweep HSC PDR2 spectroscopic selection cut (z > 0.8 & i > 24)
  // =========================================================================
  await s.next();

  // Top-right selection cut at z = 0.80 + shaded missing high-z region
  const zCutX = lerp(rx0, rx1, 0.8 / 2.0);
  const nzCutLine = mergeStrokes(
    new DashedLine([zCutX, nzY0], [zCutX, nzY1], {
      strokeColor: COLORS.YELLOW,
      strokeWidth: 2.4,
      dashLength: 0.07,
    }),
  );
  const nzCutShade = new Rectangle({
    width: rx1 - zCutX,
    height: nzY1 - nzY0,
    fillColor: COLORS.YELLOW_A,
    fillOpacity: 0.18,
    strokeWidth: 0,
  }).moveTo([(zCutX + rx1) / 2, (nzY0 + nzY1) / 2]);

  const nzCutLabel = flattenTex(
    (
      await Tex.create(String.raw`z > 0.8`, {
        fontSize: 20,
        color: COLORS.YELLOW,
      })
    ).moveTo([(zCutX + rx1) / 2 + 0.15, nzY1 - 0.25]),
  );

  // Bottom-right selection cut at i = 24.0 + shaded missing faint region
  const iCutX = lerp(rx0, rx1, (24.0 - 17.5) / 8.8);
  const cmCutLine = mergeStrokes(
    new DashedLine([iCutX, cmY0], [iCutX, cmY1], {
      strokeColor: COLORS.YELLOW,
      strokeWidth: 2.4,
      dashLength: 0.07,
    }),
  );
  const cmCutShade = new Rectangle({
    width: rx1 - iCutX,
    height: cmY1 - cmY0,
    fillColor: COLORS.YELLOW_A,
    fillOpacity: 0.20,
    strokeWidth: 0,
  }).moveTo([(iCutX + rx1) / 2, (cmY0 + cmY1) / 2]);

  const cmCutLabel = flattenTex(
    (
      await Tex.create(String.raw`i > 24`, {
        fontSize: 20,
        color: COLORS.YELLOW,
      })
    ).moveTo([(iCutX + rx1) / 2, cmY1 - 0.22]),
  );

  // Biased Train distribution (blue, bright & low-z only — 8.7% retained)
  const trainHist = makeStepHistogram(trainCounts, 0.0, 2.0, nzToP, {
    strokeColor: COLORS.BLUE,
    strokeWidth: 2.9,
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.28,
  });

  // 4-level Paper Fig. 3 realistic organic Train contours (bright i ~ 18..24.1)
  const trainL1 = makeOrganicContour(
    [
      [17.95, 1.80], [18.85, 2.95], [20.30, 3.55], [21.85, 4.24], [22.75, 4.18],
      [23.55, 3.15], [24.15, 1.95], [23.95, 0.90], [22.65, 0.38], [20.85, 0.55],
      [19.20, 1.25], [18.25, 1.45],
    ],
    cmToP,
    {
      strokeColor: COLORS.BLUE,
      strokeWidth: 2.0,
      strokeOpacity: 0.88,
      fillColor: COLORS.BLUE_A,
      fillOpacity: 0.14,
    },
  );
  const trainL2 = makeOrganicContour(
    [
      [19.45, 2.55], [20.65, 3.30], [22.10, 3.55], [23.10, 2.80],
      [23.65, 1.75], [23.40, 0.85], [22.15, 0.62], [20.75, 1.05], [19.85, 1.80],
    ],
    cmToP,
    {
      strokeColor: COLORS.BLUE,
      strokeWidth: 2.1,
      strokeOpacity: 0.92,
      fillColor: COLORS.BLUE_A,
      fillOpacity: 0.13,
    },
  );
  const trainL3 = makeOrganicContour(
    [
      [20.90, 2.00], [21.65, 2.48], [22.65, 2.40], [23.22, 1.65],
      [22.95, 0.95], [21.95, 0.88], [21.05, 1.32],
    ],
    cmToP,
    {
      strokeColor: COLORS.BLUE,
      strokeWidth: 2.2,
      strokeOpacity: 0.95,
      fillColor: COLORS.BLUE_A,
      fillOpacity: 0.15,
    },
  );
  const trainL4 = makeOrganicContour(
    [
      [21.68, 1.65], [22.15, 2.00], [22.78, 1.78], [22.72, 1.22], [22.10, 1.14], [21.70, 1.35],
    ],
    cmToP,
    {
      strokeColor: COLORS.BLUE,
      strokeWidth: 2.3,
      strokeOpacity: 0.98,
      fillColor: COLORS.BLUE_A,
      fillOpacity: 0.20,
    },
  );

  // Add Train (8.7%) swatch to top legend
  const trainSwatch = new Line([rx0 + 2.20, legY], [rx0 + 2.65, legY], {
    strokeColor: COLORS.BLUE,
    strokeWidth: 3.2,
  });
  const trainLegText = flattenTex(
    (await TexText.create(String.raw`Train (8.7\%)`, { fontSize: 20, color: COLORS.BLUE })).moveTo([rx0 + 3.48, legY]),
  );

  // Two-line red emphasis subtitle below right panels
  const biasLine1 = flattenTex(
    (
      await Tex.create(
        String.raw`\textbf{Training sets are not representative}`,
        {
          fontSize: 21,
          color: COLORS.YELLOW,
        },
      )
    ).setMaxWidth(5.7).moveTo([(rx0 + rx1) / 2, -2.84]),
  );
  const biasLine2 = flattenTex(
    (
      await Tex.create(
        String.raw`\textbf{of the real universe}`,
        {
          fontSize: 21,
          color: COLORS.YELLOW,
        },
      )
    ).moveTo([(rx0 + rx1) / 2, -3.14]),
  );
  const biasCallout = new VGroup(biasLine1, biasLine2);

  await s.play(
    new ShowCreation(nzCutLine),
    new FadeIn(nzCutShade, { shift: [-0.25, 0] }),
    new FadeIn(nzCutLabel),
    new ShowCreation(cmCutLine),
    new FadeIn(cmCutShade, { shift: [-0.25, 0] }),
    new FadeIn(cmCutLabel),
    testHist.outline.animate.setStroke(COLORS.ORANGE, 2.0, 0.42),
    testHist.fill.animate.setFill(COLORS.ORANGE, 0.05),
    targetL1.animate.fade(0.58),
    targetL2.animate.fade(0.58),
    targetL3.animate.fade(0.58),
    targetL4.animate.fade(0.58),
    { runTime: 0.95 },
  );

  await s.play(
    new FadeIn(trainSwatch),
    new FadeIn(trainLegText),
    new FadeIn(trainHist.fill),
    new ShowCreation(trainHist.outline),
    new FadeIn(trainL1),
    new FadeIn(trainL2),
    new FadeIn(trainL3),
    new FadeIn(trainL4),
    new FadeIn(biasCallout, { shift: [0, 0.12] }),
    new FlashAround(biasLine1, {
      color: COLORS.YELLOW,
      strokeWidth: 2.4,
      buff: 0.08,
      timeSpan: [0.35, 1.05],
    }),
    { runTime: 1.05 },
  );
}
