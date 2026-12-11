// Slide 1: Cover Visual Motif (Apple-keynote sculptural right-half visual)
// Spans x in [1.15, 6.72], y in [-3.62, 3.60] — generous right-half balance
// paired with the left typography column, zero text clutter on the Transformer.
import {
  Arrow, Axes, Circle, COLORS, DashedLine, Dot, FadeIn, GrowArrow,
  LaggedStart, Line, Polygon, Rectangle, ShowCreation, ShowPassingFlash,
  Tex, VGroup, Write,
} from "../motion/index.js";

export async function cover(s) {
  const cx = 3.92;
  const W = 5.44;
  const leftX = cx - W / 2;   // 1.20
  const rightX = cx + W / 2;  // 6.64

  // =========================================================================
  // STAGE 1 (Top): Clean Borderless Spectral Photometry Table
  // Astronomical filter palette: u (violet), g (green), r (red), i (dark red),
  // z (charcoal black) + visual spectroscopic redshift indicator in z_spec.
  // =========================================================================
  const bandLabels = ["u", "g", "r", "i", "z"];
  const bandColors = [
    COLORS.PURPLE,  // u: violet
    COLORS.GREEN,   // g: green
    COLORS.RED,     // r: red
    COLORS.RED_E,   // i: darker red
    COLORS.GREY_A,  // z: grayish-blackish
  ];
  const bandXs = [
    leftX + 0.50,  // 1.70 (u)
    leftX + 1.28,  // 2.48 (g)
    leftX + 2.06,  // 3.26 (r)
    leftX + 2.84,  // 4.04 (i)
    leftX + 3.62,  // 4.82 (z)
  ];
  const zDivX = leftX + 4.08;  // 5.28
  const zColX = leftX + 4.76;  // 5.96

  const hdrY = 3.44;
  const headerGroup = new VGroup();
  for (let b = 0; b < 5; b++) {
    const lbl = (await Tex.create(bandLabels[b], {
      fontSize: 30, color: bandColors[b],
    })).moveTo([bandXs[b], hdrY]);
    headerGroup.add(lbl);
  }
  const zHdr = (await Tex.create(String.raw`z_{\mathrm{spec}}`, {
    fontSize: 28, color: COLORS.GREY_B,
  })).moveTo([zColX, hdrY]);
  headerGroup.add(zHdr);

  const hdrRule = new Line([leftX + 0.10, hdrY - 0.25], [rightX - 0.10, hdrY - 0.25], {
    strokeColor: COLORS.GREY_D, strokeWidth: 1.5,
  });

  // Physically realistic u, g, r, i, z relative flux profiles (low, mid, high z + query)
  const rows = [
    { fluxes: [0.86, 0.96, 0.68, 0.50, 0.36], zVal: 0.30, query: false },
    { fluxes: [0.38, 0.78, 0.96, 0.80, 0.64], zVal: 0.92, query: false },
    { fluxes: [0.16, 0.32, 0.62, 0.94, 0.88], zVal: 1.60, query: false },
    { fluxes: [0.44, 0.82, 0.92, 0.74, 0.58], zVal: null, query: true },
  ];

  const rowH = 0.34;
  const rowGap = 0.08;
  const firstRowY = 2.94;
  const trackHalfW = 0.48;
  const tableRowsGroup = new VGroup();

  for (let r = 0; r < rows.length; r++) {
    const ry = firstRowY - r * (rowH + rowGap);
    const isQ = rows[r].query;

    // Soft borderless floating row strip (neutral graphite highlight on query row)
    const strip = new Rectangle({
      width: W, height: rowH,
      fillColor: isQ ? COLORS.GREY_D : COLORS.GREY_E,
      fillOpacity: isQ ? 0.32 : (r % 2 === 0 ? 0.32 : 0.14),
      strokeWidth: 0,
    }).moveTo([cx, ry]);
    tableRowsGroup.add(strip);

    // Subtle slate-grey left accent stripe on query row
    if (isQ) {
      const accent = new Rectangle({
        width: 0.075, height: rowH,
        fillColor: COLORS.GREY_B, fillOpacity: 0.72, strokeWidth: 0,
      }).moveTo([leftX + 0.0375, ry]);
      tableRowsGroup.add(accent);
    }

    // Photometric micro-bars in astronomical filter colors
    const maxBarH = 0.23;
    const barW = 0.44;
    const barBaseY = ry - maxBarH / 2;
    for (let b = 0; b < 5; b++) {
      const bh = Math.max(0.05, rows[r].fluxes[b] * maxBarH);
      const bar = new Rectangle({
        width: barW, height: bh,
        fillColor: bandColors[b],
        fillOpacity: isQ ? 0.92 : 0.72,
        strokeWidth: 0,
      }).moveTo([bandXs[b], barBaseY + bh / 2]);
      tableRowsGroup.add(bar);
    }

    // Visual spectroscopic redshift indicator (sharp delta-like spike on [0..2] track)
    // in refined coherent grey, contrasting with the broad bimodal posterior PDF below.
    if (isQ) {
      const qMark = (await Tex.create(String.raw`\mathbf{?}`, {
        fontSize: 33, color: COLORS.GREY_B,
      })).moveTo([zColX, ry]);
      tableRowsGroup.add(qMark);
    } else {
      const trackY = ry - 0.105;
      const trackLeft = zColX - trackHalfW;
      const trackRight = zColX + trackHalfW;
      const track = new Line([trackLeft, trackY], [trackRight, trackY], {
        strokeColor: COLORS.GREY_D, strokeWidth: 1.35,
      });
      const tickL = new Line([trackLeft, trackY - 0.032], [trackLeft, trackY + 0.032], {
        strokeColor: COLORS.GREY_D, strokeWidth: 1.2,
      });
      const tickR = new Line([trackRight, trackY - 0.032], [trackRight, trackY + 0.032], {
        strokeColor: COLORS.GREY_D, strokeWidth: 1.2,
      });
      const tickMid = new Line([zColX, trackY - 0.022], [zColX, trackY + 0.022], {
        strokeColor: COLORS.GREY_E, strokeWidth: 1.0,
      });

      const zx = trackLeft + (rows[r].zVal / 2.0) * (2 * trackHalfW);
      const spikeTopY = trackY + 0.21;
      const spikeBase = new Polygon(
        [[zx - 0.042, trackY], [zx, spikeTopY], [zx + 0.042, trackY]],
        { fillColor: COLORS.GREY_D, fillOpacity: 0.28, strokeWidth: 0 },
      );
      const spikeLine = new Line([zx, trackY], [zx, spikeTopY], {
        strokeColor: COLORS.GREY_B, strokeWidth: 2.0,
      });
      const spikeDot = new Dot({
        point: [zx, spikeTopY], radius: 0.039, fillColor: COLORS.GREY_B,
      });

      tableRowsGroup.add(track, tickL, tickR, tickMid, spikeBase, spikeLine, spikeDot);
    }
  }

  const tableBottomY = firstRowY - 3 * (rowH + rowGap) - rowH / 2;  // 1.51
  const zDiv = new Line([zDivX, hdrY + 0.14], [zDivX, tableBottomY], {
    strokeColor: COLORS.GREY_E, strokeWidth: 1.6,
  });

  // =========================================================================
  // STAGE 2 (Middle): Sculptural Multi-Layer 2D Tabular Transformer
  // Clean stacked translucent layer planes + airy vertical residual streams +
  // harmonious crisscross 2D attention weave. Zero text, zero heavy dark lines!
  // =========================================================================
  const planeW = 5.30;
  const planeH = 1.66;
  const planeCx = 3.85;
  const planeCy = 0.22;  // spans y in [-0.61, 1.05], x in [1.20, 6.50]
  const planeTopY = planeCy + planeH / 2;     // 1.05
  const planeBottomY = planeCy - planeH / 2;  // -0.61

  // Subtle stacked multi-layer depth planes (back -> mid -> front)
  const layerPlanes = new VGroup();
  const stackOffsets = [
    { dx: 0.18, dy: -0.12, fillOp: 0.04, strokeOp: 0.28, sw: 1.0 },
    { dx: 0.09, dy: -0.06, fillOp: 0.08, strokeOp: 0.44, sw: 1.1 },
    { dx: 0.00, dy: 0.00, fillOp: 0.11, strokeOp: 0.65, sw: 1.2 },
  ];
  for (const cfg of stackOffsets) {
    layerPlanes.add(new Rectangle({
      width: planeW, height: planeH,
      fillColor: COLORS.GREY_E, fillOpacity: cfg.fillOp,
      strokeColor: COLORS.GREY_D, strokeWidth: cfg.sw, strokeOpacity: cfg.strokeOp,
    }).moveTo([planeCx + cfg.dx, planeCy + cfg.dy]));
  }

  const latTopY = 0.805;
  const latRowStep = 0.39;
  const latCols = [...bandXs, zColX];
  const nodePos = (r, c) => [latCols[c], latTopY - r * latRowStep];
  const latBottomY = latTopY - 3 * latRowStep;  // -0.365 (symmetric inside plane)

  // Soft hairline connectors descending from table columns into the Transformer
  const dropLines = new VGroup();
  for (let c = 0; c < latCols.length; c++) {
    const isTargetCol = c === 5;
    dropLines.add(new DashedLine(
      [latCols[c], tableBottomY - 0.05],
      [latCols[c], planeTopY],
      {
        strokeColor: isTargetCol ? COLORS.GREY_C : COLORS.GREY_D,
        strokeWidth: isTargetCol ? 1.3 : 1.15,
      },
    ));
  }

  // Whisper-light vertical residual streams threaded cleanly through the layer
  const residualStreams = new VGroup();
  for (let c = 0; c < latCols.length; c++) {
    const isTargetCol = c === 5;
    residualStreams.add(new Line(
      [latCols[c], planeTopY],
      [latCols[c], planeBottomY],
      {
        strokeColor: isTargetCol ? COLORS.GREY_D : COLORS.GREY_E,
        strokeWidth: isTargetCol ? 1.3 : 1.1,
        strokeOpacity: isTargetCol ? 0.72 : 0.78,
      },
    ));
  }
  const targetOutStream = new Line(
    [zColX, latBottomY],
    [zColX, planeBottomY],
    { strokeColor: COLORS.GREY_C, strokeWidth: 1.6, strokeOpacity: 0.85 },
  );
  residualStreams.add(targetOutStream);

  // Curved horizontal (feature-to-feature) attention arcs + subtle multi-head echoes
  const horizArcs = new VGroup();
  const horizEchoArcs = new VGroup();
  const queryFlashes = [];
  for (let r = 0; r < 4; r++) {
    const isQ = r === 3;
    if (isQ) {
      // Every query photometry band attends into the target node in refined airy grey
      const targetArcs = [
        [0, 5, -0.26], [1, 5, -0.30], [2, 5, -0.34], [3, 5, -0.38], [4, 5, -0.44],
      ];
      for (const [c1, c2, arcAmt] of targetArcs) {
        const arc = new Line(nodePos(r, c1), nodePos(r, c2), {
          pathArc: arcAmt,
          strokeColor: COLORS.GREY_B,
          strokeWidth: 1.45,
          strokeOpacity: 0.56,
        });
        horizArcs.add(arc);
        if (c1 === 0 || c1 === 2) {
          queryFlashes.push(arc.copy().setStroke(COLORS.GREY_B, 2.6, 0.9));
        }
      }
      // Subtle intra-feature query arcs
      for (const [c1, c2] of [[0, 2], [1, 3], [2, 4]]) {
        horizEchoArcs.add(new Line(nodePos(r, c1), nodePos(r, c2), {
          pathArc: -0.40,
          strokeColor: COLORS.GREY_C,
          strokeWidth: 1.0,
          strokeOpacity: 0.30,
        }));
      }
    } else {
      const pairs = [[0, 2], [1, 3], [2, 4], [3, 5], [0, 4], [1, 5]];
      for (const [c1, c2] of pairs) {
        horizArcs.add(new Line(nodePos(r, c1), nodePos(r, c2), {
          pathArc: 0.36,
          strokeColor: COLORS.BLUE_B,
          strokeWidth: 1.25,
          strokeOpacity: 0.44,
        }));
      }
      // Multi-head secondary harmonic echo arcs
      for (const [c1, c2] of [[0, 3], [2, 5]]) {
        horizEchoArcs.add(new Line(nodePos(r, c1), nodePos(r, c2), {
          pathArc: 0.48,
          strokeColor: COLORS.BLUE_A,
          strokeWidth: 0.95,
          strokeOpacity: 0.35,
        }));
      }
    }
  }

  // Curved vertical (in-context sample) attention fibers: Train -> Query
  const vertArcs = new VGroup();
  const vertEchoArcs = new VGroup();
  const vertFlashes = [];
  for (let c = 0; c < 6; c++) {
    const isTargetCol = c === 5;
    for (let r = 0; r < 3; r++) {
      const arc = new Line(nodePos(r, c), nodePos(3, c), {
        pathArc: isTargetCol ? -0.34 : (c % 2 === 0 ? 0.26 : -0.26),
        strokeColor: isTargetCol ? COLORS.GREY_B : COLORS.BLUE_D,
        strokeWidth: isTargetCol ? 1.85 : 1.4,
        strokeOpacity: isTargetCol ? 0.62 : 0.44,
      });
      vertArcs.add(arc);
      if (isTargetCol || c === 1 || c === 3) {
        vertFlashes.push(
          arc.copy().setStroke(isTargetCol ? COLORS.GREY_B : COLORS.BLUE, isTargetCol ? 2.9 : 2.5, 0.9),
        );
      }
    }
    // Delicate multi-head twin fiber for depth & Transformer rhythm
    vertEchoArcs.add(new Line(nodePos(0, c), nodePos(3, c), {
      pathArc: isTargetCol ? 0.24 : (c % 2 === 0 ? -0.36 : 0.36),
      strokeColor: isTargetCol ? COLORS.GREY_C : COLORS.BLUE_B,
      strokeWidth: isTargetCol ? 1.0 : 0.95,
      strokeOpacity: isTargetCol ? 0.32 : 0.26,
    }));
  }

  // Token nodes: all 5 photometric columns carry the exact astronomical filter colors;
  // query row feature nodes get a refined soft grey ring; target has a soft grey halo.
  const nodes = new VGroup();
  for (let r = 0; r < 4; r++) {
    const isQ = r === 3;
    for (let c = 0; c < 6; c++) {
      const isTarget = isQ && c === 5;
      const p = nodePos(r, c);
      if (isTarget) {
        nodes.add(new Circle({
          radius: 0.16, arcCenter: p,
          strokeColor: COLORS.GREY_B, strokeWidth: 2.0,
          fillColor: COLORS.GREY_E, fillOpacity: 0.45,
        }));
        nodes.add(new Dot({ point: p, radius: 0.068, fillColor: COLORS.GREY_B }));
      } else if (isQ) {
        nodes.add(new Circle({
          radius: 0.095, arcCenter: p,
          strokeColor: COLORS.GREY_C, strokeWidth: 1.35,
          fillColor: COLORS.BLACK, fillOpacity: 1.0,
        }));
        nodes.add(new Dot({ point: p, radius: 0.064, fillColor: bandColors[c] }));
      } else {
        nodes.add(new Dot({
          point: p,
          radius: 0.062,
          fillColor: c === 5 ? COLORS.BLUE_D : bandColors[c],
        }));
      }
    }
  }

  // =========================================================================
  // STAGE 3 (Bottom): Wide & Tall Bimodal Posterior p(z | x_*, D_train)
  // Sleek harmonious grey flow arrow + grey dashed z_true vertical line & dot.
  // =========================================================================
  const flowArrow = new Arrow(
    [zColX, planeBottomY - 0.06],
    [zColX, -1.38],
    { buff: 0, fillColor: COLORS.GREY_B, thickness: 2.6, strokeWidth: 0 },
  );

  const axes = new Axes({
    xRange: [0, 2.0, 0.5],
    yRange: [0, 1.25, 0.5],
    width: W,
    height: 1.98,
    axisConfig: {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.9,
      includeTip: false,
      tickSize: 0.065,
    },
  }).moveTo([cx, -1.96]);

  // Open minimalist horizontal baseline (hide vertical y-axis spine)
  axes.yAxis.setStroke(COLORS.GREY_C, 0, 0);

  const pdfFn = (z) =>
    1.04 * Math.exp(-0.5 * ((z - 0.66) / 0.145) ** 2) +
    0.38 * Math.exp(-0.5 * ((z - 1.42) / 0.17) ** 2);

  const curve = axes.getGraph(pdfFn, {
    xRange: [0.02, 1.98, 0.015],
    color: COLORS.BLUE,
    strokeWidth: 4.4,
  });

  const fillPts = [axes.c2p(0.02, 0)];
  for (let z = 0.02; z <= 1.981; z += 0.03) {
    fillPts.push(axes.c2p(z, pdfFn(z)));
  }
  fillPts.push(axes.c2p(1.98, 0));
  const area = new Polygon(fillPts, {
    fillColor: COLORS.BLUE_A, fillOpacity: 0.36, strokeWidth: 0,
  });

  // Refined grey dashed vertical line + dot marking true redshift z_true
  const zTrue = 0.66;
  const truePt = axes.c2p(zTrue, pdfFn(zTrue));
  const trueLine = new DashedLine(axes.c2p(zTrue, 0), truePt, {
    strokeColor: COLORS.GREY_B, strokeWidth: 2.0, strokeOpacity: 0.85,
  });
  const trueDot = new Dot({
    point: truePt, radius: 0.072, fillColor: COLORS.GREY_B,
  });
  const trueLabel = (await Tex.create(String.raw`z_{\mathrm{true}}`, {
    fontSize: 24, color: COLORS.GREY_B,
  })).moveTo([truePt[0] - 0.56, truePt[1] - 0.08]);

  // Crisp numeric ticks on baseline, generously separated from axis title below
  const baseY = axes.c2p(0, 0)[1];
  const xTickLabels = new VGroup();
  for (const val of [0, 0.5, 1.0, 1.5, 2.0]) {
    const t = (await Tex.create(val.toFixed(1), {
      fontSize: 21, color: COLORS.GREY_C,
    })).moveTo([axes.c2p(val, 0)[0], baseY - 0.25]);
    xTickLabels.add(t);
  }

  const pdfLabel = (await Tex.create(
    String.raw`p(z \mid \mathbf{x}_{\mathrm{test}}, \mathcal{D}_{\mathrm{train}})`,
    { fontSize: 30, color: COLORS.BLUE_E },
  )).moveTo([cx + 0.86, -1.64]);

  const zAxisLabel = (await Tex.create(String.raw`\text{Redshift } z`, {
    fontSize: 25, color: COLORS.GREY_B,
  })).moveTo([cx, baseY - 0.60]);

  // =========================================================================
  // Smooth Keynote Animation Choreography (all plays cleanly on Step 0)
  // =========================================================================
  await s.play(
    new FadeIn(headerGroup, { shift: [0, -0.1] }),
    new ShowCreation(hdrRule),
    new ShowCreation(zDiv),
    new FadeIn(tableRowsGroup, { shift: [0, -0.12] }),
    { runTime: 0.85 },
  );
  await s.play(
    new LaggedStart(...layerPlanes.submobjects.map((p) => new FadeIn(p, { shift: [0, -0.08] })), { lagRatio: 0.14 }),
    new ShowCreation(dropLines, { lagRatio: 0.05 }),
    new ShowCreation(residualStreams, { lagRatio: 0.04 }),
    new LaggedStart(...nodes.submobjects.map((n) => new FadeIn(n, { scale: 0.5 })), { lagRatio: 0.015 }),
    { runTime: 0.75 },
  );
  await s.play(
    new ShowCreation(horizEchoArcs, { lagRatio: 0.02 }),
    new ShowCreation(horizArcs, { lagRatio: 0.02 }),
    new ShowCreation(vertEchoArcs, { lagRatio: 0.03 }),
    new ShowCreation(vertArcs, { lagRatio: 0.03 }),
    { runTime: 0.9 },
  );
  s.bringToFront(nodes);
  await s.play(
    ...vertFlashes.map((f) => new ShowPassingFlash(f, { timeWidth: 0.45 })),
    ...queryFlashes.map((f) => new ShowPassingFlash(f, { timeWidth: 0.45 })),
    new GrowArrow(flowArrow),
    new ShowCreation(axes.xAxis),
    new FadeIn(xTickLabels),
    new FadeIn(zAxisLabel),
    { runTime: 0.85 },
  );
  await s.play(
    new FadeIn(area),
    new ShowCreation(curve),
    new ShowCreation(trueLine),
    new FadeIn(trueDot, { scale: 0.5 }),
    new FadeIn(trueLabel, { shift: [0, 0.06] }),
    new Write(pdfLabel),
    { runTime: 1.0 },
  );
}
