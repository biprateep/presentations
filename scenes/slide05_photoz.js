// Slide 5: Redshifts from Images: Photometric Redshift*
// NeurIPS ML4PS 2026 talk (house light theme — pure white background, no dark tiles).
// Step 0: Vivid high-res multicolor RGB spiral galaxy directly on pure white.
// Click 1: Splits horizontally into SDSS u, g, r, i, z band galaxies + apertures.
// Click 2: Live SDSS u, g, r, i, z filter panel + galaxy SED sweeping z: 0.00 -> 1.00,
//          driving real-time brightness of all 5 band galaxies & RGB reddening in lockstep.
// All mobjects stay strictly inside x in [-6.5, 6.5], y in [-3.05, 2.25] (clear of HTML footnote).

import {
  COLORS, ChangeValue, Circle, DecimalNumber, DOWN, Dot, Ellipse, FadeIn,
  LaggedStart, Line, MoveToTarget, PI, ParametricCurve, Polygon, RIGHT,
  ShowCreation, Tex, TexText, VGroup, ValueTracker, alwaysRedraw, clip,
  interpolateColor, lerp, makeSmooth, smooth,
} from "../motion/index.js";

// ---------------------------------------------------------------------------
// Realistic SDSS u, g, r, i, z filter transmission & galaxy SED model
// ---------------------------------------------------------------------------
function filterTransmission(band, lam) {
  const u = (lam - band.mid) / band.halfW;
  return band.peak * Math.exp(-Math.pow(u, 6));
}

function sedRest(lam0) {
  const balmer = 1 / (1 + Math.exp(-(lam0 - 4000) / 70));
  const cont = 0.13 + 0.72 * balmer * Math.exp(-Math.max(0, lam0 - 5000) / 14000);
  const uv = 1 / (1 + Math.exp(-(lam0 - 2300) / 220));
  const oii = 0.16 * Math.exp(-0.5 * ((lam0 - 3727) / 28) ** 2);
  const hbeta = 0.12 * Math.exp(-0.5 * ((lam0 - 4861) / 30) ** 2);
  const oiii = 0.20 * Math.exp(-0.5 * ((lam0 - 5007) / 30) ** 2);
  const halpha = 0.23 * Math.exp(-0.5 * ((lam0 - 6563) / 36) ** 2);
  const caHK = -0.10 * Math.exp(-0.5 * ((lam0 - 3950) / 34) ** 2);
  const mgb = -0.06 * Math.exp(-0.5 * ((lam0 - 5175) / 35) ** 2);
  const fine = 0.014 * Math.sin(lam0 * 0.044) + 0.010 * Math.cos(lam0 * 0.093);
  return clip((cont + oii + hbeta + oiii + halpha + caHK + mgb + fine) * uv, 0.05, 1.05);
}

function sedObserved(lam, z) {
  return sedRest(lam / (1 + z));
}

function integratedBandFlux(band, z) {
  const lo = band.mid - 1.45 * band.halfW;
  const hi = band.mid + 1.45 * band.halfW;
  const n = 20;
  let num = 0;
  let den = 0;
  for (let k = 0; k <= n; k++) {
    const lam = lerp(lo, hi, k / n);
    const t = filterTransmission(band, lam);
    num += sedObserved(lam, z) * t;
    den += t;
  }
  const raw = den > 0 ? num / den : 0;
  return clip((raw - 0.10) / 0.72, 0.06, 1.0);
}

