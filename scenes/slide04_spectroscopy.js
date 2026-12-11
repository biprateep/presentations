// Slide 4: "Measuring Redshift with Spectroscopy"
// 5 crisp states (4 await s.next() clicks), house light theme.
// All mobjects strictly inside x in [-6.5, 6.5], y in [-3.30, 2.30].
// Minimal text, physically accurate 3800-7400 A visible rainbow at z = 0.10.
import {
  Arrow, COLORS, ChangeValue, DashedLine, Dot, DrawBorderThenFill, Ellipse,
  FadeIn, FadeOut, FlashAround, GrowArrow, LaggedStart, LEFT, Line, PI,
  Polygon, RIGHT, Rectangle, ShowCreation, ShowPassingFlash, TAU, Tex,
  TexText, VGroup, VMobject, ValueTracker, alwaysRedraw, interpolateColor,
  lerp, lerpPoint, makeSmooth, rotateVector, smooth,
} from "../motion/index.js";

// Deterministic Mulberry32 PRNG so every step rebuilds identically.
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Merge a static single-color Tex/TexText VGroup into 1 SVG path for 60 fps playback.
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

// Physically faithful visible optical rainbow (3800 A violet -> 7400 A deep red)
// constructed strictly from theme COLORS via interpolateColor.
function visibleSpectrumColor(u) {
  const warmYellow = interpolateColor(COLORS.GOLD, COLORS.ORANGE, 0.30);
  const stops = [
    [0.000, COLORS.PURPLE_D],
    [0.125, COLORS.PURPLE],
    [0.240, COLORS.BLUE],
    [0.325, COLORS.TEAL],
    [0.440, COLORS.GREEN],
    [0.545, warmYellow],
    [0.630, COLORS.ORANGE],
    [0.770, COLORS.RED],
    [1.000, COLORS.RED_E],
  ];
  const c = Math.max(0, Math.min(1, u));
  for (let i = 0; i < stops.length - 1; i++) {
    const [u0, col0] = stops[i];
    const [u1, col1] = stops[i + 1];
    if (c <= u1 || i === stops.length - 2) {
      const f = u1 > u0 ? (c - u0) / (u1 - u0) : 0;
      return interpolateColor(col0, col1, Math.max(0, Math.min(1, f)));
    }
  }
  return COLORS.RED_E;
}

// Tapered filled spiral arm ribbon (high-density smooth quadratic Bezier Polygon, 1 SVG path).
function makeSpiralArmRibbon({
  center, rStart, rEnd, thetaStart, sweep, maxHalfW, tilt, angle,
  nSegs = 72, fillColor, fillOpacity,
}) {
  const [cx, cy] = center;
  const leftSide = [];
  const rightSide = [];
  const eps = 0.005;
  const mapPt = (lx, ly) => {
    const [rx, ry] = rotateVector([lx, ly * tilt], angle);
    return [cx + rx, cy + ry];
  };

  for (let i = 0; i <= nSegs; i++) {
    const u = i / nSegs;
    const r = rStart + (rEnd - rStart) * Math.pow(u, 0.90);
    const th = thetaStart + sweep * u;
    const px = r * Math.cos(th);
    const py = r * Math.sin(th);

    const u2 = Math.min(1, u + eps);
    const u1 = Math.max(0, u - eps);
    const r2 = rStart + (rEnd - rStart) * Math.pow(u2, 0.90);
    const r1 = rStart + (rEnd - rStart) * Math.pow(u1, 0.90);
    const th2 = thetaStart + sweep * u2;
    const th1 = thetaStart + sweep * u1;
    const tx = r2 * Math.cos(th2) - r1 * Math.cos(th1);
    const ty = r2 * Math.sin(th2) - r1 * Math.sin(th1);
    const tLen = Math.hypot(tx, ty) || 1;
    const nx = -ty / tLen;
    const ny = tx / tLen;

    const hw = maxHalfW * Math.sin(PI * Math.pow(u, 0.65)) * (1 - 0.25 * u) + 0.008;
    leftSide.push(mapPt(px + nx * hw, py + ny * hw));
    rightSide.push(mapPt(px - nx * hw, py - ny * hw));
  }
  const poly = new Polygon([...leftSide, ...rightSide.reverse()], {
    fillColor,
    fillOpacity,
    strokeWidth: 0,
  });
  return makeSmooth(poly);
}

