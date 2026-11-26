(() => {
  const canvas = document.querySelector('#welcome-fireworks');
  const context = canvas.getContext('2d');
  if (!context) return;

  const card = document.querySelector('.welcome-card');
  const welcome = document.querySelector('#welcome');
  const gentleMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const palette = ['255,208,106', '255,230,159', '234,158,54', '255,245,199'];
  const launchTime = 0.64;
  const burstLife = 2.4;
  const shots = [];
  let width;
  let height;
  let scale;
  let targets;
  let frame;
  let nextLaunch;
  let launchIndex;
  let beganAt;
  let lastPaint = 0;

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const invite = card.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineCap = 'round';
    context.globalCompositeOperation = 'lighter';
    scale = Math.max(0.43, Math.min(1.32, Math.min(width, height) / 680));

    const top = invite.top - bounds.top;
    const bottom = invite.bottom - bounds.top;
    const left = invite.left - bounds.left;
    const right = invite.right - bounds.left;
    if (left < 105) {
      const upper = Math.max(34, top * 0.53);
      const lower = Math.min(height - 30, bottom + (height - bottom) * 0.58);
      targets = [[width * .23, upper], [width * .76, lower], [width * .78, upper],
        [width * .24, lower]];
    } else {
      const leftSide = left * .57;
      const rightSide = right + (width - right) * .46;
      targets = [[leftSide, height * .32], [rightSide, height * .40],
        [leftSide * .76, height * .67], [rightSide, height * .73],
        [width * .52, Math.max(50, top * .52)]];
    }
  }

  function addShot(time, target, size = 1) {
    const particles = Array.from({ length: 104 }, (_, index) => {
      const angle = (index + Math.random() * .85) * Math.PI * 2 / 104;
      const speed = (96 + Math.random() * 244) * size;
      return {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * .91,
        color: palette[index % palette.length],
        life: 1.15 + Math.random() * 1.15,
        tail: .065 + Math.random() * .13,
        weight: .65 + Math.random() * .9,
        phase: Math.random() * Math.PI * 2,
      };
    });
    shots.push({ time, target, size, particles });
  }

  function line(x1, y1, x2, y2, thickness, color, alpha) {
    context.beginPath();
    context.strokeStyle = `rgba(${color},${alpha})`;
    context.lineWidth = thickness;
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function glow(x, y, radius, alpha) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(255,203,96,${alpha})`);
    gradient.addColorStop(1, 'rgba(255,158,28,0)');
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawRocket(age, x, y, target) {
    const launchY = Math.min(height + 18, y + Math.max(height * .35, 170));
    const swing = 36 * scale * (target % 2 === 0 ? -1 : 1);
    const position = (seconds) => {
      const progress = Math.max(0, seconds / launchTime);
      const rise = progress * (2 - progress);
      return [x + swing * (1 - rise), launchY + (y - launchY) * rise];
    };
    const [headX, headY] = position(age);
    for (let index = 7; index >= 1; index--) {
      const [tailX, tailY] = position(age - index * .019);
      const [endX, endY] = position(age - (index - 1) * .019);
      line(tailX, tailY, endX, endY, 2.4 * scale, palette[0], .89 - index * .108);
    }
    glow(headX, headY, 13 * scale, .62);
    context.fillStyle = '#fff3c4';
    context.fillRect(headX - 1, headY - 1, 2, 2);
  }

  function drawBurst(shot, x, y, age) {
    const flash = Math.max(0, 1 - age / .34);
    if (!gentleMotion && flash > 0) glow(x, y, 53 * scale * shot.size, flash * .48);
    const drag = (seconds) => (1 - Math.exp(-1.55 * seconds)) / 1.55;
    const distance = drag(age);
    for (const p of shot.particles) {
      if (age >= p.life) continue;
      const tailAge = Math.max(0, age - p.tail);
      const tailDistance = drag(tailAge);
      const fade = Math.pow(1 - age / p.life, 1.3);
      const headX = x + scale * p.vx * distance;
      const headY = y + scale * (p.vy * distance + 37 * age * age);
      const tailX = x + scale * p.vx * tailDistance;
      const tailY = y + scale * (p.vy * tailDistance + 37 * tailAge * tailAge);
      const glint = .76 + .24 * Math.cos(p.phase + age * 20);
      const thickness = Math.max(.7, p.weight * scale);
      line(tailX, tailY, headX, headY, thickness * 3.6, p.color, fade * .23);
      line(tailX, tailY, headX, headY, thickness * 1.15, p.color, fade * glint);
      context.fillStyle = `rgba(255,244,196,${fade * glint})`;
      context.fillRect(headX - .65, headY - .65, 1.3, 1.3);
    }
  }

  function paint(seconds) {
    lastPaint = seconds;
    context.clearRect(0, 0, width, height);
    for (const shot of shots) {
      const age = seconds - shot.time;
      if (age < 0) continue;
      const [x, y] = targets[shot.target % targets.length];
      if (age < launchTime) drawRocket(age, x, y, shot.target);
      else drawBurst(shot, x, y, age - launchTime);
    }
  }

  function animate(now) {
    const seconds = (now - beganAt) / (gentleMotion ? 1350 : 1000);
    if (seconds >= nextLaunch) {
      addShot(seconds, launchIndex, launchIndex % 3 === 1 ? .82 : 1);
      launchIndex++;
      nextLaunch = seconds + (launchIndex % 3 === 0 ? .36 : .77);
    }
    while (shots.length && seconds - shots[0].time >= launchTime + burstLife) shots.shift();
    paint(seconds);
    frame = requestAnimationFrame(animate);
  }

  resizeCanvas();
  // Seed the first bursts so there is visible motion as soon as the cover loads.
  addShot(-1.16, 1, .92);
  addShot(-1.02, 0, 1.03);
  nextLaunch = .04;
  launchIndex = 2;
  beganAt = performance.now();
  paint(0);
  frame = requestAnimationFrame(animate);

  const layout = new ResizeObserver(() => {
    resizeCanvas();
    paint(lastPaint);
  });
  layout.observe(canvas);
  layout.observe(card);
  welcome.addEventListener('invitation-opened', () => {
    cancelAnimationFrame(frame);
    layout.disconnect();
  }, { once: true });
})();
