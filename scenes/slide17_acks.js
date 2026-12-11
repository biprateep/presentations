// Slide 18: Acknowledgements (#acknowledgements)
// Tasteful Apple-keynote SVG accents aligned pixel-for-pixel with the HTML layout
// in index.html (.ack-photo at left:144px, top:248px, 280x280px; .ack-left right
// edge 664px vs .ack-right visual left edge 722px).
// Single step (Step 0 only, no s.next()), strictly inside x in [-6.5, 6.5], y in [-3.30, 2.30].

import { Circle, COLORS, Line, PI, ShowCreation } from "../motion/index.js";

const PX_PER_UNIT = 135;
const pxToX = (px) => (px - 960) / PX_PER_UNIT;
const pxToY = (py) => (540 - py) / PX_PER_UNIT;

export async function acknowledgements(s) {
  // Exact center & radius around Josh Speagle's circular portrait (left:144px, top:248px, 280x280px)
  const photoCx = pxToX(144 + 140);
  const photoCy = pxToY(248 + 140);
  const ringRadius = (140 + 10) / PX_PER_UNIT;

  const portraitRing = new Circle({
    arcCenter: [photoCx, photoCy],
    radius: ringRadius,
    startAngle: PI / 2,
    strokeColor: COLORS.BLUE_B,
    strokeWidth: 2.2,
    fillOpacity: 0,
  });

  // Whisper-thin vertical hairline divider between .ack-left (right 664px) and .ack-right (left 722..740px)
  const dividerX = pxToX(696);
  const divider = new Line([dividerX, 1.80], [dividerX, -2.60], {
    strokeColor: COLORS.GREY_E,
    strokeWidth: 1.6,
  });

  await s.play(
    new ShowCreation(portraitRing),
    new ShowCreation(divider),
    { runTime: 0.8 },
  );
}
