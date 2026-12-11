// Slide 2: Why Do We Need Galaxy Distances? (Act I · Motivation)
// House light theme, Apple-keynote aesthetic: realistic multi-morphology SVG
// galaxies, minimal text, maximum visual storytelling.
// Strict bounding box: all mobjects inside x in [-6.5, 6.5], y in [-3.30, 2.30].
// 3 crisp states = 2 presenter clicks (await s.next()).

import {
  Arc, Arrow, Circle, COLORS, Dot, Ellipse, FadeIn, FadeOut, Flash,
  GrowFromCenter, GrowFromPoint, LaggedStart, LEFT, Line, MoveToTarget,
  ParametricCurve, PI, Polygon, Rectangle, RIGHT, ShowCreation, TAU, Tex,
  VGroup, clip, interpolateColor, makeSmooth,
} from "../motion/index.js";

// Deterministic Mulberry32 PRNG (no Math.random()) so every step rebuilds identically.
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randGaussian(rng) {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
}

function rot2d([x, y], angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c * x - s * y, s * x + c * y];
}

// Crisp dashed circular arc built from lightweight Arc segments.
function makeDashedArc({
  arcCenter,
  radius,
  startAngle,
  angle,
  nDashes = 18,
  duty = 0.56,
  strokeColor = COLORS.GREY_C,
  strokeWidth = 1.5,
  strokeOpacity = 0.80,
}) {
  const group = new VGroup();
  const step = angle / nDashes;
  const dashAngle = step * duty;
  const offset = (step - dashAngle) / 2;
  for (let i = 0; i < nDashes; i++) {
    group.add(new Arc({
      arcCenter,
      radius,
      startAngle: startAngle + i * step + offset,
      angle: dashAngle,
      nComponents: 2,
      strokeColor,
      strokeWidth,
      strokeOpacity,
    }));
  }
  return group;
}

// ===========================================================================
// Realistic Lightweight SVG Galaxy Generators (pure Polygon/Ellipse, fast FPS)
// ===========================================================================

// Spine evaluation for a spiral arm (also used to place knots / supernova on an arm).
function spiralSpinePoint(u, rStart, rEnd, thetaStart, sweep, tilt, angle) {
  const r = rStart + (rEnd - rStart) * Math.pow(u, 0.85);
  const th = thetaStart + sweep * u;
  return rot2d([r * Math.cos(th), r * Math.sin(th) * tilt], angle);
}

// Tapered curved spiral-arm ribbon as a silky-smooth quadratic-Bezier Polygon.
function makeSpiralArmPolygon({
  rStart,
  rEnd,
  thetaStart,
  sweep,
  maxHalfW,
  tilt = 0.78,
  angle = 0,
  nSegs = 22,
  fillColor = COLORS.BLUE,
  fillOpacity = 0.74,
}) {
  const leftSide = [];
  const rightSide = [];
  const eps = 0.002;
  for (let i = 0; i <= nSegs; i++) {
    const u = i / nSegs;
    const r = rStart + (rEnd - rStart) * Math.pow(u, 0.85);
    const th = thetaStart + sweep * u;
    const px = r * Math.cos(th);
    const py = r * Math.sin(th);

    const u2 = Math.min(1, u + eps);
    const u1 = Math.max(0, u - eps);
    const r2 = rStart + (rEnd - rStart) * Math.pow(u2, 0.85);
    const r1 = rStart + (rEnd - rStart) * Math.pow(u1, 0.85);
    const th2 = thetaStart + sweep * u2;
    const th1 = thetaStart + sweep * u1;
    const tx = r2 * Math.cos(th2) - r1 * Math.cos(th1);
    const ty = r2 * Math.sin(th2) - r1 * Math.sin(th1);
    const tLen = Math.hypot(tx, ty) || 1;
    const nx = -ty / tLen;
    const ny = tx / tLen;

    // Smooth plump-to-tapered needle profile
    const hw = maxHalfW * Math.sin(PI * Math.pow(u, 0.72)) * (1 - 0.32 * u);
    const lx = px + nx * hw;
    const ly = (py + ny * hw) * tilt;
    const rx = px - nx * hw;
    const ry = (py - ny * hw) * tilt;
    leftSide.push(rot2d([lx, ly], angle));
    rightSide.push(rot2d([rx, ry], angle));
  }
  // Deduplicate the two pinched tips so makeSmooth produces kink-free Beziers
  const verts = [...leftSide, ...rightSide.slice(1, -1).reverse()];
  const poly = new Polygon(verts, { fillColor, fillOpacity, strokeWidth: 0 });
  return makeSmooth(poly);
}

// 1. Normal Spiral Galaxy (2 tapered spiral arms + elliptical core).
function makeSpiralGalaxy({
  radius = 0.28,
  tilt = 0.76,
  angle = 0,
  turns = 0.68,
  armWidthFrac = 0.16,
  coreFrac = 0.36,
  armColor = COLORS.BLUE,
  coreColor = COLORS.ORANGE,
  armOpacity = 0.76,
  nSegs = 22,
} = {}) {
  const g = new VGroup();
  const sweep = turns * TAU;
  for (let k = 0; k < 2; k++) {
    g.add(makeSpiralArmPolygon({
      rStart: radius * 0.14,
      rEnd: radius,
      thetaStart: k * PI,
      sweep,
      maxHalfW: radius * armWidthFrac,
      tilt,
      angle,
      nSegs,
      fillColor: armColor,
      fillOpacity: armOpacity,
    }));
  }
  const core = new Ellipse({
    width: radius * coreFrac * 2,
    height: radius * coreFrac * 2 * Math.max(0.45, tilt),
    fillColor: coreColor,
    fillOpacity: 0.90,
    strokeWidth: 0,
  }).rotate(angle);
  g.add(core);
  return g;
}