// Realistic tilted grand-design spiral galaxy (lightweight SVG polygons/ellipses/knots).
function buildRealisticGalaxy(center) {
  const [cx, cy] = center;
  const tilt = 0.72;
  const angle = -0.32;
  const R = 1.56;
  const rng = createRng(40421);
  const toWorld = (lx, ly) => {
    const [rx, ry] = rotateVector([lx, ly * tilt], angle);
    return [cx + rx, cy + ry];
  };

  const group = new VGroup();
  const warmDisk = interpolateColor(COLORS.ORANGE, COLORS.BLACK, 0.72);
  const armOuter = interpolateColor(COLORS.BLUE_A, COLORS.BLUE_B, 0.45);
  const armCore = interpolateColor(COLORS.BLUE, COLORS.BLUE_D, 0.35);

  // 1. Soft layered stellar disk halos (high nComponents for silky silhouettes)
  group.add(
    new Ellipse({
      width: 2.04 * R, height: 2.04 * R * tilt, nComponents: 32,
      fillColor: COLORS.BLUE_A, fillOpacity: 0.14, strokeWidth: 0,
    }).rotate(angle).moveTo(center),
    new Ellipse({
      width: 1.52 * R, height: 1.52 * R * tilt, nComponents: 32,
      fillColor: COLORS.BLUE_A, fillOpacity: 0.18, strokeWidth: 0,
    }).rotate(angle).moveTo(center),
    new Ellipse({
      width: 0.96 * R, height: 0.96 * R * tilt, nComponents: 32,
      fillColor: warmDisk, fillOpacity: 0.22, strokeWidth: 0,
    }).rotate(angle).moveTo(center),
  );

  // 2. Two primary grand-design spiral arms (outer glow + core + bright ridge + dust lane)
  const mainSweep = 1.28 * TAU;
  const ridgeGlow = interpolateColor(COLORS.BLUE_A, COLORS.TEAL_A, 0.45);
  for (let k = 0; k < 2; k++) {
    const th0 = k * PI + 0.30;
    group.add(
      makeSpiralArmRibbon({
        center, rStart: 0.16 * R, rEnd: 1.00 * R, thetaStart: th0,
        sweep: mainSweep, maxHalfW: 0.17 * R, tilt, angle, nSegs: 84,
        fillColor: armOuter, fillOpacity: 0.34,
      }),
      makeSpiralArmRibbon({
        center, rStart: 0.15 * R, rEnd: 0.96 * R, thetaStart: th0 + 0.04,
        sweep: mainSweep * 0.96, maxHalfW: 0.088 * R, tilt, angle, nSegs: 84,
        fillColor: armCore, fillOpacity: 0.62,
      }),
      makeSpiralArmRibbon({
        center, rStart: 0.18 * R, rEnd: 0.88 * R, thetaStart: th0 + 0.08,
        sweep: mainSweep * 0.90, maxHalfW: 0.036 * R, tilt, angle, nSegs: 76,
        fillColor: ridgeGlow, fillOpacity: 0.42,
      }),
      // Subtle inner dust lane along the concave trailing edge
      makeSpiralArmRibbon({
        center, rStart: 0.16 * R, rEnd: 0.74 * R, thetaStart: th0 - 0.14,
        sweep: mainSweep * 0.78, maxHalfW: 0.034 * R, tilt, angle, nSegs: 72,
        fillColor: COLORS.GREY_B, fillOpacity: 0.28,
      }),
    );
  }

  // 3. Two secondary inter-arm spiral spurs
  for (let k = 0; k < 2; k++) {
    const th0 = k * PI + PI / 2 + 0.36;
    group.add(makeSpiralArmRibbon({
      center, rStart: 0.22 * R, rEnd: 0.82 * R, thetaStart: th0,
      sweep: 0.84 * TAU, maxHalfW: 0.064 * R, tilt, angle, nSegs: 72,
      fillColor: COLORS.PURPLE_B, fillOpacity: 0.36,
    }));
  }

  // 4. Deterministic OB star clusters and delicate H II knots along the arms
  const h2Pink = interpolateColor(COLORS.PINK, COLORS.RED_A, 0.40);
  for (let i = 0; i < 32; i++) {
    const arm = i % 2;
    const u = 0.14 + 0.82 * rng();
    const r = (0.16 + 0.82 * Math.pow(u, 0.90)) * R + (rng() - 0.5) * 0.18;
    const th = arm * PI + 0.30 + mainSweep * u + (rng() - 0.5) * 0.26;
    const pt = toWorld(r * Math.cos(th), r * Math.sin(th));
    const isH2 = i % 7 === 0 && u > 0.30;
    const col = isH2
      ? h2Pink
      : (u < 0.28
        ? interpolateColor(COLORS.ORANGE, COLORS.BLACK, 0.25)
        : (i % 3 === 0 ? COLORS.TEAL_D : COLORS.BLUE_D));
    group.add(new Dot({
      point: pt,
      radius: isH2 ? 0.034 : 0.019 + 0.022 * rng(),
      fillColor: col,
      fillOpacity: 0.65 + 0.30 * rng(),
    }));
  }

  // 5. Soft warm glowing cream-amber bulge + bright white nucleus (smooth 32-component Ellipses)
  const bulgeLayers = [
    { w: 0.58 * R, color: interpolateColor(COLORS.ORANGE, COLORS.BLACK, 0.66), op: 0.44 },
    { w: 0.40 * R, color: interpolateColor(COLORS.ORANGE, COLORS.BLACK, 0.36), op: 0.68 },
    { w: 0.23 * R, color: COLORS.ORANGE, op: 0.86 },
    { w: 0.10 * R, color: COLORS.BLACK, op: 0.96 },
  ];
  for (const b of bulgeLayers) {
    group.add(new Ellipse({
      width: b.w, height: b.w * tilt, nComponents: 32,
      fillColor: b.color, fillOpacity: b.op, strokeWidth: 0,
    }).rotate(angle).moveTo(center));
  }

  return group;
}

