// All the pixel art is drawn here, one square at a time.
const Art = (() => {
  const INK = '#1d1a26';
  const SKINS = [['#f6cfa4', '#d9a273'], ['#dda070', '#b87a4d'], ['#b4743f', '#8f5629'], ['#875028', '#673816'], ['#5a3419', '#42230e']];
  const HAIR = ['#241a1c', '#4b2d1c', '#8c4b22', '#d8a848', '#b9b4b0'];
  const HAIRCUTS = ['Fade', 'Afro', 'Flat top', 'Headband', 'Braids', 'Bald'];
  const KITS = {
    hs:      { body: '#c8352d', shade: '#97231f', trim: '#fff3d6' },
    college: { body: '#23549c', shade: '#173a70', trim: '#f6c445' },
    gleague: { body: '#3b7d5c', shade: '#275740', trim: '#fff3d6' },
    nba:     { body: '#f3ead2', shade: '#cfc29d', trim: '#c8352d' },
    street:  { body: '#f3ead2', shade: '#cfc29d', trim: '#23549c' },
    rival:   { body: '#3d4252', shade: '#292d3a', trim: '#f3ead2' },
    coach:   { body: '#23549c', shade: '#173a70', trim: '#fff3d6' }
  };

  const box = (g, x, y, w, h, colour) => { g.fillStyle = colour; g.fillRect(Math.round(x), Math.round(y), w, h); };
  // A thick line made of squares
  function limb(g, points, w, colour) {
    for (let i = 1; i < points.length; i += 1) {
      const [x0, y0] = points[i - 1], [x1, y1] = points[i];
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let k = 0; k <= n; k += 1) box(g, x0 + ((x1 - x0) * k) / n - w / 2, y0 + ((y1 - y0) * k) / n - w / 2, w, w, colour);
    }
  }

  const FONT = {
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
    5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111', ':': '000010000010000', '-': '000000111000000'
  };
  function digits(g, text, x, y, colour, size = 1) {
    [...String(text)].forEach((c, n) => [...(FONT[c] || '')].forEach((bit, i) => {
      if (bit === '1') box(g, x + (n * 4 + (i % 3)) * size, y + Math.floor(i / 3) * size, size, size, colour);
    }));
  }

  // Dark outline around whatever has been drawn, which is what makes it read as a sprite
  function outline(canvas) {
    const g = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    const picture = g.getImageData(0, 0, w, h);
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && picture.data[(y * w + x) * 4 + 3] > 0;
    g.fillStyle = INK;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
      }
    }
  }

  // Arms are [elbow, hand] measured from the middle of the feet.
  const POSES = {
    dribble0: { back: [[-9, -27], [-6, -21]], front: [[9, -28], [13, -25]], dip: 0 },
    dribble1: { back: [[-9, -26], [-7, -20]], front: [[9, -26], [13, -21]], dip: 1 },
    ready:    { back: [[4, -30], [9, -34]], front: [[9, -29], [11, -35]], dip: 3 },
    shoot:    { back: [[3, -46], [7, -52]], front: [[9, -44], [10, -55]], dip: -1, air: true },
    party0:   { back: [[-10, -40], [-11, -50]], front: [[10, -40], [11, -50]], dip: 0 },
    party1:   { back: [[-11, -41], [-9, -52]], front: [[11, -41], [9, -52]], dip: -1, air: true },
    sad:      { back: [[-7, -26], [-6, -18]], front: [[7, -26], [7, -18]], dip: 2, sad: true },
    stand0:   { back: [[-9, -27], [-7, -19]], front: [[9, -27], [8, -19]], dip: 0 },
    stand1:   { back: [[-9, -26], [-7, -18]], front: [[9, -26], [8, -18]], dip: 1 },
    guard0:   { back: [[-6, -42], [-7, -53]], front: [[-11, -40], [-13, -51]], dip: 1, left: true },
    guard1:   { back: [[-6, -43], [-7, -55]], front: [[-11, -42], [-13, -54]], dip: -1, left: true, air: true },
    point0:   { back: [[-9, -27], [-7, -19]], front: [[10, -32], [17, -36]], dip: 0 },
    point1:   { back: [[-9, -26], [-7, -18]], front: [[10, -31], [17, -34]], dip: 1 },
    sit:      { back: [[-7, -26], [2, -21]], front: [[7, -26], [9, -21]], dip: 0, sit: true }
  };

  const cache = new Map();
  function guy(look, poseName) {
    const key = `${look.kit}|${look.skin}|${look.hair}|${look.colour}|${look.number}|${poseName}`;
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 52; canvas.height = 70;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const pose = POSES[poseName] || POSES.stand0;
    const kit = KITS[look.kit] || KITS.hs;
    const [skin, dark] = SKINS[look.skin] || SKINS[2];
    const hair = HAIR[look.colour] || HAIR[0];
    const coach = look.kit === 'coach';
    const d = pose.dip;
    g.translate(24, 66);
    const face = pose.left ? -1 : 1;

    // Legs
    const legs = coach ? '#3d4252' : skin, legsDark = coach ? '#292d3a' : dark;
    if (pose.sit) {
      limb(g, [[-2, -17], [8, -16], [9, -4]], 4, legsDark);
      limb(g, [[2, -17], [12, -16], [13, -4]], 4, legs);
      box(g, 6, -3, 8, 3, '#cfc29d'); box(g, 10, -3, 8, 3, '#fffaf0');
    } else if (pose.air) {
      limb(g, [[-3, -18], [-5, -10], [-9, -5]], 4, legsDark);
      limb(g, [[3, -18], [5, -10], [3, -3]], 4, legs);
      box(g, -13, -5, 7, 3, '#cfc29d'); box(g, 1, -3, 8, 3, '#fffaf0'); box(g, 3, -2, 4, 1, kit.body);
    } else {
      limb(g, [[-3, -18 + d], [-5, -9 + d / 2], [-5, -3]], 4, legsDark);
      limb(g, [[3, -18 + d], [5, -9 + d / 2], [4, -3]], 4, legs);
      box(g, -8, -5, 5, 2, '#fffaf0'); box(g, 2, -5, 5, 2, '#fffaf0');
      box(g, face > 0 ? -8 : -11, -3, 8, 3, '#cfc29d'); box(g, face > 0 ? 2 : -1, -3, 8, 3, '#fffaf0'); box(g, face > 0 ? 4 : 1, -2, 4, 1, kit.body);
    }
    // Arm behind the body
    limb(g, [[-5 * face, -34 + d], ...pose.back.map(([x, y]) => [x, y + d])], coach ? 4 : 3, coach ? kit.shade : dark);
    if (coach) box(g, pose.back[1][0] - 1, pose.back[1][1] + d - 1, 3, 3, dark);
    // Shorts and jersey
    if (!coach && !pose.sit) {
      box(g, -7, -23 + d, 14, 6, kit.body); box(g, -8, -18 + d, 7, 5, kit.shade); box(g, 1, -18 + d, 7, 5, kit.body); box(g, 6, -23 + d, 2, 10, kit.trim);
    } else box(g, -6, -22 + d, 12, 5, coach ? '#3d4252' : kit.body);
    box(g, -6, -37 + d, 12, 15, kit.body);
    box(g, -6, -37 + d, 3, 15, kit.shade);
    box(g, -6, -23 + d, 12, 1, kit.trim);
    if (coach) { box(g, 0, -37 + d, 1, 15, kit.trim); box(g, 3, -33 + d, 2, 2, kit.trim); }
    else {
      box(g, -3, -37 + d, 6, 2, kit.trim);
      const n = String(look.number ?? '');
      digits(g, n, n.length > 1 ? -3 : 0, -33 + d, kit.trim);
    }
    // Head
    const hy = -50 + d + (pose.sad ? 2 : 0);
    box(g, -2, -40 + d, 4, 4, dark);
    box(g, -5, hy + 1, 11, 9, skin); box(g, -4, hy, 9, 12, skin);
    box(g, face > 0 ? -5 : 4, hy + 2, 2, 8, dark);
    const f = (x, w) => (face > 0 ? x : 1 - x - w);
    if (!coach) {
      const cut = HAIRCUTS[look.hair] || 'Fade';
      if (cut === 'Afro') { box(g, -7, hy - 5, 15, 8, hair); box(g, -5, hy - 7, 11, 3, hair); box(g, f(-8, 5), hy - 2, 5, 9, hair); }
      else if (cut === 'Flat top') { box(g, -5, hy - 6, 11, 8, hair); box(g, f(-5, 2), hy, 2, 5, hair); }
      else if (cut === 'Bald') box(g, f(1, 3), hy + 1, 3, 1, '#fffaf0');
      else {
        box(g, -4, hy - 2, 9, 4, hair); box(g, -5, hy, 11, 2, hair); box(g, f(-5, 3), hy, 3, 5, hair);
        if (cut === 'Headband') { box(g, -5, hy + 2, 11, 2, kit.trim); box(g, f(-8, 3), hy + 3, 3, 2, kit.trim); }
        if (cut === 'Braids') { box(g, f(-7, 3), hy + 1, 3, 12, hair); box(g, f(-7, 3), hy + 5, 3, 1, kit.trim); box(g, f(-7, 3), hy + 10, 3, 1, kit.trim); }
      }
    } else { box(g, -5, hy - 3, 11, 5, kit.body); box(g, 4, hy, 6, 2, kit.shade); box(g, -5, hy + 2, 3, 5, '#b9b4b0'); box(g, 1, hy + 8, 5, 2, '#b9b4b0'); }
    box(g, f(1, 1), hy + 5, 1, 2, INK); box(g, f(4, 1), hy + 5, 1, 2, INK);
    if (pose.sad) box(g, f(2, 3), hy + 10, 3, 1, INK);
    else { box(g, f(2, 3), hy + 9, 3, 1, poseName.startsWith('party') ? '#fffaf0' : INK); }
    box(g, f(-3, 1), hy + 6, 1, 2, dark);
    // Arm in front of the body
    limb(g, [[(pose.left ? -5 : 5), -34 + d], ...pose.front.map(([x, y]) => [x, y + d])], coach ? 4 : 3, coach ? kit.body : skin);
    if (coach) box(g, pose.front[1][0] - 1, pose.front[1][1] + d - 1, 3, 3, skin);
    outline(canvas);
    cache.set(key, canvas);
    return canvas;
  }

  // Head and shoulders for the dialogue box
  function portrait(look) {
    const canvas = document.createElement('canvas');
    canvas.width = 26; canvas.height = 26;
    const g = canvas.getContext('2d');
    box(g, 0, 0, 26, 26, look.kit === 'coach' ? '#e9b23f' : '#7db4cf');
    g.drawImage(guy(look, 'stand0'), 12, 7, 26, 26, 0, 0, 26, 26);
    return canvas;
  }

  return { INK, SKINS, HAIR, HAIRCUTS, KITS, box, limb, digits, guy, portrait };
})();
