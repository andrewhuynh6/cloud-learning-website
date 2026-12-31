// Your career, shared by every page and saved in this browser.
const Career = (() => {
  const memory = {}; // used when the browser blocks storage
  const read = (key) => { try { return localStorage.getItem(key); } catch { return memory[key] ?? null; } };
  const write = (key, value) => { memory[key] = value; try { localStorage.setItem(key, value); } catch { /* blocked */ } };
  const readJson = (key) => { try { return JSON.parse(read(key)); } catch { return null; } };

  // Each lesson trains one part of your player.
  const GYMS = {
    basics:      { icon: '🏟️', name: 'Basics', stat: 'hype', statName: 'Hype' },
    compute:     { icon: '🏀', name: 'Compute', stat: 'shooting', statName: 'Shooting' },
    storage:     { icon: '🏋️', name: 'Storage', stat: 'athleticism', statName: 'Athletic' },
    networking:  { icon: '🎬', name: 'Networking', stat: 'iq', statName: 'IQ' },
    permissions: { icon: '🛡️', name: 'Permissions', stat: 'iq', statName: 'IQ' },
    cost:        { icon: '💰', name: 'Cost', stat: 'hype', statName: 'Hype' },
    final:       { icon: '🏆', name: 'The Finals', stat: 'hype', statName: 'Hype' }
  };

  const load = () => { const p = readJson('career'); return p && p.id && p.stage ? { ...p, decks: {} } : null; };
  const save = (player) => write('career', JSON.stringify({ ...player, decks: {} }));

  // Best score in each lesson. The game works out what is new, so nothing is paid twice.
  const lessons = () => readJson('lesson-best') || { career: null, best: {} };
  function beginCareer(id) {
    const kept = lessons();
    // Lessons finished before you had a player count towards your first one.
    write('lesson-best', JSON.stringify({ career: id, best: kept.career === null ? kept.best : {} }));
  }
  function recordLesson(topic, right) {
    const data = lessons();
    const gained = Math.max(0, right - (data.best[topic] || 0));
    if (gained) {
      data.best[topic] = right;
      write('lesson-best', JSON.stringify(data));
    }
    return gained;
  }
  function unclaimed(player) {
    const { career, best } = lessons();
    if (!player || career !== player.id) return [];
    return Object.entries(best).filter(([topic]) => GYMS[topic])
      .map(([topic, n]) => ({ topic, count: n - ((player.claimed || {})[topic] || 0) })).filter((x) => x.count > 0);
  }

  const rating = (p) => Math.round(p.shooting * 0.35 + p.athleticism * 0.35 + p.iq * 0.3);

  function jersey(player) {
    const holder = document.createElement('div');
    holder.className = 'jersey';
    // Fixed markup; the number is always turned into a plain number.
    holder.innerHTML = `<svg viewBox="0 0 100 110" aria-hidden="true">
      <path d="M30 6 Q50 24 70 6 L88 14 Q80 34 88 48 L88 104 L12 104 L12 48 Q20 34 12 14 Z" fill="var(--team)" stroke="var(--trim)" stroke-width="4"/>
      <text x="50" y="80" text-anchor="middle" font-size="40" font-weight="800" fill="var(--trim)">${Number(player.number) || 0}</text></svg>`;
    return holder;
  }

  // The player bar at the top of every page except the game itself.
  function drawBar() {
    const bar = document.getElementById('player-bar');
    if (!bar) return;
    const player = load();
    const link = document.createElement('a');
    link.href = 'index.html';
    link.className = 'bar-link';
    if (!player) {
      bar.className = 'player-bar';
      link.textContent = 'Create your player';
      bar.replaceChildren('🏀 No player yet. ', link);
      return;
    }
    const points = player.cloudPoints + unclaimed(player).reduce((sum, x) => sum + x.count * 10, 0);
    const text = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = player.name;
    const line = document.createElement('span');
    line.textContent = `OVR ${rating(player)} · ☁️ ${points} cloud points`;
    text.append(name, line);
    link.textContent = player.over ? 'See your legacy' : 'Back to my career';
    bar.className = `player-bar stage-${player.stage}`;
    bar.replaceChildren(jersey(player), text, link);
  }

  return { GYMS, read, write, load, save, lessons, beginCareer, recordLesson, unclaimed, jersey, drawBar };
})();

Career.drawBar();
window.addEventListener('storage', Career.drawBar);
