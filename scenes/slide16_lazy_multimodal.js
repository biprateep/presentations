// Slide 17: "Multimodal TFMs in LAZY (Experimental)"
// Apple-keynote clean code + animated multimodal argument highlight sweep.
// Strictly inside x in [-6.4, 6.4], y in [-3.15, 2.20]; scalar strokeWidth only.
// 2 states (1 click):
//   Step 0: Clean hairline LAZY multimodal code panel (NO blue vertical bar) + "Experimental in LAZY" badge
//   Click 1: Crisp unfilled highlight box glides across each multimodal argument in the code
//            (images, spectra, time_series, text, X_multimodal), lighting up its matching
//            color-coded modality pill and firing passing flashes into smooth p(z | x_test) + repo link
import {
  Arrow, Axes, Circle, COLORS, DashedLine, Dot, FadeIn, FadeOut, GrowArrow,
  LaggedStart, LEFT, Line, Polygon, Rectangle, ShowCreation, ShowPassingFlash,
  Tex, TexText, Transform, VGroup, VMobject, makeSmooth,
} from "../motion/index.js";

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

// Smooth cubic Bezier S-curve connector with horizontal tangents
function makeSCurve(p0, p1, color, strokeWidth = 1.9, strokeOpacity = 0.72) {
  const mx = (p0[0] + p1[0]) / 2;
  const c1 = [mx, p0[1]];
  const c2 = [mx, p1[1]];
  const pts = [];
  const n = 22;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([
      u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
      u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
    ]);
  }
  const mob = new VMobject({
    strokeColor: color, strokeWidth, strokeOpacity, fillOpacity: 0,
  });
  mob.startNewPath(pts[0]);
  for (let i = 1; i < pts.length; i++) mob.addLineTo(pts[i]);
  return makeSmooth(mob);
}

// Measure a tagged sub-expression before flattening, with a safe fallback box
function boxMetrics(rawTex, key, fallbackCenter, fallbackW = 1.8, fallbackH = 0.30) {
  const part = rawTex.get(key);
  if (part && part.submobjects.length > 0) {
    return {
      center: part.getCenter(),
      width: part.getWidth() + 0.16,
      height: Math.max(0.28, part.getHeight() + 0.12),
    };
  }
  return { center: fallbackCenter, width: fallbackW, height: fallbackH };
}

