// Music: the albums on the shelves, and what's playing on the record player.
//
// Covers come from Apple's public iTunes Search API (JSONP, no key). Some hosts block it
// (Claude pages do); the sleeves then keep their plain colours.
//
// Now playing (Apple Music): a web page can't read the Music app, so an iPhone Shortcut
// opens this page as ...?song=<title>&artist=<artist>. The page remembers it for 90 minutes.
import * as THREE from 'three';

// Albums on the bed shelves, left to right, bottom shelf first. Edit freely: "artist album".
// Records on the bed shelves, by slot (as seen from the room, left to right):
// bottom shelf: MAYHEM, petal, 21; top shelf: eternal sunshine, thank u, next.
// Slots run from the window side to the wall, so the lists below are in that order.
// Each record: [artist, album, Apple album ids] — the ids (from music.apple.com) make the lookup exact; the search is the fallback.
export const VINYLS = [['Adele', '21', [1544491232, 403037872]], ['Ariana Grande', 'petal', [1895420989]], ['Lady Gaga', 'MAYHEM', [1792666546]], ['Ariana Grande', 'thank u, next', [1450330588]], ['Ariana Grande', 'eternal sunshine', [1725877944]]];
// Leaning diagonally between the record player and the wall.
export const DESK_VINYL = ['Ariana Grande', 'Positions', [1537476578]];

const itunes = (term, entity = 'album', country = 'FR') => jsonp(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=${entity === 'album' ? 50 : 1}&country=${country}`);
const lookup = (id, country) => jsonp(`https://itunes.apple.com/lookup?id=${id}&country=${country}`);
function jsonp(url) {
  return new Promise((res, rej) => {
    const cb = 'itcb' + Date.now() + Math.floor(Math.random() * 1e5), s = document.createElement('script');
    const done = () => { try { delete window[cb]; } catch { window[cb] = undefined; } s.remove(); clearTimeout(to); };
    const to = setTimeout(() => { done(); rej(new Error('timeout')); }, 8000);
    window[cb] = (d) => { done(); res((d && d.results) || []); };
    s.onerror = () => { done(); rej(new Error('blocked')); };
    s.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb;
    document.body.appendChild(s);
  });
}
const bigArt = (u) => (u || '').replace(/\/\d+x\d+bb\./, '/600x600bb.');
const cache = new Map();
function coverTexture(url) {
  if (cache.has(url)) return cache.get(url);
  const p = new Promise((res) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; res(t); };
    img.onerror = () => res(null);
    img.src = url;
  });
  cache.set(url, p); return p;
}
// Find one album by its artist and title: the search alone can return a single or a collaboration
// (it once gave "Save Your Tears" for "thank u, next"), so match both names and prefer the plain album.
const norm = (s) => (s || '').toLowerCase().normalize('NFKD').replace(/[\u2018\u2019\u201a]/g, "'").replace(/\s*[-–]\s*(single|ep)$/i, '').replace(/[^a-z0-9]+/g, ' ').trim();
async function albumCover([artist, album, ids = []]) {
  const pack = (r) => ({ url: bigArt(r.artworkUrl100), title: r.collectionName, artist: r.artistName });
  // 1. exact: Apple album id, French store then US store
  for (const id of ids) for (const c of ['FR', 'US']) {
    try { const r = (await lookup(id, c)).find((x) => x.artworkUrl100); if (r) return pack(r); } catch {}
  }
  // 2. search by artist + title, keep albums by that artist whose title contains the target, plain album first
  const a = norm(artist), t = norm(album);
  for (const c of ['FR', 'US']) {
    try {
      const rs = (await itunes(`${artist} ${album}`, 'album', c)).filter((r) => norm(r.artistName).includes(a) && norm(r.collectionName).includes(t));
      const score = (r) => (norm(r.collectionName) === t ? 0 : norm(r.collectionName).startsWith(t) ? 1 : 2) + (/single|remix|live|video/i.test(r.collectionName) ? 3 : 0);
      rs.sort((x, y) => score(x) - score(y));
      if (rs[0]) return pack(rs[0]);
    } catch {}
  }
  return null;
}
async function coverFor(term, entity) {
  try { const r = await itunes(term, entity); const a = r[0]; if (!a) return null; return { url: bigArt(a.artworkUrl100), title: a.collectionName || a.trackName, artist: a.artistName }; }
  catch { return null; }
}
function applyCover(mesh, tex, face = 5) {
  if (!mesh || !tex) return;
  const base = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const mats = Array.from({ length: 6 }, () => base);
  mats[face] = new THREE.MeshStandardMaterial({ map: tex, roughness: .55 });
  mesh.material = mats;
}

export class Music {
  constructor(world) {
    this.world = world; this.now = null;
    try { this.now = JSON.parse(localStorage.getItem('room.np') || 'null'); } catch {}
    const q = new URLSearchParams(location.search);
    if (q.get('song') || q.get('artist')) {
      this.now = { song: (q.get('song') || '').slice(0, 120), artist: (q.get('artist') || '').slice(0, 80), at: Date.now() };
      try { localStorage.setItem('room.np', JSON.stringify(this.now)); } catch {}
    }
    this.loadShelves();
    this.loadNowPlaying();
  }
  get playing() { return !!(this.now && Date.now() - this.now.at < 90 * 60000); }
  report() {
    const el = document.getElementById('covInfo'); if (!el) return;
    const { shown, total, names } = this.cov;
    const miss = names.filter((n) => !n.ok).map((n) => n.name);
    el.textContent = !this.cov.done ? `${shown} of ${total}…` : shown === total ? `all ${total} showing` : `${shown} of ${total}; missing: ${miss.join(', ')}`;
  }
  async loadShelves() {
    const sl = this.world.shelfSleeves || [];
    this.cov = { found: 0, shown: 0, total: Math.min(sl.length, VINYLS.length) + 1, done: false, names: [] };
    for (let i = 0; i < sl.length && i < VINYLS.length; i++) {
      const c = await albumCover(VINYLS[i]); const t = c && await coverTexture(c.url);
      if (t) { this.cov.shown++; applyCover(sl[i], t); }
      this.cov.names.push({ name: VINYLS[i][1], ok: !!t }); this.report();
    }
    const d = await albumCover(DESK_VINYL);
    const dt = d && await coverTexture(d.url); if (dt) { this.cov.shown++; applyCover(this.world.deskSleeve, dt); }
    this.cov.names.push({ name: DESK_VINYL[1], ok: !!dt });
    this.cov.done = true; this.report();
  }
  async loadNowPlaying() {
    const chip = document.getElementById('np');
    if (!this.playing) { if (chip) chip.hidden = true; return; }
    const { song, artist } = this.now;
    if (chip) { chip.hidden = false; chip.querySelector('b').textContent = song || 'Now playing'; chip.querySelector('span').textContent = artist || ''; }
    const c = await coverFor(`${artist} ${song}`.trim(), 'song');
    if (!c) return;
    if (chip) { const im = chip.querySelector('img'); im.src = c.url; im.hidden = false; }
    const t = await coverTexture(c.url);
    if (t) { this.world.recordLabel.material = new THREE.MeshStandardMaterial({ map: t, roughness: .6 }); }
  }
  update(dt) {
    const pl = this.world.platter; if (!pl) return;
    const want = this.playing ? 33.3 / 60 * Math.PI * 2 : 0;
    this.speed = (this.speed || 0) + (want - (this.speed || 0)) * Math.min(1, dt * 1.5);
    pl.rotation.y -= this.speed * dt;
  }
}
