// Slide 10: "TFMs: A Prior Over Function Space"
// GP-analogy — except genuinely NON-GAUSSIAN!
// Strictly inside x in [-6.5, 6.5], y in [-3.30, 2.30]; scalar strokeWidth only.
// 4 states (3 clicks):
//   Step 0: Clean open regression axes with ONLY 3 observed black data points (N = 3)
//   Click 1: 18 diverse non-Gaussian candidate functions -> wide asymmetric shaded 90%/68%
//            envelopes + bimodal/skewed vertical predictive slice p(y_* | x_*, D)
//   Click 2: Add 5 more points (N = 3 -> 8) -> inconsistent curves fade, envelopes & PDF narrow
//   Click 3: Add 20 more points (N = 8 -> 28) -> curves collapse tightly & PDF sharpens to a peak
import {
  Axes, COLORS, DashedLine, Dot, FadeIn, FadeOut, LaggedStart, Line,
  Polygon, ShowCreation, Tex, Transform, VGroup, VMobject, makeSmooth,
} from "../motion/index.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

function invertMatrix(A) {
  const n = A.length;
  const M = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    const tmp = M[col];
    M[col] = M[pivot];
    M[pivot] = tmp;
    const diag = M[col][col];
    for (let j = col; j < 2 * n; j++) M[col][j] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j < 2 * n; j++) M[r][j] -= factor * M[col][j];
    }
  }
  return M.map((row) => row.slice(n));
}

// Fast exact RBF conditioning envelope (inverts K once; vanishes at every observed x_i)
function buildConditioningGrid(xs, ys, evalXs, ell = 0.72, sf = 0.92, sigmaN = 0.045) {
  const k = (a, b) => sf * sf * Math.exp(-0.5 * ((a - b) / ell) ** 2);
  const n = xs.length;
  const K = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => k(xs[i], xs[j]) + (i === j ? sigmaN * sigmaN : 0)),
  );
  const Kinv = invertMatrix(K);
  const alpha = Array.from({ length: n }, (_, i) => {
    let acc = 0;
    for (let j = 0; j < n; j++) acc += Kinv[i][j] * ys[j];
    return acc;
  });

  return evalXs.map((x) => {
    const kx = new Array(n);
    let mean = 0;
    for (let i = 0; i < n; i++) {
      const ki = k(x, xs[i]);
      kx[i] = ki;
      mean += ki * alpha[i];
    }
    let q = 0;
    for (let i = 0; i < n; i++) {
      let rowDot = 0;
      const kiRow = Kinv[i];
      for (let j = 0; j < n; j++) rowDot += kiRow[j] * kx[j];
      q += kx[i] * rowDot;
    }
    return { mean, std: Math.sqrt(Math.max(0.0015, sf * sf - q)) };
  });
}

function quantile(sorted, p) {
  const idx = p * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.min(sorted.length - 1, lo + 1);
  const t = idx - lo;
  return sorted[lo] * (1 - t) + sorted[hi] * t;
}

