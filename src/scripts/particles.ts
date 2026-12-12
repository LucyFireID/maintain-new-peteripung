interface AmbientSpeck {
  xFrac: number;
  worldY: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
  zone: 'space' | 'atmosphere' | 'ground';
}

/**
 * Lightweight ambient particles (twinkling stars & gentle drifting specks)
 * layered softly over the vertical engraved background illustrations.
 */
export function initCosmosJourney(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  let width = 0;
  let viewH = 0;
  let docH = 0;
  let heroBottom = 800;
  let closingTop = 3000;
  let lastWidth = 0;
  let specks: AmbientSpeck[] = [];
  let rafId = 0;
  const mouse = { x: 0, y: 0, active: false };

  const measureLayout = (): boolean => {
    width = window.innerWidth;
    viewH = window.innerHeight;
    docH = Math.max(document.documentElement.scrollHeight, viewH);
    const heroEl = document.getElementById('hero-section');
    const closingEl = document.getElementById('closing-hero');

    heroBottom = heroEl ? heroEl.getBoundingClientRect().bottom + window.scrollY : viewH;
    closingTop = closingEl
      ? closingEl.getBoundingClientRect().top + window.scrollY
      : Math.max(viewH * 2, docH - viewH);

    return Math.abs(width - lastWidth) > 2;
  };

  const buildSpecks = () => {
    const count = Math.min(95, Math.max(45, Math.floor((width * docH) / 36000)));
    specks = Array.from({ length: count }, () => {
      const worldY = Math.random() * docH;
      const zone: AmbientSpeck['zone'] =
        worldY < heroBottom * 1.15
          ? 'space'
          : worldY < closingTop
            ? 'atmosphere'
            : 'ground';

      return {
        xFrac: Math.random(),
        worldY,
        vx: (Math.random() - 0.5) * 0.00012,
        vy: zone === 'space' ? (Math.random() - 0.5) * 0.14 : -(0.08 + Math.random() * 0.22),
        r: 0.7 + Math.random() * 1.0,
        alpha: 0.2 + Math.random() * 0.35,
        twinkleSpeed: 0.001 + Math.random() * 0.0018,
        phase: Math.random() * Math.PI * 2,
        zone,
      };
    });
  };

  const syncCanvas = () => {
    const widthChanged = measureLayout();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (widthChanged || specks.length === 0) {
      lastWidth = width;
      buildSpecks();
    }
  };

  const drawFrame = (time: number) => {
    const scrollY = window.scrollY;
    ctx.clearRect(0, 0, width, viewH);

    for (let i = 0; i < specks.length; i++) {
      const s = specks[i];
      if (!prefersReducedMotion) {
        s.xFrac += s.vx;
        s.worldY += s.vy;

        if (s.xFrac < 0) s.xFrac = 1;
        else if (s.xFrac > 1) s.xFrac = 0;

        if (s.worldY < 0) s.worldY = docH;
        else if (s.worldY > docH) s.worldY = 0;
      }

      const sy = s.worldY - scrollY;
      if (sy < -30 || sy > viewH + 30) continue;

      const sx = s.xFrac * width;
      const twinkle = prefersReducedMotion
        ? 1
        : 0.65 + 0.35 * Math.sin(time * s.twinkleSpeed + s.phase);
      const a = s.alpha * twinkle;

      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
      ctx.fill();

      if (mouse.active && !prefersReducedMotion) {
        const mDist = Math.hypot(sx - mouse.x, sy - mouse.y);
        if (mDist < 130) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - mDist / 130) * 0.14})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }
  };

  const tick = (time: number) => {
    if (document.hidden || prefersReducedMotion) {
      rafId = 0;
      return;
    }
    drawFrame(time);
    rafId = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (prefersReducedMotion) {
      drawFrame(0);
      return;
    }
    if (!rafId && !document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  syncCanvas();
  start();

  window.addEventListener('resize', () => {
    syncCanvas();
    if (prefersReducedMotion) drawFrame(0);
  });

  window.addEventListener(
    'scroll',
    () => {
      if (prefersReducedMotion) drawFrame(0);
    },
    { passive: true }
  );

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  });

  document.addEventListener('mouseleave', () => {
    mouse.active = false;
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) start();
  });

  const ro = new ResizeObserver(() => {
    measureLayout();
    if (prefersReducedMotion) drawFrame(0);
  });
  ro.observe(document.body);
}
