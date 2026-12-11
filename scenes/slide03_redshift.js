// Slide 3: Redshift Is a Proxy for Distance
// NeurIPS ML4PS 2026 talk (house light theme).
// All mobjects stay strictly inside x in [-6.5, 6.5], y in [-3.30, 2.30].

import {
  COLORS, ChangeValue, Circle, DecimalNumber, DOWN, Ellipse, FadeIn, FadeOut,
  FlashAround, LaggedStart, Line, MoveToTarget, PI, ParametricCurve, Polygon,
  RIGHT, ShowCreation, TAU, Tex, VGroup, VMobject, ValueTracker, Write,
  alwaysRedraw, clip, interpolateColor, lerp, makeSmooth, smooth,
} from "../motion/index.js";

// ---------------------------------------------------------------------------
// Spectral redshift color ramp: BLUE -> TEAL -> GOLD -> ORANGE -> RED
// Uses theme COLORS exclusively so light/dark re-inking stays exact.
// ---------------------------------------------------------------------------
function waveColor(z) {
  const t = clip(z, 0, 1);
  if (t < 0.22) return interpolateColor(COLORS.BLUE, COLORS.TEAL, t / 0.22);
  if (t < 0.45) return interpolateColor(COLORS.TEAL, COLORS.GOLD, (t - 0.22) / 0.23);
  if (t < 0.68) return interpolateColor(COLORS.GOLD, COLORS.ORANGE, (t - 0.45) / 0.23);
  return interpolateColor(COLORS.ORANGE, COLORS.RED, (t - 0.68) / 0.32);
}

// ---------------------------------------------------------------------------
// High-density smooth tapered spiral arm ribbon (1 quadratic-Bezier SVG path)
// ---------------------------------------------------------------------------
function makeSpiralRibbon({ r, armIndex, angleOffset, color, opacity, steps = 56 }) {
  const spine = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = angleOffset + armIndex * PI + 0.22 + t * 1.38 * PI;
    const rad = r * (0.15 + 0.85 * Math.pow(t, 1.12));
    spine.push([0.90 * rad * Math.cos(theta), rad * Math.sin(theta), t]);
  }
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(steps, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const hw = r * lerp(0.088, 0.012, Math.pow(spine[i][2], 0.85));
    outer.push([spine[i][0] + nx * hw, spine[i][1] + ny * hw]);
    inner.push([spine[i][0] - nx * hw, spine[i][1] - ny * hw]);
  }
  const ribbon = new Polygon([...outer, ...inner.reverse()], {
    fillColor: color,
    fillOpacity: 0.94 * opacity,
    strokeWidth: 0,
  });
  return makeSmooth(ribbon);
}

// ---------------------------------------------------------------------------
// Sculptural 2-arm spiral galaxy (constant physical size while space expands)
// ---------------------------------------------------------------------------
function makeSpiralGalaxy({
  center = [0, 0],
  size = 0.24,
  color = COLORS.ORANGE,
  opacity = 1.0,
  angleOffset = 0.15,
  tapered = true,
  viewScale = 1.0,
} = {}) {
  const r = size * viewScale;
  const g = new VGroup();

  const halo = new Ellipse({
    width: 0.86 * r,
    height: 0.56 * r,
    fillColor: color,
    fillOpacity: 0.24 * opacity,
    strokeWidth: 0,
  }).rotate(angleOffset + 0.12);

  const bulge = new Ellipse({
    width: 0.54 * r,
    height: 0.36 * r,
    fillColor: color,
    fillOpacity: 0.94 * opacity,
    strokeWidth: 0,
  }).rotate(angleOffset + 0.12);

  g.add(halo, bulge);

  for (let arm = 0; arm < 2; arm++) {
    if (tapered) {
      g.add(makeSpiralRibbon({ r, armIndex: arm, angleOffset, color, opacity, steps: 56 }));
    } else {
      g.add(
        new ParametricCurve(
          (t) => {
            const theta = angleOffset + arm * PI + 0.22 + t * 1.38 * PI;
            const rad = r * (0.16 + 0.84 * Math.pow(t, 1.12));
            return [0.90 * rad * Math.cos(theta), rad * Math.sin(theta)];
          },
          {
            tRange: [0, 1, 1 / 32],
            strokeColor: color,
            strokeWidth: 1.75 * viewScale,
            strokeOpacity: 0.82 * opacity,
            fillOpacity: 0,
          },
        ),
      );
    }
  }

  g.shift(center);
  return g;
}