export async function fewerFunctions(s) {
  const rng = mulberry32(202610);

  // Underlying asymmetric ground-truth curve on x in [-3.2, 3.2]
  const fTrue = (x) =>
    0.84 * Math.sin(0.92 * x) + 0.36 * Math.tanh(1.9 * (x - 0.30)) - 0.08;
  const xStar = 0.95;
  const yStarTrue = fTrue(xStar);  // ~0.88

  // =========================================================================
  // LEFT-TO-CENTER PANEL: Large Clean Open Regression Frame
  // =========================================================================
  const axes = new Axes({
    xRange: [-3.2, 3.2, 1.0],
    yRange: [-2.3, 2.3, 1.0],
    width: 8.35,
    height: 4.26,
    axisConfig: {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.6,
      includeTip: false,
      tickSize: 0.06,
    },
  }).moveTo([-1.78, -0.20]);

  axes.xAxis.setStroke(COLORS.GREY_C, 0, 0);
  axes.yAxis.setStroke(COLORS.GREY_C, 0, 0);

  const xLeft = axes.c2p(-3.2, -2.3);
  const xRight = axes.c2p(3.2, -2.3);
  const yTop = axes.c2p(-3.2, 2.3);
  const frameLines = new VGroup(
    new Line(xLeft, xRight, { strokeColor: COLORS.GREY_C, strokeWidth: 1.8 }),
    new Line(xLeft, yTop, { strokeColor: COLORS.GREY_C, strokeWidth: 1.8 }),
  );

  // Merge ticks into one VMobject + flatten tick labels for 60 fps
  const tickSegments = new VMobject({
    strokeColor: COLORS.GREY_C, strokeWidth: 1.5, fillOpacity: 0,
  });
  const addTickSeg = (a, b) => {
    if (tickSegments.points.length) tickSegments.startNewPath(a);
    else tickSegments.points = [a];
    tickSegments.addLineTo(b);
  };
  const tickLabels = new VGroup();
  for (const xv of [-3, -2, -1, 0, 1, 2, 3]) {
    const p = axes.c2p(xv, -2.3);
    addTickSeg([p[0], p[1] - 0.06], [p[0], p[1] + 0.06]);
    const lbl = flattenTex((await Tex.create(String(xv), {
      fontSize: 20, color: COLORS.GREY_C,
    })).moveTo([p[0], p[1] - 0.25]));
    tickLabels.add(lbl);
  }
  for (const yv of [-2, 0, 2]) {
    const p = axes.c2p(-3.2, yv);
    addTickSeg([p[0] - 0.06, p[1]], [p[0] + 0.06, p[1]]);
    const lbl = flattenTex((await Tex.create(String(yv), {
      fontSize: 20, color: COLORS.GREY_C,
    })).moveTo([p[0] - 0.27, p[1]]));
    tickLabels.add(lbl);
  }

  const xAxisTitle = flattenTex((await Tex.create("x", {
    fontSize: 27, color: COLORS.GREY_A,
  })).moveTo([-1.78, xLeft[1] - 0.57]));

  const yAxisTitle = flattenTex((await Tex.create("y", {
    fontSize: 27, color: COLORS.GREY_A,
  })).moveTo([xLeft[0] - 0.44, -0.20]));

  const badgePos = [-5.30, 2.13];
  const badgeN3 = flattenTex((await Tex.create(String.raw`N = 3`, {
    fontSize: 30, color: COLORS.WHITE,
  })).moveTo(badgePos));

  // =========================================================================
  // OBSERVED DATA SETS (N = 3 -> 8 -> 28)
  // =========================================================================
  const obs3X = [-2.35, -0.35, 2.45];
  const obs5X = [-2.88, -1.48, 0.12, 1.72, 2.95];
  const obs20X = [
    -3.06, -2.66, -2.04, -1.76, -1.08, -0.74, -0.10, 0.36, 0.64, 0.88,
    1.12, 1.38, 1.94, 2.18, 2.66, 2.80, -1.26, -0.58, 0.48, 1.54,
  ];
  const makeObs = (x) => {
    const noise = (rng() - 0.5) * 0.07;
    return [x, Math.max(-2.10, Math.min(2.10, fTrue(x) + noise))];
  };
  const pts3 = obs3X.map(makeObs);
  const pts5 = obs5X.map(makeObs);
  const pts20 = obs20X.map(makeObs);
  const pts8 = [...pts3, ...pts5];
  const pts28 = [...pts8, ...pts20];

  const dots3 = new VGroup(...pts3.map(([x, y]) =>
    new Dot({ point: axes.c2p(x, y), radius: 0.082, fillColor: COLORS.WHITE }),
  ));
  const dots5 = new VGroup(...pts5.map(([x, y]) =>
    new Dot({ point: axes.c2p(x, y), radius: 0.072, fillColor: COLORS.WHITE }),
  ));
  const dots20 = new VGroup(...pts20.map(([x, y]) =>
    new Dot({ point: axes.c2p(x, y), radius: 0.062, fillColor: COLORS.WHITE }),
  ));

  // =========================================================================
  // SHARED 37-POINT X-GRID + 18 DIVERSE NON-GAUSSIAN CANDIDATE FUNCTIONS
  // Four distinct functional families (step-like plateaus, skewed lower branch,
  // sharp piecewise kinks, asymmetric waves) all pinned to the observed dots!
  // =========================================================================
  const curveXs = [];
  for (let i = 0; i <= 72; i++) curveXs.push(-3.12 + (6.24 * i) / 72);

  const grid3 = buildConditioningGrid(
    pts3.map((p) => p[0]), pts3.map((p) => p[1]), curveXs, 0.78, 1.00, 0.04,
  );
  const grid8 = buildConditioningGrid(
    pts8.map((p) => p[0]), pts8.map((p) => p[1]), curveXs, 0.56, 1.04, 0.045,
  );
  const grid28 = buildConditioningGrid(
    pts28.map((p) => p[0]), pts28.map((p) => p[1]), curveXs, 0.60, 0.80, 0.045,
  );

  // 18 deterministic diverse candidate curve specs
  const nCurves = 18;
  const curveSpecs = Array.from({ length: nCurves }, (_, idx) => {
    // Families: 0..6 upper plateau/step, 7..11 lower skewed dip, 12..14 sharp kink, 15..17 wavy
    const family = idx < 7 ? "stepUp" : (idx < 12 ? "dipLow" : (idx < 15 ? "kink" : "wave"));
    return {
      family,
      survives8: idx < 10,
      survives28: idx < 6,
      xStep: -0.15 + rng() * 1.45,
      steep: 2.6 + rng() * 2.4,
      amp: 0.65 + rng() * 0.65,
      kinkX: -1.6 + rng() * 3.0,
      w1: 1.0 + rng() * 1.1,
      p1: rng() * Math.PI * 2,
      skewSign: idx % 3 === 0 ? -1 : 1,
    };
  });

  const clampY = (y) => Math.max(-2.20, Math.min(2.20, y));

  // Evaluate genuinely non-Gaussian function family pinned cleanly to observed data
  const evalNonGaussian = (grid, spec, idx, stage) => {
    const x = curveXs[idx];
    const { mean: mu, std: sd } = grid[idx];
    const smoothWave = 0.55 * Math.sin(spec.w1 * x + spec.p1) + 0.30 * Math.cos(1.8 * x - spec.p1);
    if (stage === "n3") {
      let nonGauss = 0;
      if (spec.family === "stepUp") {
        // Sharp sigmoid plateau arching asymmetrically upward around x_* = 0.95
        const step = 0.5 * (1 + Math.tanh(spec.steep * (x - spec.xStep)));
        nonGauss = 0.35 + 1.15 * spec.amp * step + 0.25 * smoothWave;
      } else if (spec.family === "dipLow") {
        // Skewed downward excursion forming a clear lower mode near x_* = 0.95
        const dip = Math.exp(-0.5 * ((x - 0.95) / 0.85) ** 2);
        const leftSkew = Math.max(0, -x - 0.7) * 0.45;
        nonGauss = -1.28 * spec.amp * dip + leftSkew + 0.22 * smoothWave;
      } else if (spec.family === "kink") {
        // Sharp piecewise V-kink / ReLU bend (distinctly non-Gaussian)
        const vBend = 0.95 - 0.85 * Math.abs(x - spec.kinkX);
        nonGauss = 0.85 * spec.amp * Math.tanh(vBend) + 0.30 * smoothWave;
      } else {
        // Skewed asymmetric excursion
        nonGauss = 0.80 * spec.amp * (Math.sin(1.4 * x + spec.p1) + 0.45 * Math.tanh(2.5 * x));
      }
      return clampY(mu + sd * nonGauss);
    }
    if (stage === "n8") {
      // Clear intermediate spread — noticeably broader & visibly asymmetric between points
      const asym = (spec.family === "stepUp" ? 0.82 : -0.68) * Math.tanh(2.1 * (x - spec.xStep));
      return clampY(mu + sd * (0.92 * asym + 0.68 * spec.amp * smoothWave));
    }
    // stage === "n28": tight collapse onto the true underlying curve
    return clampY(mu + sd * (0.32 * spec.amp * smoothWave));
  };

  const makeCurvePts = (grid, spec, stage) =>
    curveXs.map((x, idx) => axes.c2p(x, evalNonGaussian(grid, spec, idx, stage)));

  const makeCurveMob = (pts, color, sw, op) => {
    const mob = new Polygon(pts, {
      fillOpacity: 0, strokeColor: color, strokeWidth: sw, strokeOpacity: op,
    });
    mob.points = [];
    mob.startNewPath(pts[0]);
    for (let i = 1; i < pts.length; i++) mob.addLineTo(pts[i]);
    return makeSmooth(mob);
  };

  // Build empirical asymmetric quantile polygons (outer 90% & inner 68%) from the active curves
  const buildAsymmetricEnvelopes = (grid, activeSpecs, stage, padScale = 1.0) => {
    const upper90 = [];
    const lower90 = [];
    const upper68 = [];
    const lower68 = [];
    for (let idx = 0; idx < curveXs.length; idx++) {
      const vals = activeSpecs
        .map((sp) => evalNonGaussian(grid, sp, idx, stage))
        .sort((a, b) => a - b);
      const med = quantile(vals, 0.50);
      const q05 = clampY(med + (quantile(vals, 0.04) - med) * padScale);
      const q95 = clampY(med + (quantile(vals, 0.96) - med) * padScale);
      const q16 = clampY(med + (quantile(vals, 0.18) - med) * padScale);
      const q84 = clampY(med + (quantile(vals, 0.84) - med) * padScale);
      const x = curveXs[idx];
      upper90.push(axes.c2p(x, q95));
      lower90.push(axes.c2p(x, q05));
      upper68.push(axes.c2p(x, q84));
      lower68.push(axes.c2p(x, q16));
    }
    const band90 = new Polygon([...upper90, ...lower90.reverse()], {
      fillColor: COLORS.BLUE_A, fillOpacity: 0.24, strokeWidth: 0,
    });
    const band68 = new Polygon([...upper68, ...lower68.reverse()], {
      fillColor: COLORS.BLUE_B, fillOpacity: 0.26, strokeWidth: 0,
    });
    return { band90, band68 };
  };

  const curvesN3 = new VGroup();
  for (let i = 0; i < nCurves; i++) {
    const isStrong = i < 10;
    const pts = makeCurvePts(grid3, curveSpecs[i], "n3");
    curvesN3.add(makeCurveMob(
      pts,
      isStrong ? COLORS.BLUE : COLORS.BLUE_B,
      isStrong ? 1.55 : 1.25,
      isStrong ? 0.54 : 0.42,
    ));
  }

  const env3 = buildAsymmetricEnvelopes(grid3, curveSpecs, "n3", 1.08);
  const env8 = buildAsymmetricEnvelopes(grid8, curveSpecs.slice(0, 10), "n8", 1.16);
  const env28 = buildAsymmetricEnvelopes(grid28, curveSpecs.slice(0, 6), "n28", 1.15);

  // =========================================================================
  // RIGHT PANEL: Vertical Non-Gaussian Predictive Slice p(y_* | x_*, D)
  // Vertically aligned with y in [-2.3, 2.3] on a shared 49-point y-grid.
  // =========================================================================
  const pdfBaseX = 3.55;
  const pdfMaxW = 2.55;
  const yToScreen = (y) => axes.c2p(0, y)[1];
  const yTrueScreen = yToScreen(yStarTrue);

  const qLine = new DashedLine(axes.c2p(xStar, -2.3), axes.c2p(xStar, 2.3), {
    strokeColor: COLORS.GREY_B, strokeWidth: 1.9, strokeOpacity: 0.78,
  });
  const qLabel = flattenTex((await Tex.create(String.raw`x_{\mathrm{test}}`, {
    fontSize: 25, color: COLORS.GREY_A,
  })).moveTo([axes.c2p(xStar, 2.3)[0], axes.c2p(xStar, 2.3)[1] + 0.16]));

  const pdfSpine = new Line([pdfBaseX, yToScreen(-2.3)], [pdfBaseX, yToScreen(2.3)], {
    strokeColor: COLORS.GREY_C, strokeWidth: 1.8,
  });
  const pdfTitle = flattenTex((await Tex.create(
    String.raw`p(y_{\mathrm{test}} \mid x_{\mathrm{test}}, \mathcal{D}_{\mathrm{train}})`,
    { fontSize: 23, color: COLORS.BLUE_E },
  )).moveTo([pdfBaseX + 0.98, 2.13]));

  const alignGuide = new DashedLine(
    [axes.c2p(xStar, yStarTrue)[0], yTrueScreen],
    [pdfBaseX, yTrueScreen],
    { strokeColor: COLORS.GREY_D, strokeWidth: 1.3 },
  );
  const yTrueMark = new DashedLine(
    [pdfBaseX, yTrueScreen],
    [pdfBaseX + pdfMaxW, yTrueScreen],
    { strokeColor: COLORS.GREY_B, strokeWidth: 1.9 },
  );
  const yTrueLbl = flattenTex((await Tex.create(String.raw`y_{\mathrm{true}}`, {
    fontSize: 22, color: COLORS.GREY_B,
  })).moveTo([pdfBaseX - 0.58, yTrueScreen + 0.22]));

  const pdfYs = [];
  for (let i = 0; i <= 96; i++) pdfYs.push(-2.22 + (4.44 * i) / 96);

  const buildVerticalPdf = (fn, strokeColor, fillColor, fillOpacity = 0.36) => {
    const polyPts = [[pdfBaseX, yToScreen(-2.22)]];
    const linePts = [];
    for (const y of pdfYs) {
      const p = [pdfBaseX + Math.min(1.0, fn(y)) * pdfMaxW, yToScreen(y)];
      polyPts.push(p);
      linePts.push(p);
    }
    polyPts.push([pdfBaseX, yToScreen(2.22)]);
    const fill = new Polygon(polyPts, {
      fillColor, fillOpacity, strokeWidth: 0,
    });
    const outline = new Polygon(linePts, {
      fillOpacity: 0, strokeColor, strokeWidth: 3.4,
    });
    outline.points = [];
    outline.startNewPath(linePts[0]);
    for (let i = 1; i < linePts.length; i++) outline.addLineTo(linePts[i]);
    return { fill, outline: makeSmooth(outline) };
  };

  // Click 1 (N=3): Visibly non-Gaussian — skewed bimodal + asymmetric upper/lower tails
  const pdfFnN3 = (y) => {
    const upperW = y > 1.02 ? 0.44 : 0.24;  // skewed heavier upper tail
    return (
      0.66 * Math.exp(-0.5 * ((y - 1.02) / upperW) ** 2) +
      0.40 * Math.exp(-0.5 * ((y + 0.56) / 0.36) ** 2)
    );
  };
  // Click 2 (N=8): Clear intermediate skewed asymmetric density
  const pdfFnN8 = (y) => {
    const w = y < yStarTrue ? 0.50 : 0.34;
    return (
      0.68 * Math.exp(-0.5 * ((y - yStarTrue) / w) ** 2) +
      0.11 * Math.exp(-0.5 * ((y + 0.16) / 0.36) ** 2)
    );
  };
  // Click 3 (N=28): Razor-sharp peak around y_true
  const pdfFnN28 = (y) =>
    0.98 * Math.exp(-0.5 * ((y - yStarTrue) / 0.115) ** 2);

  const pdf3 = buildVerticalPdf(pdfFnN3, COLORS.BLUE, COLORS.BLUE_A, 0.38);
  const pdf8 = buildVerticalPdf(pdfFnN8, COLORS.BLUE, COLORS.BLUE_A, 0.38);
  const pdf28 = buildVerticalPdf(pdfFnN28, COLORS.BLUE_D, COLORS.BLUE_A, 0.42);

  // =========================================================================
  // STEP 0: ONLY Clean Open Regression Axes + 3 Observed Black Data Points!
  // =========================================================================
  await s.play(
    new ShowCreation(frameLines),
    new FadeIn(tickSegments),
    new FadeIn(tickLabels),
    new FadeIn(xAxisTitle),
    new FadeIn(yAxisTitle),
    new FadeIn(badgeN3, { shift: [0, -0.08] }),
    new LaggedStart(...dots3.submobjects.map((d) => new FadeIn(d, { scale: 0.4 })), { lagRatio: 0.14 }),
    { runTime: 0.9 },
  );

  // =========================================================================
  // CLICK 1: 18 Diverse Non-Gaussian Functions -> Asymmetric 90%/68% Shaded
  // Envelope + Bimodal/Skewed Vertical Predictive Slice p(y_* | x_*, D)
  // =========================================================================
  await s.next();

  await s.play(
    new LaggedStart(...curvesN3.submobjects.map((c) => new ShowCreation(c)), { lagRatio: 0.025 }),
    { runTime: 0.9 },
  );
  s.bringToFront(dots3);

  await s.play(
    new FadeIn(env3.band90),
    new FadeIn(env3.band68),
    new ShowCreation(qLine),
    new FadeIn(qLabel),
    new ShowCreation(pdfSpine),
    new FadeIn(pdfTitle, { shift: [0, -0.06] }),
    new ShowCreation(alignGuide),
    new ShowCreation(yTrueMark),
    new FadeIn(yTrueLbl),
    new FadeIn(pdf3.fill),
    new ShowCreation(pdf3.outline),
    { runTime: 0.9 },
  );
  s.bringToFront(curvesN3, dots3);

  // =========================================================================
  // CLICK 2: Add 5 Data Points (N = 3 -> 8) — Possibilities Shrink
  // =========================================================================
  await s.next();

  const badgeN8 = flattenTex((await Tex.create(String.raw`N = 8`, {
    fontSize: 30, color: COLORS.WHITE,
  })).moveTo(badgePos));

  const anims8 = [];
  for (let i = 0; i < nCurves; i++) {
    if (curveSpecs[i].survives8) {
      const tgt = makeCurveMob(
        makeCurvePts(grid8, curveSpecs[i], "n8"), COLORS.BLUE, 1.65, 0.56,
      );
      anims8.push(new Transform(curvesN3.submobjects[i], tgt));
    } else {
      anims8.push(new FadeOut(curvesN3.submobjects[i]));
    }
  }

  await s.play(
    new LaggedStart(...dots5.submobjects.map((d) => new FadeIn(d, { scale: 0.4 })), { lagRatio: 0.07 }),
    ...anims8,
    new Transform(env3.band90, env8.band90),
    new Transform(env3.band68, env8.band68),
    new FadeOut(badgeN3),
    new FadeIn(badgeN8),
    new Transform(pdf3.fill, pdf8.fill),
    new Transform(pdf3.outline, pdf8.outline),
    { runTime: 0.95 },
  );
  s.bringToFront(dots3, dots5);

  // =========================================================================
  // CLICK 3: Add 20 More Points (N = 8 -> 28) — Functions Collapse & PDF Peaks
  // =========================================================================
  await s.next();

  const badgeN28 = flattenTex((await Tex.create(String.raw`N = 28`, {
    fontSize: 30, color: COLORS.WHITE,
  })).moveTo(badgePos));

  const anims28 = [];
  for (let i = 0; i < 10; i++) {
    if (curveSpecs[i].survives28) {
      const tgt = makeCurveMob(
        makeCurvePts(grid28, curveSpecs[i], "n28"), COLORS.BLUE_D, 1.75, 0.64,
      );
      anims28.push(new Transform(curvesN3.submobjects[i], tgt));
    } else {
      anims28.push(new FadeOut(curvesN3.submobjects[i]));
    }
  }

  await s.play(
    new LaggedStart(...dots20.submobjects.map((d) => new FadeIn(d, { scale: 0.4 })), { lagRatio: 0.025 }),
    ...anims28,
    new Transform(env3.band90, env28.band90),
    new Transform(env3.band68, env28.band68),
    new FadeOut(badgeN8),
    new FadeIn(badgeN28),
    new Transform(pdf3.fill, pdf28.fill),
    new Transform(pdf3.outline, pdf28.outline),
    { runTime: 1.0 },
  );
  s.bringToFront(dots3, dots5, dots20);
}