// 2. Barred Spiral Galaxy (central bar + 2 trailing spiral arms + core).
function makeBarredSpiralGalaxy({
  radius = 0.28,
  tilt = 0.78,
  angle = 0,
  turns = 0.48,
  armWidthFrac = 0.145,
  armColor = COLORS.BLUE,
  coreColor = COLORS.ORANGE,
  armOpacity = 0.76,
  nSegs = 20,
} = {}) {
  const g = new VGroup();
  const sweep = turns * TAU;
  for (let k = 0; k < 2; k++) {
    g.add(makeSpiralArmPolygon({
      rStart: radius * 0.36,
      rEnd: radius,
      thetaStart: k * PI,
      sweep,
      maxHalfW: radius * armWidthFrac,
      tilt,
      angle,
      nSegs,
      fillColor: armColor,
      fillOpacity: armOpacity,
    }));
  }
  const bar = new Ellipse({
    width: radius * 0.82,
    height: radius * 0.19 * Math.max(0.55, tilt),
    fillColor: coreColor,
    fillOpacity: 0.78,
    strokeWidth: 0,
  }).rotate(angle);
  const core = new Ellipse({
    width: radius * 0.34,
    height: radius * 0.30 * Math.max(0.55, tilt),
    fillColor: coreColor,
    fillOpacity: 0.94,
    strokeWidth: 0,
  }).rotate(angle);
  g.add(bar, core);
  return g;
}

// 3. Elliptical Galaxy (3 soft concentric translucent ellipses, E0–E6).
function makeEllipticalGalaxy({
  radius = 0.24,
  axisRatio = 0.68,
  angle = 0,
  haloColor = COLORS.ORANGE,
  coreColor = COLORS.ORANGE,
} = {}) {
  const g = new VGroup();
  const layers = [
    { s: 1.0, op: 0.24, c: haloColor },
    { s: 0.64, op: 0.48, c: haloColor },
    { s: 0.30, op: 0.88, c: coreColor },
  ];
  for (const l of layers) {
    g.add(new Ellipse({
      width: 2 * radius * l.s,
      height: 2 * radius * axisRatio * l.s,
      fillColor: l.c,
      fillOpacity: l.op,
      strokeWidth: 0,
    }).rotate(angle));
  }
  return g;
}

// 4. Edge-On Disk Galaxy (slender luminous disk + central bulge).
function makeEdgeOnGalaxy({
  radius = 0.28,
  angle = 0,
  diskColor = COLORS.BLUE_D,
  bulgeColor = COLORS.ORANGE,
} = {}) {
  const g = new VGroup();
  const disk = new Ellipse({
    width: 2.15 * radius,
    height: 0.26 * radius,
    fillColor: diskColor,
    fillOpacity: 0.74,
    strokeWidth: 0,
  }).rotate(angle);
  const bulge = new Ellipse({
    width: 0.56 * radius,
    height: 0.40 * radius,
    fillColor: bulgeColor,
    fillOpacity: 0.90,
    strokeWidth: 0,
  }).rotate(angle);
  g.add(disk, bulge);
  return g;
}

// 5. Distant Faint Streak (high-z unresolved background galaxy).
function makeDistantStreak({ radius = 0.11, angle = 0, color = COLORS.GREY_C } = {}) {
  return new VGroup(
    new Ellipse({
      width: 2.2 * radius,
      height: 0.65 * radius,
      fillColor: color,
      fillOpacity: 0.62,
      strokeWidth: 0,
    }).rotate(angle),
  );
}

// Clean, non-muddy redshift color palette (avoids linear blue-orange brown).
function redshiftColors(z, morph) {
  if (z < 0.36) {
    const t = clip((z - 0.12) / 0.24, 0, 1);
    const arm = interpolateColor(COLORS.BLUE_D, COLORS.TEAL, t);
    const core = morph === "elliptical"
      ? interpolateColor(COLORS.ORANGE, COLORS.BLUE_B, 0.18)
      : COLORS.ORANGE;
    return { primary: morph === "elliptical" ? COLORS.ORANGE : arm, core };
  }
  if (z < 0.68) {
    const t = clip((z - 0.38) / 0.30, 0, 1);
    const mid = interpolateColor(COLORS.ORANGE, COLORS.RED, t * 0.65);
    return { primary: mid, core: interpolateColor(COLORS.ORANGE, COLORS.RED_D, 0.35 + 0.35 * t) };
  }
  const t = clip((z - 0.68) / 0.30, 0, 1);
  const far = interpolateColor(COLORS.RED, COLORS.RED_D, t);
  return { primary: far, core: COLORS.RED_E };
}

