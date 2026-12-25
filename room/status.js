// Status source for the character.
//
// The room reads one thing: the current status { state, label } where state is
// 'work' | 'rest' | 'sleep' | 'walk'. Three sources, highest priority first:
//
//  1. Manual: the buttons in the status sheet (kept in this browser).
//  2. Live data, pushed in by any of these:
//       RoomStatus.set({ state: 'work', label: 'Produits dérivés', ttlMin: 120 })
//       RoomStatus.fromTask({ status: 'Working', title: 'Revise ch. 4' })   // task-board vocabulary
//       window.postMessage({ type: 'room-status', state: 'rest', label: 'Break' }, '*')
//       ?feed=https://example.com/status.json  -> polled every minute, same JSON shape as set()
//     Live data expires after ttlMin (default 120 min), then Auto takes over again.
//  3. Auto: the day plan below, by Paris time.

export const LABELS = {
  en: { work: 'Working', rest: 'Resting', sleep: 'Sleeping', walk: 'Wandering around' },
  fr: { work: 'Je travaille', rest: 'Je me repose', sleep: 'Je dors', walk: 'Je me balade' },
};
export const PLAN = [
  ['00:30', 'sleep', ''],
  ['08:30', 'rest', 'Breakfast'],
  ['09:00', 'work', 'Revision'],
  ['12:30', 'rest', 'Lunch'],
  ['13:30', 'work', 'Revision'],
  ['16:00', 'walk', 'Stretch'],
  ['16:20', 'work', 'Revision'],
  ['19:00', 'rest', 'Dinner'],
  ['20:00', 'work', 'Practice exam'],
  ['22:30', 'rest', 'Wind down'],
];
const TASK_MAP = { working: 'work', 'in progress': 'work', 'ready for you': 'rest', review: 'rest', stopped: 'walk', blocked: 'walk', waiting: 'walk', done: 'rest', resolved: 'rest', sleep: 'sleep' };
const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };

export function planAt(minOfDay) {
  let cur = PLAN[PLAN.length - 1], idx = PLAN.length - 1;
  for (let i = 0; i < PLAN.length; i++) if (toMin(PLAN[i][0]) <= minOfDay) { cur = PLAN[i]; idx = i; }
  return { idx, time: cur[0], state: cur[1], label: cur[2] };
}

export class StatusHub {
  constructor() {
    this.mode = 'auto'; this.live = null; this.listeners = [];
    try { const m = localStorage.getItem('room.mode'); if (m) this.mode = m; } catch {}
    const api = {
      set: (o) => this.setLive(o),
      fromTask: (t) => this.setLive({ state: TASK_MAP[String(t.status || '').toLowerCase()] || 'work', label: t.title || '', ttlMin: t.ttlMin }),
      clear: () => { this.live = null; this.emit(); },
      get: () => this.current,
    };
    window.RoomStatus = api;
    addEventListener('message', (e) => { const d = e.data; if (d && d.type === 'room-status') this.setLive(d); });
    const feed = new URLSearchParams(location.search).get('feed');
    if (feed && /^https:\/\//.test(feed)) { const poll = () => fetch(feed, { cache: 'no-store' }).then((r) => r.json()).then((o) => this.setLive(o)).catch(() => {}); poll(); setInterval(poll, 60000); }
  }
  setLive(o) {
    if (!o || !['work', 'rest', 'sleep', 'walk'].includes(o.state)) return;
    this.live = { state: o.state, label: String(o.label || '').slice(0, 60), until: Date.now() + (o.ttlMin || 120) * 60000, since: new Date() };
    this.emit();
  }
  setMode(m) { this.mode = m; try { localStorage.setItem('room.mode', m); } catch {} this.emit(); }
  on(f) { this.listeners.push(f); }
  emit() { for (const f of this.listeners) f(); }
  // minOfDay: minutes since midnight, Paris time
  resolve(minOfDay) {
    if (this.live && Date.now() > this.live.until) this.live = null;
    const plan = planAt(minOfDay);
    let r;
    if (this.mode === 'demo') { const c = ['work', 'walk', 'rest', 'sleep'][Math.floor(Date.now() / 20000) % 4]; r = { state: c, label: 'demo', source: 'manual', time: null }; }
    else if (this.mode !== 'auto') r = { state: this.mode, label: '', source: 'manual', time: null };
    else if (this.live) r = { state: this.live.state, label: this.live.label, source: 'live', time: null };
    else r = { ...plan, source: 'plan' };
    this.current = r; return r;
  }
}
