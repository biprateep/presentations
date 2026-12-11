// The deck's entry point: pick the theme, list the scenes, start.
import { startDeck } from "./motion/index.js";
import * as scenes from "./scenes.js?v=20261211142623";

await globalThis.MathJax.startup.promise;
const Reveal = await startDeck({
  theme: "light",
  scenes,
  reveal: {
    controls: true,
    controlsLayout: "edges",
    controlsBackArrows: "faded",
    progress: true,
  },
});

function initSlideMenu(reveal) {
  const printing = reveal.isPrintView?.() ?? /print-pdf/.test(location.search);
  if (printing || typeof document === "undefined") return;

  const slides = reveal.getSlides();
  const titles = slides.map((section, idx) => {
    const heading = section.querySelector("h2.slide-title, h2, h1.cover-title, h1");
    const text = heading ? heading.textContent.replace(/\s+/g, " ").trim() : "";
    return text || `Slide ${idx + 1}`;
  });

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "deck-menu-btn";
  toggleBtn.setAttribute("aria-label", "Open slide menu");
  toggleBtn.setAttribute("aria-expanded", "false");
  toggleBtn.title = "Slides (M)";
  toggleBtn.textContent = "☰";

  const backdrop = document.createElement("div");
  backdrop.className = "deck-menu-backdrop";
  backdrop.setAttribute("aria-hidden", "true");

  const drawer = document.createElement("aside");
  drawer.className = "deck-menu-drawer";
  drawer.setAttribute("aria-label", "Slide index");
  drawer.setAttribute("aria-hidden", "true");

  const header = document.createElement("div");
  header.className = "deck-menu-header";

  const headerTitle = document.createElement("span");
  headerTitle.className = "deck-menu-title";
  headerTitle.textContent = `Slides (${slides.length})`;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "deck-menu-close";
  closeBtn.setAttribute("aria-label", "Close slide menu");
  closeBtn.textContent = "×";

  header.append(headerTitle, closeBtn);

  const list = document.createElement("nav");
  list.className = "deck-menu-list";

  const items = titles.map((title, idx) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "deck-menu-item";
    item.dataset.slideIndex = String(idx);

    const num = document.createElement("span");
    num.className = "deck-menu-num";
    num.textContent = String(idx + 1);

    const label = document.createElement("span");
    label.className = "deck-menu-label";
    label.textContent = title;

    item.append(num, label);
    item.addEventListener("click", () => {
      reveal.slide(idx);
      setOpen(false);
    });
    list.appendChild(item);
    return item;
  });

  const footer = document.createElement("div");
  footer.className = "deck-menu-footer";

  const makeAction = (label, keyHint, onClick) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "deck-menu-action";

    const textSpan = document.createElement("span");
    textSpan.textContent = label;
    const kbd = document.createElement("kbd");
    kbd.textContent = keyHint;

    btn.append(textSpan, kbd);
    btn.addEventListener("click", onClick);
    return btn;
  };

  const overviewBtn = makeAction("Overview", "Esc", () => {
    setOpen(false);
    reveal.toggleOverview();
  });

  const replayBtn = makeAction("Replay step", "R", () => {
    setOpen(false);
    globalThis.motionDeck?.replay();
  });

  const fullscreenBtn = makeAction("Fullscreen", "F", () => {
    setOpen(false);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  });

  footer.append(overviewBtn, replayBtn, fullscreenBtn);
  drawer.append(header, list, footer);
  document.body.append(toggleBtn, backdrop, drawer);

  let isOpen = false;

  function updateActive() {
    const activeIdx = reveal.getIndices().h ?? 0;
    items.forEach((item, idx) => {
      const active = idx === activeIdx;
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
  }

  function setOpen(next) {
    isOpen = next;
    drawer.classList.toggle("open", isOpen);
    backdrop.classList.toggle("open", isOpen);
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    drawer.setAttribute("aria-hidden", String(!isOpen));
    if (isOpen) {
      updateActive();
      const activeEl = list.querySelector(".deck-menu-item.active");
      activeEl?.scrollIntoView({ block: "nearest" });
    }
  }

  toggleBtn.addEventListener("click", () => setOpen(!isOpen));
  closeBtn.addEventListener("click", () => setOpen(false));
  backdrop.addEventListener("click", () => setOpen(false));

  window.addEventListener("keydown", (event) => {
    const tag = event.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || event.target?.isContentEditable) return;
    if (isOpen && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (!event.ctrlKey && !event.metaKey && !event.altKey && (event.key === "m" || event.key === "M")) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(!isOpen);
    }
  }, true);

  reveal.on("slidechanged", updateActive);
  updateActive();
}

initSlideMenu(Reveal);

if (globalThis.motionDeck?.settle) {
  const origSettle = globalThis.motionDeck.settle.bind(globalThis.motionDeck);
  globalThis.motionDeck.settle = async () => {
    const res = await origSettle();
    const current = Reveal.getCurrentSlide?.();
    current?.getAnimations?.({ subtree: true })?.forEach((anim) => anim.finish());
    return res;
  };
}
