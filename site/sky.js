// The sky classroom: pixel clouds, small icons, and traffic moving between them.
const Sky = (() => {
  const { INK, box } = Art;
  const WHITE = '#fffaf0', RED = '#c8352d', BLUE = '#23549c', GOLD = '#f6c445', GREEN = '#3b7d5c', GREY = '#717c7c', PALE = '#d6e3e2';
  const frameBox = (g, x, y, w, h, c) => { box(g, x - 1, y - 1, w + 2, h + 2, INK); box(g, x, y, w, h, c); };
  const disc = (g, cx, cy, r, c) => { for (let y = -r; y <= r; y += 1) { const w = Math.round(Math.sqrt(r * r - y * y + r * 0.6)); box(g, cx - w, cy + y, w * 2, 1, c); } };
  const ring = (g, cx, cy, r, c) => { disc(g, cx, cy, r + 1, INK); disc(g, cx, cy, r, c); };

  // Every icon is drawn around its middle and fits in about 20 by 20 pixels
  const ICONS = {
    laptop(g) { frameBox(g, -8, -8, 16, 11, '#2b2f3d'); box(g, -6, -6, 12, 7, '#7db4cf'); box(g, -5, -5, 5, 1, WHITE); frameBox(g, -10, 5, 20, 2, PALE); },
    phone(g) { frameBox(g, -5, -9, 10, 18, '#2b2f3d'); box(g, -4, -7, 8, 12, '#7db4cf'); box(g, -3, -5, 6, 3, GOLD); box(g, -1, 7, 2, 1, WHITE); },
    server(g, t) { for (let i = 0; i < 3; i += 1) { frameBox(g, -8, -9 + i * 6, 16, 5, '#8b97a3'); box(g, -8, -9 + i * 6, 16, 1, PALE); box(g, -6, -7 + i * 6, 6, 1, INK); box(g, 4, -7 + i * 6, 2, 2, Math.floor(t * 4 + i) % 3 ? '#7fd08a' : GREEN); } },
    db(g) { frameBox(g, -8, -7, 16, 14, BLUE); box(g, -6, -10, 12, 2, INK); box(g, -6, 8, 12, 2, INK); box(g, -6, -9, 12, 4, '#7db4cf'); box(g, -6, 7, 12, 2, BLUE); box(g, -8, -1, 16, 1, '#7db4cf'); box(g, -8, 4, 16, 1, '#7db4cf'); },
    bucket(g) { box(g, -9, -8, 18, 4, INK); box(g, -8, -7, 16, 2, '#8fd0a6'); for (let i = 0; i < 12; i += 1) { const w = 8 - Math.floor(i / 4); box(g, -w - 1, -4 + i, w * 2 + 2, 1, INK); box(g, -w, -4 + i, w * 2, 1, GREEN); } box(g, -6, 8, 12, 1, INK); box(g, -4, -1, 8, 4, WHITE); },
    disk(g) { frameBox(g, -8, -9, 16, 18, '#6f7f8e'); disc(g, 0, -2, 5, PALE); disc(g, 0, -2, 1, INK); box(g, 3, 2, 2, 5, INK); box(g, -6, 6, 4, 1, GOLD); },
    box(g) { frameBox(g, -9, -6, 18, 13, '#d9823b'); for (let x = -7; x < 9; x += 4) box(g, x, -5, 1, 11, '#a85a22'); box(g, -9, -6, 18, 1, '#f0ad6b'); },
    fn(g) { frameBox(g, -8, -8, 16, 16, '#e8762c'); box(g, -4, -6, 3, 2, WHITE); for (let i = 0; i < 9; i += 1) box(g, -3 + Math.round(i * 0.7), -4 + i, 3, 1, WHITE); for (let i = 0; i < 5; i += 1) box(g, -1 - i, i, 3, 1, WHITE); },
    queue(g, t) { frameBox(g, -10, -5, 20, 10, '#2b2f3d'); for (let i = 0; i < 4; i += 1) { const x = -9 + ((i * 5 + Math.floor(t * 5)) % 20); if (x < 6) box(g, x, -3, 3, 6, GOLD); } },
    plug(g) { box(g, -5, -9, 3, 5, INK); box(g, 2, -9, 3, 5, INK); frameBox(g, -7, -4, 14, 8, GOLD); box(g, -2, 4, 4, 6, INK); },
    gate(g) { frameBox(g, -9, -8, 18, 17, '#b39d6d'); box(g, -4, -3, 8, 12, INK); box(g, -9, -8, 18, 2, WHITE); box(g, -8, -4, 2, 2, GOLD); box(g, 6, -4, 2, 2, GOLD); },
    lock(g) { box(g, -5, -9, 10, 9, INK); box(g, -3, -7, 6, 7, WHITE); frameBox(g, -7, -1, 14, 10, GOLD); box(g, -1, 2, 2, 4, INK); },
    key(g) { ring(g, -4, -2, 5, GOLD); disc(g, -4, -2, 2, INK); frameBox(g, 1, -3, 9, 3, GOLD); box(g, 5, 0, 2, 4, INK); box(g, 8, 0, 2, 4, INK); },
    badge(g) { box(g, -2, -10, 4, 4, RED); frameBox(g, -7, -6, 14, 15, WHITE); disc(g, 0, -1, 3, '#a8683f'); box(g, -4, 3, 8, 3, BLUE); },
    shield(g) { for (let i = 0; i < 18; i += 1) { const w = i < 9 ? 8 : 8 - Math.floor((i - 8) * 0.8); box(g, -w - 1, -9 + i, w * 2 + 2, 1, INK); if (i && i < 17) { box(g, -w, -9 + i, w, 1, RED); box(g, 0, -9 + i, w, 1, '#e05a4d'); } } box(g, -1, -5, 2, 8, WHITE); box(g, -4, -2, 8, 2, WHITE); },
    globe(g) { ring(g, 0, 0, 8, '#7db4cf'); box(g, -5, -5, 5, 4, GREEN); box(g, 1, -2, 5, 6, GREEN); box(g, -5, 2, 3, 3, GREEN); },
    coin(g) { ring(g, 0, 0, 8, GOLD); box(g, -3, -4, 6, 2, INK); box(g, -3, -4, 2, 5, INK); box(g, -3, -1, 6, 2, INK); box(g, 1, -1, 2, 5, INK); box(g, -3, 3, 6, 2, INK); box(g, -1, -6, 2, 12, INK); },
    clock(g, t) { ring(g, 0, 0, 8, WHITE); const k = Math.floor(t * 2) % 4; box(g, -1, -1, 2, 2, INK); box(g, ...[[-1, -6, 2, 6], [0, -1, 6, 2], [-1, 0, 2, 6], [-6, -1, 6, 2]][k], RED); box(g, 0, 0, 1, 4, INK); },
    doc(g) { frameBox(g, -6, -9, 13, 18, WHITE); for (let i = 0; i < 5; i += 1) box(g, -4, -6 + i * 3, i % 2 ? 6 : 9, 1, i === 0 ? RED : BLUE); },
    gear(g, t) { const o = Math.floor(t * 3) % 2; for (const [x, y] of o ? [[-1, -10], [-1, 7], [-10, -1], [7, -1]] : [[-8, -8], [5, -8], [-8, 5], [5, 5]]) box(g, x, y, 3, 3, INK); ring(g, 0, 0, 6, '#8b97a3'); disc(g, 0, 0, 2, INK); },
    graph(g) { frameBox(g, -9, -8, 18, 16, WHITE); [2, 3, 3, 5, 8, 12].forEach((h, i) => box(g, -8 + i * 3, 7 - h, 2, h, i > 3 ? RED : BLUE)); },
    tree(g) { box(g, -1, -5, 2, 6, INK); box(g, -7, 0, 14, 2, INK); box(g, -7, 0, 2, 5, INK); box(g, 5, 0, 2, 5, INK); frameBox(g, -3, -9, 6, 5, GOLD); frameBox(g, -9, 4, 6, 5, GREEN); frameBox(g, 3, 4, 6, 5, GREEN); },
    bolt(g, t) { const c = Math.floor(t * 6) % 5 ? GOLD : WHITE; for (let i = 0; i < 18; i += 1) { const x = i < 9 ? 3 - Math.floor(i * 0.7) : 4 - Math.floor((i - 8) * 0.8); box(g, x - 3, -9 + i, 8, 1, INK); box(g, x - 2, -9 + i, i > 14 ? 3 : 6, 1, c); } },
    moon(g) { ring(g, 0, 0, 8, '#4a5a78'); disc(g, -1, 1, 5, GOLD); disc(g, 2, -1, 4, '#4a5a78'); },
    building(g) { frameBox(g, -8, -9, 16, 18, '#a7a79c'); for (let y = -7; y < 5; y += 4) for (let x = -6; x < 7; x += 4) box(g, x, y, 2, 2, GOLD); box(g, -2, 5, 4, 4, INK); },
    chip(g) { for (let i = -6; i < 7; i += 4) { box(g, i, -10, 2, 20, INK); box(g, -10, i, 20, 2, INK); } frameBox(g, -7, -7, 14, 14, GREEN); frameBox(g, -3, -3, 6, 6, GOLD); },
    bell(g, t) { const s = Math.floor(t * 8) % 2; box(g, -2 + s, -10, 3, 3, INK); for (let i = 0; i < 13; i += 1) { const w = 4 + Math.floor(i / 3); box(g, s - w - 1, -8 + i, w * 2 + 2, 1, INK); box(g, s - w, -8 + i, w * 2, 1, GOLD); } box(g, -9 + s, 5, 18, 2, INK); box(g, -2 - s, 7, 4, 3, RED); },
    check(g) { frameBox(g, -8, -8, 16, 16, GREEN); for (let i = 0; i < 4; i += 1) box(g, -5 + i, -1 + i, 2, 3, WHITE); for (let i = 0; i < 6; i += 1) box(g, -1 + i, 2 - i, 2, 3, WHITE); },
    balance(g) { frameBox(g, -9, -6, 18, 12, '#7a5a78'); box(g, -6, -1, 6, 2, WHITE); box(g, 0, -4, 2, 8, WHITE); box(g, 2, -4, 4, 2, WHITE); box(g, 2, 2, 4, 2, WHITE); },
    search(g) { for (let i = 0; i < 6; i += 1) box(g, 2 + i, 2 + i, 4, 4, INK); ring(g, -2, -2, 6, INK); disc(g, -2, -2, 5, WHITE); disc(g, -2, -2, 3, '#7db4cf'); }
  };

  // Clouds are painted once per size and kept
  const UP = 10; // room for the lumps that stick out on top
  const kept = {};
  function cloud(w, h, storm) {
    const key = `${w}-${h}-${storm}`;
    if (kept[key]) return kept[key];
    const c = document.createElement('canvas');
    c.width = w + 4; c.height = h + UP + 4;
    const g = c.getContext('2d');
    // A flat bottom, round shoulders, and lumps of different sizes along the top
    const low = Math.max(3, Math.min(8, Math.floor(h / 5), Math.floor(w / 7)));
    const count = Math.max(2, Math.round(w / (low * 2.6))), sizes = [0.35, 0.9, 0.55, 1, 0.45, 0.8, 0.6];
    const shape = (dx, dy, grow, colour) => {
      box(g, 4 + dx - grow, UP + low + 2 + dy - grow, w - 4 + grow * 2, h - low * 2 + grow * 2, colour);
      box(g, 2 + low + dx - grow, UP + h - low * 2 + dy - grow, w - low * 2 + grow * 2, low * 2 + grow * 2, colour);
      for (const side of [2 + low, 2 + w - low]) { disc(g, side + dx, UP + h - low + dy, low + grow, colour); disc(g, side + dx, UP + low + 3 + dy, low + grow, colour); }
      for (let i = 0; i <= count; i += 1) {
        const t = i / count, hill = Math.sin(Math.PI * (0.12 + t * 0.76)), r = Math.round(low * (0.75 + 0.75 * sizes[(i + w) % 7] * hill));
        disc(g, Math.round(2 + low + (w - 2 * low) * t) + dx, UP + low + 2 - Math.round(hill * low * 0.35) + dy, r + grow, colour);
      }
    };
    shape(0, 0, 1, storm ? '#3d4252' : '#6f9db5');
    shape(0, 0, 0, storm ? '#7c8596' : '#bcd6df');
    g.save(); g.beginPath(); g.rect(0, 0, w + 4, UP + h - 2); g.clip();
    shape(0, 0, 0, storm ? '#98a1b0' : WHITE);
    g.restore();
    kept[key] = c;
    return c;
  }

  // The words in visuals.js, turned into things to draw
  function read(text) {
    const scene = { clouds: [], icons: {}, links: [] };
    for (const piece of text.split(';')) {
      let m;
      if ((m = piece.match(/^([~!]) (\S+) (\S+) (\S+) (\S+) ?(.*)$/))) scene.clouds.push({ storm: m[1] === '!', x: +m[2], y: +m[3], w: +m[4], h: +m[5], label: m[6] });
      else if ((m = piece.match(/^(\w):(\w+)(\*?) (\S+) (\S+) ?(.*)$/))) scene.icons[m[1]] = { icon: m[2], broken: !!m[3], x: +m[4], y: +m[5], label: m[6] };
      else if ((m = piece.match(/^(\w)([>=|-])(\w)(?::(.*))?$/))) scene.links.push({ from: m[1], kind: m[2], to: m[3], label: m[4] || '' });
      else throw new Error(`Cannot read picture piece: ${piece}`);
    }
    return scene;
  }

  // Where everything lands inside the free part of the screen
  function layout(scene, area) {
    const px = (x) => Math.round(area.x + (x / 100) * area.w), py = (y) => Math.round(area.y + (y / 100) * area.h);
    const labels = [];
    const clouds = scene.clouds.map((c) => {
      const o = { storm: c.storm, x: px(c.x), y: py(c.y), w: Math.round((c.w / 100) * area.w), h: Math.round((c.h / 100) * area.h) };
      if (c.label) labels.push({ text: c.label, x: o.x + o.w / 2, y: o.y + 9, kind: 'big' });
      return o;
    });
    const at = {};
    for (const [key, n] of Object.entries(scene.icons)) {
      at[key] = { ...n, x: Math.max(area.x + 11, Math.min(area.x + area.w - 11, px(n.x))), y: py(n.y) };
      if (n.label) labels.push({ text: n.label, x: at[key].x, y: at[key].y + 17, kind: '' });
    }
    const links = scene.links.map((l) => {
      const a = at[l.from], b = at[l.to], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
      const o = { kind: l.kind, x: a.x + ux * 14, y: a.y + uy * 13, ux, uy, d: Math.max(4, d - 28) };
      if (l.label) labels.push({ text: l.label, x: o.x + ux * o.d * 0.5, y: o.y + uy * o.d * 0.5 - 9, kind: '' });
      return o;
    });
    return { clouds, icons: Object.values(at), links, labels };
  }

  function packet(g, x, y, c) { x = Math.round(x); y = Math.round(y); box(g, x - 3, y - 3, 6, 6, INK); box(g, x - 2, y - 2, 4, 4, c); }
  function cross(g, x, y) { x = Math.round(x); y = Math.round(y); for (let i = -4; i < 5; i += 1) { box(g, x + i - 2, y + i - 1, 4, 3, INK); box(g, x - i - 2, y + i - 1, 4, 3, INK); } for (let i = -4; i < 5; i += 1) { box(g, x + i - 1, y + i, 2, 1, '#ff6a4d'); box(g, x - i - 1, y + i, 2, 1, '#ff6a4d'); } }

  function draw(g, plan, time) {
    plan.clouds.forEach((c) => g.drawImage(cloud(c.w, c.h, c.storm), c.x - 2, c.y - UP));
    plan.links.forEach((l, i) => {
      const stop = l.kind === '|' ? l.d * 0.5 : l.d;
      for (let k = 0; k < stop; k += 4) box(g, l.x + l.ux * k - 1, l.y + l.uy * k - 1, 2, 2, '#3d4252');
      if (l.kind === '-') return;
      const t = (time * Math.min(1, 34 / l.d) + i * 0.29) % 1;
      const along = (k, c) => packet(g, l.x + l.ux * l.d * k, l.y + l.uy * l.d * k, c);
      if (l.kind === '>') along(t, GOLD);
      if (l.kind === '=') { const back = (time * 0.5 + i * 0.29) % 1; if (back < 0.5) along(back * 2, GOLD); else along(2 - back * 2, '#7fd08a'); }
      if (l.kind === '|') { if (t < 0.6) along(t * 0.75, GOLD); cross(g, l.x + l.ux * stop, l.y + l.uy * stop); }
    });
    plan.icons.forEach((n) => {
      g.save(); g.translate(n.x, n.y);
      ICONS[n.icon](g, n.broken ? 0 : time);
      g.restore();
      if (n.broken) cross(g, n.x + 5, n.y + 4);
    });
  }
  return { ICONS, cloud, read, layout, draw };
})();