// ---------------------------------------------------------------------------
// Minimalist observer eye icon facing left toward the incoming light wave
// ---------------------------------------------------------------------------
function makeObserverEye({ center = [0, 0], size = 0.35, viewScale = 1.0 } = {}) {
  const s = size * viewScale;
  const sw = 2.6 * viewScale;

  const upperLid = new VMobject({
    strokeColor: COLORS.GREY_A,
    strokeWidth: sw,
    fillOpacity: 0,
  });
  upperLid.setPoints([
    [0.50 * s, 0],
    [0.06 * s, 0.31 * s],
    [-0.44 * s, 0.44 * s],
  ]);

  const lowerLid = new VMobject({
    strokeColor: COLORS.GREY_A,
    strokeWidth: sw,
    fillOpacity: 0,
  });
  lowerLid.setPoints([
    [0.50 * s, 0],
    [0.06 * s, -0.31 * s],
    [-0.44 * s, -0.44 * s],
  ]);

  const cornea = new VMobject({
    strokeColor: COLORS.GREY_A,
    strokeWidth: sw * 0.92,
    fillOpacity: 0,
  });
  cornea.setPoints([
    [-0.36 * s, 0.38 * s],
    [-0.53 * s, 0],
    [-0.36 * s, -0.38 * s],
  ]);

  const pupil = new Ellipse({
    width: 0.16 * s,
    height: 0.40 * s,
    fillColor: COLORS.WHITE,
    fillOpacity: 0.92,
    strokeWidth: 0,
  }).shift([-0.33 * s, 0]);

  const eye = new VGroup(upperLid, lowerLid, cornea, pupil);
  eye.shift(center);
  return eye;
}

// ---------------------------------------------------------------------------
// Sinusoidal light wave (fixed 4.5 cycles, stretches proportionally with a)
// ---------------------------------------------------------------------------
function makeLightWave({
  xStart,
  xEnd,
  yCenter,
  amplitude = 0.17,
  cycles = 4.5,
  color = COLORS.BLUE,
  strokeWidth = 3.9,
}) {
  return new ParametricCurve(
    (u) => [
      lerp(xStart, xEnd, u),
      yCenter + amplitude * Math.sin(cycles * TAU * u),
    ],
    {
      tRange: [0, 1, 1 / 72],
      strokeColor: color,
      strokeWidth,
      fillOpacity: 0,
    },
  );
}

// ---------------------------------------------------------------------------
// Clean double-headed distance arrow (pure visual, zero text)
// ---------------------------------------------------------------------------
function makeDistanceIndicator({ xLeft, xRight, y, opacity, viewScale }) {
  const headLen = 0.14 * viewScale;
  const headHalfW = 0.056 * viewScale;
  const op = clip(opacity, 0, 1);

  const shaft = new Line([xLeft + headLen * 0.7, y], [xRight - headLen * 0.7, y], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 2.1 * viewScale,
    strokeOpacity: op,
  });

  const leftTip = new Polygon(
    [
      [xLeft, y],
      [xLeft + headLen, y + headHalfW],
      [xLeft + headLen, y - headHalfW],
    ],
    {
      fillColor: COLORS.GREY_B,
      fillOpacity: op,
      strokeWidth: 0,
    },
  );

  const rightTip = new Polygon(
    [
      [xRight, y],
      [xRight - headLen, y + headHalfW],
      [xRight - headLen, y - headHalfW],
    ],
    {
      fillColor: COLORS.GREY_B,
      fillOpacity: op,
      strokeWidth: 0,
    },
  );

  return new VGroup(shaft, leftTip, rightTip);
}