// Generate 42 deterministic realistic galaxies with paired 2D deep-sky & 3D wedge positions.
function generateDeepFieldCatalog(seed, { skyCx, skyCy, skyW, skyH, apex, halfAngle, rMax }) {
  const rng = createRng(seed);

  // Cosmic voids inside the wide 3D wedge (u in [-1, 1], z in [0, 1])
  const voids = [
    { u: -0.36, z: 0.46, ru: 0.23, rz: 0.11 },
    { u: 0.38, z: 0.44, ru: 0.22, rz: 0.11 },
    { u: -0.02, z: 0.74, ru: 0.27, rz: 0.095 },
  ];
  const inVoid = (u, z) => voids.some((v) => {
    const du = (u - v.u) / v.ru;
    const dz = (z - v.z) / v.rz;
    return du * du + dz * dz < 1.0;
  });

  // Five sweeping cosmic-web filament spines (38 total galaxies for smooth 40+ fps)
  const filaments = [
    { n: 6, fn: (t) => [-0.84 + 1.68 * t, 0.25 + 0.10 * Math.sin(PI * t) + 0.04 * Math.cos(2 * PI * t)] },
    { n: 6, fn: (t) => [-0.80 + 0.88 * t + 0.06 * Math.sin(2 * PI * t), 0.30 + 0.48 * t] },
    { n: 6, fn: (t) => [0.76 - 0.62 * t + 0.07 * Math.sin(PI * t), 0.28 + 0.56 * t] },
    { n: 6, fn: (t) => [-0.85 + 1.70 * t, 0.61 - 0.09 * Math.cos(1.6 * PI * t)] },
    { n: 6, fn: (t) => [-0.66 + 1.48 * t, 0.87 + 0.055 * Math.sin(2.0 * PI * t)] },
  ];

  const raw = [];
  for (const fil of filaments) {
    for (let i = 0; i < fil.n; i++) {
      const tBase = (i + 0.2 + 0.6 * rng()) / fil.n;
      const [u0, z0] = fil.fn(clip(tBase, 0.03, 0.97));
      let u = clip(u0 + 0.05 * randGaussian(rng), -0.92, 0.92);
      let z = clip(z0 + 0.024 * randGaussian(rng), 0.14, 0.96);
      if (inVoid(u, z)) {
        u = clip(u0, -0.92, 0.92);
        z = clip(z0, 0.14, 0.96);
      }
      raw.push({ u, z, streak: false });
    }
  }
  // 3 near inner-shell galaxies + 5 distant background streaks (total 38)
  const innerSeeds = [[-0.45, 0.17], [0.10, 0.16], [0.50, 0.21]];
  for (const [u, z] of innerSeeds) raw.push({ u, z, streak: false });
  for (let i = 0; i < 5; i++) {
    const u = -0.82 + (i + 0.3 + 0.4 * rng()) * (1.64 / 5);
    const z = 0.80 + 0.16 * rng();
    raw.push({ u, z, streak: true });
  }

  // Assign realistic morphologies and non-overlapping 2D sky positions
  const placedSky = [];
  const morphCycle = ["spiral", "elliptical", "barred", "spiral", "edgeon", "spiral", "elliptical", "barred", "edgeon"];

  const catalog = raw.map((item, idx) => {
    const morph = item.streak ? "streak" : morphCycle[idx % morphCycle.length];
    const angle = (rng() - 0.5) * PI;
    const tilt = 0.50 + 0.46 * rng();
    const axisRatio = 0.48 + 0.46 * rng();

    // Hero galaxies are generously sized in Step 0, slightly smaller at higher z in wedge
    const isHero = !item.streak && idx % 5 === 0;
    const skyRadius = item.streak
      ? 0.085 + 0.035 * rng()
      : (isHero ? 0.33 + 0.08 * rng() : 0.18 + 0.11 * rng());
    const wedgeScale = item.streak
      ? 0.82
      : clip((0.76 - 0.30 * item.z) * (isHero ? 0.82 : 0.95), 0.42, 0.82);

    // 2D deep-sky placement preserving rough horizontal RA ordering while hiding depth
    let sx = skyCx + item.u * (skyW * 0.45);
    let sy = skyCy + (rng() - 0.5) * (skyH - 0.72);
    const minSep = skyRadius * 1.45 + 0.26;
    for (let attempt = 0; attempt < 24; attempt++) {
      const candX = clip(
        skyCx + item.u * (skyW * 0.44) + 0.55 * randGaussian(rng),
        skyCx - skyW / 2 + skyRadius + 0.20,
        skyCx + skyW / 2 - skyRadius - 0.20,
      );
      const candY = clip(
        skyCy + (rng() - 0.5) * (skyH - 2 * skyRadius - 0.36),
        skyCy - skyH / 2 + skyRadius + 0.18,
        skyCy + skyH / 2 - skyRadius - 0.18,
      );
      const ok = placedSky.every((p) => Math.hypot(candX - p.x, candY - p.y) > Math.max(minSep, p.r + skyRadius + 0.16));
      if (ok || attempt === 23) {
        sx = candX;
        sy = candY;
        break;
      }
    }
    placedSky.push({ x: sx, y: sy, r: skyRadius });

    // 3D wedge polar coordinates
    const wAngle = PI / 2 - item.u * halfAngle;
    const r = rMax * item.z;
    const wx = apex[0] + r * Math.cos(wAngle);
    const wy = apex[1] + r * Math.sin(wAngle);

    // Intrinsic Step 0 astronomical colors
    let skyPrimary = COLORS.BLUE;
    let skyCore = COLORS.ORANGE;
    if (morph === "spiral" || morph === "barred") {
      skyPrimary = idx % 3 === 0 ? COLORS.TEAL : (idx % 2 === 0 ? COLORS.BLUE : COLORS.BLUE_D);
      skyCore = idx % 4 === 0 ? COLORS.BLUE_E : COLORS.ORANGE;
    } else if (morph === "elliptical") {
      skyPrimary = idx % 2 === 0 ? COLORS.ORANGE : interpolateColor(COLORS.ORANGE, COLORS.RED, 0.35);
      skyCore = COLORS.ORANGE;
    } else if (morph === "edgeon") {
      skyPrimary = idx % 2 === 0 ? COLORS.BLUE_D : COLORS.GREY_B;
      skyCore = COLORS.ORANGE;
    } else {
      skyPrimary = idx % 2 === 0 ? COLORS.GREY_C : COLORS.BLUE_B;
      skyCore = skyPrimary;
    }

    const wCol = redshiftColors(item.z, morph);

    return {
      morph,
      z: item.z,
      angle,
      tilt,
      axisRatio,
      skyRadius,
      wedgeScale,
      skyPos: [sx, sy],
      wedgePos: [wx, wy],
      skyPrimary,
      skyCore,
      wedgePrimary: wCol.primary,
      wedgeCore: wCol.core,
    };
  });

  // Sort near-to-far for smooth outward radial ripple on Click 1
  catalog.sort((a, b) => a.z - b.z);
  return catalog;
}

