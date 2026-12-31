// The animated court. Used by the career game and by every lesson.
const SKIN = ['#ffd9b8', '#e8b48a', '#c68652', '#8d5a34', '#5b3820'];

const Arena = (() => {
  const H = 440;       // drawing height; the width follows the screen
  const FLOOR = 400;   // where feet touch the floor
  const RIM_Y = 176;
  const LOOKS = {
    hs:      { wall: ['#24543f', '#0d1f18'], team: '#1f9d5c', trim: '#ffffff', sign: 'HIGH SCHOOL GYM', rows: 3 },
    college: { wall: ['#1f4a94', '#0b1836'], team: '#2f74de', trim: '#ffd257', sign: 'COLLEGE ARENA', rows: 5 },
    gleague: { wall: ['#7a2c22', '#240d0a'], team: '#d1492f', trim: '#ffffff', sign: 'G LEAGUE', rows: 4 },
    nba:     { wall: ['#4a2380', '#12071f'], team: '#7a37c9', trim: '#ffc93c', sign: 'NBA ARENA', rows: 7 }
  };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CROWD = ['#ff9f43', '#5ec8ff', '#ff6b81', '#f7f1e3', '#7bed9f', '#a29bfe'];

  // Short beeps, only after a click and only if sound is on.
  let audio;
  const soundOn = () => Career.read('sound') !== 'off';
  function beep(notes, type = 'triangle') {
    if (!soundOn()) return;
    try {
      audio = audio || new AudioContext();
      notes.forEach(([freq, at, length]) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const start = audio.currentTime + at;
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.06, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        osc.connect(gain).connect(audio.destination);
        osc.start(start);
        osc.stop(start + length);
      });
    } catch { /* no sound available */ }
  }
  const SOUNDS = {
    make: () => beep([[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.25]]),
    miss: () => beep([[160, 0, 0.18], [120, 0.12, 0.25]], 'square'),
    win: () => beep([[523, 0, 0.15], [659, 0.15, 0.15], [784, 0.3, 0.15], [1047, 0.45, 0.5]]),
    right: () => beep([[660, 0, 0.1], [880, 0.09, 0.16]]),
    wrong: () => beep([[220, 0, 0.2]])
  };

  function mount(box, sign = '') {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Your player on a basketball court');
    box.append(canvas);
    const g = canvas.getContext('2d');
    let W = 960, time = 0, last = 0;
    const s = {
      stage: 'hs', number: 0, skin: 2, mode: 'idle', clock: 0, hype: 0, net: 0, shake: 0,
      meter: null, ball: null, contested: false, bits: [], words: [], done: null
    };

    const line = (points, width, colour) => {
      g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath();
      points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    const dot = (x, y, r, colour) => { g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const text = (words, x, y, size, colour, outline) => {
      g.font = `900 ${size}px Impact, "Arial Narrow", system-ui, sans-serif`;
      g.textAlign = 'center';
      if (outline) { g.strokeStyle = outline; g.lineWidth = size / 6; g.lineJoin = 'round'; g.strokeText(words, x, y); }
      g.fillStyle = colour;
      g.fillText(words, x, y);
    };
    const playerX = () => W * 0.27;
    const hoopX = () => W * 0.83;

    function drawRoom(look) {
      const wall = g.createLinearGradient(0, 0, 0, 300);
      wall.addColorStop(0, look.wall[0]);
      wall.addColorStop(1, look.wall[1]);
      g.fillStyle = wall;
      g.fillRect(0, 0, W, H);
      // Crowd: louder arenas have more rows, and everyone jumps when you score
      const top = 262 - look.rows * 24;
      for (let row = 0; row < look.rows; row += 1) {
        for (let i = 0; i * 25 < W + 25; i += 1) {
          const seed = (i * 7 + row * 13) % 17;
          const jump = calm ? 0 : Math.abs(Math.sin(time * (3 + seed * 0.2) + seed)) * (2 + s.hype * 13);
          const x = i * 25 + (row % 2) * 12;
          const y = top + row * 24 - jump;
          g.globalAlpha = 0.5 + row * 0.06;
          g.fillStyle = CROWD[seed % CROWD.length];
          g.fillRect(x - 9, y + 7, 18, 20);
          dot(x, y, 7, SKIN[seed % SKIN.length]);
        }
      }
      g.globalAlpha = 1;
      // Spotlights
      for (let i = 0; i < 4; i += 1) {
        const x = (W / 4) * (i + 0.5);
        const sway = calm ? 0 : Math.sin(time * 0.7 + i * 2) * 40;
        const beam = g.createLinearGradient(0, 0, 0, 330);
        beam.addColorStop(0, 'rgba(255,255,255,0.20)');
        beam.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = beam;
        g.beginPath(); g.moveTo(x - 8, 0); g.lineTo(x + 8, 0); g.lineTo(x + 90 + sway, 330); g.lineTo(x - 90 + sway, 330); g.fill();
      }
      g.fillStyle = look.team;
      g.fillRect(0, 276, W, 26);
      text(sign || look.sign, W / 2, 296, 19, look.trim);
      // Wooden floor
      const wood = g.createLinearGradient(0, 302, 0, H);
      wood.addColorStop(0, '#b9712f');
      wood.addColorStop(1, '#e6a457');
      g.fillStyle = wood;
      g.fillRect(0, 302, W, H - 302);
      for (let i = -12; i < 24; i += 1) line([[W / 2 + (i - 6) * 60, 302], [W / 2 + (i - 6) * 110, H]], 1, 'rgba(90,45,10,0.3)');
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4;
      g.beginPath(); g.ellipse(hoopX(), 372, W * 0.44, 62, 0, 0, 7); g.stroke();
      g.fillStyle = look.team; g.globalAlpha = 0.55;
      g.beginPath(); g.ellipse(hoopX(), 372, W * 0.15, 32, 0, 0, 7); g.fill();
      g.globalAlpha = 1;
    }

    function drawHoop() {
      const x = hoopX();
      line([[x + 78, FLOOR - 10], [x + 78, 120], [x + 46, 120]], 13, '#59607a');
      g.fillStyle = '#f4f7ff'; g.fillRect(x + 34, 74, 11, 118);
      g.fillStyle = '#ff5a3c'; g.fillRect(x + 34, 128, 11, 36);
      const sway = Math.sin(s.net * 18) * s.net * 9;
      for (let i = 0; i <= 5; i += 1) {
        line([[x - 30 + i * 12, RIM_Y], [x - 18 + i * 7 + sway, RIM_Y + 44 + s.net * 8]], 2, '#ffffff');
        if (i < 5) line([[x - 30 + (i + 1) * 12, RIM_Y], [x - 18 + i * 7 + sway, RIM_Y + 44 + s.net * 8]], 2, '#ffffff');
      }
      line([[x - 32, RIM_Y], [x + 34, RIM_Y]], 7, '#ff5a3c');
    }

    // One figure, drawn from its feet up.
    function person(x, lift, { team, trim, number, skin, arms, bob = 0 }) {
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.beginPath(); g.ellipse(x, FLOOR + 4, 40 - lift * 0.2, 9, 0, 0, 7); g.fill();
      g.save();
      g.translate(x, FLOOR - lift);
      const bend = bob * 6;
      line([[-13, -80 + bend], [-22, -42 + bend / 2], [-20, -4]], 15, skin);
      line([[13, -80 + bend], [22, -42 + bend / 2], [20, -4]], 15, skin);
      line([[-24, -2], [-10, -2]], 12, '#ffffff');
      line([[16, -2], [32, -2]], 12, '#ffffff');
      g.translate(0, bend);
      const [left, right] = arms;
      line([[-26, -148], ...left], 13, skin);
      g.fillStyle = team;
      g.beginPath(); g.moveTo(-27, -104); g.lineTo(27, -104); g.lineTo(31, -56); g.lineTo(3, -56); g.lineTo(0, -74); g.lineTo(-3, -56); g.lineTo(-31, -56); g.fill();
      g.beginPath(); g.moveTo(-28, -160); g.quadraticCurveTo(0, -142, 28, -160); g.lineTo(27, -98); g.lineTo(-27, -98); g.fill();
      line([[-27, -100], [27, -100]], 5, trim);
      text(String(number), 0, -113, 32, trim);
      line([[26, -148], ...right], 13, skin);
      line([[0, -160], [0, -168]], 13, skin);
      dot(0, -186, 21, skin);
      g.fillStyle = '#1b1210';
      g.beginPath(); g.arc(0, -190, 21.5, Math.PI, 0); g.fill();
      line([[-20, -189], [20, -189]], 6, trim);
      dot(6, -181, 2.6, '#1b1210'); dot(15, -181, 2.6, '#1b1210');
      line([[6, -173], [13, -173]], 2.4, '#1b1210');
      g.restore();
    }

    function drawBall(x, y, spin = 0) {
      dot(x, y, 15, '#f27a1a');
      g.save(); g.translate(x, y); g.rotate(spin);
      g.strokeStyle = '#5c2703'; g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, 15, 0, 7); g.moveTo(-15, 0); g.lineTo(15, 0); g.moveTo(0, -15); g.lineTo(0, 15); g.stroke();
      g.restore();
    }

    const UP = [[[-34, -186], [-22, -222]], [[34, -186], [24, -224]]];
    const SHOOT = [[[-22, -190], [6, -224]], [[34, -182], [22, -226]]];
    const DOWN = [[[-40, -120], [-36, -90]], [[40, -120], [36, -90]]];

    function drawPlayers(look) {
      const x = playerX();
      const me = { team: look.team, trim: look.trim, number: s.number, skin: SKIN[s.skin] || SKIN[2] };
      const wave = Math.abs(Math.sin(time * 5.5));
      if (s.contested) {
        person(x + 92, s.mode === 'air' || s.mode === 'windup' ? 26 : 0, { team: '#e9ecf5', trim: '#20253a', number: 0, skin: SKIN[1], arms: UP, bob: calm ? 0 : wave });
      }
      if (s.mode === 'windup') {
        const up = Math.min(1, s.clock / 0.22);
        person(x, up * 34, { ...me, arms: SHOOT, bob: 1 - up });
        drawBall(x + 16, FLOOR - 242 - up * 34);
      } else if (s.mode === 'air') {
        person(x, Math.max(0, 34 - s.clock * 90), { ...me, arms: SHOOT });
      } else if (s.mode === 'party') {
        person(x, calm ? 0 : wave * 34, { ...me, arms: UP });
      } else if (s.mode === 'sad') {
        person(x, 0, { ...me, arms: DOWN, bob: 1 });
      } else {
        const bounce = calm ? 0.6 : wave;
        person(x, 0, { ...me, arms: [DOWN[0], [[44, -122], [54, -104 - bounce * 8]]], bob: bounce * 0.5 });
        drawBall(x + 58, FLOOR - 15 - bounce * 74, time * 3);
      }
      if (s.ball) drawBall(s.ball.x, s.ball.y, time * 9);
    }

    const zoneStart = () => 0.62 - s.meter.zone / 2;
    function drawMeter() {
      if (!s.meter) return;
      const w = 230, x = Math.max(16, playerX() - w / 2), y = 104;
      g.fillStyle = '#0c0e17'; g.fillRect(x - 6, y - 6, w + 12, 36);
      g.fillStyle = '#ff5964'; g.fillRect(x, y, w, 24);
      g.fillStyle = '#ffd257'; g.fillRect(x + w * Math.max(0, zoneStart() - 0.1), y, w * Math.min(1, s.meter.zone + 0.2), 24);
      g.fillStyle = '#3ddc84'; g.fillRect(x + w * zoneStart(), y, w * s.meter.zone, 24);
      g.fillStyle = '#ffffff'; g.fillRect(x + w * s.meter.at - 4, y - 10, 8, 44);
      text('STOP IT IN THE GREEN', x + w / 2, y + 52, 18, '#ffffff', '#0c0e17');
    }

    function confetti(count) {
      if (calm) return;
      for (let i = 0; i < count; i += 1) {
        s.bits.push({ x: hoopX() - 60 + Math.random() * 120, y: 60 + Math.random() * 60, vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 260, c: CROWD[i % CROWD.length], life: 2.2 });
      }
    }
    const say = (words, colour) => s.words.push({ words, colour, age: 0 });

    function land(made) {
      s.hype = made ? 1 : 0;
      s.mode = made ? 'party' : 'sad';
      s.clock = 0;
      if (made) { s.net = 1; s.shake = calm ? 0 : 7; confetti(50); say('SWISH!', '#3ddc84'); SOUNDS.make(); }
      else { say('CLANK!', '#ff7d78'); SOUNDS.miss(); }
      const done = s.done;
      s.done = null;
      if (done) done(made);
    }

    function step(dt) {
      time += dt;
      s.clock += dt;
      s.net = Math.max(0, s.net - dt * 1.3);
      s.shake = Math.max(0, s.shake - dt * 18);
      if (s.mode !== 'party') s.hype = Math.max(0, s.hype - dt * 0.5);
      if (s.meter && s.meter.running) {
        s.meter.phase += dt * s.meter.speed;
        s.meter.at = 0.5 - Math.cos(s.meter.phase * Math.PI) / 2;
      }
      if (s.mode === 'windup' && s.clock > 0.24) { s.mode = 'air'; s.clock = 0; s.meter = null; }
      if (s.mode === 'air') {
        const t = Math.min(1, s.clock / 0.95);
        const x0 = playerX() + 16, y0 = FLOOR - 276, x1 = hoopX() + (s.made ? 0 : -30), y1 = RIM_Y - 6;
        s.ball = { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 96, vx: s.made ? 0 : -150, vy: s.made ? 170 : -190 };
        if (t === 1) land(s.made);
      } else if (s.ball) {
        s.ball.vy += 900 * dt;
        s.ball.x += s.ball.vx * dt;
        s.ball.y += s.ball.vy * dt;
        if (s.ball.y > FLOOR - 15) { s.ball.y = FLOOR - 15; s.ball.vy *= -0.6; }
      }
      s.bits.forEach((b) => { b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; });
      s.bits = s.bits.filter((b) => b.life > 0);
      s.words.forEach((w) => { w.age += dt; });
      s.words = s.words.filter((w) => w.age < 1.6);
    }

    function draw(now) {
      if (!canvas.isConnected) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      const scale = window.devicePixelRatio || 1;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (width && height) {
        if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
        }
        W = (width / height) * H;
        step(dt);
        const k = canvas.height / H;
        g.setTransform(k, 0, 0, k, 0, 0);
        if (s.shake) g.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
        const look = LOOKS[s.stage] || LOOKS.hs;
        drawRoom(look);
        drawHoop();
        drawPlayers(look);
        drawMeter();
        s.bits.forEach((b) => { g.fillStyle = b.c; g.fillRect(b.x, b.y, 9, 9); });
        s.words.forEach((w) => text(w.words, W / 2, 180 - w.age * 26, 62 * Math.min(1, 0.5 + w.age * 4), w.colour, '#0c0e17'));
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);

    const rest = () => { s.mode = 'idle'; s.ball = null; s.meter = null; s.contested = false; };
    return {
      canvas,
      setPlayer(player) { s.stage = player.stage; s.number = Number(player.number) || 0; s.skin = Number(player.skin) || 0; },
      rest,
      say,
      // zone: how wide the green part is, from 0 to 1
      aim(zone, speed, contested) {
        rest();
        s.contested = contested;
        s.meter = { zone, speed, at: 0, phase: 0, running: true };
      },
      shoot(done) {
        if (!s.meter || !s.meter.running) return;
        s.meter.running = false;
        s.made = s.meter.at >= zoneStart() && s.meter.at <= zoneStart() + s.meter.zone;
        s.mode = 'windup';
        s.clock = 0;
        s.done = done;
      },
      celebrate(words) { rest(); s.mode = 'party'; s.hype = 1; confetti(140); say(words, '#ffd257'); SOUNDS.win(); }
    };
  }

  // One possession: answer the question, then take the shot yourself.
  // options[0] is the right answer. A right answer gives an open shot.
  function possession({ arena, panel, heading, question, options, why, topic, skill = 40, nextLabel, onAnswer, onEnd }) {
    const make = (tag, words, className) => {
      const node = document.createElement(tag);
      if (words) node.textContent = words;
      if (className) node.className = className;
      return node;
    };
    arena.rest();
    const title = make('h2', question);
    const list = make('div', '', 'actions answers');
    const feedback = make('div', '', 'feedback');
    feedback.setAttribute('role', 'status');
    const next = make('div', '', 'actions');
    const order = options.map((option) => ({ option, at: Math.random() })).sort((a, b) => a.at - b.at);
    const buttons = order.map(({ option }) => {
      const b = make('button', option);
      b.type = 'button';
      b.addEventListener('click', () => {
        const right = option === options[0];
        buttons.forEach((x) => {
          x.disabled = true;
          if (x.textContent === options[0]) x.classList.add('is-right');
          else if (x === b) x.classList.add('is-wrong');
        });
        SOUNDS[right ? 'right' : 'wrong']();
        onAnswer(right);
        feedback.append(make('p', right ? 'Right! You are wide open.' : 'Not quite. The defender is all over you.', right ? 'swish' : 'brick'), make('p', why));
        if (!right && topic) {
          const lesson = make('a', `Review the ${topic} lesson`);
          lesson.href = `${topic}.html`;
          lesson.target = '_blank';
          feedback.append(lesson);
        }
        arena.aim(right ? 0.26 + skill / 700 : 0.09 + skill / 1400, right ? 0.85 : 1.35, !right);
        const shoot = make('button', 'SHOOT!', 'primary shoot');
        shoot.type = 'button';
        const fire = () => {
          if (shoot.disabled) return;
          shoot.disabled = true;
          arena.canvas.removeEventListener('pointerdown', fire);
          arena.shoot((made) => {
            const go = make('button', nextLabel, 'primary');
            go.type = 'button';
            go.addEventListener('click', () => onEnd({ right, made }));
            next.replaceChildren(go);
            go.focus({ preventScroll: true });
          });
        };
        shoot.addEventListener('click', fire);
        arena.canvas.addEventListener('pointerdown', fire);
        next.append(shoot);
        shoot.focus({ preventScroll: true });
        list.classList.add('answered');
        list.before(next); // keep SHOOT close to the court
      });
      return b;
    });
    list.append(...buttons);
    panel.replaceChildren(...(heading ? [heading] : []), title, list, next, feedback);
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    // Bring the court to the top so the whole play fits on screen
    arena.canvas.parentElement.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  }

  function soundButton() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sound';
    const label = () => {
      b.textContent = soundOn() ? '🔊' : '🔇';
      b.setAttribute('aria-label', soundOn() ? 'Turn sound off' : 'Turn sound on');
    };
    b.addEventListener('click', () => { Career.write('sound', soundOn() ? 'off' : 'on'); label(); });
    label();
    return b;
  }

  return { mount, possession, soundButton };
})();