// ---------------------------------------------------------------------------
// High-density smooth tilted tapered spiral arm ribbon (quadratic Bezier path)
// ---------------------------------------------------------------------------
function makeTiltedSpiralArm({
  r, armIndex, tilt = 0.62, rot = -0.34, phase = 0.25, sweep = 1.42 * PI,
  rStart = 0.15, rEnd = 1.0, color, opacity = 0.88, widthScale = 1.0, steps = 40,
}) {
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const project = (x, y) => {
    const yt = y * tilt;
    return [x * cosR - yt * sinR, x * sinR + yt * cosR];
  };

  const spine = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = armIndex * PI + phase + t * sweep;
    const rad = r * (rStart + (rEnd - rStart) * Math.pow(t, 1.08));
    const [px, py] = project(rad * Math.cos(theta), rad * Math.sin(theta));
    spine.push([px, py, t]);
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
    const hw = r * widthScale * lerp(0.118, 0.015, Math.pow(spine[i][2], 0.85));
    outer.push([spine[i][0] + nx * hw, spine[i][1] + ny * hw]);
    inner.push([spine[i][0] - nx * hw, spine[i][1] - ny * hw]);
  }

  const ribbon = new Polygon([...outer, ...inner.reverse()], {
    fillColor: color,
    fillOpacity: clip(opacity, 0, 1),
    strokeWidth: 0,
  });
  return makeSmooth(ribbon);
}

// Star-forming H II knot offsets in tilted galaxy coordinates (normalized to r)
const KNOT_COORDS = [
  [-0.56, 0.15], [0.52, -0.17], [-0.24, -0.32], [0.30, 0.30], [-0.70, -0.06],
];