function buildGalaxyMobject(spec) {
  let mob;
  if (spec.morph === "spiral") {
    mob = makeSpiralGalaxy({
      radius: spec.skyRadius,
      tilt: spec.tilt,
      angle: spec.angle,
      armColor: spec.skyPrimary,
      coreColor: spec.skyCore,
    });
  } else if (spec.morph === "barred") {
    mob = makeBarredSpiralGalaxy({
      radius: spec.skyRadius,
      tilt: spec.tilt,
      angle: spec.angle,
      armColor: spec.skyPrimary,
      coreColor: spec.skyCore,
    });
  } else if (spec.morph === "elliptical") {
    mob = makeEllipticalGalaxy({
      radius: spec.skyRadius,
      axisRatio: spec.axisRatio,
      angle: spec.angle,
      haloColor: spec.skyPrimary,
      coreColor: spec.skyCore,
    });
  } else if (spec.morph === "edgeon") {
    mob = makeEdgeOnGalaxy({
      radius: spec.skyRadius,
      angle: spec.angle,
      diskColor: spec.skyPrimary,
      bulgeColor: spec.skyCore,
    });
  } else {
    mob = makeDistantStreak({
      radius: spec.skyRadius,
      angle: spec.angle,
      color: spec.skyPrimary,
    });
  }
  mob.moveTo(spec.skyPos);
  return mob;
}

// Re-tint a cloned galaxy target cleanly for its 3D redshift wedge appearance.
function recolorGalaxyTarget(target, spec) {
  const subs = target.submobjects;
  if (spec.morph === "spiral") {
    subs[0].setFill(spec.wedgePrimary, 0.78);
    subs[1].setFill(spec.wedgePrimary, 0.78);
    subs[2].setFill(spec.wedgeCore, 0.92);
  } else if (spec.morph === "barred") {
    subs[0].setFill(spec.wedgePrimary, 0.78);
    subs[1].setFill(spec.wedgePrimary, 0.78);
    subs[2].setFill(spec.wedgeCore, 0.80);
    subs[3].setFill(spec.wedgeCore, 0.94);
  } else if (spec.morph === "elliptical") {
    subs[0].setFill(spec.wedgePrimary, 0.28);
    subs[1].setFill(spec.wedgePrimary, 0.54);
    subs[2].setFill(spec.wedgeCore, 0.90);
  } else if (spec.morph === "edgeon") {
    subs[0].setFill(spec.wedgePrimary, 0.78);
    subs[1].setFill(spec.wedgeCore, 0.92);
  } else {
    subs[0].setFill(spec.wedgePrimary, 0.68);
  }
}

// ===========================================================================
// Click 2 Hero Vignettes (Right Panel, x in [1.75, 6.32], Titles Only!)
// ===========================================================================

// Vignette 1: Cosmology — weak lensing shearing realistic spiral galaxies around a DM halo.
function buildCosmologyVignette(yCenter) {
  const g = new VGroup();
  const haloCenter = [4.05, yCenter];

  // Soft translucent multi-shell dark matter halo
  const halo = new VGroup(
    new Circle({
      radius: 0.58, arcCenter: haloCenter,
      fillColor: COLORS.PURPLE_A, fillOpacity: 0.22, strokeWidth: 0,
    }),
    new Circle({
      radius: 0.40, arcCenter: haloCenter,
      fillColor: COLORS.BLUE_A, fillOpacity: 0.30, strokeWidth: 0,
    }),
    new Circle({
      radius: 0.23, arcCenter: haloCenter,
      fillColor: COLORS.BLUE_B, fillOpacity: 0.38, strokeWidth: 0,
    }),
    new Circle({
      radius: 0.10, arcCenter: haloCenter,
      fillColor: COLORS.BLUE, fillOpacity: 0.42, strokeWidth: 0,
    }),
  );

  // Unlensed face-on realistic spiral galaxy on the left
  const sourceSpiral = makeSpiralGalaxy({
    radius: 0.36,
    tilt: 0.90,
    angle: 0.25,
    turns: 0.72,
    armWidthFrac: 0.16,
    armColor: COLORS.BLUE,
    coreColor: COLORS.ORANGE,
    nSegs: 28,
  }).moveTo([2.18, yCenter]);

  // Smoothly deflected light rays curving above and below the halo
  const rayUpper = new ParametricCurve(
    (t) => [
      2.60 + 2.72 * t,
      yCenter + 0.04 + 0.40 * t + 0.24 * Math.sin(PI * t),
    ],
    { tRange: [0, 1, 0.06], strokeColor: COLORS.TEAL, strokeWidth: 2.3 },
  );
  const rayLower = new ParametricCurve(
    (t) => [
      2.60 + 2.72 * t,
      yCenter - 0.04 - 0.40 * t - 0.24 * Math.sin(PI * t),
    ],
    { tRange: [0, 1, 0.06], strokeColor: COLORS.TEAL, strokeWidth: 2.3 },
  );

  const tipUpper = new Arrow([5.15, yCenter + 0.47], [5.38, yCenter + 0.44], {
    buff: 0, thickness: 2.2, tipWidthRatio: 4.2, fillColor: COLORS.TEAL,
  });
  const tipLower = new Arrow([5.15, yCenter - 0.47], [5.38, yCenter - 0.44], {
    buff: 0, thickness: 2.2, tipWidthRatio: 4.2, fillColor: COLORS.TEAL,
  });

  // Tangentially sheared/stretched spiral galaxy images on the right
  const shearedTop = makeSpiralGalaxy({
    radius: 0.42,
    tilt: 0.34,
    angle: (-28 * PI) / 180,
    turns: 0.66,
    armWidthFrac: 0.16,
    armColor: COLORS.BLUE_D,
    coreColor: COLORS.ORANGE,
    nSegs: 28,
  }).moveTo([5.86, yCenter + 0.42]);

  const shearedBot = makeSpiralGalaxy({
    radius: 0.42,
    tilt: 0.34,
    angle: (28 * PI) / 180,
    turns: 0.66,
    armWidthFrac: 0.16,
    armColor: COLORS.BLUE_D,
    coreColor: COLORS.ORANGE,
    nSegs: 28,
  }).moveTo([5.86, yCenter - 0.42]);

  g.add(halo, rayUpper, rayLower, tipUpper, tipLower, sourceSpiral, shearedTop, shearedBot);
  return g;
}

