/*
  DialKit tuning panel for the squeeze hero.
  Loads only when the URL has ?dials (e.g. http://localhost:5174/?dials or the Vercel preview + ?dials),
  so normal visitors never download it.

  Every dial writes straight into CFG in app.js, which is read live each frame.
  Defaults come FROM CFG, so the source of truth stays in app.js:
  when you're happy, hit "Copy prompt" in the panel and paste the values into CFG (or send them to Claude).
*/
const load = (tag, attrs) => new Promise((resolve, reject) => {
  const el = Object.assign(document.createElement(tag), attrs);
  el.onload = resolve; el.onerror = reject;
  document.head.append(el);
});

export async function mountDials({ CFG, S, greet, pop, unpop }) {
  await Promise.all([
    load('script', { src: 'vendor/dialkit/browser.global.js' }),
    load('link', { rel: 'stylesheet', href: 'vendor/dialkit/styles.css' }),
  ]);
  const { createDialRoot, createDialKit } = window.DialKit;
  const [bx0, by0, bx1, by1] = CFG.pointerBox;

  createDialRoot({ position: 'bottom-left', theme: 'dark' });

  const kit = createDialKit('Squeeze hero', {
    confetti: { type: 'action', label: 'Fire confetti' },
    popStickers: { type: 'action', label: 'Pop OUCH' },
    hideStickers: { type: 'action', label: 'Hide OUCH' },
    Squeeze: {
      squeezeStart: [CFG.squeezeStart, 0, 1, 0.01],
      squeezeFull: [CFG.squeezeFull, 0, 1, 0.01],
      follow: [CFG.follow, 1, 20, 0.5],
      popOn: [CFG.popOn, 0, 1, 0.01],
      popOff: [CFG.popOff, 0, 1, 0.01],
    },
    'Hand openness': {
      openLo: [CFG.openLo, 0.6, 1.6, 0.01],
      openHi: [CFG.openHi, 1.2, 2.6, 0.01],
    },
    Wave: {
      waveSpeed: [CFG.waveSpeed, 0.2, 2, 0.05],
      waveSwings: [CFG.waveSwings, 1, 8, 1],
      waveWindow: [CFG.waveWindow, 500, 4000, 50],
      confettiCooldown: [CFG.confettiCooldown, 0, 6000, 100],
    },
    Gestures: {
      _collapsed: true,
      poseFrames: [CFG.poseFrames, 1, 12, 1],
      dwell: [CFG.dwell, 200, 2000, 50],
    },
    'Hand scroll': {
      scrollGain: [CFG.scrollGain, 0.5, 6, 0.1],
      scrollEngage: [CFG.scrollEngage, 0, 0.08, 0.005],
      scrollSmooth: [CFG.scrollSmooth, 4, 40, 1],
      flingFriction: [CFG.flingFriction, 0.5, 8, 0.1],
    },
    'Pointer box': {
      _collapsed: true,
      x0: [bx0, 0, 0.5, 0.01],
      y0: [by0, 0, 0.5, 0.01],
      x1: [bx1, 0.5, 1, 0.01],
      y1: [by1, 0.5, 1, 0.01],
    },
    parallax: [CFG.parallax, 0, 3, 0.05],
  }, {
    id: 'squeeze-hero',
    persist: true, // survives reloads while tuning; panel's reset brings back the CFG defaults
    onAction: path => {
      if (path === 'confetti') greet();
      else if (path === 'popStickers') pop();
      else if (path === 'hideStickers') unpop();
    },
  });

  kit.subscribe(v => {
    Object.assign(CFG, v.Squeeze, v.Wave, v.Gestures, v['Hand scroll']);
    CFG.parallax = v.parallax;
    const o = v['Hand openness'];
    // S.lo / S.hi auto-adapt during use; snap them to the dial when it moves
    if (o.openLo !== CFG.openLo) S.lo = o.openLo;
    if (o.openHi !== CFG.openHi) S.hi = o.openHi;
    CFG.openLo = o.openLo; CFG.openHi = o.openHi;
    const b = v['Pointer box'];
    CFG.pointerBox = [b.x0, b.y0, b.x1, b.y1];
  });

  return kit;
}
