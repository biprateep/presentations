// Slide 6: Upcoming Surveys Rely on Photo-z's (Act I · Scale Motivation)
// Coordinates with HTML telescope photos in the top half (y > -0.25).
// Strict bounding box: ALL mobjects inside x in [-6.3, 6.3], y in [-3.15, -0.35].
// 2 crisp states = 1 presenter click (await s.next()).

import {
  Arrow, BackgroundRectangle, COLORS, DashedLine, FadeIn, GrowFromEdge,
  LEFT, Line, Rectangle, ShowCreation, ShowPassingFlash, Tex, VGroup,
  interpolateColor,
} from "../motion/index.js";

// Build a smooth horizontal gradient bar from thin abutting zero-stroke slices.
function makeGradientBar({ xStart, xEnd, yCenter, height, colorA, colorB, nSlices = 28 }) {
  const group = new VGroup();
  const totalW = xEnd - xStart;
  const sliceW = totalW / nSlices;
  for (let i = 0; i < nSlices; i++) {
    const t = nSlices > 1 ? i / (nSlices - 1) : 0;
    const x = xStart + (i + 0.5) * sliceW;
    group.add(new Rectangle({
      width: sliceW + 0.008,
      height,
      fillColor: interpolateColor(colorA, colorB, t),
      fillOpacity: 0.92,
      strokeWidth: 0,
    }).moveTo([x, yCenter]));
  }
  return group;
}