// Vignette 2: Galaxy Evolution — Minimalist Hubble tuning-fork progression.
// Early clumpy irregular -> E0 -> E5 -> upper normal spirals (Sa->Sb->Sc)
//                                    -> lower barred spirals (SBa->SBb->SBc).
function buildEvolutionVignette(yCenter) {
  const g = new VGroup();
  const forkX = 3.68;
  const upperY = yCenter + 0.42;
  const lowerY = yCenter - 0.42;

  // Delicate tuning-fork guide geometry
  const stemLine = new Line([1.86, yCenter], [forkX, yCenter], {
    strokeColor: COLORS.GREY_E, strokeWidth: 2.0,
  });
  const upperFork = new ParametricCurve(
    (t) => [forkX + (6.16 - forkX) * t, yCenter + (upperY - yCenter) * Math.min(1, t * 2.4)],
    { tRange: [0, 1, 0.08], strokeColor: COLORS.GREY_E, strokeWidth: 1.8 },
  );
  const lowerFork = new ParametricCurve(
    (t) => [forkX + (6.16 - forkX) * t, yCenter + (lowerY - yCenter) * Math.min(1, t * 2.4)],
    { tRange: [0, 1, 0.08], strokeColor: COLORS.GREY_E, strokeWidth: 1.8 },
  );
  // Subtle evolution flow arrows at ends of the two branches
  const arrowTop = new Arrow([6.04, upperY], [6.28, upperY], {
    buff: 0, thickness: 1.8, tipWidthRatio: 3.8, fillColor: COLORS.GREY_D,
  });
  const arrowBot = new Arrow([6.04, lowerY], [6.28, lowerY], {
    buff: 0, thickness: 1.8, tipWidthRatio: 3.8, fillColor: COLORS.GREY_D,
  });
  g.add(stemLine, upperFork, lowerFork, arrowTop, arrowBot);

  // 1. Early clumpy / irregular proto-galaxy (leftmost)
  const irrCenter = [2.04, yCenter];
  const irregular = new VGroup(
    new Ellipse({
      width: 0.42, height: 0.28,
      fillColor: COLORS.TEAL_A, fillOpacity: 0.45, strokeWidth: 0,
    }).rotate(0.4).moveTo(irrCenter),
    new Dot({ point: [irrCenter[0] - 0.11, irrCenter[1] + 0.06], radius: 0.075, fillColor: COLORS.TEAL, fillOpacity: 0.78 }),
    new Dot({ point: [irrCenter[0] + 0.06, irrCenter[1] + 0.08], radius: 0.060, fillColor: COLORS.BLUE, fillOpacity: 0.72 }),
    new Dot({ point: [irrCenter[0] + 0.11, irrCenter[1] - 0.06], radius: 0.068, fillColor: COLORS.ORANGE, fillOpacity: 0.75 }),
    new Dot({ point: [irrCenter[0] - 0.04, irrCenter[1] - 0.07], radius: 0.058, fillColor: COLORS.BLUE_D, fillOpacity: 0.80 }),
  );

  // 2. Ellipticals E0 -> E5 along the stem
  const e0 = makeEllipticalGalaxy({
    radius: 0.21, axisRatio: 0.92, angle: 0,
    haloColor: COLORS.ORANGE, coreColor: COLORS.ORANGE,
  }).moveTo([2.72, yCenter]);

  const e5 = makeEllipticalGalaxy({
    radius: 0.26, axisRatio: 0.46, angle: (14 * PI) / 180,
    haloColor: COLORS.ORANGE, coreColor: interpolateColor(COLORS.ORANGE, COLORS.RED, 0.3),
  }).moveTo([3.36, yCenter]);

  // 3. Upper branch: Normal spirals Sa -> Sb -> Sc (tight bulge -> wide open arms)
  const sa = makeSpiralGalaxy({
    radius: 0.23, tilt: 0.86, angle: 0.2, turns: 0.82,
    armWidthFrac: 0.14, coreFrac: 0.46,
    armColor: COLORS.BLUE_D, coreColor: COLORS.ORANGE, nSegs: 26,
  }).moveTo([4.26, upperY]);

  const sb = makeSpiralGalaxy({
    radius: 0.27, tilt: 0.86, angle: 0.5, turns: 0.70,
    armWidthFrac: 0.155, coreFrac: 0.34,
    armColor: COLORS.BLUE, coreColor: COLORS.ORANGE, nSegs: 26,
  }).moveTo([5.02, upperY]);

  const sc = makeSpiralGalaxy({
    radius: 0.31, tilt: 0.88, angle: -0.2, turns: 0.55,
    armWidthFrac: 0.17, coreFrac: 0.22,
    armColor: COLORS.TEAL, coreColor: COLORS.ORANGE, nSegs: 26,
  }).moveTo([5.82, upperY]);

  // 4. Lower branch: Barred spirals SBa -> SBb -> SBc
  const sba = makeBarredSpiralGalaxy({
    radius: 0.23, tilt: 0.86, angle: -0.15, turns: 0.58,
    armWidthFrac: 0.135, armColor: COLORS.BLUE_D, coreColor: COLORS.ORANGE, nSegs: 24,
  }).moveTo([4.26, lowerY]);

  const sbb = makeBarredSpiralGalaxy({
    radius: 0.27, tilt: 0.86, angle: 0.22, turns: 0.48,
    armWidthFrac: 0.15, armColor: COLORS.BLUE, coreColor: COLORS.ORANGE, nSegs: 24,
  }).moveTo([5.02, lowerY]);

  const sbc = makeBarredSpiralGalaxy({
    radius: 0.31, tilt: 0.88, angle: -0.25, turns: 0.38,
    armWidthFrac: 0.165, armColor: COLORS.TEAL, coreColor: COLORS.ORANGE, nSegs: 24,
  }).moveTo([5.82, lowerY]);

  g.add(irregular, e0, e5, sa, sb, sc, sba, sbb, sbc);
  return g;
}

