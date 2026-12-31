// The picture at the top of the screen: places, players, and a ball that obeys gravity.
const Court = (() => {
  const { INK, box, digits, guy } = Art;
  const GRAVITY = 270;
  const BALL = 4;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Sound: tiny console-style beeps
  let audio;
  const soundOn = () => Career.read('sound') !== 'off';
  function beep(notes, type = 'square', loud = 0.035) {
    if (!soundOn()) return;
    try {
      audio = audio || new AudioContext();
      for (const [freq, at, length] of notes) {
        const osc = audio.createOscillator(), gain = audio.createGain(), start = audio.currentTime + at;
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(loud, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        osc.connect(gain).connect(audio.destination);
        osc.start(start); osc.stop(start + length);
      }
    } catch { /* no sound available */ }
  }
  const SOUND = {
    tap: () => beep([[440, 0, 0.05]]),
    right: () => beep([[523, 0, 0.08], [784, 0.08, 0.14]]),
    wrong: () => beep([[196, 0, 0.12], [147, 0.1, 0.2]]),
    rim: () => beep([[330, 0, 0.05], [247, 0.03, 0.06]], 'triangle', 0.08),
    bounce: () => beep([[90, 0, 0.06]], 'triangle', 0.09),
    score: () => beep([[659, 0, 0.07], [784, 0.07, 0.07], [1047, 0.14, 0.2]]),
    miss: () => beep([[220, 0, 0.1], [165, 0.1, 0.2]]),
    win: () => beep([[523, 0, 0.1], [523, 0.12, 0.1], [523, 0.24, 0.1], [698, 0.36, 0.3], [880, 0.6, 0.4]])
  };

  function mount(holder) {
    const canvas = document.createElement('canvas');
    canvas.tabIndex = -1;
    canvas.setAttribute('role', 'img');
    holder.append(canvas);
    const g = canvas.getContext('2d');
    let W = 320, H = 180, unit = 1, floor = 146, time = 0, last = 0, backdrop = null;
    const s = {
      place: 'street', look: { kit: 'street', skin: 2, hair: 0, colour: 0, number: 23 }, mode: 'idle', clock: 0, cheer: 0,
      us: 0, them: 0, ball: null, aim: null, pull: null, guard: false, spot: 104, net: 0, bits: [], words: null, trail: [], coach: false, done: null
    };

    // ---------- Where things are
    const hoopX = () => Math.round(W / 2 + Math.min(W / 2 - 22, 118));
    const rimY = () => floor - 68;
    const manX = () => {
      if (s.place === 'locker') return Math.round(W * 0.5);
      if (s.coach) return Math.round(W * 0.62);
      return Math.max(20, hoopX() - Math.min(s.spot, hoopX() - 22));
    };
    const handY = () => floor - 58;
    const clear = () => Math.ceil((60 * (window.devicePixelRatio || 1)) / unit); // below the bars in the corners
    const tiers = () => Math.max(4, Math.floor((floor - 150) / 16) + 4); // taller screens get more bleachers

    // ---------- Places, painted once and reused
    const rng = (seed) => { let n = seed; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; };

    function planks(b, light, dark, seam) {
      box(b, 0, floor - 4, W, H - floor + 4, light);
      box(b, 0, floor - 4, W, 2, seam);
      const r = rng(7);
      for (let y = floor - 2, row = 0; y < H; y += 5, row += 1) {
        box(b, 0, y + 4, W, 1, dark);
        for (let x = -r() * 40; x < W; x += 26 + r() * 30) { box(b, x, y, 1, 4, dark); if (r() > 0.6) box(b, x + 1, y, 18, 4, seam); }
      }
    }
    function banner(b, x, y, colour, trim, text) {
      box(b, x, y, 20, 24, INK); box(b, x + 1, y + 1, 18, 20, colour); box(b, x + 1, y + 21, 6, 2, colour); box(b, x + 13, y + 21, 6, 2, colour);
      box(b, x + 3, y + 3, 14, 1, trim);
      digits(b, text, x + 3, y + 8, trim, 2);
    }

    function paintStreet(b) {
      const bands = ['#7db4cf', '#94c3d3', '#b3d2cf', '#d5dcc0', '#f0dfae'];
      bands.forEach((c, i) => box(b, 0, Math.round((i * floor) / 5), W, Math.ceil(floor / 5) + 1, c));
      box(b, W * 0.18, floor * 0.2, 14, 14, '#fff3d6'); box(b, W * 0.18 - 2, floor * 0.2 + 2, 18, 10, '#fff3d6'); box(b, W * 0.18 + 2, floor * 0.2 - 2, 10, 18, '#fff3d6');
      // North Shore mountains
      const base = floor - 34, peaks = [[0, 40], [0.16, 62], [0.3, 46], [0.47, 74], [0.62, 52], [0.8, 68], [1, 44]];
      for (let x = 0; x < W; x += 2) {
        const t = x / W;
        const i = Math.max(0, peaks.findIndex(([p]) => p >= t) - 1);
        const [p0, h0] = peaks[i], [p1, h1] = peaks[i + 1];
        const h = Math.round((h0 + ((h1 - h0) * (t - p0)) / (p1 - p0) + ((x * 7) % 5)) / 2) * 2;
        box(b, x, base - h, 2, h, '#54798f');
        if (h > 48) box(b, x, base - h, 2, Math.min(9, h - 46), '#fffaf0');
        box(b, x, base - Math.round(h * 0.42), 2, Math.round(h * 0.42), '#3f6273');
      }
      // Downtown
      const r = rng(41);
      for (let x = 2; x < W; ) {
        const w = 9 + Math.floor(r() * 11), h = 14 + Math.floor(r() * 38);
        const c = ['#8b97a3', '#6f7f8e', '#a7a79c'][Math.floor(r() * 3)];
        box(b, x, floor - 22 - h, w, h, c); box(b, x + w - 2, floor - 22 - h, 2, h, '#566573');
        for (let y = floor - 19 - h; y < floor - 26; y += 4) for (let k = x + 2; k < x + w - 3; k += 3) if (r() > 0.35) box(b, k, y, 1, 2, r() > 0.7 ? '#f6c445' : '#d6e3e2');
        x += w + Math.floor(r() * 7);
      }
      for (let x = -4; x < W; x += 9) { box(b, x, floor - 27, 10, 9, '#2f6148'); box(b, x + 2, floor - 30, 6, 4, '#3b7d5c'); }
      // Chain-link fence
      for (let x = 0; x < W + 40; x += 6) for (let y = 0; y < 34; y += 1) { box(b, x - y % 6, floor - 38 + y, 1, 1, '#c3cbc4'); box(b, x - 6 + (y % 6), floor - 38 + y, 1, 1, '#c3cbc4'); }
      for (let x = 14; x < W; x += 58) box(b, x, floor - 41, 2, 38, '#717c7c');
      box(b, 0, floor - 40, W, 2, '#717c7c');
      // Painted asphalt
      box(b, 0, floor - 4, W, H, '#4b7f78'); box(b, 0, floor - 4, W, 1, '#325b56');
      for (let i = 0; i < W * 0.7; i += 1) box(b, r() * W, floor - 2 + r() * (H - floor), 2, 1, i % 2 ? '#416f69' : '#568c84');
      box(b, hoopX() - 62, floor + 3, W, 2, '#f3ead2'); box(b, hoopX() - 62, floor + 3, 2, H, '#f3ead2');
    }

    function paintGym(b, place) {
      const r = rng(97);
      if (place === 'hs') {
        box(b, 0, 0, W, floor, '#e6cf9f');
        for (let y = 0, row = 0; y < floor - 46; y += 7, row += 1) { box(b, 0, y + 6, W, 1, '#d2b67f'); for (let x = row % 2 ? -7 : 0; x < W; x += 14) box(b, x, y, 1, 6, '#d2b67f'); }
        box(b, 0, 0, W, 5, '#7c5a3a'); for (let x = 10; x < W; x += 44) box(b, x, 5, 24, 3, '#fffaf0');
        [['88', '#c8352d'], ['93', '#23549c'], ['07', '#c8352d']].forEach(([n, c], i) => banner(b, 8 + i * 25, clear(), c, '#fff3d6', n));
        for (let row = 4 - tiers(); row < 4; row += 1) { box(b, 0, floor - 46 + row * 10, W, 10, row & 1 ? '#b98146' : '#c9925a'); box(b, 0, floor - 46 + row * 10, W, 2, '#e2b47c'); box(b, 0, floor - 37 + row * 10, W, 1, '#7c5a3a'); }
        box(b, 0, floor - 9, W, 6, '#23549c'); for (let x = 0; x < W; x += 24) box(b, x, floor - 9, 1, 6, '#173a70');
      } else {
        const look = { college: ['#28406b', '#1d2f52', '#f6c445'], gleague: ['#59646b', '#444d54', '#f3ead2'], nba: ['#2a2733', '#1f1c28', '#c8352d'] }[place];
        box(b, 0, 0, W, floor, look[1]);
        for (let y = 26, row = 0; y < floor - 14; y += 10, row += 1) { box(b, 0, y, W, 10, row % 2 ? look[0] : look[1]); box(b, 0, y, W, 1, INK); }
        box(b, 0, 0, W, 20, INK);
        for (let x = 8; x < W; x += 30) { box(b, x, 4, 14, 6, '#4b4f5e'); box(b, x + 2, 9, 10, 3, '#fffaf0'); }
        if (place === 'college') for (let i = 0; i < 4; i += 1) banner(b, 8 + i * 25, clear(), i % 2 ? '#f6c445' : '#23549c', i % 2 ? '#23549c' : '#f6c445', ['61', '78', '90', '14'][i]);
        box(b, 0, floor - 14, W, 11, look[2]); box(b, 0, floor - 14, W, 1, INK); box(b, 0, floor - 4, W, 1, INK);
        for (let x = 6; x < W; x += 52) { box(b, x, floor - 11, 26, 5, place === 'college' ? '#23549c' : place === 'nba' ? '#fffaf0' : '#3b7d5c'); box(b, x + 30, floor - 10, 8, 3, INK); }
      }
      if (place === 'nba') planks(b, '#d59a58', '#a86f36', '#c78a49');
      else if (place === 'gleague') planks(b, '#c9a878', '#9c7c50', '#bd9a69');
      else planks(b, '#dfa566', '#b57a40', '#d29555');
      const paint = place === 'college' ? '#23549c' : place === 'gleague' ? '#3b7d5c' : '#c8352d';
      box(b, hoopX() - 62, floor + 4, W, 14, paint);
      box(b, hoopX() - 62, floor + 3, W, 2, '#fffaf0'); box(b, hoopX() - 62, floor + 18, W, 2, '#fffaf0'); box(b, hoopX() - 62, floor + 3, 2, 17, '#fffaf0');
      for (let i = 0; i < 40; i += 1) box(b, r() * W, floor + r() * (H - floor), 7, 1, 'rgba(255,250,240,0.35)');
      return r;
    }

    // ---------- The sky classroom, where lessons happen
    function paintSky(b) {
      ['#5f9fc4', '#79b1cf', '#94c3d8', '#b3d6de', '#d3e6dc'].forEach((c, i) => box(b, 0, Math.round((i * H) / 5), W, Math.ceil(H / 5) + 1, c));
      const x = Math.round(W * 0.88), y = Math.round(H * 0.3);
      box(b, x - 8, y - 6, 16, 12, '#fff3d6'); box(b, x - 6, y - 8, 12, 16, '#fff3d6');
    }
    const roomy = () => W >= 330;
    function drawSky() {
      [[0.1, 0.08, 46, 16, 3], [0.5, 0.3, 34, 12, 2], [0.8, 0.12, 58, 18, 4], [0.3, 0.62, 40, 14, 2.4], [0.95, 0.5, 50, 16, 3.4]].forEach(([x, y, w, h, speed]) => {
        const from = ((x * (W + 80) + (calm ? 0 : time * speed)) % (W + 80)) - 70;
        g.globalAlpha = 0.6; g.drawImage(Sky.cloud(w, h, false), Math.round(from), Math.round(y * H)); g.globalAlpha = 1;
      });
      if (roomy()) for (let x = -20, i = 0; x < W; x += 54, i += 1) g.drawImage(Sky.cloud(72, 40, false), x + (calm ? 0 : Math.round(Math.sin(time * 0.6 + i) * 2)), floor - 14 + (i % 2) * 3);
      if (s.plan) Sky.draw(g, s.plan, calm ? 0.45 : time);
    }
    const words = document.createElement('div');
    words.className = 'labels';
    holder.append(words);
    function arrange() {
      words.replaceChildren();
      s.plan = null;
      if (!s.scene) return;
      const top = clear() + 4, side = roomy() ? 66 : 6, w = Math.min(W - side * 2, 330);
      s.plan = Sky.layout(s.scene, { x: Math.round((W - w) / 2), y: top, w, h: Math.min(H - top - (roomy() ? 18 : 12), 170) });
      const k = unit / (window.devicePixelRatio || 1);
      for (const l of s.plan.labels) {
        const tag = document.createElement('span');
        tag.className = l.kind; tag.textContent = l.text;
        tag.style.left = `${l.x * k}px`; tag.style.top = `${l.y * k}px`;
        words.append(tag);
      }
    }

    function paintLocker(b) {
      box(b, 0, 0, W, floor, '#d9c79c'); box(b, 0, 0, W, 9, '#b39d6d');
      for (let x = 20; x < W; x += 70) { box(b, x, 4, 32, 4, INK); box(b, x + 1, 5, 30, 2, '#fffaf0'); }
      const start = Math.round(W / 2) - 16 - Math.ceil(W / 64) * 32;
      for (let x = start, i = 0; x < W; x += 32, i += 1) {
        const mine = x === Math.round(W / 2) - 16;
        box(b, x, floor - 100, 32, 97, INK); box(b, x + 1, floor - 99, 30, 95, mine ? '#8f2a26' : '#c8352d');
        box(b, x + 3, floor - 97, 26, 8, mine ? '#fff3d6' : '#e05a4d');
        if (mine) {
          box(b, x + 3, floor - 87, 26, 81, '#4b1d20'); box(b, x + 3, floor - 76, 26, 2, '#b39d6d');
          box(b, x + 5, floor - 84, 9, 8, '#fffaf0'); box(b, x + 5, floor - 79, 9, 1, '#c8352d'); box(b, x + 17, floor - 82, 9, 6, '#f6c445');
        } else {
          for (let k = 0; k < 4; k += 1) box(b, x + 8, floor - 82 + k * 4, 16, 2, '#97231f');
          box(b, x + 25, floor - 52, 3, 8, '#fff3d6'); if (i % 3 === 1) { box(b, x + 9, floor - 62, 14, 10, '#fffaf0'); box(b, x + 11, floor - 59, 9, 1, '#54798f'); box(b, x + 11, floor - 56, 7, 1, '#54798f'); }
        }
      }
      box(b, 0, floor - 4, W, H, '#8fa9a5');
      for (let y = floor - 4, row = 0; y < H; y += 9, row += 1) for (let x = row % 2 ? -12 : 0; x < W; x += 24) box(b, x, y, 12, 9, '#a7bfb9');
      const c = Math.round(W / 2);
      box(b, c - 92, floor - 15, 56, 4, '#b57a40'); box(b, c - 92, floor - 11, 56, 1, INK); box(b, c - 88, floor - 11, 3, 14, INK); box(b, c - 43, floor - 11, 3, 14, INK);
      box(b, c - 84, floor - 25, 20, 10, INK); box(b, c - 83, floor - 24, 18, 9, '#23549c'); box(b, c - 78, floor - 28, 8, 4, INK);
      box(b, c + 40, floor - 34, 26, 36, INK); for (let i = 0; i < 3; i += 1) for (let k = 0; k < 2; k += 1) { box(b, c + 43 + k * 11, floor - 31 + i * 11, 9, 9, '#e8762c'); box(b, c + 47 + k * 11, floor - 31 + i * 11, 1, 9, INK); }
    }

    const CROWD = ['#c8352d', '#23549c', '#f3ead2', '#e9b23f', '#3b7d5c', '#7a5a78'];
    function drawCrowd() {
      const rows = { hs: [tiers(), floor - 8 - tiers() * 10, 10, 0.68], college: [Math.ceil((floor - 46 - clear()) / 10), clear() + 28, 10, 0.93], gleague: [Math.ceil((floor - 46) / 10), 28, 10, 0.32], nba: [Math.ceil((floor - 46) / 10), 28, 10, 0.97] }[s.place];
      if (!rows) return;
      const [count, top, gap, full] = rows;
      const r = rng(13 + count);
      for (let row = 0; row < count && top + row * gap < floor - 16; row += 1) {
        for (let x = 3 + (row % 2) * 4; x < W; x += 9) {
          const skip = r() > full, skin = Art.SKINS[Math.floor(r() * 5)][0], shirt = CROWD[Math.floor(r() * 6)], beat = r() * 6;
          if (skip) continue;
          const up = !calm && s.cheer > 0 && Math.sin(time * 13 + beat * 3) > 0 ? 3 : !calm && Math.sin(time * 1.6 + beat) > 0.93 ? 1 : 0;
          const y = top + row * gap - up + 1;
          box(g, x, y, 4, 4, skin); box(g, x, y - 1, 4, 2, beat > 3 ? '#2b2024' : '#7c4a2a'); box(g, x - 1, y + 4, 6, 5, shirt);
          if (up === 3) { box(g, x - 2, y - 1, 1, 5, skin); box(g, x + 5, y - 1, 1, 5, skin); }
        }
      }
      if (s.place === 'nba') box(g, 0, 20, W, floor - 34, 'rgba(29,26,38,0.45)'); // house lights down
      if (s.place === 'nba') { box(g, 0, 26, W, 1, INK); if (!calm && Math.random() < (s.cheer > 0 ? 0.4 : 0.03)) box(g, Math.random() * W, 30 + Math.random() * (floor - 60), 3, 3, '#fffaf0'); }
    }

    function drawBoard() {
      if (!['hs', 'college', 'gleague', 'nba'].includes(s.place) || !s.live) return;
      const x = Math.round(W / 2) - 30, y = W < 260 ? clear() + (s.place === 'hs' || s.place === 'college' ? 30 : 0) : 10;
      if (y > rimY() - 60 && W < 260) return;
      box(g, x - 1, y - 1, 62, 25, INK); box(g, x, y, 60, 23, '#2b2f3d'); box(g, x + 2, y + 2, 56, 19, INK);
      const two = (n) => String(n).padStart(2, '0');
      digits(g, two(s.us), x + (s.us > 99 ? 4 : 6), y + 6, '#f6c445', 2);
      digits(g, two(s.them), x + (s.them > 99 ? 33 : 38), y + 6, '#ff6a4d', 2);
    }

    function drawHoop() {
      const x = hoopX(), y = rimY();
      const pole = s.place === 'street' ? '#717c7c' : '#3d4252';
      box(g, x + 22, y - 12, 5, floor - y + 14, INK); box(g, x + 23, y - 12, 3, floor - y + 13, pole);
      box(g, x + 14, y - 10, 12, 4, INK); box(g, x + 14, y - 9, 11, 2, pole);
      if (s.place !== 'street') { box(g, x + 19, floor - 24, 11, 27, INK); box(g, x + 20, floor - 23, 9, 25, s.place === 'college' ? '#f6c445' : '#c8352d'); }
      box(g, x + 11, y - 29, 4, 36, INK); box(g, x + 12, y - 28, 2, 34, '#fffaf0'); box(g, x + 11, y - 13, 2, 9, '#c8352d');
      const drop = s.net > 0 ? Math.round(Math.sin(s.net * 20) * 2) : 0;
      for (let row = 0; row < 6; row += 1) {
        const inset = Math.floor(row / 2);
        for (let k = inset; k <= 16 - inset; k += 4) box(g, x - 8 + k + (row % 2 ? 2 : 0) + (row > 2 ? drop : 0), y + 2 + row * 2, 1, 2, '#fffaf0');
      }
      box(g, x - 10, y - 1, 21, 3, INK); box(g, x - 9, y, 20, 1, '#ff5a2f');
    }

    const drawMan = (look, pose, x, y) => {
      box(g, x - 9, floor + 1, 19, 2, 'rgba(29,26,38,0.3)');
      g.drawImage(guy(look, pose), Math.round(x) - 24, Math.round(y) - 66);
    };
    function drawBall(x, y) {
      const bx = Math.round(x), by = Math.round(y);
      box(g, bx - 3, by - 4, 6, 8, INK); box(g, bx - 4, by - 3, 8, 6, INK);
      box(g, bx - 3, by - 3, 6, 6, '#e8762c'); box(g, bx - 3, by - 3, 3, 2, '#f7a35c');
      if (Math.floor(time * 12) % 2 && s.ball) box(g, bx - 3, by, 6, 1, INK); else box(g, bx, by - 3, 1, 6, INK);
    }

    // ---------- Shooting
    function launch() {
      const p = s.pull;
      const v = { x: p.x * 4.4, y: p.y * 4.4 };
      const speed = Math.hypot(v.x, v.y), most = 292;
      if (speed > most) { v.x *= most / speed; v.y *= most / speed; }
      if (s.guard && !calm) {
        // A hand in your face: the aim sways, so you have to time it
        const turn = Math.sin(time * 3.1) * 0.13, push = 1 + Math.sin(time * 4.3 + 1) * 0.09;
        return { x: (v.x * Math.cos(turn) - v.y * Math.sin(turn)) * push, y: (v.x * Math.sin(turn) + v.y * Math.cos(turn)) * push };
      }
      return v;
    }
    const hand = () => ({ x: manX() + 9, y: handY() - 6 });
    // The speed that would drop the ball through the rim at this angle
    function perfect(v) {
      const from = hand(), dx = hoopX() - from.x, dy = from.y - rimY();
      const angle = Math.atan2(-v.y, v.x);
      const under = 2 * Math.cos(angle) ** 2 * (dx * Math.tan(angle) - dy);
      return under > 0 && v.x > 0 ? { speed: Math.sqrt((GRAVITY * dx * dx) / under), angle } : null;
    }

    function drawAim() {
      if (!s.aim) return;
      const from = hand();
      // Where your last miss went, so you can correct it
      if (s.ghost) s.ghost.forEach(([x, y]) => box(g, x - 1, y - 1, 2, 2, 'rgba(29,26,38,0.45)'));
      if (!s.pull) {
        // A hand that shows the gesture until you touch the court
        const t = calm ? 0.6 : (time * 0.55) % 1, k = Math.min(1, t * 1.6);
        const sx = from.x + 4, sy = floor - 28, x = sx - k * 26, y = sy + k * 28;
        for (let i = 0; i < 6; i += 1) box(g, sx - (i * k * 26) / 6, sy + (i * k * 28) / 6, 2, 2, '#fffaf0');
        box(g, x - 1, y - 1, 8, 10, INK); box(g, x, y, 6, 8, '#fffaf0'); box(g, x + 1, y - 5, 4, 6, INK); box(g, x + 2, y - 4, 2, 6, '#fffaf0');
        return;
      }
      const v = launch();
      const flight = (-2 * v.y) / GRAVITY;
      for (let i = 1; i < 60; i += 1) {
        const t = i * 0.055;
        if (t > flight * s.aim.guide) break;
        const x = from.x + v.x * t, y = from.y + v.y * t + (GRAVITY * t * t) / 2;
        if (y > floor) break;
        box(g, x - 1, y - 1, 4, 4, INK); box(g, x, y, 2, 2, i % 2 ? '#f6c445' : '#fffaf0');
      }
      const power = Math.min(1, Math.hypot(v.x, v.y) / 292);
      box(g, from.x - 34, floor - 50, 6, 44, INK); box(g, from.x - 33, floor - 49, 4, 42, '#3d4252');
      box(g, from.x - 33, floor - 7 - Math.round(42 * power), 4, Math.round(42 * power), power > 0.92 ? '#c8352d' : '#f6c445');
    }

    function release(v) {
      if (!s.aim) return;
      const best = perfect(v), speed = Math.hypot(v.x, v.y);
      let out = v;
      if (best && Math.abs(speed / best.speed - 1) < s.aim.help) out = { x: Math.cos(best.angle) * best.speed, y: -Math.sin(best.angle) * best.speed };
      s.aim = null; s.pull = null;
      s.next = out; s.path = [];
      s.mode = 'jump'; s.clock = 0;
    }

    function finishShot(made, how) {
      if (!s.done) return;
      const done = s.done;
      s.done = null;
      s.clock = 0;
      s.mode = made ? 'party' : 'sad';
      s.ghost = made ? null : (s.path || []).filter((_, i) => i % 4 === 0);
      if (s.rival) {
        if (made) { s.net = 1; SOUND.miss(); } else { s.cheer = 1; SOUND.bounce(); }
        shout(made ? 'THEY SCORE' : 'THEY MISS');
      } else {
        if (made) { s.cheer = 1.6; s.net = 1; SOUND.score(); burst(24, hoopX(), rimY() + 8); } else SOUND.miss();
        shout(how);
      }
      if (made && s.scored) s.scored();
      setTimeout(() => done(made), calm ? 500 : 1000);
    }

    function moveBall(dt) {
      const b = s.ball;
      if (!b) return;
      const rx = hoopX(), ry = rimY();
      for (let left = dt; left > 0; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240), y0 = b.y;
        b.vy += GRAVITY * h; b.x += b.vx * h; b.y += b.vy * h; b.age += h;
        for (const px of [rx - 9, rx + 9]) {
          const dx = b.x - px, dy = b.y - ry, d = Math.hypot(dx, dy);
          if (d < BALL + 0.5 && !b.scored) {
            const nx = dx / d, ny = dy / d, into = b.vx * nx + b.vy * ny;
            b.x = px + nx * (BALL + 0.5); b.y = ry + ny * (BALL + 0.5);
            if (into < 0) { b.vx -= 1.55 * into * nx; b.vy -= 1.55 * into * ny; if (!b.rim) SOUND.rim(); b.rim = true; }
          }
        }
        if (b.x + BALL > rx + 11 && b.x < rx + 15 && b.y > ry - 30 && b.y < ry + 8 && b.vx > 0) { b.x = rx + 11 - BALL; b.vx *= -0.55; b.rim = true; SOUND.rim(); }
        if (s.guard && !s.rival && !b.blocked && b.age < 0.5) {
          const gx = manX() + 33;
          if (b.x > gx - 13 && b.x < gx + 3 && b.y > floor - 66 && b.y < floor - 20) { b.blocked = true; b.vx = -70; b.vy = -30; }
        }
        if (!b.scored && b.vy > 0 && y0 <= ry && b.y > ry && Math.abs(b.x - rx) < 8) {
          b.scored = true; b.vx *= 0.15; b.vy *= 0.45;
          finishShot(true, b.rim ? 'BUCKET!' : 'SWISH!');
        }
        if (b.y > floor - BALL) {
          b.y = floor - BALL; b.vy *= -0.62; b.vx *= 0.8; b.bounces += 1;
          if (b.bounces < 4) SOUND.bounce();
          if (!b.scored) finishShot(false, b.blocked ? 'BLOCKED!' : b.rim ? 'BRICK!' : 'AIR BALL!');
        }
      }
      if (b.age < 1.6 && !b.scored) s.trail.push([b.x, b.y]);
      if (!b.rim && !b.bounces && s.path) s.path.push([Math.round(b.x), Math.round(b.y)]);
      if (s.trail.length > 9) s.trail.shift();
    }

    // ---------- Extras
    function burst(count, x, y) {
      if (calm) return;
      for (let i = 0; i < count; i += 1) s.bits.push({ x, y, vx: (Math.random() - 0.5) * 170, vy: -40 - Math.random() * 120, c: CROWD[i % 6], life: 1.6 });
    }
    const banners = document.createElement('p');
    banners.className = 'shout';
    banners.setAttribute('role', 'status');
    holder.append(banners);
    let quiet;
    function shout(words) {
      banners.textContent = words;
      banners.classList.remove('go');
      void banners.offsetWidth; // restart the animation
      banners.classList.add('go');
      clearTimeout(quiet);
      quiet = setTimeout(() => { banners.textContent = ''; }, 1300);
    }

    function resize() {
      const dpr = window.devicePixelRatio || 1, w = holder.clientWidth * dpr, h = holder.clientHeight * dpr;
      if (!w || !h) return;
      unit = Math.max(1, Math.min(Math.floor(w / 180), Math.floor(h / (s.place === 'sky' ? 130 : 150))));
      W = Math.ceil(w / unit); H = Math.ceil(h / unit);
      canvas.width = W; canvas.height = H;
      canvas.style.width = `${(W * unit) / dpr}px`; canvas.style.height = `${(H * unit) / dpr}px`;
      floor = H - Math.max(24, Math.round(H * 0.17));
      backdrop = null;
      arrange();
    }
    new ResizeObserver(resize).observe(holder);
    resize();

    function frame(now) {
      const dt = Math.min(0.04, (now - last) / 1000 || 0);
      last = now;
      time += dt; s.clock += dt;
      s.cheer = Math.max(0, s.cheer - dt); s.net = Math.max(0, s.net - dt * 1.5);
      if (!backdrop) {
        backdrop = document.createElement('canvas');
        backdrop.width = W; backdrop.height = H;
        const b = backdrop.getContext('2d');
        if (s.place === 'street') paintStreet(b); else if (s.place === 'sky') paintSky(b); else if (s.place === 'locker') paintLocker(b); else paintGym(b, s.place);
      }
      if (s.keys && s.aim) {
        s.pull = s.pull || { x: 32, y: -36 };
        s.pull.x += s.keys.x * dt * 18; s.pull.y += s.keys.y * dt * 18;
        s.pull.x = Math.max(4, Math.min(60, s.pull.x)); s.pull.y = Math.max(-66, Math.min(-4, s.pull.y));
      }
      if (s.mode === 'jump' && s.clock > 0.16) {
        const from = hand();
        s.ball = { x: from.x, y: from.y, vx: s.next.x, vy: s.next.y, age: 0, bounces: 0 };
        s.trail = [];
        s.mode = 'air'; s.clock = 0;
      }
      moveBall(dt);

      g.drawImage(backdrop, 0, 0);
      drawCrowd();
      drawBoard();
      const sky = s.place === 'sky', locker = s.place === 'locker' || sky, x = sky ? W - 38 : manX(), beat = calm ? 0 : Math.floor(time * 5) % 2;
      if (sky) drawSky();
      if (!locker) drawHoop();
      s.trail.forEach(([tx, ty], i) => box(g, tx - 1, ty - 1, i > 5 ? 3 : 2, i > 5 ? 3 : 2, 'rgba(255,250,240,0.7)'));
      const them = { kit: 'rival', skin: 1, hair: 2, colour: 0, number: 8 };
      if (s.guard) drawMan(s.rival ? s.look : them, s.mode === 'jump' || s.mode === 'air' ? 'guard1' : `guard${beat}`, x + 33, floor - (s.mode === 'jump' || (s.mode === 'air' && s.clock < 0.3) ? 6 : 0));
      let pose = `dribble${beat}`, lift = 0;
      if (s.mode === 'party') { pose = `party${beat}`; lift = beat * 5; }
      else if (s.mode === 'sad') pose = 'sad';
      else if (s.mode === 'jump') { pose = 'shoot'; lift = s.clock * 60; }
      else if (s.mode === 'air') { pose = 'shoot'; lift = Math.max(0, 9 - s.clock * 40); }
      else if (s.aim) pose = 'ready';
      else if (locker || s.coach) pose = `stand${Math.floor(time * 1.4) % 2}`;
      if (!sky || roomy()) {
        drawMan(s.rival ? them : s.look, pose, x, floor - lift);
        if (s.coach) drawMan({ kit: 'coach', skin: 1, hair: 5, colour: 4 }, `point${Math.floor(time * 2) % 2}`, sky ? 34 : x - 48, floor);
      }
      if (s.mode === 'jump') drawBall(x + 9, floor - 60 - lift);
      else if (s.ball) drawBall(s.ball.x, s.ball.y);
      else if (s.aim) drawBall(x + 12, floor - 36);
      else if (pose.startsWith('dribble')) drawBall(x + 15, floor - 4 - Math.abs(Math.sin(time * 2.5 * Math.PI)) * 15);
      drawAim();
      s.bits.forEach((b) => { b.vy += 220 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; box(g, b.x, b.y, 2, 3, b.c); });
      s.bits = s.bits.filter((b) => b.life > 0);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // ---------- Drag back and let go, or arrow keys and space
    let from = null;
    const scale = () => unit / (window.devicePixelRatio || 1);
    canvas.addEventListener('pointerdown', (e) => {
      if (!s.aim) return;
      from = { x: e.clientX, y: e.clientY };
      s.keys = null;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without it */ }
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!from || !s.aim) return;
      const p = { x: (from.x - e.clientX) / scale(), y: (from.y - e.clientY) / scale() };
      s.pull = Math.hypot(p.x, p.y) > 5 ? p : null;
    });
    const letGo = (e) => {
      if (!from) return;
      from = null;
      if (s.aim && s.pull && e.type === 'pointerup') release(launch()); else s.pull = null;
    };
    canvas.addEventListener('pointerup', letGo);
    canvas.addEventListener('pointercancel', letGo);
    const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    window.addEventListener('keydown', (e) => {
      if (!s.aim) return;
      if (KEYS[e.key]) { s.keys = { x: KEYS[e.key][0], y: KEYS[e.key][1] }; e.preventDefault(); }
      if (e.key === ' ' && s.pull) { e.preventDefault(); release(launch()); }
    });
    window.addEventListener('keyup', (e) => { if (KEYS[e.key]) s.keys = { x: 0, y: 0 }; });

    const calmDown = () => { s.mode = 'idle'; s.ball = null; s.aim = null; s.pull = null; s.keys = null; s.trail = []; s.guard = false; s.rival = false; s.scored = null; s.path = null; s.coach = false; s.done = null; };
    return {
      go(place, { coach = false, live = false } = {}) {
        calmDown();
        if (s.place !== place) { s.place = place; resize(); }
        s.coach = coach; s.live = live; s.spot = 104; s.scene = null; arrange();
        canvas.setAttribute('aria-label', { street: 'An outdoor court with mountains behind it', locker: 'Your player in the locker room', sky: 'A lesson in the clouds' }[place] || 'Your player on the court');
      },
      picture(text) {
        s.scene = text ? Sky.read(text) : null;
        arrange();
        if (s.scene) canvas.setAttribute('aria-label', `Picture of the idea: ${[...s.scene.clouds, ...Object.values(s.scene.icons)].map((n) => n.label || n.icon).filter(Boolean).join(', ')}`);
      },
      dress(look) { s.look = { ...s.look, ...look }; },
      score(us, them) { s.us = us; s.them = them; },
      place(spot, guard) { calmDown(); s.spot = spot; s.guard = guard; },
      // guide: how much of the path you see. help: how forgiving the shot is.
      shoot({ spot, guard, guide, help, again = false, scored = null }, done) {
        calmDown();
        if (!again) s.ghost = null;
        Object.assign(s, { spot, guard, aim: { guide, help }, done, scored });
        canvas.tabIndex = 0;
      },
      // The other team's turn: they shoot over you, and the ball goes where the score says
      rival(spot, made, scored, done) {
        calmDown();
        Object.assign(s, { spot, guard: true, rival: true, done, scored, mode: 'idle' });
        const mine = done;
        setTimeout(() => {
          if (s.done !== mine) return; // you left the game
          const best = perfect({ x: Math.cos(1.05), y: -Math.sin(1.05) }), speed = best.speed * (made ? 1 : 0.955);
          s.next = { x: Math.cos(best.angle) * speed, y: -Math.sin(best.angle) * speed };
          s.mode = 'jump'; s.clock = 0;
        }, 700);
      },
      release, perfect, shout, focus: () => canvas.focus({ preventScroll: true }),
      party(words) { calmDown(); s.mode = 'party'; s.cheer = 4; burst(60, W / 2, H * 0.3); shout(words); SOUND.win(); },
      mope() { calmDown(); s.mode = 'sad'; }
    };
  }
  return { mount, SOUND, soundOn };
})();