// Continuous 3800-7400 A vertical optical rainbow bar with etched absorption lines.
function buildSpectrumBar({ cx, yBot, yTop, width, lines, zFactor, lamMin, lamMax, nSlices = 44 }) {
  const height = yTop - yBot;
  const yFromLam = (lam) => yBot + ((lam - lamMin) / (lamMax - lamMin)) * height;

  const slices = new VGroup();
  const sliceH = height / nSlices;
  for (let i = 0; i < nSlices; i++) {
    const u = (i + 0.5) / nSlices;
    const y = yBot + (i + 0.5) * sliceH;
    slices.add(new Rectangle({
      width,
      height: sliceH + 0.015,
      fillColor: visibleSpectrumColor(u),
      fillOpacity: 0.95,
      strokeWidth: 0,
    }).moveTo([cx, y]));
  }

  const border = new Rectangle({
    width,
    height,
    fillOpacity: 0,
    strokeColor: COLORS.GREY_A,
    strokeWidth: 2.0,
  }).moveTo([cx, (yBot + yTop) / 2]);

  const absLines = new VGroup();
  const lineYs = [];
  for (const spec of lines) {
    const lam = spec.restNm * zFactor;
    const y = yFromLam(lam);
    lineYs.push(y);
    // COLORS.WHITE is pure black ink (#000000) in the house light theme.
    absLines.add(new Line(
      [cx - width / 2 + 0.01, y],
      [cx + width / 2 - 0.01, y],
      { strokeColor: COLORS.WHITE, strokeWidth: spec.weight },
    ));
  }

  const bar = new VGroup(slices, border, absLines);
  return { bar, slices, border, absLines, lineYs };
}

// Builds the 4 clean iconic line labels (Ca H&K, H-beta, Na D, H-alpha) on one side of a bar.
async function buildIconicLineLabels({ barX, barW, side, lineYs, lines }) {
  const group = new VGroup();
  const isRight = side === "right";
  const edgeX = barX + (isRight ? barW / 2 : -barW / 2);
  const dir = isRight ? 1 : -1;

  // Combine Ca K (idx 0) and Ca H (idx 1) under one clean "Ca H&K" label
  const specs = [
    { y: (lineYs[0] + lineYs[1]) / 2, tex: String.raw`\mathrm{Ca\,H\&K}` },
    { y: lineYs[4], tex: lines[4].tex },
    { y: lineYs[6], tex: lines[6].tex },
    { y: lineYs[7], tex: lines[7].tex },
  ];

  for (const sp of specs) {
    const tick = new Line(
      [edgeX + dir * 0.05, sp.y],
      [edgeX + dir * 0.19, sp.y],
      { strokeColor: COLORS.GREY_B, strokeWidth: 1.6 },
    );
    const raw = await Tex.create(sp.tex, { fontSize: 21, color: COLORS.GREY_A });
    const lbl = flattenTex(raw).nextTo(tick, isRight ? RIGHT : LEFT, { buff: 0.09 });
    group.add(tick, lbl);
  }
  return group;
}