// Vignette 3: Astrophysical Transients — large detailed background spiral galaxy
// with a bright supernova igniting INSIDE one of its spiral arms.
function buildTransientsVignette(yCenter) {
  const gCenter = [4.08, yCenter];
  const radius = 1.46;
  const tilt = 0.46;
  const angle = (10 * PI) / 180;
  const turns = 0.74;
  const sweep = turns * TAU;

  const galaxy = new VGroup();

  // Soft elliptical outer disk glow
  galaxy.add(new Ellipse({
    width: 2.15 * radius,
    height: 2.15 * radius * tilt,
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.22,
    strokeWidth: 0,
  }).rotate(angle).moveTo(gCenter));

  // Primary sweeping spiral arms (high-density smooth quadratic Beziers)
  for (let k = 0; k < 2; k++) {
    galaxy.add(makeSpiralArmPolygon({
      rStart: radius * 0.14,
      rEnd: radius,
      thetaStart: k * PI,
      sweep,
      maxHalfW: radius * 0.155,
      tilt,
      angle,
      nSegs: 56,
      fillColor: COLORS.BLUE,
      fillOpacity: 0.64,
    }).shift(gCenter));

    // Delicate secondary trailing spur arms
    galaxy.add(makeSpiralArmPolygon({
      rStart: radius * 0.28,
      rEnd: radius * 0.86,
      thetaStart: k * PI + 0.55,
      sweep: sweep * 0.72,
      maxHalfW: radius * 0.085,
      tilt,
      angle,
      nSegs: 44,
      fillColor: COLORS.TEAL,
      fillOpacity: 0.36,
    }).shift(gCenter));
  }

  // Soft luminous galactic bulge + warm core
  galaxy.add(
    new Ellipse({
      width: 0.66 * radius,
      height: 0.66 * radius * (tilt + 0.14),
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.36,
      strokeWidth: 0,
    }).rotate(angle).moveTo(gCenter),
    new Ellipse({
      width: 0.34 * radius,
      height: 0.34 * radius * (tilt + 0.18),
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.82,
      strokeWidth: 0,
    }).rotate(angle).moveTo(gCenter),
    new Dot({ point: gCenter, radius: 0.075, fillColor: COLORS.BLACK, fillOpacity: 0.72 }),
  );

  // Subtle star-forming knots seated strictly along the spiral arms
  for (const [armIdx, u] of [[0, 0.32], [0, 0.76], [1, 0.36], [1, 0.62], [1, 0.82]]) {
    const off = spiralSpinePoint(u, radius * 0.14, radius, armIdx * PI, sweep, tilt, angle);
    galaxy.add(new Dot({
      point: [gCenter[0] + off[0], gCenter[1] + off[1]],
      radius: 0.032,
      fillColor: COLORS.BLUE_E,
      fillOpacity: 0.65,
    }));
  }

  // Supernova positioned mathematically dead-center INSIDE arm 0 at u = 0.50
  const snOffset = spiralSpinePoint(0.50, radius * 0.14, radius, 0, sweep, tilt, angle);
  const snPos = [gCenter[0] + snOffset[0], gCenter[1] + snOffset[1]];

  const supernova = new VGroup(
    // Soft radiating glow rings inside the arm
    new Circle({
      radius: 0.28, arcCenter: snPos,
      fillColor: COLORS.YELLOW_A, fillOpacity: 0.34, strokeWidth: 0,
    }),
    new Circle({
      radius: 0.17, arcCenter: snPos,
      fillColor: COLORS.ORANGE, fillOpacity: 0.46, strokeWidth: 0,
    }),
    new Circle({
      radius: 0.10, arcCenter: snPos,
      fillColor: COLORS.YELLOW, fillOpacity: 0.80, strokeWidth: 0,
    }),
  );

  // Crisp 8-ray starburst diffraction spikes
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4;
    const isCardinal = k % 2 === 0;
    const rIn = 0.055;
    const rOut = isCardinal ? 0.36 : 0.21;
    supernova.add(new Line(
      [snPos[0] + rIn * Math.cos(a), snPos[1] + rIn * Math.sin(a)],
      [snPos[0] + rOut * Math.cos(a), snPos[1] + rOut * Math.sin(a)],
      {
        strokeColor: isCardinal ? COLORS.YELLOW : COLORS.ORANGE,
        strokeWidth: isCardinal ? 2.5 : 1.7,
      },
    ));
  }
  // White-hot supernova pinhole center (COLORS.BLACK is #FFFFFF in light theme)
  supernova.add(new Dot({ point: snPos, radius: 0.052, fillColor: COLORS.BLACK }));

  return { galaxy, supernova, snPos };
}