// ---------------------------------------------------------------------------
// Vivid multicolor RGB or SDSS band galaxy drawn directly on pure white
// ---------------------------------------------------------------------------
function makeGalaxyOnWhite({
  center = [0, 0],
  r = 0.45,
  mode = "rgb",
  brightness = 1.0,
  zRedden = 0.0,
  color = COLORS.BLUE,
  armSteps = 44,
}) {
  const rot = -0.34;
  const tilt = 0.62;
  const g = new VGroup();
  const updaters = [];

  const track = (mob, fn) => {
    g.add(mob);
    updaters.push((val) => fn(mob, val));
    return mob;
  };

  if (mode === "rgb") {
    const rgbPalette = (zt) => {
      const t = clip(zt, 0, 1);
      return {
        outerArm: t < 0.5
          ? interpolateColor(interpolateColor(COLORS.BLUE_D, COLORS.PURPLE, 0.30), COLORS.ORANGE, t * 1.45)
          : interpolateColor(COLORS.ORANGE, COLORS.RED, (t - 0.5) * 1.55),
        midArm: t < 0.5
          ? interpolateColor(COLORS.TEAL, COLORS.ORANGE, t * 1.65)
          : interpolateColor(COLORS.ORANGE, COLORS.RED_D, (t - 0.5) * 1.45),
        halo: t < 0.5
          ? interpolateColor(COLORS.BLUE_B, COLORS.ORANGE, t * 1.4)
          : interpolateColor(COLORS.ORANGE, COLORS.RED_A, (t - 0.5) * 1.4),
        bulgeOuter: interpolateColor(COLORS.ORANGE, COLORS.RED, 0.35 + 0.55 * t),
        bulgeInner: interpolateColor(COLORS.GOLD, COLORS.ORANGE, 0.55 + 0.40 * t),
        knotA: interpolateColor(COLORS.PURPLE, COLORS.RED, t * 0.82),
        knotB: interpolateColor(COLORS.GREEN, COLORS.ORANGE, t * 0.82),
      };
    };

    const p0 = rgbPalette(zRedden);
    track(
      new Ellipse({
        width: 2.04 * r, height: 2.04 * r * tilt,
        fillColor: p0.halo, fillOpacity: 0.16, strokeWidth: 0,
      }).rotate(rot),
      (m, z) => m.setFill(rgbPalette(z).halo, 0.16),
    );
    for (let arm = 0; arm < 2; arm++) {
      track(
        makeTiltedSpiralArm({
          r, armIndex: arm, tilt, rot, phase: 0.22, sweep: 1.45 * PI,
          color: p0.outerArm, opacity: 0.88, widthScale: 1.12, steps: armSteps,
        }),
        (m, z) => m.setFill(rgbPalette(z).outerArm, 0.88),
      );
    }
    const midSteps = Math.max(32, Math.floor(armSteps * 0.75));
    for (let arm = 0; arm < 2; arm++) {
      track(
        makeTiltedSpiralArm({
          r, armIndex: arm, tilt, rot, phase: 0.44, sweep: 1.08 * PI,
          rStart: 0.16, rEnd: 0.78, color: p0.midArm, opacity: 0.62, widthScale: 0.78, steps: midSteps,
        }),
        (m, z) => m.setFill(rgbPalette(z).midArm, 0.62),
      );
    }
    g.add(
      new Ellipse({
        width: 1.02 * r, height: 1.02 * r * tilt,
        fillColor: COLORS.ORANGE, fillOpacity: 0.42, strokeWidth: 0,
      }).rotate(rot),
    );
    track(
      new Ellipse({
        width: 0.56 * r, height: 0.56 * r * 0.78,
        fillColor: p0.bulgeOuter, fillOpacity: 0.90, strokeWidth: 0,
      }).rotate(rot),
      (m, z) => m.setFill(rgbPalette(z).bulgeOuter, 0.90),
    );
    track(
      new Ellipse({
        width: 0.28 * r, height: 0.28 * r * 0.84,
        fillColor: p0.bulgeInner, fillOpacity: 0.95, strokeWidth: 0,
      }).rotate(rot),
      (m, z) => m.setFill(rgbPalette(z).bulgeInner, 0.95),
    );
    for (let k = 0; k < 4; k++) {
      const isA = k % 2 === 0;
      track(
        new Dot({
          point: [KNOT_COORDS[k][0] * r, KNOT_COORDS[k][1] * r],
          radius: 0.056 * r,
          fillColor: isA ? p0.knotA : p0.knotB,
          fillOpacity: 0.84,
        }),
        (m, z) => m.setFill(isA ? rgbPalette(z).knotA : rgbPalette(z).knotB, 0.84),
      );
    }
  } else if (mode === "u") {
    const b0 = clip(brightness, 0.06, 1.0);
    for (let arm = 0; arm < 2; arm++) {
      track(
        makeTiltedSpiralArm({
          r, armIndex: arm, tilt, rot, color, opacity: 0.08 + 0.56 * b0, widthScale: 0.80, steps: armSteps,
        }),
        (m, b) => m.setFill(color, 0.08 + 0.56 * b),
      );
    }
    track(
      new Ellipse({
        width: 0.40 * r, height: 0.40 * r * 0.78,
        fillColor: color, fillOpacity: 0.06 + 0.44 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(color, 0.06 + 0.44 * b),
    );
    for (let k = 0; k < 5; k++) {
      track(
        new Dot({
          point: [KNOT_COORDS[k][0] * r, KNOT_COORDS[k][1] * r],
          radius: 0.080 * r,
          fillColor: color,
          fillOpacity: 0.12 + 0.84 * b0,
        }),
        (m, b) => m.setFill(color, 0.12 + 0.84 * b),
      );
    }
  } else if (mode === "g") {
    const b0 = clip(brightness, 0.06, 1.0);
    track(
      new Ellipse({
        width: 1.88 * r, height: 1.88 * r * tilt,
        fillColor: color, fillOpacity: 0.04 + 0.18 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(color, 0.04 + 0.18 * b),
    );
    for (let arm = 0; arm < 2; arm++) {
      track(
        makeTiltedSpiralArm({
          r, armIndex: arm, tilt, rot, color, opacity: 0.10 + 0.82 * b0, widthScale: 1.05, steps: armSteps,
        }),
        (m, b) => m.setFill(color, 0.10 + 0.82 * b),
      );
    }
    track(
      new Ellipse({
        width: 0.54 * r, height: 0.54 * r * 0.78,
        fillColor: color, fillOpacity: 0.12 + 0.82 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(color, 0.12 + 0.82 * b),
    );
    for (let k = 0; k < 2; k++) {
      track(
        new Dot({
          point: [KNOT_COORDS[k][0] * r, KNOT_COORDS[k][1] * r],
          radius: 0.055 * r, fillColor: color, fillOpacity: 0.10 + 0.75 * b0,
        }),
        (m, b) => m.setFill(color, 0.10 + 0.75 * b),
      );
    }
  } else if (mode === "r") {
    const b0 = clip(brightness, 0.06, 1.0);
    track(
      new Ellipse({
        width: 1.92 * r, height: 1.92 * r * tilt,
        fillColor: color, fillOpacity: 0.05 + 0.24 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(color, 0.05 + 0.24 * b),
    );
    for (let arm = 0; arm < 2; arm++) {
      track(
        makeTiltedSpiralArm({
          r, armIndex: arm, tilt, rot, color, opacity: 0.10 + 0.72 * b0, widthScale: 1.02, steps: armSteps,
        }),
        (m, b) => m.setFill(color, 0.10 + 0.72 * b),
      );
    }
    track(
      new Ellipse({
        width: 0.74 * r, height: 0.74 * r * 0.78,
        fillColor: color, fillOpacity: 0.14 + 0.78 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(color, 0.14 + 0.78 * b),
    );
    track(
      new Ellipse({
        width: 0.34 * r, height: 0.34 * r * 0.84,
        fillColor: COLORS.RED_E, fillOpacity: 0.12 + 0.82 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(COLORS.RED_E, 0.12 + 0.82 * b),
    );
  } else if (mode === "i") {
    const b0 = clip(brightness, 0.06, 1.0);
    track(
      new Ellipse({
        width: 1.88 * r, height: 1.88 * r * tilt,
        fillColor: color, fillOpacity: 0.06 + 0.28 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(color, 0.06 + 0.28 * b),
    );
    for (let arm = 0; arm < 2; arm++) {
      track(
        makeTiltedSpiralArm({
          r, armIndex: arm, tilt, rot, color, opacity: 0.08 + 0.48 * b0, widthScale: 0.96, steps: armSteps,
        }),
        (m, b) => m.setFill(color, 0.08 + 0.48 * b),
      );
    }
    track(
      new Ellipse({
        width: 0.86 * r, height: 0.86 * r * 0.78,
        fillColor: color, fillOpacity: 0.14 + 0.78 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(color, 0.14 + 0.78 * b),
    );
    track(
      new Ellipse({
        width: 0.38 * r, height: 0.38 * r * 0.84,
        fillColor: color, fillOpacity: 0.16 + 0.82 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(color, 0.16 + 0.82 * b),
    );
  } else {
    const b0 = clip(brightness, 0.06, 1.0);
    track(
      new Ellipse({
        width: 1.72 * r, height: 1.72 * r * 0.70,
        fillColor: COLORS.GREY_C, fillOpacity: 0.06 + 0.26 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(COLORS.GREY_C, 0.06 + 0.26 * b),
    );
    track(
      new Ellipse({
        width: 1.00 * r, height: 1.00 * r * 0.78,
        fillColor: COLORS.GREY_B, fillOpacity: 0.12 + 0.62 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(COLORS.GREY_B, 0.12 + 0.62 * b),
    );
    track(
      new Ellipse({
        width: 0.48 * r, height: 0.48 * r * 0.84,
        fillColor: COLORS.GREY_A, fillOpacity: 0.14 + 0.82 * b0, strokeWidth: 0,
      }).rotate(rot),
      (m, b) => m.setFill(COLORS.GREY_A, 0.14 + 0.82 * b),
    );
  }

  g.shift(center);
  g.applyIntensity = (val) => {
    const v = clip(val, 0.0, 1.0);
    for (const fn of updaters) fn(v);
  };
  return g;
}

// ---------------------------------------------------------------------------
// Slide 5 Scene: Redshifts from Images: Photometric Redshift*
// 3 crisp states = 2 await s.next() clicks.
// ---------------------------------------------------------------------------
export async function whatIsPhotoZ(s) {
  // Exact SDSS u, g, r, i, z bands with Slide 1 astronomical colors
  const bands = [
    { name: "u", color: COLORS.PURPLE, mid: 3551, halfW: 290, peak: 0.56 },
    { name: "g", color: COLORS.GREEN, mid: 4686, halfW: 640, peak: 0.86 },
    { name: "r", color: COLORS.RED, mid: 6166, halfW: 580, peak: 0.94 },
    { name: "i", color: COLORS.RED_E, mid: 7480, halfW: 640, peak: 0.92 },
    { name: "z", color: COLORS.GREY_A, mid: 8932, halfW: 680, peak: 0.72 },
  ];

  // =========================================================================
  // STEP 0: Large vivid multicolor RGB spiral galaxy directly on pure white
  // =========================================================================
  const heroCenter = [0.0, -0.25];
  const heroR = 1.48;
  const rgbGalaxy = makeGalaxyOnWhite({
    center: heroCenter,
    r: heroR,
    mode: "rgb",
    zRedden: 0.0,
    armSteps: 64,
  });

  await s.play(
    new FadeIn(rgbGalaxy, { scale: 0.86 }),
    { runTime: 0.90 },
  );

  // =========================================================================
  // CLICK 1: 5 SDSS band galaxies emerge from behind centered RGB & fan up
  //          and outward into the top row + photometric apertures & labels
  // =========================================================================
  await s.next();

  const rowY = 1.12;
  const rgbTargetCenter = [-5.12, rowY];
  const bandXs = [-2.80, -1.00, 0.80, 2.60, 4.40];
  const smallRgbR = 0.52;
  const smallGalR = 0.48;
  const hiddenBandR = 1.05;
  const headerY = rowY + 0.78;

  // Clean subtle horizontal split arrow between RGB and u, g, r, i, z row
  const splitShaft = new Line([-4.22, rowY], [-3.72, rowY], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 2.2,
  });
  const splitHead = new Polygon(
    [[-3.62, rowY], [-3.80, rowY + 0.08], [-3.80, rowY - 0.08]],
    { fillColor: COLORS.GREY_B, fillOpacity: 1, strokeWidth: 0 },
  );
  const splitArrow = new VGroup(splitShaft, splitHead);

  // Start all 5 band galaxies stacked directly behind the centered RGB galaxy
  const bandGalaxies = new VGroup();
  const bandApertures = new VGroup();
  const bandLabels = new VGroup();

  for (let i = 0; i < bands.length; i++) {
    const band = bands[i];
    const cx = bandXs[i];
    const flux0 = integratedBandFlux(band, 0.0);

    const gal = makeGalaxyOnWhite({
      center: heroCenter,
      r: hiddenBandR,
      mode: band.name,
      brightness: flux0,
      color: band.color,
      armSteps: 36,
    });
    gal.generateTarget();
    gal.target
      .scale(smallGalR / hiddenBandR, { aboutPoint: heroCenter })
      .moveTo([cx, rowY]);
    bandGalaxies.add(gal);

    bandApertures.add(
      new Circle({
        radius: 0.54,
        arcCenter: [cx, rowY],
        strokeColor: band.color,
        strokeWidth: 1.8,
        strokeOpacity: 0.68,
        fillOpacity: 0,
      }),
    );

    bandLabels.add(
      (
        await Tex.create(band.name, {
          fontSize: 30,
          color: band.color,
        })
      ).moveTo([cx, headerY]),
    );
  }

  // Target for RGB galaxy gliding up-left into row position
  rgbGalaxy.generateTarget();
  rgbGalaxy.target
    .scale(smallRgbR / heroR, { aboutPoint: heroCenter })
    .moveTo(rgbTargetCenter);

  // Place stacked band galaxies strictly BEHIND the centered RGB galaxy
  s.add(bandGalaxies);
  s.bringToFront(rgbGalaxy);

  // Simultaneously fan all 5 bands out from behind RGB & glide everything upward
  await s.play(
    new MoveToTarget(rgbGalaxy, { timeSpan: [0.0, 1.25], rateFunc: smooth }),
    ...bandGalaxies.submobjects.map((g, idx) =>
      new MoveToTarget(g, {
        timeSpan: [0.04 * idx, 1.15 + 0.04 * idx],
        rateFunc: smooth,
      }),
    ),
    new FadeIn(splitArrow, { shift: [0.14, 0], timeSpan: [0.65, 1.25] }),
    new LaggedStart(
      ...bandLabels.submobjects.map((l) => new FadeIn(l, { shift: [0, 0.08] })),
      { lagRatio: 0.08, timeSpan: [0.80, 1.35] },
    ),
  );

  // Crisp photometric aperture circles around each white-background band galaxy
  await s.play(
    new LaggedStart(
      ...bandApertures.submobjects.map((c) => new ShowCreation(c)),
      { lagRatio: 0.08 },
    ),
    { runTime: 0.72 },
  );

  // =========================================================================
  // CLICK 2: SDSS u, g, r, i, z filter panel + live z: 0.00 -> 1.00 sweep
  //          (kept strictly at y >= -2.96, well clear of bottom HTML footnote)
  // =========================================================================
  await s.next();

  const lamMin = 2900;
  const lamMax = 10400;
  const xLeft = -5.45;
  const xRight = 5.55;
  const yBase = -2.30;
  const yHeight = 1.94;

  const lamToX = (lam) => lerp(xLeft, xRight, (lam - lamMin) / (lamMax - lamMin));
  const fluxToY = (f) => yBase + f * yHeight;

  const xAxis = new Line([xLeft, yBase], [xRight, yBase], {
    strokeColor: COLORS.GREY_B,
    strokeWidth: 2.0,
  });
  const yAxis = new Line([xLeft, yBase], [xLeft, yBase + yHeight + 0.06], {
    strokeColor: COLORS.GREY_C,
    strokeWidth: 1.6,
  });

  const ticks = new VGroup();
  const tickLabels = new VGroup();
  for (const lam of [3000, 5000, 7000, 9000]) {
    const tx = lamToX(lam);
    ticks.add(new Line([tx, yBase], [tx, yBase - 0.08], { strokeColor: COLORS.GREY_B, strokeWidth: 1.5 }));
    tickLabels.add(
      (await Tex.create(String(lam), { fontSize: 18, color: COLORS.GREY_C })).moveTo([tx, yBase - 0.22]),
    );
  }

  const waveLabel = (
    await Tex.create(String.raw`\text{Wavelength }(\text{\AA})`, {
      fontSize: 21,
      color: COLORS.GREY_A,
    })
  ).moveTo([(xLeft + xRight) / 2, yBase - 0.52]);

  const fluxLabel = (
    await TexText.create("Flux", { fontSize: 21, color: COLORS.GREY_A })
  ).rotate(PI / 2).moveTo([xLeft - 0.40, yBase + yHeight * 0.50]);

  // Smooth translucent SDSS u, g, r, i, z filter curves (static — outside alwaysRedraw)
  const filterFills = new VGroup();
  const filterStrokes = new VGroup();
  const filterTags = new VGroup();
  for (const band of bands) {
    const lo = Math.max(lamMin, band.mid - 1.65 * band.halfW);
    const hi = Math.min(lamMax, band.mid + 1.65 * band.halfW);
    const pts = [[lamToX(lo), yBase]];
    const nPts = 32;
    for (let k = 0; k <= nPts; k++) {
      const lam = lerp(lo, hi, k / nPts);
      pts.push([lamToX(lam), fluxToY(filterTransmission(band, lam) * 0.90)]);
    }
    pts.push([lamToX(hi), yBase]);
    filterFills.add(
      new Polygon(pts, {
        fillColor: band.color,
        fillOpacity: 0.19,
        strokeWidth: 0,
      }),
    );
    filterStrokes.add(
      new ParametricCurve(
        (t) => {
          const lam = lerp(lo, hi, t);
          return [lamToX(lam), fluxToY(filterTransmission(band, lam) * 0.90)];
        },
        {
          tRange: [0, 1, 1 / 28],
          strokeColor: band.color,
          strokeWidth: 2.0,
          strokeOpacity: 0.78,
          fillOpacity: 0,
        },
      ),
    );
    filterTags.add(
      (
        await Tex.create(band.name, { fontSize: 21, color: band.color })
      ).moveTo([lamToX(band.mid), yBase + 0.19]),
    );
  }

  // Live z readout in the clean corridor between top apertures (y=0.61) and spectrum (y=-0.36)
  const corridorY = 0.12;
  const zPrefix = await Tex.create("z =", { fontSize: 29, color: COLORS.GREY_A });
  const zNum = new DecimalNumber(0.0, {
    numDecimalPlaces: 2,
    fontSize: 29,
    color: COLORS.YELLOW,
  });
  zNum.nextTo(zPrefix, RIGHT, { buff: 0.11, alignedEdge: DOWN });
  const zReadout = new VGroup(zPrefix, zNum).moveTo([xLeft + 0.82, corridorY]);

  const breakLabel = (
    await Tex.create(String.raw`4000\,\text{\AA}\ \text{break}`, {
      fontSize: 20,
      color: COLORS.YELLOW,
    })
  ).moveTo([lamToX(4000) + 0.85, corridorY]);

  const buildSedLayer = (z) => {
    const sed = new ParametricCurve(
      (t) => {
        const lam = lerp(lamMin, lamMax, t);
        return [lamToX(lam), fluxToY(sedObserved(lam, z))];
      },
      {
        tRange: [0, 1, 1 / 96],
        strokeColor: COLORS.WHITE,
        strokeWidth: 2.7,
        fillOpacity: 0,
      },
    );

    const bx = lamToX(clip(4000 * (1 + z), lamMin + 120, lamMax - 120));
    const bLine = new Line([bx, yBase + 0.04], [bx, yBase + yHeight - 0.04], {
      strokeColor: COLORS.YELLOW,
      strokeWidth: 1.9,
      strokeOpacity: 0.78,
    });

    return new VGroup(sed, bLine);
  };

  const initSed = buildSedLayer(0.0);

  await s.play(
    new ShowCreation(xAxis),
    new ShowCreation(yAxis),
    new FadeIn(ticks),
    new FadeIn(tickLabels),
    new FadeIn(waveLabel),
    new FadeIn(fluxLabel),
    new LaggedStart(...filterFills.submobjects.map((m) => new FadeIn(m)), { lagRatio: 0.06 }),
    new LaggedStart(...filterStrokes.submobjects.map((m) => new ShowCreation(m)), { lagRatio: 0.06 }),
    new FadeIn(filterTags),
    new ShowCreation(initSed.at(0)),
    new FadeIn(initSed.at(1)),
    new FadeIn(zReadout, { shift: [0, 0.08] }),
    new FadeIn(breakLabel, { shift: [0, 0.08] }),
    { runTime: 0.90 },
  );

  // Ultra-fast alwaysRedraw: ONLY redraws the 2-path SED + break line, while
  // updating all 6 high-res top-row galaxies' colors & opacities in place (zero geometry rebuild)!
  const zTracker = new ValueTracker(0.0);
  const liveSed = alwaysRedraw(() => buildSedLayer(zTracker.getValue()));

  s.remove(initSed);
  s.add(liveSed);
  s.bringToFront(zReadout, breakLabel);

  rgbGalaxy.addUpdater(() => {
    rgbGalaxy.applyIntensity(zTracker.getValue());
  });
  for (let i = 0; i < bands.length; i++) {
    const band = bands[i];
    const gal = bandGalaxies.at(i);
    gal.addUpdater(() => {
      gal.applyIntensity(integratedBandFlux(band, zTracker.getValue()));
    });
  }

  let lastCents = 0;
  zReadout.addUpdater(() => {
    const z = zTracker.getValue();
    const cents = Math.round(z * 100);
    if (cents !== lastCents) {
      lastCents = cents;
      zNum.setValue(cents / 100);
      zNum.setColor(COLORS.YELLOW);
      zNum.nextTo(zPrefix, RIGHT, { buff: 0.11, alignedEdge: DOWN });
    }
  });

  breakLabel.addUpdater(() => {
    const z = zTracker.getValue();
    const bx = lamToX(4000 * (1 + z));
    const offset = lerp(0.85, -0.85, clip(z / 1.0, 0, 1));
    breakLabel.moveTo([clip(bx + offset, xLeft + 2.55, xRight - 1.15), corridorY]);
  });

  await s.play(
    new ChangeValue(zTracker, 1.0, { timeSpan: [0.0, 3.2], rateFunc: smooth }),
  );
}