// ---------------------------------------------------------------------------
// Slide 3 Scene: Redshift Is a Proxy for Distance
// 3 crisp states = 2 await s.next() clicks.
// ---------------------------------------------------------------------------
export async function cosmologicalRedshift(s) {
  const R0 = 1.25;
  const R_EXPANDED = 2.45;
  const BG_GALAXY_FRACS = [
    { fx: -0.30, fy: 0.62, angle: 0.20 },
    { fx: 0.30, fy: 0.62, angle: 0.95 },
    { fx: -0.30, fy: -0.62, angle: -0.45 },
    { fx: 0.30, fy: -0.62, angle: 0.55 },
  ];

  const radiusOf = (a, viewScale) => (R0 + (R_EXPANDED - R0) * (a - 1.0)) * viewScale;

  // Build all geometric elements of the expanding universe (zero interior text)
  const buildUniverseParts = (a, cx, cy, viewScale) => {
    const R = radiusOf(a, viewScale);
    const z = clip(a - 1.0, 0, 1);

    const spaceCircle = new Circle({
      radius: R,
      arcCenter: [cx, cy],
      strokeColor: COLORS.GREY_A,
      strokeWidth: 3.0 * viewScale,
      fillColor: COLORS.GREY_E,
      fillOpacity: 0.22,
    });

    const bgGalaxies = new VGroup(
      ...BG_GALAXY_FRACS.map(({ fx, fy, angle }) =>
        makeSpiralGalaxy({
          center: [cx + fx * R, cy + fy * R],
          size: 0.15,
          color: COLORS.GREY_C,
          opacity: 0.52,
          angleOffset: angle,
          tapered: false,
          viewScale,
        }),
      ),
    );

    const gx = cx - 0.73 * R;
    const ox = cx + 0.75 * R;

    const mainGalaxy = makeSpiralGalaxy({
      center: [gx, cy],
      size: 0.24,
      color: COLORS.ORANGE,
      opacity: 1.0,
      angleOffset: 0.15,
      tapered: true,
      viewScale,
    });

    const observerEye = makeObserverEye({
      center: [ox, cy],
      size: 0.36,
      viewScale,
    });

    // Wavelength stretches proportionally with a (exact 2x from a = 1 -> 2)
    const halfSpan = 0.60 * a * viewScale;
    const lightWave = makeLightWave({
      xStart: cx - halfSpan,
      xEnd: cx + halfSpan,
      yCenter: cy,
      amplitude: 0.17 * viewScale,
      cycles: 4.5,
      color: waveColor(z),
      strokeWidth: 3.9 * viewScale,
    });

    // Pure double-headed arrow growing smoothly longer as space expands
    const distOpacity = 0.82 * clip((a - 1.06) / 0.28, 0, 1);
    const distIndicator = makeDistanceIndicator({
      xLeft: gx + 0.30 * viewScale,
      xRight: ox - 0.24 * viewScale,
      y: cy - 0.58 * viewScale,
      opacity: distOpacity,
      viewScale,
    });

    return {
      spaceCircle,
      bgGalaxies,
      mainGalaxy,
      observerEye,
      lightWave,
      distIndicator,
    };
  };

  const buildUniverseGroup = (a, cx, cy, viewScale) => {
    const p = buildUniverseParts(a, cx, cy, viewScale);
    return new VGroup(
      p.spaceCircle,
      p.bgGalaxies,
      p.mainGalaxy,
      p.observerEye,
      p.lightWave,
      p.distIndicator,
    );
  };

  // =========================================================================
  // STEP 0: Circle + galaxies + eye -> blue light wave propagates across
  // =========================================================================
  const initCx = 0.0;
  const initCy = -0.45;
  const initParts = buildUniverseParts(1.0, initCx, initCy, 1.0);

  // Minimal bottom readout: Redshift = 0.00
  const zPrefix = await Tex.create(String.raw`\text{Redshift} =`, {
    fontSize: 30,
    color: COLORS.GREY_A,
  });
  const zNum = new DecimalNumber(0.0, {
    numDecimalPlaces: 2,
    fontSize: 30,
    color: COLORS.BLUE,
  });
  zNum.nextTo(zPrefix, RIGHT, { buff: 0.12, alignedEdge: DOWN });

  const readoutGroup = new VGroup(zPrefix, zNum);
  const readoutRefWidth = readoutGroup.getWidth();
  readoutGroup.moveTo([initCx, initCy - R0 - 0.36]);

  // Continuous cinematic entrance: space & galaxies -> observer -> blue wave
  await s.play(
    new ShowCreation(initParts.spaceCircle, { timeSpan: [0.0, 0.85] }),
    new LaggedStart(
      ...initParts.bgGalaxies.submobjects.map((g) => new FadeIn(g, { scale: 0.72 })),
      { lagRatio: 0.10, timeSpan: [0.10, 0.90] },
    ),
    new FadeIn(initParts.mainGalaxy, { scale: 0.75, timeSpan: [0.25, 0.85] }),
    new FadeIn(initParts.observerEye, { shift: [-0.12, 0], timeSpan: [0.30, 0.85] }),
  );

  await s.play(
    new ShowCreation(initParts.lightWave, { timeSpan: [0.0, 0.95] }),
    new FadeIn(readoutGroup, { shift: [0, 0.10], timeSpan: [0.0, 0.85] }),
  );

  // =========================================================================
  // CLICK 1: Continuous ValueTracker expansion (a: 1.0 -> 2.0, 3.6 s)
  // =========================================================================
  await s.next();

  const aTracker = new ValueTracker(1.0);
  const cyTracker = new ValueTracker(initCy);

  // Swap static initial parts for pixel-identical live alwaysRedraw universe
  const universe = alwaysRedraw(() =>
    buildUniverseGroup(aTracker.getValue(), initCx, cyTracker.getValue(), 1.0),
  );

  s.remove(
    initParts.spaceCircle,
    initParts.bgGalaxies,
    initParts.mainGalaxy,
    initParts.observerEye,
    initParts.lightWave,
  );
  s.add(universe);
  s.bringToFront(readoutGroup);

  // Drive live Redshift = 0.00 -> 1.00 cleanly without horizontal jitter
  let lastCents = 0;
  readoutGroup.addUpdater(() => {
    const a = aTracker.getValue();
    const cy = cyTracker.getValue();
    const z = clip(a - 1.0, 0, 1);
    const cents = Math.round(z * 100);
    if (cents !== lastCents) {
      lastCents = cents;
      zNum.setValue(cents / 100);
    }
    zNum.setColor(waveColor(z));
    zNum.nextTo(zPrefix, RIGHT, { buff: 0.12, alignedEdge: DOWN });

    const targetY = cy - radiusOf(a, 1.0) - 0.34;
    const dx = (initCx - readoutRefWidth / 2) - zPrefix.getLeft()[0];
    const dy = targetY - zNum.getCenter()[1];
    readoutGroup.shift([dx, dy]);
  });

  // Single fluid 3.6 s expansion driving space, galaxies, wave, arrow, and z
  await s.play(
    new ChangeValue(aTracker, 2.0, { timeSpan: [0.0, 3.6], rateFunc: smooth }),
    new ChangeValue(cyTracker, -0.30, { timeSpan: [0.0, 3.6], rateFunc: smooth }),
  );

  // =========================================================================
  // CLICK 2: Freeze expanded universe -> smooth monotonic glide left + formula
  //          + full-width bottom takeaway line
  // =========================================================================
  await s.next();

  // Replace live alwaysRedraw mobject with an identical frozen static snapshot
  // so MoveToTarget glides monotonically with zero updater interference or overshoot.
  readoutGroup.clearUpdaters();
  const frozenUniverse = buildUniverseGroup(2.0, initCx, -0.30, 1.0);
  s.remove(universe);
  s.add(frozenUniverse);
  s.bringToFront(readoutGroup);

  // Target: left side centered at [-2.75, +0.05] with R = 2.05 (clear above y = -2.10)
  frozenUniverse.generateTarget();
  frozenUniverse.target
    .scale(2.05 / R_EXPANDED, { aboutPoint: frozenUniverse.getCenter() })
    .moveTo([-2.75, 0.05]);

  // Right side: large color-coded redshift definition vertically centered beside circle
  const eq = await Tex.create(
    String.raw`\class{zvar}{z} = \frac{\class{lobs}{\lambda_{\mathrm{obs}}} - \class{lemit}{\lambda_{\mathrm{emit}}}}{\class{lemit}{\lambda_{\mathrm{emit}}}}`,
    {
      fontSize: 58,
      color: COLORS.WHITE,
      t2c: {
        zvar: COLORS.YELLOW,
        lobs: COLORS.RED,
        lemit: COLORS.BLUE,
      },
    },
  );
  eq.setMaxWidth(5.2);
  eq.moveTo([2.80, 0.05]);

  // Bottom full-width single horizontal takeaway line centered at [0, -3.00]
  const bottomLine = await Tex.create(
    String.raw`\class{lead}{\textbf{Farther galaxy}}\;\class{arr}{\rightarrow}\;\class{stretch}{\textbf{more stretched light}}\;\class{arr}{\rightarrow}\;\class{emph}{\textbf{larger }}\class{zvar}{\textbf{redshift}}`,
    {
      fontSize: 34,
      color: COLORS.GREY_A,
      t2c: {
        lead: COLORS.GREY_A,
        arr: COLORS.GREY_C,
        stretch: COLORS.RED,
        emph: COLORS.GREY_A,
        zvar: COLORS.YELLOW,
      },
    },
  );
  bottomLine.setMaxWidth(12.2);
  bottomLine.moveTo([0.0, -3.00]);

  await s.play(
    new MoveToTarget(frozenUniverse, { timeSpan: [0.0, 1.25], rateFunc: smooth }),
    new FadeOut(readoutGroup, { shift: [0, -0.15], timeSpan: [0.0, 0.55] }),
    new Write(eq, { timeSpan: [0.35, 1.65] }),
  );

  await s.play(
    new FadeIn(bottomLine, { shift: [0, 0.14], timeSpan: [0.0, 0.75] }),
    new FlashAround(eq.get("zvar"), {
      color: COLORS.YELLOW,
      strokeWidth: 3.0,
      buff: 0.10,
      timeSpan: [0.15, 0.95],
    }),
  );
}
