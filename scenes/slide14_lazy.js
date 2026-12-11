// Slide 15: One API for Every TFM: LAZY
// House light theme, Apple-keynote minimalist aesthetic.
// 3 states = 2 presenter clicks (await s.next() twice).
// Upper-left zone x in [-6.04, -2.04], y in [+0.30, +1.67] is strictly reserved
// for the HTML LAZY logo (assets/logos/lazy-logo.svg).
// Layout: Logo upper-left | Code + Backends upper-right | 4 Badges mid-band |
//         LAZY full form + pip install + GitHub/Docs centered at bottom.
// Strict bounding box: all mobjects inside x in [-6.5, 6.5], y in [-3.30, 2.30].

import {
  COLORS, FadeIn, LaggedStart, LEFT, Line, Polyline, Rectangle, RIGHT,
  SVGPathMobject, ShowCreation, Tex, VGroup, VMobject, smooth,
} from "../motion/index.js";

// Canonical 24x24 GitHub Octocat mark SVG path (screen y-down, flipped to y-up).
const GITHUB_MARK_PATH =
  "M12 0.3C5.37 0.3 0 5.67 0 12.3c0 5.3 3.44 9.8 8.21 11.39" +
  "c0.6 0.11 0.82-0.26 0.82-0.58c0-0.28-0.01-1.04-0.02-2.04" +
  "c-3.34 0.73-4.04-1.61-4.04-1.61c-0.55-1.39-1.33-1.76-1.33-1.76" +
  "c-1.09-0.74 0.08-0.73 0.08-0.73c1.2 0.08 1.84 1.24 1.84 1.24" +
  "c1.07 1.84 2.81 1.3 3.49 1c0.11-0.78 0.42-1.31 0.76-1.61" +
  "c-2.66-0.3-5.47-1.33-5.47-5.93c0-1.31 0.47-2.38 1.24-3.22" +
  "c-0.12-0.3-0.54-1.52 0.12-3.18c0 0 1.01-0.32 3.3 1.23" +
  "c0.96-0.27 1.98-0.4 3-0.4c1.02 0 2.04 0.14 3 0.4" +
  "c2.29-1.55 3.3-1.23 3.3-1.23c0.65 1.65 0.24 2.87 0.12 3.18" +
  "c0.77 0.84 1.23 1.91 1.23 3.22c0 4.61-2.81 5.63-5.48 5.92" +
  "c0.43 0.37 0.82 1.1 0.82 2.22c0 1.61-0.01 2.9-0.01 3.29" +
  "c0 0.32 0.22 0.7 0.83 0.58C20.56 22.09 24 17.59 24 12.3" +
  "C24 5.67 18.63 0.3 12 0.3z";

// Minimal open-book documentation vector icon (24x24 viewBox, y-down).
const DOCS_BOOK_PATH =
  "M2 4.5C2 3.67 2.67 3 3.5 3H9c1.5 0 2.5 0.6 3 1.6C12.5 3.6 13.5 3 15 3" +
  "h5.5C21.33 3 22 3.67 22 4.5v14c0 0.83-0.67 1.5-1.5 1.5H15" +
  "c-1.2 0-2.1 0.4-2.6 1.2h-0.8C11.1 20.4 10.2 20 9 20H3.5" +
  "C2.67 20 2 19.33 2 18.5v-14z" +
  "M4 5v13h5c1.1 0 1.85 0.35 2.25 0.9V6.2C10.8 5.4 10 5 9 5H4z" +
  "M12.75 6.2v12.7c0.4-0.55 1.15-0.9 2.25-0.9h5V5h-5c-1 0-1.8 0.4-2.25 1.2z";

// Merge same-color glyph VMobjects of static Tex/TexText into 1 VMobject per color.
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

