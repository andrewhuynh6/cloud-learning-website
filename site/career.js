// What the browser remembers: your player, what you know, and your notes.
const Career = (() => {
  const memory = {}; // used when the browser blocks storage
  const read = (key) => { try { return localStorage.getItem(key); } catch { return memory[key] ?? null; } };
  const write = (key, value) => { memory[key] = value; try { localStorage.setItem(key, value); } catch { /* blocked */ } };
  const readJson = (key) => { try { return JSON.parse(read(key)); } catch { return null; } };

  function load() {
    const p = readJson('career');
    if (!p || !p.id || !p.stage) return null;
    const pick = (n, count, other) => (Number.isInteger(n) && n >= 0 && n < count ? n : other);
    return { ...p, skin: pick(p.skin, 5, 2), hair: pick(p.hair, 6, 0), colour: pick(p.colour, 5, 0), number: Number(p.number) || 0, paid: p.paid || {}, history: p.history || [] };
  }
  const save = (player) => write('career', JSON.stringify(player));

  // Every question has an id. 0 means you missed it last time; 2 or more in a row means you know it.
  const know = () => readJson('know') || {};
  function answered(id, right) {
    const all = know();
    all[id] = { streak: right ? ((all[id] || {}).streak || 0) + 1 : 0, at: Date.now() };
    write('know', JSON.stringify(all));
  }
  return { read, write, load, save, know, answered };
})();