export async function spectroscopy(s) {
  // -------------------------------------------------------------------------
  // Exact physical constants: visible optical 3800 - 7400 A, z = 0.10
  // -------------------------------------------------------------------------
  const LAM_MIN = 3800;
  const LAM_MAX = 7400;
  const Z_TRUE = 0.10;
  const SPEC_W = 1.10;
  const SPEC_Y_BOT = -2.60;
  const SPEC_Y_TOP = 1.90;
  const SPEC_H = SPEC_Y_TOP - SPEC_Y_BOT;
  const yFromLam = (lam) => SPEC_Y_BOT + ((lam - LAM_MIN) / (LAM_MAX - LAM_MIN)) * SPEC_H;

  const SPEC1_X = 2.35;
  const OBS_X = -1.35;
  const LAB_X = 1.55;

  // Real classic optical absorption lines (Angstroms) — all inside [3800, 7400] at z=0 and z=0.10
  const LINES = [
    { restNm: 3934, tex: null, major: true, weight: 2.8 },
    { restNm: 3969, tex: null, major: false, weight: 2.5 },
    { restNm: 4102, tex: null, major: false, weight: 1.9 },
    { restNm: 4340, tex: null, major: false, weight: 2.0 },
    { restNm: 4861, tex: String.raw`\mathrm{H}\beta`, major: true, weight: 3.1 },
    { restNm: 5175, tex: null, major: false, weight: 2.2 },
    { restNm: 5893, tex: String.raw`\mathrm{Na\,D}`, major: true, weight: 3.0 },
    { restNm: 6563, tex: String.raw`\mathrm{H}\alpha`, major: true, weight: 3.5 },
  ];

  // =========================================================================
  // STEP 0: Realistic Spiral Galaxy + Mirror-Symmetric Collecting Arrows + Prism
  // =========================================================================
  const AXIS_Y = -0.35;
  const GAL_CENTER = [-4.45, AXIS_Y];
  const galaxy = buildRealisticGalaxy(GAL_CENTER);

  // Equilateral glass prism vertically centered on exact same AXIS_Y = -0.35
  const PRISM_X = -1.10;
  const PRISM_HALF_H = 0.97;
  const PRISM_HALF_W = 1.12;
  const P_TOP = [PRISM_X, AXIS_Y + PRISM_HALF_H];
  const P_BL = [PRISM_X - PRISM_HALF_W, AXIS_Y - PRISM_HALF_H];
  const P_BR = [PRISM_X + PRISM_HALF_W, AXIS_Y - PRISM_HALF_H];
  const prismBody = new Polygon([P_TOP, P_BL, P_BR], {
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.22,
    strokeColor: COLORS.GREY_A,
    strokeWidth: 2.8,
  });
  const prismSheen = new Polygon([
    lerpPoint(P_TOP, P_BL, 0.08),
    lerpPoint(P_TOP, P_BL, 0.56),
    lerpPoint(P_TOP, P_BR, 0.22),
  ], {
    fillColor: COLORS.BLACK,
    fillOpacity: 0.48,
    strokeWidth: 0,
  });
  const prismEdgeAccent = new Line(
    lerpPoint(P_TOP, P_BR, 0.10),
    lerpPoint(P_TOP, P_BR, 0.86),
    { strokeColor: COLORS.BLUE_B, strokeWidth: 1.5, strokeOpacity: 0.52 },
  );
  const prismGroup = new VGroup(prismBody, prismSheen, prismEdgeAccent);

  // Exact x-coordinate on left slanted face for any y
  const xLeftFace = (y) => lerp(P_BL[0], P_TOP[0], (y - P_BL[1]) / (P_TOP[1] - P_BL[1]));

  // Mirror-symmetric collecting arrows about y = AXIS_Y
  const dyOut = 0.72;
  const dyIn = 0.12;
  const gxRight = -3.32;
  const GAL_UP = [gxRight, AXIS_Y + dyOut];
  const GAL_DN = [gxRight, AXIS_Y - dyOut];
  const ENTRY_TOP = [xLeftFace(AXIS_Y + dyIn), AXIS_Y + dyIn];
  const ENTRY_BOT = [xLeftFace(AXIS_Y - dyIn), AXIS_Y - dyIn];

  const collectCone = new Polygon([GAL_UP, ENTRY_TOP, ENTRY_BOT, GAL_DN], {
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.14,
    strokeWidth: 0,
  });
  const collectArrowTop = new Arrow(GAL_UP, ENTRY_TOP, {
    buff: 0.05, thickness: 2.2, fillColor: COLORS.GREY_B,
  });
  const collectArrowBot = new Arrow(GAL_DN, ENTRY_BOT, {
    buff: 0.05, thickness: 2.2, fillColor: COLORS.GREY_B,
  });
  const collectFlashTop = new Line(GAL_UP, ENTRY_TOP, {
    buff: 0.05, strokeColor: COLORS.BLUE, strokeWidth: 3.4,
  });
  const collectFlashBot = new Line(GAL_DN, ENTRY_BOT, {
    buff: 0.05, strokeColor: COLORS.BLUE, strokeWidth: 3.4,
  });

  await s.play(
    new FadeIn(galaxy, { scale: 0.92 }),
    new DrawBorderThenFill(prismBody),
    new FadeIn(prismSheen),
    new FadeIn(prismEdgeAccent),
    { runTime: 0.95 },
  );
  await s.play(
    new FadeIn(collectCone),
    new GrowArrow(collectArrowTop),
    new GrowArrow(collectArrowBot),
    new ShowPassingFlash(collectFlashTop, { timeWidth: 0.50 }),
    new ShowPassingFlash(collectFlashBot, { timeWidth: 0.50 }),
    { runTime: 0.80 },
  );

  // =========================================================================
  // CLICK 1: Exact Prism Dispersion -> Continuous 3800-7400 A Observed Bar
  // =========================================================================
  await s.next();

  const specLeftX = SPEC1_X - SPEC_W / 2;
  // Exact right-face exit point and exact matching y on left edge of rainbow bar
  const exitPt = (u) => lerpPoint(P_TOP, P_BR, lerp(0.76, 0.28, u));
  const targetPt = (u) => [specLeftX, lerp(SPEC_Y_BOT, SPEC_Y_TOP, u)];

  // Internal refraction cone inside glass prism
  const internalCone = new Polygon([ENTRY_TOP, exitPt(1), exitPt(0), ENTRY_BOT], {
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.28,
    strokeWidth: 0,
  });
  const internalRays = new VGroup(
    new Line(ENTRY_TOP, exitPt(1), { strokeColor: COLORS.GREY_C, strokeWidth: 1.1, strokeOpacity: 0.45 }),
    new Line(ENTRY_BOT, exitPt(0), { strokeColor: COLORS.GREY_C, strokeWidth: 1.1, strokeOpacity: 0.45 }),
  );

  // 16 abutting translucent fan wedges + 9 exact colored boundary/interior rays
  const fanWedges = new VGroup();
  const nWedges = 16;
  for (let i = 0; i < nWedges; i++) {
    const u0 = i / nWedges;
    const u1 = (i + 1) / nWedges;
    fanWedges.add(new Polygon(
      [exitPt(u0), targetPt(u0), targetPt(u1), exitPt(u1)],
      { fillColor: visibleSpectrumColor((u0 + u1) / 2), fillOpacity: 0.20, strokeWidth: 0 },
    ));
  }

  const fanRays = new VGroup();
  const nRays = 9;
  for (let i = 0; i < nRays; i++) {
    const u = i / (nRays - 1);
    fanRays.add(new Line(exitPt(u), targetPt(u), {
      strokeColor: visibleSpectrumColor(u),
      strokeWidth: (i === 0 || i === nRays - 1) ? 2.2 : 1.6,
      strokeOpacity: 0.80,
    }));
  }

  const obsBuilt = buildSpectrumBar({
    cx: SPEC1_X,
    yBot: SPEC_Y_BOT,
    yTop: SPEC_Y_TOP,
    width: SPEC_W,
    lines: LINES,
    zFactor: 1 + Z_TRUE,
    lamMin: LAM_MIN,
    lamMax: LAM_MAX,
  });

  const obsHeader = flattenTex(await TexText.create("Observed", {
    fontSize: 28, color: COLORS.WHITE,
  })).moveTo([SPEC1_X, 2.16]);

  const obsLabelsRight = await buildIconicLineLabels({
    barX: SPEC1_X,
    barW: SPEC_W,
    side: "right",
    lineYs: obsBuilt.lineYs,
    lines: LINES,
  });

  await s.play(
    new FadeIn(internalCone),
    new ShowCreation(internalRays),
    new FadeIn(fanWedges, { shift: [0.16, 0] }),
    new ShowCreation(fanRays, { lagRatio: 0.05 }),
    { runTime: 0.90 },
  );
  await s.play(
    new FadeIn(obsBuilt.slices, { shift: [0.10, 0] }),
    new ShowCreation(obsBuilt.border),
    new FadeIn(obsHeader, { shift: [0, 0.10] }),
    { runTime: 0.75 },
  );
  await s.play(
    new LaggedStart(
      ...obsBuilt.absLines.submobjects.map((l) => new ShowCreation(l)),
      { lagRatio: 0.07 },
    ),
    new FadeIn(obsLabelsRight, { shift: [0.10, 0] }),
    { runTime: 0.75 },
  );

  // =========================================================================
  // CLICK 2: Gentle Shift Left + Laboratory Rest-Frame Spectrum + Connectors
  // =========================================================================
  await s.next();

  const labBuilt = buildSpectrumBar({
    cx: LAB_X,
    yBot: SPEC_Y_BOT,
    yTop: SPEC_Y_TOP,
    width: SPEC_W,
    lines: LINES,
    zFactor: 1.0,
    lamMin: LAM_MIN,
    lamMax: LAM_MAX,
  });

  const labHeader = flattenTex(await TexText.create("Laboratory", {
    fontSize: 28, color: COLORS.WHITE,
  })).moveTo([LAB_X, 2.16]);

  const obsLabelsLeft = await buildIconicLineLabels({
    barX: OBS_X,
    barW: SPEC_W,
    side: "left",
    lineYs: obsBuilt.lineYs,
    lines: LINES,
  });

  const labLabelsRight = await buildIconicLineLabels({
    barX: LAB_X,
    barW: SPEC_W,
    side: "right",
    lineYs: labBuilt.lineYs,
    lines: LINES,
  });

  // Dashed shift connectors bridging Laboratory (right) -> Observed (left)
  const shiftConnectors = new VGroup();
  for (let i = 0; i < LINES.length; i++) {
    const isMajor = LINES[i].major;
    const startPt = [LAB_X - SPEC_W / 2 - 0.05, labBuilt.lineYs[i]];
    const endPt = [OBS_X + SPEC_W / 2 + 0.05, obsBuilt.lineYs[i]];
    shiftConnectors.add(new DashedLine(startPt, endPt, {
      dashLength: isMajor ? 0.13 : 0.12,
      positiveSpaceRatio: isMajor ? 0.56 : 0.46,
      strokeColor: isMajor ? COLORS.GREY_A : COLORS.GREY_C,
      strokeWidth: isMajor ? 1.85 : 1.2,
    }));
  }

  // 1) Cleanly exit galaxy + prism + dispersion optics and old right labels
  await s.play(
    new FadeOut(galaxy),
    new FadeOut(collectCone),
    new FadeOut(collectArrowTop),
    new FadeOut(collectArrowBot),
    new FadeOut(prismGroup),
    new FadeOut(internalCone),
    new FadeOut(internalRays),
    new FadeOut(fanWedges),
    new FadeOut(fanRays),
    new FadeOut(obsLabelsRight),
    { runTime: 0.55 },
  );

  // 2) Gentle shift of Observed bar & header to x = -1.35; reveal Laboratory at x = +1.55
  const dxShift = OBS_X - SPEC1_X;
  await s.play(
    obsBuilt.bar.animate.shift([dxShift, 0]),
    obsHeader.animate.shift([dxShift, 0]),
    new FadeIn(obsLabelsLeft, { shift: [-0.10, 0] }),
    new FadeIn(labBuilt.bar, { shift: [0.16, 0] }),
    new FadeIn(labHeader, { shift: [0, 0.10] }),
    new FadeIn(labLabelsRight, { shift: [0.10, 0] }),
    { runTime: 0.90 },
  );

  // 3) Sweep dashed shift-connector lines across the gap
  await s.play(
    new LaggedStart(
      ...shiftConnectors.submobjects.map((d) => new ShowCreation(d)),
      { lagRatio: 0.07 },
    ),
    { runTime: 0.85 },
  );

  // =========================================================================
  // CLICK 3: Stretch Laboratory Pattern (1.00 -> 1.10) in High-Contrast Charcoal
  // =========================================================================
  await s.next();

  // ValueTrackers drive opacity fade-in (alphaTracker) and stretch+glide (stretchTracker).
  // Because yFromLam is linear, every line rides exactly along its dashed connector!
  const alphaTracker = new ValueTracker(0);
  const stretchTracker = new ValueTracker(0);
  const overlayW = SPEC_W + 0.18;

  const stretchOverlay = alwaysRedraw(() => {
    const a = alphaTracker.getValue();
    const u = stretchTracker.getValue();
    const scale = lerp(1.0, 1.0 + Z_TRUE, u);
    const cx = lerp(LAB_X, OBS_X, u);
    const ys = LINES.map((sp) => yFromLam(sp.restNm * scale));
    const yLo = ys[0] - 0.14;
    const yHi = ys[ys.length - 1] + 0.14;

    const g = new VGroup();
    g.add(new Rectangle({
      width: overlayW,
      height: yHi - yLo,
      fillColor: COLORS.GREY_E,
      fillOpacity: 0.18 * a,
      strokeColor: COLORS.GREY_A,
      strokeWidth: 2.4,
      strokeOpacity: a,
    }).moveTo([cx, (yLo + yHi) / 2]));

    for (let i = 0; i < LINES.length; i++) {
      // Crisp white backstroke behind charcoal bar ensures high contrast over every rainbow hue
      g.add(new Line(
        [cx - SPEC_W / 2 - 0.03, ys[i]],
        [cx + SPEC_W / 2 + 0.03, ys[i]],
        {
          strokeColor: COLORS.BLACK,
          strokeWidth: (LINES[i].major ? 3.6 : 2.4) + 3.5,
          strokeOpacity: 0.85 * a,
        },
      ));
      g.add(new Line(
        [cx - SPEC_W / 2 - 0.03, ys[i]],
        [cx + SPEC_W / 2 + 0.03, ys[i]],
        {
          strokeColor: COLORS.GREY_A,
          strokeWidth: LINES[i].major ? 3.6 : 2.4,
          strokeOpacity: 0.96 * a,
        },
      ));
    }
    return g;
  });

  // 1) Fade translucent charcoal overlay in over the Laboratory pattern
  s.add(stretchOverlay);
  await s.play(
    new ChangeValue(alphaTracker, 1.0, { runTime: 0.45, rateFunc: smooth }),
  );

  // 2) Smoothly stretch upward (1.00 -> 1.10) while gliding onto Observed bar
  await s.play(
    new ChangeValue(stretchTracker, 1.0, { runTime: 2.0, rateFunc: smooth }),
  );

  // 3) Crisp charcoal lock-in flash on Observed bar (no extra text!)
  await s.play(
    new FlashAround(obsBuilt.bar, { color: COLORS.GREY_A, buff: 0.10, strokeWidth: 3.0 }),
    { runTime: 0.65 },
  );

  // =========================================================================
  // CLICK 4: Bold Diagonal Stamp "Very expensive!" Popping In from Lower-Left
  // =========================================================================
  await s.next();

  const stampAngle = (15 * PI) / 180;
  const expensiveStamp = flattenTex(await Tex.create(
    String.raw`\textbf{Very expensive!}`,
    { fontSize: 108, color: COLORS.YELLOW },
  ))
    .setBackstroke(COLORS.BLACK, 10)
    .rotate(stampAngle)
    .moveTo([(OBS_X + LAB_X) / 2, -0.35]);

  await s.play(
    new FadeIn(expensiveStamp, { shift: [1.35, 0.36], scale: 1.22 }),
    { runTime: 0.55 },
  );
}