export async function lazyPackage(s) {
  // =========================================================================
  // STEP 0: Right Borderless Code Panel (beside HTML LAZY Logo on Left)
  //         + Centered Bottom Block (Full Form, pip install, GitHub & Docs)
  // =========================================================================
  const cardLeft = -1.06;
  const cardRight = 6.28;
  const cardW = cardRight - cardLeft; // 7.34
  const cardCx = (cardLeft + cardRight) / 2; // 2.61
  const cardCy = 0.61;
  const cardH = 1.84; // spans y in [-0.31, +1.53]

  const codeCard = new Rectangle({
    width: cardW,
    height: cardH,
    fillColor: COLORS.GREY_E,
    fillOpacity: 0.28,
    strokeColor: COLORS.GREY_D,
    strokeWidth: 1.0,
    strokeOpacity: 0.65,
  }).moveTo([cardCx, cardCy]);

  const codeX = cardLeft + 0.28; // -0.78
  const codeYs = [1.29, 0.95, 0.61, 0.27, -0.07];
  const codeFont = 22;

  const line1 = flattenTex((await Tex.create(
    String.raw`\class{kw}{\texttt{import}}\;\texttt{lazy}`,
    { fontSize: codeFont, color: COLORS.WHITE, t2c: { kw: COLORS.PURPLE_D } },
  )).moveTo([codeX, codeYs[0]], { alignedEdge: LEFT }));

  const rawLine2 = (await Tex.create(
    String.raw`\texttt{model = lazy.}\class{fn}{\texttt{LazyModel}}\texttt{(}\class{backend}{\texttt{"tabpfn"}}\texttt{, n\_estimators=8)}`,
    {
      fontSize: codeFont,
      color: COLORS.WHITE,
      t2c: { fn: COLORS.BLUE_D, backend: COLORS.GREEN_D },
    },
  )).moveTo([codeX, codeYs[1]], { alignedEdge: LEFT });
  const backendToken = rawLine2.get("backend").copy();
  const line2 = flattenTex(rawLine2);

  const line3 = flattenTex((await Tex.create(
    String.raw`\texttt{model.}\class{fn}{\texttt{fit}}\texttt{(X\_train, y\_train)}\;\;\class{cmt}{\texttt{\# stores context}}`,
    {
      fontSize: codeFont,
      color: COLORS.WHITE,
      t2c: { fn: COLORS.BLUE_D, cmt: COLORS.GREY_C },
    },
  )).moveTo([codeX, codeYs[2]], { alignedEdge: LEFT }));

  const line4 = flattenTex((await Tex.create(
    String.raw`\texttt{y\_pred = model.}\class{fn}{\texttt{predict}}\texttt{(X\_test)}`,
    { fontSize: codeFont, color: COLORS.WHITE, t2c: { fn: COLORS.BLUE_D } },
  )).moveTo([codeX, codeYs[3]], { alignedEdge: LEFT }));

  const line5 = flattenTex((await Tex.create(
    String.raw`\texttt{pdfs = model.}\class{fn}{\texttt{predict\_proba}}\texttt{(X\_test)}`,
    { fontSize: codeFont, color: COLORS.WHITE, t2c: { fn: COLORS.BLUE_D } },
  )).moveTo([codeX, codeYs[4]], { alignedEdge: LEFT }));

  const codeLines = new VGroup(line1, line2, line3, line4, line5);

  const codeMidRule = new Line(
    [cardLeft + 0.24, 0.44],
    [cardRight - 0.24, 0.44],
    { strokeColor: COLORS.GREY_D, strokeWidth: 0.9, strokeOpacity: 0.55 },
  );

  // Center-Bottom Block (x = 0, y in [-3.17, -1.80])
  const taglineY = -1.94;
  const tagline = flattenTex((await Tex.create(
    String.raw`\class{hi}{\textbf{LAZY:}}\;\text{Lazy but Accurate } z \text{ for Yinz}`,
    {
      fontSize: 26,
      color: COLORS.GREY_A,
      t2c: { hi: COLORS.BLUE_E },
    },
  )).moveTo([0, taglineY]));

  const installY = -2.50;
  const installText = flattenTex((await Tex.create(
    String.raw`\class{pr}{\texttt{\$}}\;\texttt{pip install }\class{pkg}{\texttt{'lazy-tfm[all]'}}`,
    {
      fontSize: 24,
      color: COLORS.WHITE,
      t2c: { pr: COLORS.GREY_C, pkg: COLORS.BLUE_E },
    },
  )).moveTo([0, installY]));

  const installPill = new Rectangle({
    width: installText.getWidth() + 0.64,
    height: 0.52,
    fillColor: COLORS.BLUE_A,
    fillOpacity: 0.22,
    strokeColor: COLORS.BLUE,
    strokeWidth: 1.5,
    strokeOpacity: 0.85,
  }).moveTo([0, installY]);

  // Centered bottom links row: GitHub mark + repo · Docs icon + RTD
  const linksY = -3.05;
  const ghIcon = new SVGPathMobject(GITHUB_MARK_PATH, {
    fillColor: COLORS.WHITE,
    fillOpacity: 0.90,
    strokeWidth: 0,
  });
  ghIcon.stretch(-1, 1).setHeight(0.28);

  const ghLink = flattenTex(await Tex.create(
    String.raw`\texttt{github.com/biprateep/lazy-tfm}`,
    { fontSize: 19, color: COLORS.GREY_A },
  ));

  const linkSep = flattenTex(await Tex.create(
    String.raw`\cdot`,
    { fontSize: 24, color: COLORS.GREY_C },
  ));

  const docsIcon = new SVGPathMobject(DOCS_BOOK_PATH, {
    fillColor: COLORS.BLUE_D,
    fillOpacity: 0.90,
    strokeWidth: 0,
  });
  docsIcon.stretch(-1, 1).setHeight(0.24);

  const docsLink = flattenTex(await Tex.create(
    String.raw`\texttt{lazy-tfm.readthedocs.io}`,
    { fontSize: 19, color: COLORS.BLUE_D },
  ));

  const ghPair = new VGroup(ghIcon, ghLink).arrange(RIGHT, { buff: 0.12 });
  const docsPair = new VGroup(docsIcon, docsLink).arrange(RIGHT, { buff: 0.12 });
  const bottomLinksRow = new VGroup(ghPair, linkSep, docsPair)
    .arrange(RIGHT, { buff: 0.24 })
    .moveTo([0, linksY]);

  await s.play(
    new FadeIn(codeCard, { shift: [0, 0.08] }),
    new ShowCreation(codeMidRule),
    new LaggedStart(
      ...codeLines.submobjects.map((ln) => new FadeIn(ln, { shift: [0.10, 0] })),
      { group: codeLines, lagRatio: 0.10 },
    ),
    { runTime: 0.85 },
  );

  await s.play(
    new FadeIn(tagline, { shift: [0, 0.08] }),
    new FadeIn(installPill, { shift: [0, 0.08] }),
    new FadeIn(installText, { shift: [0, 0.08] }),
    new FadeIn(bottomLinksRow, { shift: [0, 0.08] }),
    { runTime: 0.65 },
  );

  // =========================================================================
  // CLICK 1: Highlight "tabpfn" + Smooth Backend Selector Sweep
  // =========================================================================
  await s.next();

  const backendCenter = backendToken.getCenter();
  const backendTop = backendToken.getTop();

  // Clean unflattened highlight box around "tabpfn" in code (drawn smoothly via ShowCreation)
  const tokenPill = new Rectangle({
    width: backendToken.getWidth() + 0.14,
    height: backendToken.getHeight() + 0.10,
    fillOpacity: 0,
    strokeColor: COLORS.YELLOW,
    strokeWidth: 1.8,
    strokeOpacity: 0.92,
  }).moveTo(backendCenter);

  // Five supported backend chips aligned directly above the code panel
  const backends = ["tabpfn", "limix", "kumo", "tabicl", "tabfm"];
  const chipY = 1.98;
  const chipW = 1.28;
  const chipH = 0.42;
  const chipGap = 0.20;
  const totalChipsW = backends.length * chipW + (backends.length - 1) * chipGap;
  const firstChipCx = cardCx - totalChipsW / 2 + chipW / 2;

  const chipBoxes = [];
  const chipGroups = new VGroup();
  for (let i = 0; i < backends.length; i++) {
    const cx = firstChipCx + i * (chipW + chipGap);
    const isActive = i === 0;
    const box = new Rectangle({
      width: chipW,
      height: chipH,
      fillColor: isActive ? COLORS.BLUE_A : COLORS.GREY_E,
      fillOpacity: isActive ? 0.28 : 0.34,
      strokeColor: isActive ? COLORS.BLUE : COLORS.GREY_D,
      strokeWidth: isActive ? 1.8 : 1.1,
      strokeOpacity: isActive ? 0.90 : 0.75,
    }).moveTo([cx, chipY]);
    const lbl = flattenTex((await Tex.create(
      String.raw`\texttt{${backends[i]}}`,
      { fontSize: 22, color: isActive ? COLORS.BLUE_E : COLORS.GREY_A },
    )).moveTo([cx, chipY]));
    chipBoxes.push(box);
    chipGroups.add(new VGroup(box, lbl));
  }

  // Single continuous polyline connector from "tabpfn" up to the active backend chip
  const connMidY = 1.65;
  const activeChipBottomY = chipY - chipH / 2 - 0.02;
  const connPath = new Polyline(
    [
      [backendCenter[0], backendTop[1] + 0.06],
      [backendCenter[0], connMidY],
      [chipBoxes[0].getCenter()[0], connMidY],
      [chipBoxes[0].getCenter()[0], activeChipBottomY],
    ],
    {
      strokeColor: COLORS.YELLOW,
      strokeWidth: 1.6,
      strokeOpacity: 0.85,
      fillOpacity: 0,
    },
  );

  // Sleek unflattened sliding highlight frame that sweeps smoothly across all 5 backends
  const selectorBox = new Rectangle({
    width: chipW + 0.08,
    height: chipH + 0.08,
    fillOpacity: 0,
    strokeColor: COLORS.YELLOW,
    strokeWidth: 2.5,
  }).moveTo(chipBoxes[0].getCenter());

  await s.play(
    new ShowCreation(tokenPill),
    new ShowCreation(connPath),
    new LaggedStart(
      ...chipGroups.submobjects.map((c) => new FadeIn(c, { shift: [0, -0.08] })),
      { group: chipGroups, lagRatio: 0.09 },
    ),
    { runTime: 0.80 },
  );

  await s.play(new ShowCreation(selectorBox), { runTime: 0.30 });
  await s.play(
    selectorBox.animate.moveTo(chipBoxes[4].getCenter()),
    { runTime: 0.55, rateFunc: smooth },
  );
  await s.play(
    selectorBox.animate.moveTo(chipBoxes[0].getCenter()),
    { runTime: 0.45, rateFunc: smooth },
  );

  // =========================================================================
  // CLICK 2: Four Crisp, Balanced Feature Badges in the Middle Band
  // =========================================================================
  await s.next();

  const badgeW = 4.65;
  const badgeH = 0.44;
  const badgeGapX = 0.36;
  const col1X = -(badgeW + badgeGapX) / 2; // -2.505
  const col2X = (badgeW + badgeGapX) / 2; // +2.505
  const row1Y = -0.76;
  const row2Y = -1.32;

  const badgeSpecs = [
    {
      pos: [col1X, row1Y],
      tex: String.raw`\texttt{scikit-learn}\;\text{API}`,
      fill: COLORS.GREY_E,
      fillOp: 0.34,
      stroke: COLORS.GREY_D,
      textColor: COLORS.GREY_A,
    },
    {
      pos: [col2X, row1Y],
      tex: String.raw`\text{Built-in bagging \& ensembles}`,
      fill: COLORS.BLUE_A,
      fillOp: 0.20,
      stroke: COLORS.BLUE_B,
      textColor: COLORS.BLUE_E,
    },
    {
      pos: [col1X, row2Y],
      tex: String.raw`\text{Common pre- \& post-processing}`,
      fill: COLORS.TEAL_A,
      fillOp: 0.20,
      stroke: COLORS.TEAL_B,
      textColor: COLORS.TEAL_E,
    },
    {
      pos: [col2X, row2Y],
      tex: String.raw`\text{Common interpretability \& CDE metrics}`,
      fill: COLORS.GREEN_A,
      fillOp: 0.18,
      stroke: COLORS.GREEN_B,
      textColor: COLORS.GREEN_E,
    },
  ];

  const featureBadges = new VGroup();
  for (const spec of badgeSpecs) {
    const box = new Rectangle({
      width: badgeW,
      height: badgeH,
      fillColor: spec.fill,
      fillOpacity: spec.fillOp,
      strokeColor: spec.stroke,
      strokeWidth: 1.2,
    }).moveTo(spec.pos);
    const lbl = flattenTex((await Tex.create(spec.tex, {
      fontSize: 20,
      color: spec.textColor,
    })).moveTo(spec.pos));
    featureBadges.add(new VGroup(box, lbl));
  }

  await s.play(
    new LaggedStart(
      ...featureBadges.submobjects.map((b) => new FadeIn(b, { shift: [0, 0.10] })),
      { group: featureBadges, lagRatio: 0.14 },
    ),
    { runTime: 0.85 },
  );
}
