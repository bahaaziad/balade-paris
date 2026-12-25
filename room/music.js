// Music: the albums on the shelves, and what's playing on the record player.
//
// Covers come from Apple's public iTunes Search API (JSONP, no key). Some hosts block it
// (Claude pages do); the sleeves then keep their plain colours.
//
// Now playing (Apple Music): a web page can't read the Music app, so an iPhone Shortcut
// opens this page as ...?song=<title>&artist=<artist>. The page remembers it for 90 minutes.
import * as THREE from 'three';

// Albums on the bed shelves, left to right, bottom shelf first. Edit freely: "artist album".
// Bottom shelf: three you own (from your photos and your order). The top shelf stays plain until you add more here.
export const VINYLS = ['Ariana Grande eternal sunshine', 'Ariana Grande Positions', 'Adele 21'];

function itunes(term, entity = 'album') {
  return new Promise((res, rej) => {
    const cb = 'itcb' + Date.now() + Math.floor(Math.random() * 1e5), s = document.createElement('script');
    const done = () => { try { delete window[cb]; } catch { window[cb] = undefined; } s.remove(); clearTimeout(to); };
    const to = setTimeout(() => { done(); rej(new Error('timeout')); }, 8000);
    window[cb] = (d) => { done(); res((d && d.results) || []); };
    s.onerror = () => { done(); rej(new Error('blocked')); };
    s.src = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=1&country=FR&callback=${cb}`;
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
  async loadShelves() {
    const sl = this.world.shelfSleeves || [];
    for (let i = 0; i < sl.length && i < VINYLS.length; i++) {
      const c = await coverFor(VINYLS[i], 'album'); if (!c) continue;
      applyCover(sl[i], await coverTexture(c.url));
    }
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
    if (t) { applyCover(this.world.deskSleeve, t); this.world.recordLabel.material = new THREE.MeshStandardMaterial({ map: t, roughness: .6 }); }
  }
  update(dt) {
    const pl = this.world.platter; if (!pl) return;
    const want = this.playing ? 33.3 / 60 * Math.PI * 2 : 0;
    this.speed = (this.speed || 0) + (want - (this.speed || 0)) * Math.min(1, dt * 1.5);
    pl.rotation.y -= this.speed * dt;
  }
}
