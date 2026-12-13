interface SpaceStar {
  x: number;
  worldY: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
}

interface SpaceMeteor {
  x: number;
  worldY: number;
  vx: number;
  vy: number;
  r: number;
  tailLen: number;
  alpha: number;
  pulseSpeed: number;
  phase: number;
}

interface LaunchEmber {
  x: number;
  worldY: number;
  vx: number;
  vy: number;
  r: number;
  tailLen: number;
  alpha: number;
  swaySpeed: number;
  swayAmp: number;
  phase: number;
  isSpark: boolean;
}

interface HorizonDust {
  x: number;
  offsetY: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function edgeFade(y: number, minY: number, maxY: number, pad: number): number {
  if (y < minY || y > maxY) return 0;
  const top = clamp01((y - minY) / pad);
  const bot = clamp01((maxY - y) / pad);
  return Math.min(top, bot);
}

/**
 * Scene-aware ambient particle system:
 * 1. Deep Space Hero: twinkling starfield + multi-directional cosmic meteors.
 * 2. Rocket & Liftoff Atmosphere: rising embers, turbulent updraft motes & launch sparks.
 * 3. Closing Earth Horizon: sparse settling surface dust fading out cleanly before bedrock strata.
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
  let closingBottom = 3800;
  let lastWidth = 0;
  let prevTime = 0;
  let rafId = 0;

  let spaceStars: SpaceStar[] = [];
  let spaceMeteors: SpaceMeteor[] = [];
  let launchEmbers: LaunchEmber[] = [];
  let horizonDust: HorizonDust[] = [];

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
    closingBottom = closingEl
      ? closingEl.getBoundingClientRect().bottom + window.scrollY
      : docH;

    return Math.abs(width - lastWidth) > 2;
  };

  const spawnEmber = (launchTop: number, launchBot: number, atBase = false): LaunchEmber => {
    // Cluster roughly 45% of particles near the 75% rocket/exhaust corridor, rest swirling wider
    const alongPlume = Math.random() < 0.45;
    const x = alongPlume
      ? width * (0.75 + (Math.random() - 0.5) * 0.28)
      : Math.random() * width;

    const worldY = atBase
      ? launchBot - Math.random() * (launchBot - launchTop) * 0.25
      : launchTop + Math.random() * (launchBot - launchTop);

    const progress = clamp01((worldY - launchTop) / Math.max(1, launchBot - launchTop));
    const isSpark = Math.random() < (alongPlume ? 0.46 : 0.22);

    // Stronger upward updraft & slight outward spread near bottom liftoff clouds (high progress)
    const speedY = isSpark
      ? -(1.05 + Math.random() * 1.55 + progress * 0.6)
      : -(0.28 + Math.random() * 0.55 + progress * 0.25);

    const spreadFromCenter = (x / Math.max(1, width) - 0.75) * 0.35;
    const vx = (Math.random() - 0.5) * (isSpark ? 0.75 : 0.48) + spreadFromCenter * progress;

    return {
      x: Math.max(0, Math.min(width, x)),
      worldY,
      vx,
      vy: speedY,
      r: isSpark ? 0.85 + Math.random() * 0.95 : 0.65 + Math.random() * 1.1,
      tailLen: isSpark ? 10 + Math.random() * 18 : 0,
      alpha: isSpark ? 0.34 + Math.random() * 0.36 : 0.16 + Math.random() * 0.26,
      swaySpeed: 0.001 + Math.random() * 0.0018,
      swayAmp: isSpark ? 0.28 : 0.18,
      phase: Math.random() * Math.PI * 2,
      isSpark,
    };
  };

  const buildParticles = () => {
    const spaceMaxY = heroBottom * 1.08;
    const spaceArea = width * spaceMaxY;

    // 1. Deep Space Zone (Hero): Starfield + multi-directional cosmic meteors
    const starCount = Math.min(130, Math.max(60, Math.floor(spaceArea / 11000)));
    spaceStars = Array.from({ length: starCount }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.18 + Math.random() * 0.42;
      return {
        x: Math.random() * width,
        worldY: Math.random() * spaceMaxY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 0.65 + Math.random() * 1.15,
        alpha: 0.22 + Math.random() * 0.42,
        twinkleSpeed: 0.0014 + Math.random() * 0.0022,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const meteorCount = Math.min(34, Math.max(14, Math.floor(spaceArea / 46000)));
    spaceMeteors = Array.from({ length: meteorCount }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 1.7;
      return {
        x: Math.random() * width,
        worldY: Math.random() * spaceMaxY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 0.9 + Math.random() * 0.9,
        tailLen: 16 + Math.random() * 22,
        alpha: 0.34 + Math.random() * 0.36,
        pulseSpeed: 0.0016 + Math.random() * 0.0024,
        phase: Math.random() * Math.PI * 2,
      };
    });

    // 2. Launch Atmosphere Zone (Companies -> Communities): Rising sparks & swirling smoke embers
    const launchTop = heroBottom * 0.88;
    const launchBot = Math.max(launchTop + 300, closingTop + 30);
    const launchArea = width * (launchBot - launchTop);
    const emberCount = Math.min(200, Math.max(90, Math.floor(launchArea / 15000)));
    launchEmbers = Array.from({ length: emberCount }, () =>
      spawnEmber(launchTop, launchBot, false)
    );

    // 3. Closing Earth Horizon Zone (only top sky rim above bedrock strata)
    const closingH = Math.max(viewH, closingBottom - closingTop);
    const horizonSpan = closingH * 0.32 + 20;
    const dustCount = Math.min(26, Math.max(12, Math.floor((width * horizonSpan) / 18000)));
    horizonDust = Array.from({ length: dustCount }, () => ({
      x: Math.random() * width,
      offsetY: -20 + Math.random() * horizonSpan,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.08,
      r: 0.6 + Math.random() * 0.8,
      alpha: 0.1 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
    }));
  };

  const syncCanvas = () => {
    const widthChanged = measureLayout();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (widthChanged || spaceStars.length === 0) {
      lastWidth = width;
      buildParticles();
    }
  };

  const wrapX = (x: number): number => {
    if (x < -40) return width + 40;
    if (x > width + 40) return -40;
    return x;
  };

  const wrapRangeY = (y: number, minY: number, maxY: number): number => {
    if (y < minY) return maxY;
    if (y > maxY) return minY;
    return y;
  };

  const drawFrame = (time: number) => {
    const dt = prevTime > 0 && !prefersReducedMotion
      ? Math.min(32, Math.max(0, time - prevTime)) / 16.667
      : 1;
    prevTime = time;

    const scrollY = window.scrollY;
    ctx.clearRect(0, 0, width, viewH);

    const spaceMaxY = heroBottom * 1.08;
    const launchTop = heroBottom * 0.88;
    const launchBot = Math.max(launchTop + 300, closingTop + 30);
    const closingH = Math.max(viewH, closingBottom - closingTop);
    const maxOffsetY = closingH * 0.32;

    // --- ZONE 1: SPACE STARS & METEORS ---
    for (let i = 0; i < spaceStars.length; i++) {
      const s = spaceStars[i];
      if (!prefersReducedMotion) {
        s.x = wrapX(s.x + s.vx * dt);
        s.worldY = wrapRangeY(s.worldY + s.vy * dt, -20, spaceMaxY);
      }

      const sy = s.worldY - scrollY;
      if (sy < -30 || sy > viewH + 30) continue;

      const fade = clamp01((spaceMaxY - s.worldY) / (heroBottom * 0.2));
      const twinkle = prefersReducedMotion
        ? 1
        : 0.65 + 0.35 * Math.sin(time * s.twinkleSpeed + s.phase);
      const a = s.alpha * twinkle * fade;
      if (a <= 0.01) continue;

      ctx.beginPath();
      ctx.arc(s.x, sy, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
      ctx.fill();

      if (mouse.active && !prefersReducedMotion) {
        const mDist = Math.hypot(s.x - mouse.x, sy - mouse.y);
        if (mDist < 140) {
          ctx.beginPath();
          ctx.moveTo(s.x, sy);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - mDist / 140) * 0.14 * fade})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }

    for (let i = 0; i < spaceMeteors.length; i++) {
      const m = spaceMeteors[i];
      if (!prefersReducedMotion) {
        m.x = wrapX(m.x + m.vx * dt);
        m.worldY = wrapRangeY(m.worldY + m.vy * dt, -20, spaceMaxY);
      }

      const sy = m.worldY - scrollY;
      if (sy < -50 || sy > viewH + 50) continue;

      const fade = edgeFade(m.worldY, -20, spaceMaxY, heroBottom * 0.18);
      const pulse = prefersReducedMotion
        ? 1
        : 0.6 + 0.4 * Math.sin(time * m.pulseSpeed + m.phase);
      const a = m.alpha * pulse * fade;
      if (a <= 0.01) continue;

      const mag = Math.hypot(m.vx, m.vy) || 1;
      const tx = m.x - (m.vx / mag) * m.tailLen;
      const ty = sy - (m.vy / mag) * m.tailLen;

      const grad = ctx.createLinearGradient(tx, ty, m.x, sy);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(1, `rgba(255, 255, 255, ${a * 0.55})`);

      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, sy);
      ctx.strokeStyle = grad;
      ctx.lineWidth = m.r * 1.1;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(m.x, sy, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, a)})`;
      ctx.fill();
    }

    // --- ZONE 2: ROCKET & LIFTOFF EMBERS / UPDRAFT SPARKS ---
    for (let i = 0; i < launchEmbers.length; i++) {
      const e = launchEmbers[i];
      if (!prefersReducedMotion) {
        const sway = Math.sin(time * e.swaySpeed + e.phase) * e.swayAmp;
        e.x = wrapX(e.x + (e.vx + sway) * dt);
        e.worldY += e.vy * dt;

        // Respawn rising embers smoothly back in lower smoke/exhaust zone when leaving top
        if (e.worldY < launchTop) {
          launchEmbers[i] = spawnEmber(launchTop, launchBot, true);
          continue;
        }
      }

      const sy = e.worldY - scrollY;
      if (sy < -50 || sy > viewH + 50) continue;

      const fade = edgeFade(e.worldY, launchTop, launchBot, 160);
      const a = e.alpha * fade;
      if (a <= 0.01) continue;

      if (e.isSpark && e.tailLen > 0) {
        const mag = Math.hypot(e.vx, e.vy) || 1;
        const tx = e.x - (e.vx / mag) * e.tailLen;
        const ty = sy - (e.vy / mag) * e.tailLen;

        const grad = ctx.createLinearGradient(tx, ty, e.x, sy);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(1, `rgba(255, 255, 255, ${a * 0.6})`);

        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(e.x, sy);
        ctx.strokeStyle = grad;
        ctx.lineWidth = e.r;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(e.x, sy, e.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
      ctx.fill();
    }

    // --- ZONE 3: CLOSING EARTH HORIZON DUST (FADES BEFORE SOIL STRATA) ---
    for (let i = 0; i < horizonDust.length; i++) {
      const d = horizonDust[i];
      if (!prefersReducedMotion) {
        d.x = wrapX(d.x + d.vx * dt);
        d.offsetY = wrapRangeY(d.offsetY + d.vy * dt, -20, maxOffsetY);
      }

      const sy = closingTop + d.offsetY - scrollY;
      if (sy < -30 || sy > viewH + 30) continue;

      const fade = edgeFade(d.offsetY, -20, maxOffsetY, 70);
      const driftPulse = prefersReducedMotion
        ? 1
        : 0.7 + 0.3 * Math.sin(time * 0.001 + d.phase);
      const a = d.alpha * fade * driftPulse;
      if (a <= 0.01) continue;

      ctx.beginPath();
      ctx.arc(d.x, sy, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
      ctx.fill();
    }
  };

  const tick = (time: number) => {
    if (document.hidden || prefersReducedMotion) {
      rafId = 0;
      prevTime = 0;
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
      prevTime = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  };

  syncCanvas();
  start();

  window.addEventListener(
    'resize',
    () => {
      syncCanvas();
      if (prefersReducedMotion) drawFrame(0);
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      if (prefersReducedMotion) drawFrame(0);
    },
    { passive: true }
  );

  window.addEventListener(
    'mousemove',
    (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    mouse.active = false;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      prevTime = 0;
    } else {
      start();
    }
  });

  const ro = new ResizeObserver(() => {
    measureLayout();
    if (prefersReducedMotion) drawFrame(0);
  });
  ro.observe(document.body);
}