export async function lazyMultimodal(s) {
  // =========================================================================
  // STEP 0: Clean Apple-Minimalist Code Panel (NO blue vertical accent bar!)
  // =========================================================================
  const cardLeft = -6.30;
  const cardRight = 0.56;
  const cardW = cardRight - cardLeft;   // 6.86
  const cardCx = (cardLeft + cardRight) / 2;  // -2.87
  const cardCy = -0.44;
  const cardH = 3.74;  // y in [-2.31, +1.43]

  const expBadgeText = flattenTex((await Tex.create(
    String.raw`\textbf{Experimental in LAZY}`,
    { fontSize: 21, color: COLORS.BLUE_E },
  )).moveTo([cardLeft + 1.58, 1.84]));

  const expBadgeBox = new Rectangle({
    width: 3.16, height: 0.44,
    fillColor: COLORS.BLUE_A, fillOpacity: 0.22,
    strokeColor: COLORS.BLUE_D, strokeWidth: 1.3,
  }).moveTo(expBadgeText.getCenter());

  // Clean subtle light-grey card surface (no side accent bar)
  const codeCard = new Rectangle({
    width: cardW, height: cardH,
    fillColor: COLORS.GREY_E, fillOpacity: 0.26,
    strokeColor: COLORS.GREY_D, strokeWidth: 1.15, strokeOpacity: 0.78,
  }).moveTo([cardCx, cardCy]);

  const codeX = cardLeft + 0.28;  // -6.02
  const codeFont = 21;
  const codeYs = [1.04, 0.54, 0.08, -0.38, -0.92, -1.46, -1.94];

  const line1 = flattenTex((await Tex.create(
    String.raw`\class{kw}{\texttt{import}}\;\texttt{lazy}`,
    { fontSize: codeFont, color: COLORS.WHITE, t2c: { kw: COLORS.PURPLE_D } },
  )).moveTo([codeX, codeYs[0]], { alignedEdge: LEFT }));

  const line2 = flattenTex((await Tex.create(
    String.raw`\texttt{enc = lazy.}\class{fn}{\texttt{Tabularizer}}\texttt{(}`,
    { fontSize: codeFont, color: COLORS.WHITE, t2c: { fn: COLORS.BLUE_D } },
  )).moveTo([codeX, codeYs[1]], { alignedEdge: LEFT }));

  const rawLine3 = (await Tex.create(
    String.raw`\texttt{\ \ }\class{argImg}{\texttt{images=}\class{img}{\texttt{"dinov2"}}}\texttt{, }\class{argSpec}{\texttt{spectra=}\class{spec}{\texttt{"astroclip"}}}\texttt{,}`,
    {
      fontSize: codeFont,
      color: COLORS.WHITE,
      t2c: { img: COLORS.PURPLE, spec: COLORS.GREEN },
    },
  )).moveTo([codeX, codeYs[2]], { alignedEdge: LEFT });
  const mImg = boxMetrics(rawLine3, "argImg", [codeX + 1.25, codeYs[2]], 2.15, 0.32);
  const mSpec = boxMetrics(rawLine3, "argSpec", [codeX + 4.10, codeYs[2]], 2.45, 0.32);
  const line3 = flattenTex(rawLine3);

  const rawLine4 = (await Tex.create(
    String.raw`\texttt{\ \ }\class{argTs}{\texttt{time\_series=}\class{ts}{\texttt{"chronos"}}}\texttt{, }\class{argTxt}{\texttt{text=}\class{txt}{\texttt{"minilm"}}}\texttt{)}`,
    {
      fontSize: codeFont,
      color: COLORS.WHITE,
      t2c: { ts: COLORS.BLUE, txt: COLORS.ORANGE },
    },
  )).moveTo([codeX, codeYs[3]], { alignedEdge: LEFT });
  const mTs = boxMetrics(rawLine4, "argTs", [codeX + 1.65, codeYs[3]], 2.85, 0.32);
  const mTxt = boxMetrics(rawLine4, "argTxt", [codeX + 4.55, codeYs[3]], 1.95, 0.32);
  const line4 = flattenTex(rawLine4);

  const line5 = flattenTex((await Tex.create(
    String.raw`\texttt{model = lazy.}\class{fn}{\texttt{LazyModel}}\texttt{(}\class{mdl}{\texttt{"limix"}}\texttt{, tabularizer=enc)}`,
    {
      fontSize: codeFont,
      color: COLORS.WHITE,
      t2c: { fn: COLORS.BLUE_D, mdl: COLORS.RED },
    },
  )).moveTo([codeX, codeYs[4]], { alignedEdge: LEFT }));

  const codeDivider = new Line(
    [cardLeft + 0.26, -1.19],
    [cardRight - 0.26, -1.19],
    { strokeColor: COLORS.GREY_D, strokeWidth: 0.9, strokeOpacity: 0.55 },
  );

  const rawLine6 = (await Tex.create(
    String.raw`\texttt{model.}\class{fn}{\texttt{fit}}\texttt{(}\class{argTab}{\texttt{X\_multimodal}}\texttt{, y\_train)}`,
    { fontSize: codeFont, color: COLORS.WHITE, t2c: { fn: COLORS.BLUE_D } },
  )).moveTo([codeX, codeYs[5]], { alignedEdge: LEFT });
  const mTab = boxMetrics(rawLine6, "argTab", [codeX + 2.15, codeYs[5]], 1.75, 0.32);
  const line6 = flattenTex(rawLine6);

  const line7 = flattenTex((await Tex.create(
    String.raw`\texttt{pdfs = model.}\class{fn}{\texttt{predict\_proba}}\texttt{(X\_test)}`,
    { fontSize: codeFont, color: COLORS.WHITE, t2c: { fn: COLORS.BLUE_D } },
  )).moveTo([codeX, codeYs[6]], { alignedEdge: LEFT }));

  const codeLines = new VGroup(line1, line2, line3, line4, line5, line6, line7);

  await s.play(
    new FadeIn(expBadgeBox, { shift: [0, -0.06] }),
    new FadeIn(expBadgeText, { shift: [0, -0.06] }),
    new FadeIn(codeCard, { shift: [0.06, 0] }),
    new ShowCreation(codeDivider),
    new LaggedStart(...codeLines.submobjects.map((l) => new FadeIn(l, { shift: [0.08, 0] })), { lagRatio: 0.08 }),
    { runTime: 0.95 },
  );

  // =========================================================================
  // CLICK 1: Animated Highlight Sweep Across Multimodal Arguments in Code ->
  // Lights Up Matching Modality Pills & Fires Passing Flashes into p(z|x_test)
  // =========================================================================
  await s.next();

  // Ordered top-to-bottom matching code reading order (zero crossing left connectors!)
  const modalities = [
    { name: "Images",      color: COLORS.PURPLE, y:  1.16, codeY: codeYs[2], box: mImg  },
    { name: "Spectra",     color: COLORS.GREEN,  y:  0.46, codeY: codeYs[2], box: mSpec },
    { name: "Time Series", color: COLORS.BLUE,   y: -0.24, codeY: codeYs[3], box: mTs   },
    { name: "Text",        color: COLORS.ORANGE, y: -0.94, codeY: codeYs[3], box: mTxt  },
    { name: "Tabular",     color: COLORS.GREY_A, y: -1.64, codeY: codeYs[5], box: mTab  },
  ];

  const pillCx = 2.18;
  const pillW = 1.84;  // x in [1.26, 3.10]
  const pillH = 0.46;
  const mergePt = [3.86, -0.24];

  const leftCurves = [];
  const pillGroups = [];
  const rightCurves = [];
  const flashCopies = [];
  const highlightTargets = [];

  for (const m of modalities) {
    const lc = makeSCurve(
      [cardRight + 0.04, m.codeY],
      [pillCx - pillW / 2 - 0.04, m.y],
      m.color, 1.5, 0.48,
    );
    leftCurves.push(lc);

    const pillBox = new Rectangle({
      width: pillW, height: pillH,
      fillColor: COLORS.BLACK, fillOpacity: 0.96,
      strokeColor: m.color, strokeWidth: 1.85,
    }).moveTo([pillCx, m.y]);
    const pillDot = new Dot({
      point: [pillCx - pillW / 2 + 0.22, m.y],
      radius: 0.065, fillColor: m.color,
    });
    const pillLbl = flattenTex((await TexText.create(m.name, {
      fontSize: 20, color: m.color,
    })).moveTo([pillCx + 0.14, m.y]));
    pillGroups.push(new VGroup(pillBox, pillDot, pillLbl));

    const rc = makeSCurve(
      [pillCx + pillW / 2 + 0.04, m.y],
      mergePt,
      m.color, 1.85, 0.72,
    );
    rightCurves.push(rc);
    flashCopies.push(rc.copy().setStroke(m.color, 3.8, 1.0));

    highlightTargets.push(new Rectangle({
      width: m.box.width,
      height: m.box.height,
      fillOpacity: 0,
      strokeColor: m.color,
      strokeWidth: 2.2,
      strokeOpacity: 0.94,
    }).moveTo(m.box.center));
  }

  // Smoothly sweep the crisp unfilled highlight pill across all 5 multimodal arguments
  const codeHighlight = highlightTargets[0].copy();

  await s.play(
    new ShowCreation(codeHighlight),
    new ShowCreation(leftCurves[0]),
    new FadeIn(pillGroups[0], { shift: [0.08, 0] }),
    new ShowCreation(rightCurves[0]),
    new ShowPassingFlash(flashCopies[0], { timeWidth: 0.55 }),
    { runTime: 0.42 },
  );

  for (let i = 1; i < modalities.length; i++) {
    await s.play(
      new Transform(codeHighlight, highlightTargets[i]),
      new ShowCreation(leftCurves[i]),
      new FadeIn(pillGroups[i], { shift: [0.08, 0] }),
      new ShowCreation(rightCurves[i]),
      new ShowPassingFlash(flashCopies[i], { timeWidth: 0.55 }),
      { runTime: 0.40 },
    );
  }

  const mergeArrow = new Arrow(
    [mergePt[0] - 0.04, mergePt[1]],
    [4.18, mergePt[1]],
    { buff: 0, fillColor: COLORS.BLUE_D, thickness: 2.8, strokeWidth: 0 },
  );

  // Right-side smooth high-resolution multimodal posterior p(z | x_test)
  const pdfCx = 5.24;
  const pdfAxes = new Axes({
    xRange: [0, 2.0, 1.0],
    yRange: [0, 1.35, 0.5],
    width: 2.00,
    height: 1.98,
    axisConfig: {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.6,
      includeTip: false,
      tickSize: 0.05,
    },
  }).moveTo([pdfCx, -0.14]);
  pdfAxes.yAxis.setStroke(COLORS.GREY_C, 0, 0);

  const tabOnlyFn = (z) =>
    0.48 * Math.exp(-0.5 * ((z - 0.72) / 0.24) ** 2) +
    0.26 * Math.exp(-0.5 * ((z - 1.44) / 0.22) ** 2);
  const multiFn = (z) =>
    1.22 * Math.exp(-0.5 * ((z - 0.74) / 0.085) ** 2);

  // Smooth dashed grey tabular-only ghost curve (merged single VMobject)
  const ghostCurve = new VMobject({
    strokeColor: COLORS.GREY_C, strokeWidth: 1.5, strokeOpacity: 0.65, fillOpacity: 0,
  });
  for (let i = 0; i < 36; i += 2) {
    const za = 0.06 + (1.88 * i) / 36;
    const zm = 0.06 + (1.88 * (i + 0.5)) / 36;
    const zb = 0.06 + (1.88 * (i + 1)) / 36;
    const pa = pdfAxes.c2p(za, tabOnlyFn(za));
    const pm = pdfAxes.c2p(zm, tabOnlyFn(zm));
    const pb = pdfAxes.c2p(zb, tabOnlyFn(zb));
    if (ghostCurve.points.length) ghostCurve.startNewPath(pa);
    else ghostCurve.points = [pa];
    ghostCurve.addLineTo(pm);
    ghostCurve.addLineTo(pb);
  }

  // High-resolution smooth quadratic Bezier posterior curve & fill
  const sharpCurve = makeSmooth(pdfAxes.getGraph(multiFn, {
    xRange: [0.06, 1.94, 0.025],
    color: COLORS.BLUE, strokeWidth: 3.6,
  }));

  const fillPts = [pdfAxes.c2p(0.06, 0)];
  for (let z = 0.06; z <= 1.941; z += 0.025) fillPts.push(pdfAxes.c2p(z, multiFn(z)));
  fillPts.push(pdfAxes.c2p(1.94, 0));
  const sharpFill = new Polygon(fillPts, {
    fillColor: COLORS.BLUE_A, fillOpacity: 0.38, strokeWidth: 0,
  });

  const truePt = pdfAxes.c2p(0.74, multiFn(0.74));
  const trueLine = new DashedLine(pdfAxes.c2p(0.74, 0), truePt, {
    strokeColor: COLORS.GREY_B, strokeWidth: 1.8,
  });
  const trueDot = new Dot({ point: truePt, radius: 0.058, fillColor: COLORS.GREY_B });

  const pdfTitle = flattenTex((await Tex.create(String.raw`p(z \mid \mathbf{x}_{\mathrm{test}})`, {
    fontSize: 25, color: COLORS.BLUE_E,
  })).moveTo([pdfCx, 1.24]));

  const baseY = pdfAxes.c2p(0, 0)[1];
  const zLbl = flattenTex((await Tex.create("z", {
    fontSize: 21, color: COLORS.GREY_B,
  })).moveTo([pdfCx, baseY - 0.24]));

  // Clean bottom repo link centered at y = -2.88
  const linkRule = new Line([-5.80, -2.56], [5.80, -2.56], {
    strokeColor: COLORS.GREY_E, strokeWidth: 1.2,
  });
  const repoLink = flattenTex((await Tex.create(
    String.raw`\texttt{github.com/biprateep/lazy-tfm}`,
    { fontSize: 23, color: COLORS.GREY_A },
  )).moveTo([0.14, -2.88]));
  const ghX = repoLink.getLeft()[0] - 0.26;
  const ghDot = new Circle({
    radius: 0.105, arcCenter: [ghX, -2.88],
    fillColor: COLORS.GREY_A, fillOpacity: 0.90, strokeWidth: 0,
  });
  const ghInner = new Dot({
    point: [ghX, -2.89], radius: 0.042, fillColor: COLORS.BLACK,
  });

  await s.play(
    new FadeOut(codeHighlight),
    new GrowArrow(mergeArrow),
    new ShowCreation(pdfAxes.xAxis),
    new FadeIn(zLbl),
    new FadeIn(pdfTitle, { shift: [0, -0.06] }),
    new FadeIn(ghostCurve),
    new FadeIn(sharpFill),
    new ShowCreation(sharpCurve),
    new ShowCreation(trueLine),
    new FadeIn(trueDot, { scale: 0.5 }),
    new ShowCreation(linkRule),
    new FadeIn(ghDot),
    new FadeIn(ghInner),
    new FadeIn(repoLink, { shift: [0, 0.05] }),
    { runTime: 0.85 },
  );
}