// ===========================================================================
// Main Exported Scene: whyDistances(s) — 3 States (2 Clicks)
// ===========================================================================
export async function whyDistances(s) {
  const skyCx = 0.0;
  const skyCy = -0.45;
  const skyW = 10.8;
  const skyH = 5.10;

  const apex = [0.0, -2.85];
  const halfAngle = (56 * PI) / 180;
  const rMax = 4.95;

  const catalog = generateDeepFieldCatalog(2026077, {
    skyCx,
    skyCy,
    skyW,
    skyH,
    apex,
    halfAngle,
    rMax,
  });

  // =========================================================================
  // STEP 0: Large, CENTER-ALIGNED 2D Deep-Sky Field (ZERO text!)
  // =========================================================================
  const skyFrame = new Rectangle({
    width: skyW,
    height: skyH,
    strokeColor: COLORS.GREY_D,
    strokeWidth: 1.2,
    fillColor: COLORS.GREY_E,
    fillOpacity: 0.07,
  }).moveTo([skyCx, skyCy]);

  const galaxyGroup = new VGroup();
  for (const spec of catalog) {
    galaxyGroup.add(buildGalaxyMobject(spec));
  }

  await s.play(
    new ShowCreation(skyFrame),
    new LaggedStart(
      ...galaxyGroup.submobjects.map((g) => new FadeIn(g, { scale: 0.55 })),
      { lagRatio: 0.015 },
    ),
    { runTime: 1.15 },
  );

  // =========================================================================
  // CLICK 1: Large, CENTER-ALIGNED 3D Cosmic Redshift Wedge
  // =========================================================================
  await s.next();

  const startAngle = PI / 2 - halfAngle;
  const endAngle = PI / 2 + halfAngle;
  const rayLen = rMax + 0.12;

  const leftRay = new Line(
    apex,
    [apex[0] + rayLen * Math.cos(endAngle), apex[1] + rayLen * Math.sin(endAngle)],
    { strokeColor: COLORS.GREY_C, strokeWidth: 1.6 },
  );
  const rightRay = new Line(
    apex,
    [apex[0] + rayLen * Math.cos(startAngle), apex[1] + rayLen * Math.sin(startAngle)],
    { strokeColor: COLORS.GREY_C, strokeWidth: 1.6 },
  );

  // Exact Planck18 lookback / light-travel distances (in billion light-years):
  // z = 0.2 -> 2.513 Glyr, z = 0.5 -> 5.199 Glyr, z = 1.0 -> 7.941 Glyr
  const zShellSpecs = [
    { z: 0.2, tex: "z = 0.2", distTex: String.raw`2.5\ \text{B ly}`, nDashes: 10, color: COLORS.BLUE_D },
    { z: 0.5, tex: "z = 0.5", distTex: String.raw`5.2\ \text{B ly}`, nDashes: 18, color: COLORS.ORANGE },
    { z: 1.0, tex: "z = 1.0", distTex: String.raw`7.9\ \text{B ly}`, nDashes: 28, color: COLORS.RED },
  ];

  const wedgeArcs = new VGroup();
  const zLabels = new VGroup();
  const distLabels = new VGroup();
  for (const spec of zShellSpecs) {
    const r = rMax * spec.z;
    wedgeArcs.add(makeDashedArc({
      arcCenter: apex,
      radius: r,
      startAngle,
      angle: 2 * halfAngle,
      nDashes: spec.nDashes,
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.4,
      strokeOpacity: 0.78,
    }));
    const endX = apex[0] + r * Math.cos(startAngle);
    const endY = apex[1] + r * Math.sin(startAngle);
    const zLbl = (await Tex.create(spec.tex, {
      fontSize: 21,
      color: spec.color,
    })).moveTo([endX + 0.16, endY - 0.05], { alignedEdge: LEFT });
    zLabels.add(zLbl);

    const leftX = apex[0] + r * Math.cos(endAngle);
    const leftY = apex[1] + r * Math.sin(endAngle);
    const dLbl = (await Tex.create(spec.distTex, {
      fontSize: 21,
      color: spec.color,
    })).moveTo([leftX - 0.16, leftY - 0.05], { alignedEdge: RIGHT });
    distLabels.add(dLbl);
  }

  // Symmetric compact axis headers cleanly above the outer z = 1.0 / 7.9 B ly ticks
  const outerRightX = apex[0] + rMax * Math.cos(startAngle);
  const outerLeftX = apex[0] + rMax * Math.cos(endAngle);
  const outerY = apex[1] + rMax * Math.sin(startAngle);

  const redshiftAxisTitle = (await Tex.create(String.raw`\textbf{Redshift}`, {
    fontSize: 20,
    color: COLORS.GREY_B,
  })).moveTo([outerRightX + 0.16, outerY + 0.48], { alignedEdge: LEFT });
  zLabels.add(redshiftAxisTitle);

  const distAxisTitle = (await Tex.create(String.raw`\textbf{Light-travel distance}`, {
    fontSize: 20,
    color: COLORS.GREY_B,
  })).setMaxWidth(2.05).moveTo([outerLeftX - 0.16, outerY + 0.48], { alignedEdge: RIGHT });
  distLabels.add(distAxisTitle);

  const observerMarker = new VGroup(
    new Circle({
      radius: 0.12,
      arcCenter: apex,
      strokeColor: COLORS.BLUE,
      strokeWidth: 2.0,
      fillColor: COLORS.BLUE_A,
      fillOpacity: 0.35,
    }),
    new Dot({ point: apex, radius: 0.054, fillColor: COLORS.WHITE }),
  );

  const wedgeFrameGroup = new VGroup(leftRay, rightRay, wedgeArcs, observerMarker);

  // Build identical-topology MoveToTarget transforms for silky 60 fps flight
  const galaxyMoveAnims = galaxyGroup.submobjects.map((mob, idx) => {
    const spec = catalog[idx];
    mob.generateTarget();
    mob.target.scale(spec.wedgeScale).moveTo(spec.wedgePos);
    recolorGalaxyTarget(mob.target, spec);
    return new MoveToTarget(mob);
  });

  await s.play(
    new FadeOut(skyFrame),
    new GrowFromPoint(observerMarker, apex),
    new ShowCreation(leftRay),
    new ShowCreation(rightRay),
    new ShowCreation(wedgeArcs, { lagRatio: 0.08 }),
    new FadeIn(zLabels, { shift: [0.14, 0] }),
    new FadeIn(distLabels, { shift: [-0.14, 0] }),
    new LaggedStart(...galaxyMoveAnims, { lagRatio: 0.012 }),
    { runTime: 1.65 },
  );

  // =========================================================================
  // CLICK 2: Glide Wedge Left + Three Large Visual Vignettes (TITLES ONLY!)
  // =========================================================================
  await s.next();

  // Scale and glide the centered 3D wedge cleanly into x in [-6.25, -1.65]
  const wedgePivot = [0.0, -0.42];
  const wedgeScaleF = 0.54;
  const wedgeShift = [-3.95, 0.0];

  const titleLeftX = -0.88;
  const yCosmo = 1.28;
  const yEvo = -0.50;
  const yTrans = -2.30;

  // Delicate architectural whisper dividers (zero heavy cards or boxes)
  const vDivider = new Line([-1.24, -3.08], [-1.24, 2.08], {
    strokeColor: COLORS.GREY_E,
    strokeWidth: 1.2,
  });
  const hDiv1 = new Line([-0.88, 0.40], [6.28, 0.40], {
    strokeColor: COLORS.GREY_E,
    strokeWidth: 1.0,
  });
  const hDiv2 = new Line([-0.88, -1.40], [6.28, -1.40], {
    strokeColor: COLORS.GREY_E,
    strokeWidth: 1.0,
  });

  // Exact titles only (ZERO subtitles, ZERO equations)
  const cosmoTitle = (await Tex.create(String.raw`\textbf{Cosmology}`, {
    fontSize: 26,
    color: COLORS.GREY_A,
  })).setMaxWidth(2.45).moveTo([titleLeftX, yCosmo], { alignedEdge: LEFT });

  const evoTitle = (await Tex.create(String.raw`\textbf{Galaxy Evolution}`, {
    fontSize: 26,
    color: COLORS.GREY_A,
  })).setMaxWidth(2.45).moveTo([titleLeftX, yEvo], { alignedEdge: LEFT });

  const transTitle = (await Tex.create(String.raw`\textbf{Astrophysical Transients}`, {
    fontSize: 24,
    color: COLORS.GREY_A,
  })).setMaxWidth(2.55).moveTo([titleLeftX, yTrans], { alignedEdge: LEFT });

  const cosmoVisual = buildCosmologyVignette(yCosmo);
  const evoVisual = buildEvolutionVignette(yEvo);
  const { galaxy: transGalaxy, supernova: transSupernova, snPos } = buildTransientsVignette(yTrans);

  const cosmoRow = new VGroup(cosmoTitle, cosmoVisual);
  const evoRow = new VGroup(evoTitle, evoVisual);
  const transRow = new VGroup(transTitle, transGalaxy);

  await s.play(
    new FadeOut(zLabels),
    new FadeOut(distLabels),
    wedgeFrameGroup.animate.scale(wedgeScaleF, { aboutPoint: wedgePivot }).shift(wedgeShift).fade(0.18),
    galaxyGroup.animate.scale(wedgeScaleF, { aboutPoint: wedgePivot }).shift(wedgeShift).fade(0.12),
    new ShowCreation(vDivider),
    new ShowCreation(hDiv1),
    new ShowCreation(hDiv2),
    new LaggedStart(
      new FadeIn(cosmoRow, { shift: [0, 0.14] }),
      new FadeIn(evoRow, { shift: [0, 0.14] }),
      new FadeIn(transRow, { shift: [0, 0.14] }),
      { lagRatio: 0.18 },
    ),
    { runTime: 1.35 },
  );

  // Ignite the bright supernova inside the spiral arm of the host galaxy
  await s.play(
    new GrowFromCenter(transSupernova),
    new Flash(snPos, {
      color: COLORS.YELLOW,
      lineLength: 0.18,
      numLines: 12,
      flashRadius: 0.36,
      lineStrokeWidth: 2.3,
    }),
    { runTime: 0.65 },
  );
}
