// Slide 9: "Training on Synthetic Tables"
// 7 crisp states (6 await s.next() clicks), house light theme.
// 3b1b step-by-step choreography: random graph -> functions -> noise -> causal
// directions -> synthetic table + missing-data masking -> seamless cascade of
// millions of synthetic tables -> Transformer -> demo PDF -> Bayesian predictive proxy.
// All mobjects strictly inside x in [-6.5, 6.5], y in [-3.30, 2.30].
import {
  Arc, Arrow, Axes, Circle, COLORS, DashedLine, Dot, FadeIn, FadeOut,
  FlashAround, GrowArrow, LaggedStart, Line, ParametricCurve, Polygon,
  Rectangle, ShowCreation, ShowPassingFlash, TAU, Tex, TexText, Transform,
  VGroup, VMobject, Write, interpolateColor, makeSmooth,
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

// Lightweight dashed circle built from Arc dashes (scalar strokeWidth only).
function buildDashedCircle({ center, radius, strokeColor, strokeWidth = 2.0, nDashes = 10 }) {
  const g = new VGroup();
  const step = TAU / nDashes;
  const dashAngle = step * 0.54;
  for (let i = 0; i < nDashes; i++) {
    g.add(new Arc({
      arcCenter: center,
      radius,
      startAngle: i * step,
      angle: dashAngle,
      nComponents: 2,
      strokeColor,
      strokeWidth,
    }));
  }
  return g;
}

// Tiny Gaussian bell curve glyph for exogenous noise on root nodes.
function buildMiniBell(center, color) {
  const [cx, cy] = center;
  return new ParametricCurve(
    (t) => [cx + t * 0.28, cy - 0.12 + 0.28 * Math.exp(-0.5 * (t / 0.42) ** 2)],
    { tRange: [-1, 1, 0.12], strokeColor: color, strokeWidth: 2.3 },
  );
}

// Ultra-lightweight miniature synthetic table card (6 primitives) for the Click 6 fan.
function buildMiniTable({ center, width, height, tint, barColor, seed }) {
  const [cx, cy] = center;
  const g = new VGroup();
  g.add(new Rectangle({
    width,
    height,
    fillColor: tint,
    fillOpacity: 0.24,
    strokeColor: COLORS.GREY_D,
    strokeWidth: 1.2,
  }).moveTo(center));

  const nRows = 4;
  const rowGap = (height - 0.14) / nRows;
  for (let r = 0; r < nRows; r++) {
    const ry = cy + (height - 0.14) / 2 - (r + 0.5) * rowGap;
    const frac = 0.40 + 0.42 * Math.abs(Math.sin(seed * 7.3 + r * 2.1));
    const bw = (width - 0.26) * frac;
    g.add(new Rectangle({
      width: bw,
      height: Math.min(0.08, rowGap * 0.46),
      fillColor: r === nRows - 1 ? COLORS.YELLOW : barColor,
      fillOpacity: r === nRows - 1 ? 0.80 : 0.55,
      strokeWidth: 0,
    }).moveTo([cx - (width - 0.18) / 2 + bw / 2, ry]));
  }
  return g;
}

// Evaluates a smooth PDF polygon & curve on an identical 80-point makeSmooth grid for 60 fps morphs.
function buildPdfShapes(axes, fn) {
  const pts = [];
  const xMin = 0.04;
  const xMax = 1.96;
  const n = 80;
  for (let i = 0; i <= n; i++) {
    const x = xMin + (i / n) * (xMax - xMin);
    pts.push(axes.c2p(x, fn(x)));
  }
  const curve = new VMobject({ strokeColor: COLORS.BLUE, strokeWidth: 3.8, fillOpacity: 0 });
  curve.setPointsAsCorners(pts);
  makeSmooth(curve);
  const area = new Polygon(
    [axes.c2p(xMin, 0), ...pts, axes.c2p(xMax, 0)],
    { fillColor: COLORS.BLUE_A, fillOpacity: 0.34, strokeWidth: 0 },
  );
  return { curve, area };
}

export async function syntheticWorlds(s) {
  // =========================================================================
  // STEP 0 (Center): Random Computational Graph (Minimalist Circles + Hairlines)
  // =========================================================================
  const NODE_R = 0.44;
  const nodeSpecs = [
    { id: 0, pos: [-3.00, 1.05], kind: "latent", fn: null, tag: null },
    { id: 1, pos: [-3.00, -1.05], kind: "latent", fn: null, tag: null },
    { id: 2, pos: [-1.00, 1.38], kind: "obs", fn: String.raw`\sin`, tag: "x_1" },
    { id: 3, pos: [-1.00, 0.00], kind: "latent", fn: String.raw`\tanh`, tag: null },
    { id: 4, pos: [-1.00, -1.38], kind: "obs", fn: String.raw`x^2`, tag: "x_2" },
    { id: 5, pos: [1.00, 0.86], kind: "obs", fn: String.raw`\cos`, tag: "x_3" },
    { id: 6, pos: [1.00, -0.86], kind: "latent", fn: String.raw`\exp`, tag: null },
    { id: 7, pos: [3.00, 0.00], kind: "target", fn: String.raw`\tanh`, tag: "y" },
  ];

  // 11 clean zero-crossing edges across 4 causal layers
  const edgePairs = [
    [0, 2], [0, 3], [1, 3], [1, 4],
    [2, 5], [3, 5], [3, 6], [4, 6],
    [3, 7], [5, 7], [6, 7],
  ];

  const undirectedEdges = new VGroup();
  for (const [a, b] of edgePairs) {
    undirectedEdges.add(new Line(nodeSpecs[a].pos, nodeSpecs[b].pos, {
      buff: NODE_R + 0.04,
      strokeColor: COLORS.GREY_C,
      strokeWidth: 2.0,
    }));
  }

  const nodeCircles = new VGroup();
  for (const n of nodeSpecs) {
    nodeCircles.add(new Circle({
      arcCenter: n.pos,
      radius: NODE_R,
      fillColor: COLORS.GREY_E,
      fillOpacity: 0.36,
      strokeColor: COLORS.GREY_B,
      strokeWidth: 2.2,
    }));
  }

  await s.play(
    new ShowCreation(undirectedEdges, { lagRatio: 0.05 }),
    new LaggedStart(
      ...nodeCircles.submobjects.map((c) => new FadeIn(c, { scale: 0.72 })),
      { lagRatio: 0.06 },
    ),
    { runTime: 0.95 },
  );

  // =========================================================================
  // CLICK 1: Assign Nonlinear Mathematical Functions onto Nodes
  // =========================================================================
  await s.next();

  const fnGroup = new VGroup();
  for (const n of nodeSpecs) {
    if (!n.fn) continue;
    const lbl = flattenTex(await Tex.create(n.fn, {
      fontSize: 22, color: COLORS.BLUE_D,
    })).moveTo([n.pos[0], n.pos[1] + 0.12]);
    fnGroup.add(lbl);
  }

  await s.play(
    new LaggedStart(
      ...fnGroup.submobjects.map((m) => new FadeIn(m, { shift: [0, 0.10], scale: 0.85 })),
      { lagRatio: 0.08 },
    ),
    { runTime: 0.85 },
  );

  // =========================================================================
  // CLICK 2: Add Stochastic Noise (Root Bell Curves + "+ \varepsilon" on Nodes)
  // =========================================================================
  await s.next();

  const noiseGroup = new VGroup();
  for (const n of nodeSpecs) {
    if (!n.fn) {
      noiseGroup.add(buildMiniBell(n.pos, COLORS.ORANGE));
    } else {
      const eps = flattenTex(await Tex.create(String.raw`+\varepsilon`, {
        fontSize: 16, color: COLORS.ORANGE,
      })).moveTo([n.pos[0], n.pos[1] - 0.15]);
      noiseGroup.add(eps);
    }
  }

  await s.play(
    new LaggedStart(
      ...noiseGroup.submobjects.map((m) => new FadeIn(m, { scale: 0.80 })),
      { lagRatio: 0.07 },
    ),
    { runTime: 0.85 },
  );

  // =========================================================================
  // CLICK 3: Add Directions of Communication + Color Observed / Target / Latent
  // =========================================================================
  await s.next();

  const directedEdges = new VGroup();
  for (const [a, b] of edgePairs) {
    const isTargetEdge = b === 7;
    directedEdges.add(new Arrow(nodeSpecs[a].pos, nodeSpecs[b].pos, {
      buff: NODE_R + 0.05,
      thickness: 2.0,
      fillColor: isTargetEdge ? COLORS.GREY_A : COLORS.GREY_B,
    }));
  }

  const dashedRings = new VGroup();
  const nodeBadges = new VGroup();
  const recolorAnims = [];

  for (let i = 0; i < nodeSpecs.length; i++) {
    const n = nodeSpecs[i];
    const circ = nodeCircles.submobjects[i];
    if (n.kind === "obs") {
      recolorAnims.push(
        circ.animate.setFill(COLORS.BLUE_A, 0.30).setStroke(COLORS.BLUE, 2.6, 1.0),
      );
      nodeBadges.add(flattenTex(await Tex.create(n.tag, {
        fontSize: 22, color: COLORS.BLUE_E,
      })).moveTo([n.pos[0], n.pos[1] + NODE_R + 0.22]));
    } else if (n.kind === "target") {
      recolorAnims.push(
        circ.animate.setFill(COLORS.YELLOW_A, 0.28).setStroke(COLORS.YELLOW, 2.8, 1.0),
      );
      nodeBadges.add(flattenTex(await Tex.create(n.tag, {
        fontSize: 24, color: COLORS.YELLOW,
      })).moveTo([n.pos[0], n.pos[1] + NODE_R + 0.22]));
    } else {
      recolorAnims.push(
        circ.animate.setFill(COLORS.GREY_E, 0.20).setStroke(COLORS.GREY_C, 0, 0),
      );
      dashedRings.add(buildDashedCircle({
        center: n.pos,
        radius: NODE_R,
        strokeColor: COLORS.GREY_C,
        strokeWidth: 1.9,
        nDashes: 10,
      }));
    }
  }

  await s.play(
    new FadeOut(undirectedEdges),
    new LaggedStart(
      ...directedEdges.submobjects.map((a) => new GrowArrow(a)),
      { lagRatio: 0.04 },
    ),
    ...recolorAnims,
    new FadeIn(dashedRings),
    new FadeIn(nodeBadges, { shift: [0, 0.08] }),
    { runTime: 0.95 },
  );

  // =========================================================================
  // CLICK 4: Glide DAG Left -> Sample Synthetic Table + Missing Data Masking
  // =========================================================================
  await s.next();

  const dagFull = new VGroup(
    nodeCircles, dashedRings, directedEdges, fnGroup, noiseGroup, nodeBadges,
  );

  const sampleArrow = new Arrow([-2.05, 0.00], [-0.88, 0.00], {
    buff: 0, thickness: 2.5, fillColor: COLORS.BLUE,
  });
  const samplePulse = new Line([-2.05, 0.00], [-0.88, 0.00], {
    strokeColor: COLORS.BLUE, strokeWidth: 4.2,
  });

  // Crisp borderless Synthetic Table on right (6 rows x 4 cols: x_1, x_2, x_3 | y)
  const tblLeft = -0.62;
  const tblW = 5.96;
  const tblCx = tblLeft + tblW / 2;
  const colXs = [tblLeft + 0.78, tblLeft + 2.12, tblLeft + 3.46];
  const divX = tblLeft + 4.22;
  const yColX = tblLeft + 5.06;
  const hdrY = 1.62;

  const tblStatic = new VGroup();
  const colColors = [COLORS.BLUE, COLORS.TEAL_D, COLORS.PURPLE_C];
  for (let c = 0; c < 3; c++) {
    tblStatic.add(flattenTex(await Tex.create(`x_${c + 1}`, {
      fontSize: 27, color: COLORS.BLUE_E,
    })).moveTo([colXs[c], hdrY]));
  }
  tblStatic.add(flattenTex(await Tex.create("y", {
    fontSize: 28, color: COLORS.YELLOW,
  })).moveTo([yColX, hdrY]));
  tblStatic.add(new Line([tblLeft + 0.10, hdrY - 0.26], [tblLeft + tblW - 0.10, hdrY - 0.26], {
    strokeColor: COLORS.GREY_D, strokeWidth: 1.6,
  }));

  const rowData = [
    { x: [0.84, 0.42, 0.72], y: 0.78, query: false },
    { x: [0.36, 0.88, 0.55], y: 0.48, query: false },
    { x: [0.68, 0.52, 0.90], y: 0.86, query: false },
    { x: [0.46, 0.76, 0.38], y: 0.34, query: false },
    { x: [0.78, 0.64, 0.58], y: 0.66, query: true },
    { x: [0.54, 0.44, 0.82], y: 0.52, query: true },
  ];
  const rowH = 0.44;
  const rowStep = 0.52;
  const firstRowY = 0.98;
  const maxBarW = 0.96;
  const barH = 0.20;

  // Cells to mask as missing features (NaN) and masked query targets (?)
  const missingCoords = new Set(["1,1", "2,2", "4,0"]);
  const barsToMask = [];
  const maskOverlays = new VGroup();
  const keptBars = new VGroup();

  for (let r = 0; r < rowData.length; r++) {
    const ry = firstRowY - r * rowStep;
    const isQ = rowData[r].query;
    tblStatic.add(new Rectangle({
      width: tblW,
      height: rowH,
      fillColor: isQ ? COLORS.GREY_E : COLORS.BLUE_A,
      fillOpacity: isQ ? 0.50 : (r % 2 === 0 ? 0.16 : 0.08),
      strokeWidth: 0,
    }).moveTo([tblCx, ry]));
    if (isQ) {
      tblStatic.add(new Rectangle({
        width: 0.08,
        height: rowH,
        fillColor: COLORS.GREY_B,
        fillOpacity: 0.80,
        strokeWidth: 0,
      }).moveTo([tblLeft + 0.04, ry]));
    }

    for (let c = 0; c < 3; c++) {
      const bw = Math.max(0.18, rowData[r].x[c] * maxBarW);
      const bar = new Rectangle({
        width: bw,
        height: barH,
        fillColor: colColors[c],
        fillOpacity: 0.78,
        strokeWidth: 0,
      }).moveTo([colXs[c] - maxBarW / 2 + bw / 2, ry]);

      if (missingCoords.has(`${r},${c}`)) {
        barsToMask.push(bar);
        const slot = new Rectangle({
          width: 0.90,
          height: 0.28,
          fillColor: COLORS.GREY_E,
          fillOpacity: 0.75,
          strokeColor: COLORS.GREY_C,
          strokeWidth: 1.3,
        }).moveTo([colXs[c], ry]);
        const nanLbl = flattenTex(await TexText.create("NaN", {
          fontSize: 17, color: COLORS.GREY_B,
        })).moveTo([colXs[c], ry]);
        maskOverlays.add(new VGroup(slot, nanLbl));
      } else {
        keptBars.add(bar);
      }
    }

    const yBw = Math.max(0.18, rowData[r].y * 0.96);
    const yBar = new Rectangle({
      width: yBw,
      height: barH,
      fillColor: COLORS.ORANGE,
      fillOpacity: 0.82,
      strokeWidth: 0,
    }).moveTo([yColX - 0.48 + yBw / 2, ry]);

    if (isQ) {
      barsToMask.push(yBar);
      const qMark = flattenTex(await Tex.create(String.raw`\mathbf{?}`, {
        fontSize: 28, color: COLORS.YELLOW,
      })).moveTo([yColX, ry]);
      maskOverlays.add(qMark);
    } else {
      keptBars.add(yBar);
    }
  }

  const tblBotY = firstRowY - (rowData.length - 1) * rowStep - rowH / 2;
  tblStatic.add(new Line([divX, hdrY + 0.14], [divX, tblBotY], {
    strokeColor: COLORS.GREY_E, strokeWidth: 1.6,
  }));

  const initialMaskedGroup = new VGroup(...barsToMask);

  // 1) Glide & shrink DAG left; sample full synthetic table on right
  await s.play(
    dagFull.animate.scale(0.56).moveTo([-4.25, 0.00]),
    new GrowArrow(sampleArrow),
    new ShowPassingFlash(samplePulse, { timeWidth: 0.55 }),
    new FadeIn(tblStatic, { shift: [0.16, 0] }),
    new FadeIn(keptBars, { shift: [0.16, 0] }),
    new FadeIn(initialMaskedGroup, { shift: [0.16, 0] }),
    { runTime: 0.95 },
  );

  // 2) Mask scattered feature cells (NaN) + query targets (?)
  await s.play(
    new FadeOut(initialMaskedGroup),
    new LaggedStart(
      ...maskOverlays.submobjects.map((m) => new FadeIn(m, { scale: 0.78 })),
      { lagRatio: 0.10 },
    ),
    { runTime: 0.80 },
  );

  // =========================================================================
  // CLICK 5: Table -> Millions of Synthetic Tables -> Transformer -> Demo PDF
  // (One seamless continuous choreography, ~2.7 s total)
  // =========================================================================
  await s.next();

  const synthTableGroup = new VGroup(tblStatic, keptBars, maskOverlays);

  const PIPE_Y = -0.05;
  const arrow1 = new Arrow([-2.90, PIPE_Y], [-1.96, PIPE_Y], {
    buff: 0, thickness: 2.4, fillColor: COLORS.GREY_B,
  });

  // Sculptural 2D Transformer architecture block at center (echoes Slide 1 aesthetic)
  const tfCard = new Rectangle({
    width: 3.60,
    height: 2.52,
    fillColor: COLORS.GREY_E,
    fillOpacity: 0.22,
    strokeColor: COLORS.GREY_D,
    strokeWidth: 1.5,
  }).moveTo([0, PIPE_Y]);
  const tfHeader = flattenTex(await TexText.create("Transformer", {
    fontSize: 25, color: COLORS.WHITE,
  })).moveTo([0, 1.48]);

  const streamYs = [PIPE_Y + 0.72, PIPE_Y + 0.24, PIPE_Y - 0.24, PIPE_Y - 0.72];
  const tfStreams = new VGroup();
  const tfFlashesA = [];
  const tfFlashesB = [];
  for (let i = 0; i < streamYs.length; i++) {
    const sy = streamYs[i];
    const isQuery = i === 3;
    const ln = new Line([-1.52, sy], [1.52, sy], {
      strokeColor: isQuery ? COLORS.GREY_A : COLORS.GREY_D,
      strokeWidth: isQuery ? 1.8 : 1.3,
    });
    tfStreams.add(ln);
    tfFlashesA.push(new Line([-1.52, sy], [1.52, sy], {
      strokeColor: isQuery ? COLORS.YELLOW : COLORS.BLUE,
      strokeWidth: 3.2,
    }));
    tfFlashesB.push(new Line([-1.52, sy], [1.52, sy], {
      strokeColor: isQuery ? COLORS.YELLOW : COLORS.BLUE,
      strokeWidth: 3.2,
    }));
  }

  // Two stacked 2D attention layers with subtle crisscross arcs + token dots
  const tfLayers = new VGroup();
  const layerXs = [-0.55, 0.55];
  for (const lx of layerXs) {
    tfLayers.add(new Rectangle({
      width: 0.76,
      height: 1.98,
      fillColor: COLORS.BLUE_A,
      fillOpacity: 0.20,
      strokeColor: COLORS.BLUE_B,
      strokeWidth: 1.4,
    }).moveTo([lx, PIPE_Y]));

    const pairs = [[0, 2], [1, 3], [0, 3], [1, 2]];
    for (const [r1, r2] of pairs) {
      const isQ = r2 === 3;
      tfLayers.add(new Line([lx - 0.16, streamYs[r1]], [lx + 0.16, streamYs[r2]], {
        pathArc: isQ ? -0.45 : 0.40,
        strokeColor: isQ ? COLORS.GREY_A : COLORS.BLUE_D,
        strokeWidth: isQ ? 1.6 : 1.2,
        strokeOpacity: isQ ? 0.75 : 0.48,
      }));
    }
    for (let r = 0; r < 4; r++) {
      tfLayers.add(new Dot({
        point: [lx, streamYs[r]],
        radius: r === 3 ? 0.055 : 0.045,
        fillColor: r === 3 ? COLORS.YELLOW : COLORS.BLUE,
      }));
    }
  }
  // Input embed and output projection column nodes
  for (let r = 0; r < 4; r++) {
    tfLayers.add(
      new Dot({ point: [-1.42, streamYs[r]], radius: 0.045, fillColor: COLORS.GREY_B }),
      new Dot({ point: [1.42, streamYs[r]], radius: 0.045, fillColor: r === 3 ? COLORS.YELLOW : COLORS.GREY_B }),
    );
  }
  const tfGroup = new VGroup(tfCard, tfStreams, tfLayers, tfHeader);

  const arrow2 = new Arrow([1.96, PIPE_Y], [2.72, PIPE_Y], {
    buff: 0, thickness: 2.4, fillColor: COLORS.BLUE,
  });

  // 6 varied-size miniature synthetic tables cleanly framing above & below main table
  const warmTint = interpolateColor(COLORS.ORANGE, COLORS.BLACK, 0.65);
  const miniSpecs = [
    { center: [-5.62, 1.14], width: 0.96, height: 0.50, tint: COLORS.PURPLE_A, barColor: COLORS.PURPLE, seed: 1 },
    { center: [-4.42, 1.16], width: 1.12, height: 0.44, tint: COLORS.TEAL_A, barColor: COLORS.TEAL_D, seed: 2 },
    { center: [-3.22, 1.12], width: 0.88, height: 0.50, tint: COLORS.GREEN_A, barColor: COLORS.GREEN, seed: 3 },
    { center: [-5.60, -1.24], width: 1.04, height: 0.46, tint: warmTint, barColor: COLORS.ORANGE, seed: 4 },
    { center: [-4.40, -1.26], width: 1.08, height: 0.50, tint: COLORS.BLUE_A, barColor: COLORS.BLUE, seed: 5 },
    { center: [-3.22, -1.22], width: 0.86, height: 0.48, tint: COLORS.PURPLE_A, barColor: COLORS.BLUE_D, seed: 6 },
  ];
  const miniTables = new VGroup(...miniSpecs.map((sp) => buildMiniTable(sp)));
  const millionsLbl = flattenTex(await TexText.create("Millions of synthetic tables", {
    fontSize: 21, color: COLORS.GREY_A,
  })).moveTo([-4.42, 1.62]);

  // Right: Demo probability distribution p(y) + vertical dashed y_true
  const pdfCx = 4.55;
  const pdfHeader = flattenTex(await Tex.create("p(y)", {
    fontSize: 27, color: COLORS.BLUE_E,
  })).moveTo([pdfCx, 1.48]);

  const pdfAxes = new Axes({
    xRange: [0, 2.0, 0.5],
    yRange: [0, 1.2, 0.5],
    width: 3.30,
    height: 1.85,
    axisConfig: {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.7,
      includeTip: false,
      tickSize: 0.05,
    },
  }).moveTo([pdfCx, PIPE_Y - 0.12]);
  pdfAxes.yAxis.setStroke(COLORS.GREY_C, 0, 0);

  const pdf1Fn = (v) =>
    1.04 * Math.exp(-0.5 * ((v - 0.80) / 0.22) ** 2) +
    0.18 * Math.exp(-0.5 * ((v - 1.26) / 0.28) ** 2);
  const pdf1 = buildPdfShapes(pdfAxes, pdf1Fn);

  const yTrue1Val = 0.88;
  const yTrue1Bot = pdfAxes.c2p(yTrue1Val, 0);
  const yTrue1Top = pdfAxes.c2p(yTrue1Val, pdf1Fn(yTrue1Val));
  const yTrueLine = new DashedLine(yTrue1Bot, yTrue1Top, {
    strokeColor: COLORS.YELLOW, strokeWidth: 2.2, dashLength: 0.08,
  });
  const yTrueDot = new Dot({
    point: yTrue1Top, radius: 0.068, fillColor: COLORS.YELLOW,
  });
  const yTrueLbl = flattenTex(await Tex.create(String.raw`y_{\mathrm{true}}`, {
    fontSize: 20, color: COLORS.YELLOW,
  })).moveTo([yTrue1Top[0] + 0.44, yTrue1Top[1] + 0.14]);

  // Target bimodal PDF (exact same 80-point makeSmooth vertex count as pdf1 for silky 60 fps Transform)
  const pdf2Fn = (v) =>
    0.92 * Math.exp(-0.5 * ((v - 0.58) / 0.16) ** 2) +
    0.58 * Math.exp(-0.5 * ((v - 1.38) / 0.18) ** 2);
  const pdf2 = buildPdfShapes(pdfAxes, pdf2Fn);

  const yTrue2Val = 1.34;
  const yTrue2Bot = pdfAxes.c2p(yTrue2Val, 0);
  const yTrue2Top = pdfAxes.c2p(yTrue2Val, pdf2Fn(yTrue2Val));
  const yTrueLine2 = new DashedLine(yTrue2Bot, yTrue2Top, {
    strokeColor: COLORS.YELLOW, strokeWidth: 2.2, dashLength: 0.08,
  });

  // 1) Fade out DAG, glide table left, reveal central Transformer
  await s.play(
    new FadeOut(dagFull),
    new FadeOut(sampleArrow),
    synthTableGroup.animate.scale(0.46).moveTo([-4.45, PIPE_Y]),
    new GrowArrow(arrow1),
    new FadeIn(tfGroup, { scale: 0.94 }),
    new GrowArrow(arrow2),
    { runTime: 0.85 },
  );

  // 2) Fan out millions of synthetic tables, pulse through Transformer, draw demo p(y)
  await s.play(
    new LaggedStart(
      ...miniTables.submobjects.map((m) => new FadeIn(m, { shift: [0.20, 0], scale: 0.85 })),
      { lagRatio: 0.07 },
    ),
    new FadeIn(millionsLbl, { shift: [0, 0.08] }),
    ...tfFlashesA.map((f) => new ShowPassingFlash(f, { timeWidth: 0.50 })),
    new FadeIn(pdfHeader, { shift: [0, 0.10] }),
    new ShowCreation(pdfAxes.xAxis),
    new FadeIn(pdf1.area),
    new ShowCreation(pdf1.curve),
    new ShowCreation(yTrueLine),
    new FadeIn(yTrueDot, { scale: 0.5 }),
    new FadeIn(yTrueLbl, { shift: [0, 0.08] }),
    { runTime: 0.90 },
  );

  // 3) Second flow pulse morphs demo p(y) from skewed unimodal -> bimodal
  await s.play(
    ...tfFlashesB.map((f) => new ShowPassingFlash(f, { timeWidth: 0.50 })),
    new Transform(pdf1.area, pdf2.area),
    new Transform(pdf1.curve, pdf2.curve),
    new Transform(yTrueLine, yTrueLine2),
    yTrueDot.animate.moveTo(yTrue2Top),
    yTrueLbl.animate.moveTo([yTrue2Top[0] + 0.36, yTrue2Top[1] + 0.24]),
    { runTime: 0.95 },
  );

  // =========================================================================
  // CLICK 6: Lift Pipeline Slightly + Color-Coded Bayesian Predictive Proxy
  // =========================================================================
  await s.next();

  const liftDy = 0.48;
  const pipelineLift = new VGroup(
    miniTables, synthTableGroup, millionsLbl, arrow1, tfGroup, arrow2,
    pdfHeader, pdfAxes.xAxis, pdf1.area, pdf1.curve, yTrueLine, yTrueDot, yTrueLbl,
  );

  const bayesHeader = flattenTex(await TexText.create("Bayesian predictive proxy", {
    fontSize: 25, color: COLORS.GREY_B,
  })).moveTo([0, -1.68]);

  const bayesEq = (await Tex.create(
    String.raw`p(y \mid \mathbf{x}_{\mathrm{test}}, \mathcal{D}_{\mathrm{train}}) \approx \int \class{pred}{p(y \mid \mathbf{x}_{\mathrm{test}}, \varphi)}\;\, \class{fit}{p(\mathcal{D}_{\mathrm{train}} \mid \varphi)}\;\, \class{prior}{p(\varphi)}\, d\varphi`,
    {
      fontSize: 36,
      color: COLORS.WHITE,
      t2c: {
        pred: COLORS.GREEN_D,
        fit: COLORS.BLUE_D,
        prior: COLORS.ORANGE,
      },
    },
  )).moveTo([0, -2.50]);

  await s.play(
    pipelineLift.animate.shift([0, liftDy]),
    new FadeIn(bayesHeader, { shift: [0, 0.10] }),
    { runTime: 0.75 },
  );
  await s.play(
    new Write(bayesEq),
    { runTime: 1.05 },
  );
  await s.play(
    new FlashAround(bayesEq, { color: COLORS.BLUE, buff: 0.14, strokeWidth: 2.6 }),
    { runTime: 0.65 },
  );
}
