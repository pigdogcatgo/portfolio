(() => {
  if (!window.HTMLCanvasElement) return;

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('court-enabled');

  const inboundBounce = 0.23;
  const strike = 0.4;
  const farBounce = 0.92;
  const playerScale = 1.15;
  const racketReach = 31;

  // Each pose gives the player's court position and their joints relative to it.
  const poses = [
    { time: 0, at: [236, 550], chest: [4, 0], turn: 0.12, elbow: [12, 17], hand: [29, 12], racket: -0.25, left: [-15, -22], right: [-21, 20], free: [23, -9] },
    { time: 0.19, at: [242, 564], chest: [4, 0], turn: -0.22, elbow: [4, 19], hand: [13, 26], racket: 0.84, left: [3, -21], right: [-19, 25], free: [20, -17] },
    { time: 0.31, at: [247, 580], chest: [2, 2], turn: -0.96, elbow: [-20, 18], hand: [-36, 26], racket: 2.98, left: [15, -20], right: [-23, 25], free: [29, -4] },
    { time: strike, at: [257, 575], chest: [9, 1], turn: 0.22, elbow: [23, 23], hand: [39, 29], racket: 0.19, left: [9, -18], right: [-26, 26], free: [15, -25] },
    { time: 0.52, at: [268, 566], chest: [9, -1], turn: 1.01, elbow: [30, 5], hand: [19, -17], racket: -1.95, left: [4, -16], right: [-20, 27], free: [-9, -19] },
    { time: 0.74, at: [267, 557], chest: [4, 0], turn: 0.12, elbow: [12, 17], hand: [29, 12], racket: -0.25, left: [-15, -22], right: [-21, 20], free: [23, -9] },
  ];

  const [opening, , , hitting] = poses;
  const contact = [
    hitting.at[0] + playerScale * (hitting.hand[0] + racketReach * Math.cos(hitting.racket)),
    hitting.at[1] + playerScale * (hitting.hand[1] + racketReach * Math.sin(hitting.racket)),
  ];
  const firstBounce = [448, 603];
  const landing = [1180, 368];

  const clamp = (value) => Math.min(1, Math.max(0, value));
  const mix = (a, b, progress) => a + (b - a) * progress;
  const mixPoint = (a, b, progress) => [mix(a[0], b[0], progress), mix(a[1], b[1], progress)];

  function playerPose(progress) {
    const next = poses.findIndex((pose) => pose.time > progress);
    if (next < 1) return next === -1 ? poses.at(-1) : opening;

    const a = poses[next - 1];
    const b = poses[next];
    const t = (progress - a.time) / (b.time - a.time);
    return {
      at: mixPoint(a.at, b.at, t),
      chest: mixPoint(a.chest, b.chest, t),
      turn: mix(a.turn, b.turn, t),
      elbow: mixPoint(a.elbow, b.elbow, t),
      hand: mixPoint(a.hand, b.hand, t),
      racket: mix(a.racket, b.racket, t),
      left: mixPoint(a.left, b.left, t),
      right: mixPoint(a.right, b.right, t),
      free: mixPoint(a.free, b.free, t),
    };
  }

  function flight(from, to, progress, rise, startHeight = 0, endHeight = 0) {
    const [x, y] = mixPoint(from, to, progress);
    const height = mix(startHeight, endHeight, progress) + 4 * rise * progress * (1 - progress);
    return { x, y, height };
  }

  function ballAt(progress) {
    if (progress < inboundBounce) {
      return flight([1028, 355], firstBounce, progress / inboundBounce, 35, 19);
    }
    if (progress < strike) {
      return flight(firstBounce, contact, (progress - inboundBounce) / (strike - inboundBounce), 9, 0, 23);
    }
    if (progress < farBounce) {
      return flight(contact, landing, (progress - strike) / (farBounce - strike), 55, 23);
    }
    return flight(landing, [1236, 350], (progress - farBounce) / (1 - farBounce), 11);
  }

  function oval(context, x, y, width, height, angle, color) {
    context.beginPath();
    context.ellipse(x, y, width, height, angle, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }

  function stroke(context, points, width, color) {
    context.beginPath();
    context.moveTo(...points[0]);
    for (const point of points.slice(1)) context.lineTo(...point);
    context.lineWidth = width;
    context.strokeStyle = color;
    context.stroke();
  }

  function drawRacket(context, hand, angle) {
    context.save();
    context.translate(...hand);
    context.rotate(angle);
    stroke(context, [[-5, 0], [22, 0]], 4, '#12202b');
    stroke(context, [[6, 0], [20, 0]], 2, '#d1ec77');
    oval(context, racketReach, 0, 15, 10, 0, '#15282e');
    oval(context, racketReach, 0, 13.5, 8.5, 0, '#cce776');
    oval(context, racketReach, 0, 11, 6.6, 0, '#3d5960');
    context.beginPath();
    context.ellipse(racketReach, 0, 11, 6.6, 0, 0, Math.PI * 2);
    context.clip();
    for (let x = racketReach - 9; x <= racketReach + 9; x += 3) {
      stroke(context, [[x, -7], [x, 7]], 0.55, '#e3edca');
    }
    for (let y = -4; y <= 4; y += 2) {
      stroke(context, [[racketReach - 11, y], [racketReach + 11, y]], 0.55, '#e3edca');
    }
    context.restore();
  }

  function drawPlayer(context, pose) {
    context.save();
    context.translate(...pose.at);
    context.scale(playerScale, playerScale);
    oval(context, 14, 15, 35, 23, -0.35, '#08252e56');

    for (const [foot, side] of [[pose.left, -1], [pose.right, 1]]) {
      const knee = mixPoint([0, side * 8], foot, 0.53);
      stroke(context, [[0, side * 8], knee], 12, '#182738');
      stroke(context, [knee, foot], 7, '#ae7862');
      oval(context, foot[0] + 2, foot[1] + 1, 10, 5, side * 0.27, '#152531');
      oval(context, foot[0] + 3, foot[1], 8, 4, side * 0.27, '#e9efed');
    }

    const [cx, cy] = pose.chest;
    const shoulderX = Math.sin(pose.turn) * 13;
    const shoulderY = Math.cos(pose.turn) * 13;
    const rightShoulder = [cx + shoulderX, cy + shoulderY];
    const leftShoulder = [cx - shoulderX, cy - shoulderY];
    const freeElbow = mixPoint(leftShoulder, pose.free, 0.48);
    freeElbow[1] -= 5;

    drawRacket(context, pose.hand, pose.racket);
    stroke(context, [leftShoulder, freeElbow, pose.free], 7, '#c78f72');
    stroke(context, [rightShoulder, pose.elbow, pose.hand], 8, '#cd967a');
    oval(context, pose.hand[0], pose.hand[1], 4.4, 3.8, pose.racket, '#ddb095');
    oval(context, cx - 3, cy, 15, 16, -pose.turn, '#dae5e7');
    stroke(context, [leftShoulder, rightShoulder], 12, '#f6f7ed');
    oval(context, cx + 10, cy, 9, 8, -pose.turn, '#775344');
    oval(context, cx + 11, cy, 8, 7.5, -pose.turn, '#263d48');
    oval(context, cx + 16, cy - 0.5, 5, 4.5, -pose.turn, '#dce7e5');
    context.restore();
  }

  function drawBall(context, progress) {
    const { x, y, height } = ballAt(progress);
    const radius = 5 + height * 0.034;
    oval(context, x + 4 + height * 0.16, y + 4 + height * 0.27, 6, 4, 0.24, '#0b1a286e');

    if (progress > strike && progress < farBounce) {
      const tail = ballAt(Math.max(strike, progress - 0.023));
      const gradient = context.createLinearGradient(tail.x, tail.y, x, y);
      gradient.addColorStop(0, '#d7f76d00');
      gradient.addColorStop(1, '#dbf97abc');
      stroke(context, [[tail.x, tail.y], [x, y]], 3.5, gradient);
    }

    oval(context, x, y, radius + 1, radius + 1, 0, '#536424');
    oval(context, x, y, radius, radius, 0, '#dbf97a');
    oval(context, x - 1.7, y - 1.7, 2, 1.6, 0, '#f5ffb7');
  }

  function drawLanding(context, progress) {
    const time = (progress - farBounce) / 0.08;
    if (time < 0 || time >= 1) return;

    context.beginPath();
    context.arc(...landing, 7 + time * 24, 0, Math.PI * 2);
    context.strokeStyle = `rgb(221 249 130 / ${(1 - time) * 0.72})`;
    context.lineWidth = 2;
    context.stroke();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const intro = document.querySelector('.court-intro');
    const stage = intro.querySelector('.court-stage');
    const frame = intro.querySelector('.court-frame');
    const controls = intro.querySelector('.court-controls');
    const profile = document.querySelector('.profile');
    const canvas = frame.querySelector('canvas');
    const context = canvas.getContext('2d');
    if (!context) {
      root.classList.remove('court-enabled');
      return;
    }

    let frameRequest = 0;
    let lastProgress;
    let lastReveal;
    context.lineCap = 'round';
    context.lineJoin = 'round';

    function render() {
      frameRequest = 0;
      if (reducedMotion.matches) return;

      const height = stage.clientHeight;
      const width = stage.clientWidth;
      const travel = intro.offsetHeight - height * 2;
      const scroll = Math.max(0, window.scrollY);
      const progress = clamp(scroll / travel);
      const reveal = clamp((scroll - travel) / height);
      const portrait = width < height;
      const frameWidth = portrait ? height : width;
      const frameHeight = portrait ? width : height;
      const cover = Math.max(frameWidth / canvas.width, frameHeight / canvas.height);
      // Keep the ball's full route and the wordmarks beside the posts in view.
      const shotWidth = 1220;
      const postAreaHeight = 820;
      const scale = Math.min(cover * (1 + progress * 0.045), frameWidth / shotWidth, frameHeight / postAreaHeight);

      frame.style.setProperty('--court-angle', portrait ? '-90deg' : '0deg');
      frame.style.setProperty('--court-scale', scale);
      frame.toggleAttribute('data-fade-edges', canvas.height * scale < frameHeight);
      frame.toggleAttribute('data-fade-ends', canvas.width * scale < frameWidth);
      if (reveal !== lastReveal) {
        intro.style.setProperty('--court-reveal', reveal);
        profile.style.setProperty('--court-reveal', reveal);
        controls.inert = reveal > 0.6;
        lastReveal = reveal;
      }
      if (progress === lastProgress) return;

      lastProgress = progress;
      intro.style.setProperty('--court-progress', progress);
      context.clearRect(0, 0, canvas.width, canvas.height);
      drawPlayer(context, playerPose(progress));
      drawLanding(context, progress);
      drawBall(context, progress);
    }

    function requestRender() {
      if (!frameRequest) frameRequest = window.requestAnimationFrame(render);
    }

    for (const link of [document.querySelector('.court-skip'), document.querySelector('.skip-link')]) {
      link.addEventListener('click', (event) => {
        if (reducedMotion.matches || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

        event.preventDefault();
        const target = document.getElementById(link.hash.slice(1));
        if (window.location.hash !== link.hash) history.pushState(null, '', link.hash);
        target.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: 'instant' });
      });
    }

    window.addEventListener('scroll', requestRender, { passive: true });
    window.addEventListener('resize', requestRender);
    window.addEventListener('pageshow', requestRender);
    reducedMotion.addEventListener('change', requestRender);
    render();
  });
})();
