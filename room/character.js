// The little resident: a dark plush creature with two white eyes.
// Procedural animation: walk, work (typing at the desk), rest (reading at the table), sleep (in bed), idle.
import * as THREE from 'three';
import * as T from './tex.js?v=7';

const SCALE = 1.08, LEG_Y = .135;
const ease = (t) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const lerp = THREE.MathUtils.lerp;
const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };

function shellGeo(geo, d) {
  const g = geo.clone(); const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d);
  return g;
}
function furry(parent, geo, base, shells, len, furMats, cast = true) {
  const m = new THREE.Mesh(geo, base); m.castShadow = cast; m.receiveShadow = true; parent.add(m);
  for (let i = 1; i <= shells; i++) {
    const s = new THREE.Mesh(shellGeo(geo, len * i / shells), furMats[Math.min(furMats.length - 1, Math.round((i / shells) * (furMats.length - 1)))]);
    s.receiveShadow = true; s.castShadow = false; m.add(s);
  }
  return m;
}

export class Character {
  constructor(spots, isMobile) {
    this.spots = spots;
    const g = this.root = new THREE.Group();
    this.posture = new THREE.Group(); g.add(this.posture); g.scale.setScalar(SCALE);
    const furMap = T.furTex(256); furMap.repeat.set(14, 14);
    const base = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x404046), sheenRoughness: .5 });
    const N = isMobile ? 6 : 10;
    const furMats = [];
    for (let i = 0; i < 6; i++) {
      furMats.push(new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0, 0, .035 + i * .005), roughness: 1, alphaMap: furMap, alphaTest: .12 + i * .14, side: THREE.FrontSide }));
    }
    this.furMats = furMats;
    // body: soft bean / hooded shape
    const prof = [[0, -.03], [.15, -.02], [.205, .04], [.222, .16], [.215, .28], [.195, .38], [.165, .46], [.12, .53], [.06, .57], [0, .58]].map(([x, y]) => new THREE.Vector2(x, y));
    const bodyGeo = new THREE.LatheGeometry(prof, 40); bodyGeo.computeVertexNormals();
    const hips = this.hips = new THREE.Group(); hips.position.y = LEG_Y; this.posture.add(hips);
    const torso = this.torso = new THREE.Group(); hips.add(torso);
    furry(torso, bodyGeo, base, N, .022, furMats);
    // face: a darker hollow in the hood, with two little eyes
    const face = new THREE.Mesh(new THREE.SphereGeometry(.12, 32, 20), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .9 }));
    face.scale.set(1.05, .82, .42); face.position.set(0, .375, .158); torso.add(face);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(.0155, 16, 10), eyeMat); e.position.set(s * .045, .385, .205); torso.add(e); return e; });
    // arms (pivot at shoulder) and legs (pivot at hip)
    const armGeo = new THREE.CapsuleGeometry(.046, .13, 6, 16); armGeo.translate(0, -.09, 0);
    this.arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * .19, .3, .01); torso.add(p); furry(p, armGeo, base, Math.ceil(N / 2), .02, furMats); p.userData.s = s; return p; });
    const legGeo = new THREE.CapsuleGeometry(.058, .06, 6, 16); legGeo.translate(0, -.075, 0);
    this.legs = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * .085, LEG_Y + .005, 0); this.posture.add(p); furry(p, legGeo, base, Math.ceil(N / 2), .016, furMats); return p; });
    // props: a book for resting
    const book = this.book = new THREE.Group();
    const cover = new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: .8 });
    const pages = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: .9 });
    for (const s of [-1, 1]) { const half = new THREE.Mesh(new THREE.BoxGeometry(.075, .006, .11), s < 0 ? cover : pages); half.position.set(s * .038, 0, 0); half.rotation.z = -s * .25; book.add(half); }
    book.position.set(0, .23, .25); book.rotation.x = -.9; book.visible = false; torso.add(book);
    // sleep "z"s
    this.zs = [];
    const zc = document.createElement('canvas'); zc.width = zc.height = 64; const zx = zc.getContext('2d');
    zx.fillStyle = '#fff'; zx.font = '700 46px Archivo, sans-serif'; zx.textAlign = 'center'; zx.textBaseline = 'middle'; zx.fillText('z', 32, 34);
    const zt = new THREE.CanvasTexture(zc);
    for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zt, transparent: true, opacity: 0, depthWrite: false, color: 0x9a9a9a })); s.scale.setScalar(.09); this.zs.push(s); }
    // contact shadow that follows the character
    const bt = T.blobTex(); this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: bt, color: 0, transparent: true, opacity: .35, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.renderOrder = 2;

    // state
    this.pos = spots.hub.clone(); this.heading = 0; this.root.position.copy(this.pos);
    this.pose = 'stand'; this.prevPose = 'stand'; this.poseT = 1; this.prevParams = null;
    this.queue = []; this.where = 'hub'; this.activity = 'idle'; this.t = 0; this.walkPhase = 0; this.blinkT = 2;
    this.wanderT = 0;
  }
  addTo(scene) { scene.add(this.root, this.shadow, ...this.zs); }

  // --- planning ---------------------------------------------------------
  // activity: 'work' | 'rest' | 'sleep' | 'walk' | 'idle'
  setActivity(a, instant = false) {
    if (a === this.activity && !instant) return;
    this.activity = a; this.queue = [];
    const S = this.spots;
    const target = { work: 'desk', rest: 'table', sleep: 'bed', walk: 'window', idle: 'window' }[a] || 'window';
    if (instant) { this.placeAt(target); return; }
    // leave the current seat/bed
    if (['desk', 'table', 'bed'].includes(this.where)) this.queue.push({ type: 'exit', spot: this.where });
    const from = this.where;
    const accessOf = (k) => (S[k].access || S[k].stand || S.hub);
    if (from !== target) {
      if (from !== 'hub') this.queue.push({ type: 'walk', to: S.hub.clone() });
      this.queue.push({ type: 'walk', to: accessOf(target).clone() });
    }
    this.queue.push({ type: 'arrive', spot: target });
    if (target === 'desk' || target === 'table' || target === 'bed') this.queue.push({ type: 'enter', spot: target });
  }
  placeAt(target) {
    const S = this.spots; this.where = target;
    const sp = S[target];
    if (target === 'desk' || target === 'table') { this.pos.copy(sp.seat).setY(0); this.heading = sp.heading; this.setPose(target === 'desk' ? 'work' : 'read', true); this.seatY = sp.seat.y; }
    else if (target === 'bed') { this.pos.copy(sp.lie).setY(0); this.heading = sp.heading; this.setPose('lie', true); this.seatY = sp.lie.y; }
    else { this.pos.copy(sp.stand || S.hub); this.heading = sp.heading || 0; this.setPose('stand', true); this.seatY = 0; }
  }
  setPose(p, instant) {
    if (p === this.pose && !instant) return;
    this.prevParams = instant ? null : this.params(this.pose, this.t);
    this.prevPose = this.pose; this.pose = p; this.poseT = instant ? 1 : 0;
  }

  // --- pose parameters (blended) -------------------------------------------
  params(p, t) {
    const o = { hipY: 0, lean: 0, legX: 0, legSpread: 0, armX: 0, armZ: .12, armZr: .12, lie: 0, bob: 0, yawBody: 0, tilt: 0, roll: 0, book: 0 };
    const breathe = Math.sin(t * 1.8) * .012;
    if (p === 'stand') { o.bob = breathe; o.armX = Math.sin(t * 1.1) * .04; o.yawBody = Math.sin(t * .35) * .25 * Math.max(0, Math.sin(t * .17)); o.tilt = Math.sin(t * .5) * .04; }
    if (p === 'walk') {
      const ph = this.walkPhase;
      o.legX = Math.sin(ph) * .55; o.armX = -Math.sin(ph) * .5; o.bob = Math.abs(Math.cos(ph)) * .03; o.roll = Math.sin(ph) * .05; o.lean = .06;
    }
    if (p === 'work') {
      o.legX = -1.45; o.lean = .16; o.armX = -1.05 + Math.sin(t * 14) * .06; o.armZ = .05; o.armZr = .05;
      o.typing = 1; o.tilt = .06 + Math.sin(t * .7) * .03; o.bob = breathe * .5; o.yawBody = Math.sin(t * .23) * .08;
    }
    if (p === 'read') {
      o.legX = -1.45; o.lean = -.04; o.armX = -.95; o.armZ = -.28; o.armZr = -.28; o.book = 1; o.tilt = .22 + Math.sin(t * .4) * .03; o.bob = breathe * .6;
    }
    if (p === 'lie') { o.lie = 1; o.legX = 0; o.armX = 0; o.armZ = .35; o.armZr = .35; o.bob = Math.sin(t * 1.2) * .01; o.tilt = 0; }
    return o;
  }

  // --- per-frame ----------------------------------------------------------
  update(dt, t) {
    this.t = t; dt = Math.min(dt, .1);
    const S = this.spots;
    const a = this.queue[0];
    if (a) {
      if (a.type === 'walk') {
        if (this.pose !== 'walk') this.setPose('walk');
        const d = new THREE.Vector3().subVectors(a.to, this.pos); d.y = 0; const dist = d.length();
        const speed = .62;
        if (dist < .02) { this.pos.copy(a.to); this.queue.shift(); }
        else {
          const want = Math.atan2(d.x, d.z);
          this.heading = angLerp(this.heading, want, Math.min(1, dt * 7));
          const facing = Math.cos(this.heading - want);
          const step = Math.min(dist, speed * dt * Math.max(.15, facing));
          this.pos.addScaledVector(d.normalize(), step);
          this.walkPhase += step / .5 * Math.PI * 2 * .9;
        }
        this.where = 'moving';
      } else if (a.type === 'arrive') {
        const sp = S[a.spot]; this.where = a.spot;
        if (sp.heading != null && !['desk', 'table', 'bed'].includes(a.spot)) { this.turnTo = sp.heading; }
        if (!['desk', 'table', 'bed'].includes(a.spot)) this.setPose('stand');
        this.queue.shift();
        if (this.activity === 'walk' && !this.queue.length) this.planWander();
      } else if (a.type === 'enter' || a.type === 'exit') {
        const sp = S[a.spot];
        if (a.k == null) {
          a.k = 0; a.from = this.pos.clone(); a.fromH = this.heading; a.fromY = this.seatY || 0;
          const seatPt = (sp.seat || sp.lie).clone();
          a.to = a.type === 'enter' ? seatPt.clone().setY(0) : sp.access.clone();
          a.toY = a.type === 'enter' ? seatPt.y : 0;
          a.toH = a.type === 'enter' ? sp.heading : Math.atan2(S.hub.x - sp.access.x, S.hub.z - sp.access.z);
          a.dur = a.spot === 'bed' ? 1.6 : 1.0;
          this.setPose(a.type === 'enter' ? (a.spot === 'desk' ? 'work' : a.spot === 'table' ? 'read' : 'lie') : 'stand');
        }
        a.k = Math.min(1, a.k + dt / a.dur); const k = ease(a.k);
        this.pos.lerpVectors(a.from, a.to, k);
        this.heading = angLerp(a.fromH, a.toH, Math.min(1, k * 1.6));
        // a little hop when climbing in/out
        this.seatY = lerp(a.fromY, a.toY, k) + Math.sin(k * Math.PI) * (a.spot === 'bed' ? .18 : .06);
        if (a.k >= 1) { this.seatY = a.toY; this.queue.shift(); this.where = a.type === 'enter' ? a.spot : 'near-' + a.spot; if (a.type === 'exit') this.where = 'hub-ish'; }
      }
    } else if (this.turnTo != null) {
      this.heading = angLerp(this.heading, this.turnTo, Math.min(1, dt * 3));
    }
    if (this.where === 'hub-ish') this.where = 'moving';
    if (this.activity === 'walk' && !this.queue.length) { this.wanderT -= dt; if (this.wanderT < 0) this.planWander(); }
    if (this.activity === 'idle' && !this.queue.length && this.where === 'window') this.turnTo = S.window.heading;

    // pose blending
    this.poseT = Math.min(1, this.poseT + dt / .45);
    const cur = this.params(this.pose, t);
    const P = this.prevParams && this.poseT < 1 ? blend(this.prevParams, cur, ease(this.poseT)) : cur;
    this.apply(P, dt, t);
  }
  planWander() {
    const S = this.spots; const opts = ['window', 'shelf', 'hub', 'kitchen'].filter((k) => k !== this.where);
    const k = opts[Math.floor(Math.random() * opts.length)];
    const p = k === 'hub' ? S.hub : (k === 'kitchen' ? S.kitchen.door : S[k].stand);
    this.queue = [];
    if (this.where !== 'hub' && k !== 'hub') this.queue.push({ type: 'walk', to: S.hub.clone() });
    this.queue.push({ type: 'walk', to: p.clone() }, { type: 'arrive', spot: k === 'kitchen' ? 'hub' : k });
    this.turnTo = k === 'kitchen' ? Math.PI : (S[k] && S[k].heading) ?? null;
    this.wanderT = 3 + Math.random() * 5;
  }
  apply(P, dt, t) {
    const r = this.root;
    const legLift = LEG_Y * SCALE;
    r.position.set(this.pos.x, (this.seatY ? this.seatY - (P.lie > .5 ? 0 : legLift) : 0) + P.bob, this.pos.z);
    if (P.lie > .01) r.position.y = lerp(r.position.y, this.seatY + P.bob, P.lie);
    r.rotation.y = this.heading;
    this.posture.rotation.x = -Math.PI / 2 * P.lie;
    this.posture.position.z = 0;
    this.hips.rotation.set(P.lean, P.yawBody, P.roll);
    this.torso.rotation.x = 0;
    this.legs[0].rotation.x = P.legX + (P.legX > -.5 ? 0 : 0); this.legs[1].rotation.x = P.legX < -.5 ? P.legX : -P.legX;
    this.legs[0].rotation.z = -P.legSpread; this.legs[1].rotation.z = P.legSpread;
    const typ = P.typing ? Math.sin(t * 16) * .07 : 0;
    this.arms[0].rotation.set(P.armX + typ, 0, -P.armZ); this.arms[1].rotation.set(P.armX - typ, 0, P.armZr);
    if (this.pose === 'walk' || this.prevPose === 'walk') { this.arms[1].rotation.x = -P.armX + (P.armX ? 0 : 0); this.arms[0].rotation.x = P.armX; }
    // head nod (the whole hood tilts)
    this.torso.rotation.x = P.tilt;
    this.book.visible = P.book > .5;
    // blink, or closed eyes when asleep
    this.blinkT -= dt;
    let ey = 1;
    if (this.blinkT < 0) { ey = .1; if (this.blinkT < -.12) this.blinkT = 2 + Math.random() * 4; }
    if (P.lie > .6) ey = .12;
    for (const e of this.eyes) e.scale.y = lerp(e.scale.y, ey, Math.min(1, dt * 30));
    // shadow
    this.shadow.position.set(this.pos.x, (this.seatY && P.lie < .5 ? this.seatY - .02 : .006), this.pos.z);
    this.shadow.visible = P.lie < .5; this.shadow.scale.setScalar(this.seatY ? .8 : 1);
    // z's
    this.zs.forEach((z, i) => {
      const k = ((t * .35 + i / 3) % 1);
      z.material.opacity = P.lie > .8 ? Math.sin(k * Math.PI) * .9 : 0;
      z.position.set(this.pos.x + .12 + k * .12 + Math.sin(k * 6) * .02, this.seatY + .2 + k * .4, this.pos.z + .55);
      z.scale.setScalar(.06 + k * .06);
    });
  }
  // world-space point to follow with the camera
  focus(v) { return v.set(this.pos.x, (this.seatY || 0) + .4, this.pos.z); }
}

function blend(a, b, k) { const o = {}; for (const key in b) o[key] = typeof b[key] === 'number' ? lerp(a[key] ?? b[key], b[key], k) : b[key]; return o; }