export async function upcomingSurveys(s) {
  // Architectural alignment matching HTML telescope photo edges (left: 144px -> x=-6.04, right: 1776px -> x=+6.04)
  const leftX = -6.04;
  const rightX = 6.04;

  // Horizontal log10 scale: 10^6 .. 10^10+ across x in [-2.45, +4.65]
  const axisX0 = -2.45;
  const decadeW = 1.62;
  const xOfLog = (logN) => axisX0 + (logN - 6) * decadeW;

  const xSpecEnd = xOfLog(7.0); // ~10^7 spectroscopic galaxies (-0.83)
  const xImgEnd = xOfLog(10.30); // ~2 x 10^10 imaging galaxies (+4.52)
  const axisXEnd = xOfLog(10.48); // +4.81

  const yTopRule = -0.45;
  const ySpec = -1.04;
  const yGap = -1.62;
  const yImg = -2.20;
  const yAxis = -2.66;
  const yTicks = -2.92;

  // =========================================================================
  // STEP 0: Horizontal Logarithmic Scale Comparison (Spectroscopy vs Imaging)
  // =========================================================================
  const topDivider = new Line([leftX, yTopRule], [rightX, yTopRule], {
    strokeColor: COLORS.GREY_E,
    strokeWidth: 1.2,
  });

  // Left vertical baseline + horizontal log axis + decade grid hairlines
  const ySpine = new Line([axisX0, yAxis], [axisX0, -0.68], {
    strokeColor: COLORS.GREY_C,
    strokeWidth: 1.5,
  });
  const xAxis = new Line([axisX0, yAxis], [axisXEnd, yAxis], {
    strokeColor: COLORS.GREY_C,
    strokeWidth: 1.5,
  });

  const gridLines = new VGroup();
  const tickMarks = new VGroup();
  const tickLabels = new VGroup();
  for (const exp of [6, 7, 8, 9, 10]) {
    const tx = xOfLog(exp);
    tickMarks.add(new Line([tx, yAxis], [tx, yAxis - 0.08], {
      strokeColor: COLORS.GREY_C,
      strokeWidth: 1.4,
    }));
    if (exp > 6) {
      gridLines.add(new DashedLine([tx, yAxis + 0.03], [tx, -0.70], {
        dashLength: 0.07,
        strokeColor: COLORS.GREY_E,
        strokeWidth: 1.1,
      }));
    }
    const lbl = (await Tex.create(`10^{${exp}}`, {
      fontSize: 18,
      color: COLORS.GREY_C,
    })).moveTo([tx, yTicks]);
    tickLabels.add(lbl);
  }

  // Row 1: Number of Spectra (~10^7)
  const specTitle = (await Tex.create(String.raw`\textbf{Number of Spectra}`, {
    fontSize: 25,
    color: COLORS.GREY_A,
  })).setMaxWidth(3.35).moveTo([leftX, ySpec], { alignedEdge: LEFT });

  const specBar = new Rectangle({
    width: xSpecEnd - axisX0,
    height: 0.44,
    fillColor: COLORS.GREY_B,
    fillOpacity: 0.85,
    strokeWidth: 0,
  }).moveTo([(axisX0 + xSpecEnd) / 2, ySpec]);

  const specVal = (await Tex.create(String.raw`\sim 10^{7}`, {
    fontSize: 24,
    color: COLORS.GREY_B,
  })).moveTo([xSpecEnd + 0.18, ySpec], { alignedEdge: LEFT });

  // Row 2: Number of Images (~10^{10}+)
  const imgTitle = (await Tex.create(String.raw`\textbf{Number of Images}`, {
    fontSize: 25,
    color: COLORS.BLUE_E,
  })).setMaxWidth(3.35).moveTo([leftX, yImg], { alignedEdge: LEFT });

  const imgBar = makeGradientBar({
    xStart: axisX0,
    xEnd: xImgEnd,
    yCenter: yImg,
    height: 0.50,
    colorA: COLORS.BLUE,
    colorB: COLORS.TEAL,
    nSlices: 28,
  });

  const imgVal = (await Tex.create(String.raw`\sim 10^{10}{+}`, {
    fontSize: 24,
    color: COLORS.BLUE_E,
  })).setMaxWidth(1.38).moveTo([xImgEnd + 0.16, yImg], { alignedEdge: LEFT });

  const imgFlash = new Line([axisX0, yImg + 0.25], [xImgEnd, yImg + 0.25], {
    strokeColor: COLORS.TEAL,
    strokeWidth: 4.0,
  });

  await s.play(
    new ShowCreation(topDivider),
    new ShowCreation(ySpine),
    new ShowCreation(xAxis),
    new FadeIn(gridLines),
    new FadeIn(tickMarks),
    new FadeIn(tickLabels),
    new FadeIn(specTitle, { shift: [0.12, 0] }),
    new GrowFromEdge(specBar, LEFT),
    new FadeIn(specVal, { shift: [0.10, 0] }),
    { runTime: 0.85 },
  );

  await s.play(
    new FadeIn(imgTitle, { shift: [0.12, 0] }),
    new GrowFromEdge(imgBar, LEFT),
    new ShowPassingFlash(imgFlash, { timeWidth: 0.45 }),
    new FadeIn(imgVal, { shift: [0.12, 0] }),
    { runTime: 1.05 },
  );

  // =========================================================================
  // CLICK 1: Highlight the > 1,000x Scale Gap
  // =========================================================================
  await s.next();

  // Vertical dashed drop-guides from both bar ends to the gap span
  const dropLeft = new DashedLine([xSpecEnd, ySpec - 0.23], [xSpecEnd, yImg + 0.26], {
    dashLength: 0.055,
    strokeColor: COLORS.YELLOW_B,
    strokeWidth: 1.5,
  });
  const dropRight = new DashedLine([xImgEnd, yGap + 0.14], [xImgEnd, yImg + 0.26], {
    dashLength: 0.055,
    strokeColor: COLORS.YELLOW_B,
    strokeWidth: 1.5,
  });

  // Double-ended horizontal red emphasis span bridging 10^7 -> 10^{10}+
  const gapMidX = (xSpecEnd + xImgEnd) / 2;
  const gapArrowLeft = new Arrow([gapMidX, yGap], [xSpecEnd + 0.03, yGap], {
    buff: 0,
    thickness: 2.4,
    tipWidthRatio: 4.2,
    fillColor: COLORS.YELLOW,
  });
  const gapArrowRight = new Arrow([gapMidX, yGap], [xImgEnd - 0.03, yGap], {
    buff: 0,
    thickness: 2.4,
    tipWidthRatio: 4.2,
    fillColor: COLORS.YELLOW,
  });

  const gapLabel = (await Tex.create(
    String.raw`>\!1{,}000\times\ \text{more images}`,
    { fontSize: 24, color: COLORS.YELLOW },
  )).moveTo([gapMidX, yGap]);

  const gapMask = new BackgroundRectangle(gapLabel, {
    color: COLORS.BLACK,
    fillOpacity: 1.0,
    buff: 0.10,
  });

  await s.play(
    new ShowCreation(dropLeft),
    new ShowCreation(dropRight),
    new ShowCreation(gapArrowLeft),
    new ShowCreation(gapArrowRight),
    new FadeIn(gapMask),
    new FadeIn(gapLabel, { scale: 0.85 }),
    { runTime: 0.90 },
  );
}
