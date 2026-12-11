// Slide 8: "Next-“Word” Prediction on Tables"
// 2 crisp states (1 await s.next() click), house light theme.
// Visual-first analogy: LLM next-word prediction (top) -> TFM galaxy table PDF (bottom).
// All mobjects strictly inside x in [-6.5, 6.5], y in [-3.30, 2.30].
import {
  Arrow, Axes, COLORS, Dot, FadeIn, GrowArrow, LaggedStart, Line, Polygon,
  Rectangle, ShowCreation, Tex, TexText, TransformFromCopy, VGroup, VMobject,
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

export async function nextWordTables(s) {
  // =========================================================================
  // STEP 0 (Upper Half, y in [-0.08, +2.05]): Enlarged LLM Next-Word Analogy
  // =========================================================================
  const Y_TOP = 0.92;
  const LEFT_X = -6.25;

  const tokenSpecs = [
    { label: "The", w: 0.80, query: false },
    { label: "sun", w: 0.76, query: false },
    { label: "rises", w: 0.96, query: false },
    { label: "in", w: 0.56, query: false },
    { label: "the", w: 0.74, query: false },
    { label: "?", w: 0.74, query: true },
  ];
  const pillGap = 0.12;
  const pillH = 0.84;
  const tokenPills = new VGroup();
  let curX = LEFT_X;
  for (const spec of tokenSpecs) {
    const cx = curX + spec.w / 2;
    const bg = new Rectangle({
      width: spec.w,
      height: pillH,
      fillColor: spec.query ? COLORS.GREY_E : COLORS.BLUE_A,
      fillOpacity: spec.query ? 0.55 : 0.22,
      strokeColor: spec.query ? COLORS.GREY_A : COLORS.BLUE_B,
      strokeWidth: spec.query ? 2.2 : 1.5,
    }).moveTo([cx, Y_TOP]);
    const txt = spec.query
      ? flattenTex(await Tex.create(String.raw`\mathbf{?}`, {
        fontSize: 34, color: COLORS.WHITE,
      })).moveTo([cx, Y_TOP])
      : flattenTex(await TexText.create(spec.label, {
        fontSize: 28, color: COLORS.GREY_A,
      })).moveTo([cx, Y_TOP]);
    tokenPills.add(new VGroup(bg, txt));
    curX += spec.w + pillGap;
  }

  const topArrow1 = new Arrow([-0.94, Y_TOP], [-0.26, Y_TOP], {
    buff: 0, thickness: 2.6, fillColor: COLORS.GREY_B,
  });

  // Spacious minimalist LLM block
  const BOX_CX = 0.86;
  const BOX_W = 2.08;
  const BOX_H = 1.26;
  const llmRect = new Rectangle({
    width: BOX_W,
    height: BOX_H,
    fillColor: COLORS.GREY_E,
    fillOpacity: 0.46,
    strokeColor: COLORS.GREY_B,
    strokeWidth: 2.0,
  }).moveTo([BOX_CX, Y_TOP]);
  const llmTitle = flattenTex(await Tex.create(String.raw`\textbf{LLM}`, {
    fontSize: 32, color: COLORS.WHITE,
  })).moveTo([BOX_CX, Y_TOP + 0.20]);
  const llmSub = flattenTex(await TexText.create("Frozen", {
    fontSize: 22, color: COLORS.GREY_B,
  })).moveTo([BOX_CX, Y_TOP - 0.24]);
  const llmBox = new VGroup(llmRect, llmTitle, llmSub);

  const topArrow2 = new Arrow([2.02, Y_TOP], [2.70, Y_TOP], {
    buff: 0, thickness: 2.6, fillColor: COLORS.GREY_B,
  });

  // Crisp enlarged horizontal probability bar chart
  const barAxisX = 3.92;
  const topDistHeader = flattenTex(await Tex.create(
    String.raw`p(\text{word} \mid \text{context})`,
    { fontSize: 26, color: COLORS.GREY_A },
  )).moveTo([4.66, 1.94]);

  const barAxis = new Line([barAxisX, 0.20], [barAxisX, 1.64], {
    strokeColor: COLORS.GREY_C, strokeWidth: 1.6,
  });

  const wordBars = [
    { word: "east", p: 0.72, color: COLORS.BLUE, op: 0.88, y: 1.36 },
    { word: "morning", p: 0.22, color: COLORS.BLUE_B, op: 0.80, y: 0.92 },
    { word: "sky", p: 0.04, color: COLORS.GREY_D, op: 0.90, y: 0.48 },
  ];
  const maxBarW = 2.28;
  const llmChartGroup = new VGroup(barAxis);
  for (const item of wordBars) {
    const lbl = flattenTex(await TexText.create(item.word, {
      fontSize: 23, color: COLORS.GREY_A,
    }));
    lbl.moveTo([barAxisX - 0.16 - lbl.getWidth() / 2, item.y]);
    const bw = Math.max(0.14, item.p * maxBarW);
    const rect = new Rectangle({
      width: bw,
      height: 0.30,
      fillColor: item.color,
      fillOpacity: item.op,
      strokeWidth: 0,
    }).moveTo([barAxisX + 0.02 + bw / 2, item.y]);
    const val = flattenTex(await Tex.create(item.p.toFixed(2), {
      fontSize: 22,
      color: item.p > 0.5 ? COLORS.BLUE_D : COLORS.GREY_B,
    }));
    val.moveTo([barAxisX + 0.16 + bw + val.getWidth() / 2, item.y]);
    llmChartGroup.add(lbl, rect, val);
  }

  await s.play(
    new LaggedStart(
      ...tokenPills.submobjects.map((p) => new FadeIn(p, { shift: [0, 0.12] })),
      { lagRatio: 0.07 },
    ),
    { runTime: 0.75 },
  );
  await s.play(
    new GrowArrow(topArrow1),
    new FadeIn(llmBox, { scale: 0.94 }),
    new GrowArrow(topArrow2),
    { runTime: 0.70 },
  );
  await s.play(
    new FadeIn(topDistHeader, { shift: [0, 0.10] }),
    new FadeIn(llmChartGroup, { shift: [0.16, 0] }),
    { runTime: 0.70 },
  );

  // =========================================================================
  // CLICK 1 (Lower Half, y in [-3.08, -0.45]): Enlarged Galaxy Table -> TFM -> PDF
  // =========================================================================
  await s.next();

  const bandRule = new Line([-6.25, -0.22], [6.25, -0.22], {
    strokeColor: COLORS.GREY_E, strokeWidth: 1.5,
  });

  // Left: Slide-1-harmonized Galaxy Catalog Table with astronomical colors & visual z_spec spikes
  const Y_BOT = -1.78;
  const tblW = 5.16;
  const tblCx = LEFT_X + tblW / 2;
  const bandLabels = ["u", "g", "r", "i", "z"];
  const bandColors = [
    COLORS.PURPLE,  // u: violet
    COLORS.GREEN,   // g: green
    COLORS.RED,     // r: red
    COLORS.RED_E,   // i: darker red
    COLORS.GREY_A,  // z: charcoal
  ];
  const bandXs = [
    LEFT_X + 0.46,
    LEFT_X + 1.18,
    LEFT_X + 1.90,
    LEFT_X + 2.62,
    LEFT_X + 3.34,
  ];
  const zDivX = LEFT_X + 3.82;
  const zColX = LEFT_X + 4.48;
  const tblHdrY = -0.66;

  const tblGroup = new VGroup();
  for (let b = 0; b < 5; b++) {
    tblGroup.add(flattenTex(await Tex.create(bandLabels[b], {
      fontSize: 28, color: bandColors[b],
    })).moveTo([bandXs[b], tblHdrY]));
  }
  tblGroup.add(flattenTex(await Tex.create(String.raw`z_{\mathrm{spec}}`, {
    fontSize: 26, color: COLORS.GREY_B,
  })).moveTo([zColX, tblHdrY]));
  tblGroup.add(new Line([LEFT_X + 0.08, tblHdrY - 0.24], [LEFT_X + tblW - 0.08, tblHdrY - 0.24], {
    strokeColor: COLORS.GREY_D, strokeWidth: 1.5,
  }));

  const rows = [
    { fluxes: [0.86, 0.96, 0.68, 0.50, 0.36], zVal: 0.30, query: false },
    { fluxes: [0.38, 0.78, 0.96, 0.80, 0.64], zVal: 0.92, query: false },
    { fluxes: [0.16, 0.32, 0.62, 0.94, 0.88], zVal: 1.60, query: false },
    { fluxes: [0.44, 0.82, 0.92, 0.74, 0.58], zVal: null, query: true },
  ];
  const rowH = 0.42;
  const rowStep = 0.50;
  const firstRowY = -1.20;
  const trackHalfW = 0.46;

  for (let r = 0; r < rows.length; r++) {
    const ry = firstRowY - r * rowStep;
    const isQ = rows[r].query;
    tblGroup.add(new Rectangle({
      width: tblW,
      height: rowH,
      fillColor: isQ ? COLORS.GREY_D : COLORS.GREY_E,
      fillOpacity: isQ ? 0.34 : (r % 2 === 0 ? 0.34 : 0.16),
      strokeWidth: 0,
    }).moveTo([tblCx, ry]));
    if (isQ) {
      tblGroup.add(new Rectangle({
        width: 0.08,
        height: rowH,
        fillColor: COLORS.GREY_B,
        fillOpacity: 0.78,
        strokeWidth: 0,
      }).moveTo([LEFT_X + 0.04, ry]));
    }

    const maxBH = 0.28;
    const barW = 0.42;
    const barBaseY = ry - maxBH / 2;
    for (let b = 0; b < 5; b++) {
      const bh = Math.max(0.06, rows[r].fluxes[b] * maxBH);
      tblGroup.add(new Rectangle({
        width: barW,
        height: bh,
        fillColor: bandColors[b],
        fillOpacity: isQ ? 0.92 : 0.74,
        strokeWidth: 0,
      }).moveTo([bandXs[b], barBaseY + bh / 2]));
    }

    // Visual spectroscopic spike indicator (harmonized with Slide 1!)
    if (isQ) {
      tblGroup.add(flattenTex(await Tex.create(String.raw`\mathbf{?}`, {
        fontSize: 34, color: COLORS.WHITE,
      })).moveTo([zColX, ry]));
    } else {
      const trackY = ry - 0.12;
      const trackL = zColX - trackHalfW;
      const trackR = zColX + trackHalfW;
      const zx = trackL + (rows[r].zVal / 2.0) * (2 * trackHalfW);
      const spikeTopY = trackY + 0.24;
      tblGroup.add(
        new Line([trackL, trackY], [trackR, trackY], { strokeColor: COLORS.GREY_D, strokeWidth: 1.5 }),
        new Line([trackL, trackY - 0.036], [trackL, trackY + 0.036], { strokeColor: COLORS.GREY_D, strokeWidth: 1.3 }),
        new Line([trackR, trackY - 0.036], [trackR, trackY + 0.036], { strokeColor: COLORS.GREY_D, strokeWidth: 1.3 }),
        new Polygon(
          [[zx - 0.045, trackY], [zx, spikeTopY], [zx + 0.045, trackY]],
          { fillColor: COLORS.GREY_D, fillOpacity: 0.30, strokeWidth: 0 },
        ),
        new Line([zx, trackY], [zx, spikeTopY], { strokeColor: COLORS.GREY_B, strokeWidth: 2.2 }),
        new Dot({ point: [zx, spikeTopY], radius: 0.044, fillColor: COLORS.GREY_B }),
      );
    }
  }
  const tblBotY = firstRowY - 3 * rowStep - rowH / 2;
  tblGroup.add(new Line([zDivX, tblHdrY + 0.14], [zDivX, tblBotY], {
    strokeColor: COLORS.GREY_E, strokeWidth: 1.6,
  }));

  // Center: Full blue TFM block (distinct from neutral slate-grey LLM above)
  const botArrow1 = new Arrow([-0.94, Y_BOT], [-0.26, Y_BOT], {
    buff: 0, thickness: 2.6, fillColor: COLORS.BLUE_D,
  });
  const tfmRect = new Rectangle({
    width: BOX_W,
    height: BOX_H,
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.32,
    strokeColor: COLORS.BLUE_D,
    strokeWidth: 2.6,
  }).moveTo([BOX_CX, Y_BOT]);
  const tfmTitle = flattenTex(await Tex.create(String.raw`\textbf{TFM}`, {
    fontSize: 32, color: COLORS.BLUE_E,
  })).moveTo([BOX_CX, Y_BOT + 0.20]);
  const tfmSub = flattenTex(await TexText.create("Frozen", {
    fontSize: 22, color: COLORS.BLUE_D,
  })).moveTo([BOX_CX, Y_BOT - 0.24]);
  const tfmBox = new VGroup(tfmRect, tfmTitle, tfmSub);

  // Clean 2-line definition directly underneath the blue TFM box (zero overlap with table/PDF)
  const tfmDef1 = flattenTex(await TexText.create("Tabular Foundation", {
    fontSize: 21, color: COLORS.BLUE_E,
  })).moveTo([BOX_CX, Y_BOT - BOX_H / 2 - 0.28]);
  const tfmDef2 = flattenTex(await TexText.create("Models (TFMs)", {
    fontSize: 21, color: COLORS.BLUE_E,
  })).moveTo([BOX_CX, Y_BOT - BOX_H / 2 - 0.56]);
  const tfmDefGroup = new VGroup(tfmDef1, tfmDef2);

  const botArrow2 = new Arrow([2.02, Y_BOT], [2.70, Y_BOT], {
    buff: 0, thickness: 2.6, fillColor: COLORS.BLUE_D,
  });

  // Right: Large, clean bimodal predictive PDF p(z | x_test, D_train)
  const pdfCx = 4.44;
  const pdfHeader = flattenTex(await Tex.create(
    String.raw`p(z \mid \mathbf{x}_{\mathrm{test}}, \mathcal{D}_{\mathrm{train}})`,
    { fontSize: 25, color: COLORS.BLUE_E },
  )).moveTo([pdfCx, -0.66]);

  const pdfAxes = new Axes({
    xRange: [0, 2.0, 0.5],
    yRange: [0, 1.2, 0.5],
    width: 3.28,
    height: 1.66,
    axisConfig: {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.8,
      includeTip: false,
      tickSize: 0.06,
    },
  }).moveTo([pdfCx, -1.86]);
  pdfAxes.yAxis.setStroke(COLORS.GREY_C, 0, 0);

  const pdfFn = (z) =>
    1.02 * Math.exp(-0.5 * ((z - 0.68) / 0.14) ** 2) +
    0.44 * Math.exp(-0.5 * ((z - 1.44) / 0.17) ** 2);
  const pdfCurve = pdfAxes.getGraph(pdfFn, {
    xRange: [0.02, 1.98, 0.03],
    color: COLORS.BLUE,
    strokeWidth: 4.0,
  });
  const fillPts = [pdfAxes.c2p(0.02, 0)];
  for (let z = 0.02; z <= 1.981; z += 0.04) fillPts.push(pdfAxes.c2p(z, pdfFn(z)));
  fillPts.push(pdfAxes.c2p(1.98, 0));
  const pdfArea = new Polygon(fillPts, {
    fillColor: COLORS.BLUE_A, fillOpacity: 0.36, strokeWidth: 0,
  });

  const baseY = pdfAxes.c2p(0, 0)[1];
  const tickLabels = new VGroup();
  for (const v of [0, 1.0, 2.0]) {
    tickLabels.add(flattenTex(await Tex.create(v.toFixed(1), {
      fontSize: 19, color: COLORS.GREY_C,
    })).moveTo([pdfAxes.c2p(v, 0)[0], baseY - 0.24]));
  }
  const zTag = flattenTex(await Tex.create("z", {
    fontSize: 23, color: COLORS.GREY_B,
  })).moveTo([pdfAxes.c2p(2.0, 0)[0] + 0.18, baseY]);

  await s.play(
    new ShowCreation(bandRule),
    new TransformFromCopy(llmBox, tfmBox),
    new FadeIn(tfmDefGroup, { shift: [0, 0.10] }),
    new FadeIn(tblGroup, { shift: [0, -0.16] }),
    new GrowArrow(botArrow1),
    new GrowArrow(botArrow2),
    { runTime: 0.90 },
  );
  await s.play(
    new FadeIn(pdfHeader, { shift: [0, 0.10] }),
    new ShowCreation(pdfAxes.xAxis),
    new FadeIn(pdfArea),
    new ShowCreation(pdfCurve),
    new FadeIn(tickLabels),
    new FadeIn(zTag),
    { runTime: 0.85 },
  );
}
