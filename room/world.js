// The room: walls, floor, furniture. Sizes in metres, measured from the room scan.
// Interior: x in [-XW, XW] (3.40 m), z in [-ZD, ZD] (6.47 m), ceiling H (2.47 m).
// +z is the French window wall, -z the entrance wall, -x the desk wall, +x the bed wall.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './tex.js?v=7';

export const XW = 1.7, ZD = 3.235, H = 2.47, WT = 0.14, SLAB = 0.14;
export const WIN = { x0: -0.99, x1: 0.56, y0: 0.0, y1: 2.2 };

const M = {};
function mats() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  M.wall = std({ color: 0xe4e2de, roughness: .96, map: T.noiseTex('#ffffff', 8, 256, [3, 2], 2) });
  M.cap = std({ color: 0xf3f1ec, roughness: .9 });
  M.slab = std({ color: 0xd9d6d0, roughness: .95, map: T.noiseTex('#ffffff', 10, 256, [6, 1], 6) });
  M.floor = std({ map: T.noiseTex('#8a8580', 22, 256, [10, 18], 31), roughness: 1 }); // grey carpet
  M.black = std({ color: 0x1c1c1e, roughness: .55 });
  M.blackSoft = std({ color: 0x202022, roughness: .9 });
  M.steel = std({ color: 0xd7d7d7, metalness: 1, roughness: .28 });
  M.walnut = std({ map: T.woodTex('#5b3b27', 256), roughness: .55 });
  M.walnutDark = std({ map: T.woodTex('#3f281b', 256), roughness: .6 });
  M.white = std({ color: 0xf0eee9, roughness: .5 });
  M.whiteMatte = std({ color: 0xeeece7, roughness: .85 });
  M.frame = std({ color: 0xf2f1ec, roughness: .45 });
  M.oak = std({ map: T.woodTex('#a69886', 256), roughness: .6 });
  M.oakDark = std({ map: T.woodTex('#8c7f6e', 256), roughness: .6 });
  M.greyTop = std({ color: 0x8a8782, roughness: .55 });
  M.greyMetal = std({ color: 0xb9b8b4, metalness: .6, roughness: .35 });
  M.plastic = std({ color: 0xf1f0ec, roughness: .35 });
  M.pillowDark = std({ color: 0x1f2430, roughness: 1, map: T.fabricTex('#ffffff') });
  M.throwSoft = std({ color: 0x8b8a88, roughness: 1, map: T.fabricTex('#ffffff', 128, [8, 8]) });
  M.tvScreen = new THREE.MeshBasicMaterial({ color: 0x0b0d12 });
  M.sleeve = [0x1d1d1d, 0xd9d2c4, 0x9b2f24, 0x5d6b77].map((c) => std({ color: c, roughness: .7 }));
  M.beige = std({ color: 0xcdb48e, roughness: .8 });
  M.bathFloor = std({ color: 0x77736f, roughness: .9, map: T.noiseTex('#ffffff', 16, 128, [6, 6], 41) });
  M.vanity = std({ color: 0x3a3b3e, roughness: .5 });
  M.mirror = new THREE.MeshStandardMaterial({ color: 0xc5ccd2, metalness: 1, roughness: .06 });
  M.bottle = std({ color: 0xd8b54a, roughness: .3 });
  M.towel = std({ color: 0xb08a5a, roughness: 1, map: T.stripeTex() });
  M.scaleCurtain = new THREE.MeshStandardMaterial({ map: T.scaleTex(), roughness: 1, side: THREE.DoubleSide });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe0ea, transparent: true, opacity: .14, roughness: .05, metalness: 0, depthWrite: false });
  M.mattress = std({ color: 0x8b9ba6, roughness: .95, map: T.fabricTex('#ffffff', 128, [6, 12]) });
  M.duvet = std({ color: 0xc9c6c0, roughness: 1, map: T.fabricTex('#ffffff', 128, [5, 8]) });
  M.throw = std({ color: 0x3a3a3c, roughness: 1, map: T.fabricTex('#ffffff', 128, [5, 5]) });
  M.pillow = std({ color: 0xf7f6f2, roughness: 1 });
  M.rug = std({ map: T.rugTex(), roughness: 1 });
  M.leaf = std({ color: 0x4d5a45, roughness: .8 });
  M.leaf2 = std({ color: 0x3c4a38, roughness: .8 });
  M.pot = std({ color: 0x2a2a2b, roughness: .8 });
  M.potLight = std({ color: 0xd8d3ca, roughness: .9 });
  M.ceramic = std({ color: 0xf4f3ef, roughness: .3 });
  M.cloth = [0x6d6a65, 0xb8b2a6, 0x2f3236, 0x8c7b66, 0xdedad1, 0x4a4f55].map((c) => std({ color: c, roughness: 1, map: T.fabricTex('#ffffff') }));
  M.print = std({ map: T.printTex(), roughness: .9 });
  M.screen = new THREE.MeshBasicMaterial({ map: T.screenTex(), color: 0x888888 });
  M.globe = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, emissive: 0xffd8a8, emissiveIntensity: 0, roughness: .6 });
  M.bulb = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc98a, emissiveIntensity: 0 });
  M.blob = new THREE.MeshBasicMaterial({ map: T.blobTex(), color: 0x000000, transparent: true, opacity: .32, depthWrite: false });
  M.rblob = new THREE.MeshBasicMaterial({ map: T.rectBlobTex(), color: 0x000000, transparent: true, opacity: .3, depthWrite: false });
  M.spine = T.SPINES.map((c) => std({ color: c, roughness: .8 }));
  M.tile = std({ color: 0xe8e8e6, roughness: .3, map: T.noiseTex('#ffffff', 6, 128, [4, 4], 12) });
  M.counter = std({ color: 0x2a2a2c, roughness: .35 });
  M.cabinet = std({ color: 0xe3e0d9, roughness: .6 });
  M.kitchenGlow = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc890, emissiveIntensity: 0 });
}

function put(p, c) { p.add(c); return c; }
function mesh(geo, mat, x = 0, y = 0, z = 0, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive; return m;
}
// box by its min/max corners (easier to place from measurements)
function boxMM(x0, y0, z0, x1, y1, z1, mat, opts) {
  return mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, opts);
}
function rbox(w, h, d, r, mat, x, y, z, seg = 3) {
  return mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat, x, y, z);
}
function cyl(rt, rb, h, mat, x, y, z, seg = 24) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z); }
function blob(parent, x, z, w, d, rect = false, op) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), rect ? M.rblob : M.blob);
  if (op != null) { m.material = m.material.clone(); m.material.opacity = op; }
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.003, z); m.renderOrder = 1; parent.add(m); return m;
}

// Wall segment along x (for N/S walls) or along z (for E/W walls) with optional holes.
function wallRun(group, axis, fixed, from, to, holes = []) {
  // holes: [{a0,a1,y0,y1}] in run coordinates
  const pieces = [];
  let a = from; const hs = [...holes].sort((p, q) => p.a0 - q.a0);
  for (const h of hs) {
    if (h.a0 > a) pieces.push([a, h.a0, 0, H]);
    if (h.y0 > 0) pieces.push([h.a0, h.a1, 0, h.y0]);
    if (h.y1 < H) pieces.push([h.a0, h.a1, h.y1, H]);
    a = h.a1;
  }
  if (a < to) pieces.push([a, to, 0, H]);
  for (const [a0, a1, y0, y1] of pieces) {
    const m = axis === 'x'
      ? boxMM(a0, y0, fixed - WT / 2, a1, y1, fixed + WT / 2, group.userData.mat)
      : boxMM(fixed - WT / 2, y0, a0, fixed + WT / 2, y1, a1, group.userData.mat);
    group.add(m); group.userData.shell.push(m);
    // light-coloured cut on top, like a model sliced open (follows the clip height)
    const cap = axis === 'x'
      ? boxMM(a0, 0, fixed - WT / 2, a1, .006, fixed + WT / 2, M.cap)
      : boxMM(fixed - WT / 2, 0, a0, fixed + WT / 2, .006, a1, M.cap);
    cap.castShadow = false; cap.userData = { y0, y1 }; cap.position.y = y1 + .003; group.add(cap); group.userData.caps.push(cap);
  }
}

function makeWall(name, normal) {
  const g = new THREE.Group(); g.name = name;
  g.userData = { normal: new THREE.Vector3(...normal), mat: M.wall.clone(), shell: [], caps: [], decor: [], clip: H, clipTo: H };
  return g;
}

export function buildRoom(isMobile) {
  mats();
  const root = new THREE.Group();
  const out = { root, walls: [], lights: {}, mats: M, spots: {}, anim: [] };

  // base slab + floor
  const slab = boxMM(-XW - WT, -SLAB, -ZD - WT, XW + WT, 0, ZD + WT, M.slab); root.add(slab);
  const floor = mesh(new THREE.PlaneGeometry(XW * 2, ZD * 2), M.floor, 0, 0.001, 0, { cast: false });
  floor.rotation.x = -Math.PI / 2; root.add(floor);
  // soft ground shadow under the whole model
  const gblob = new THREE.Mesh(new THREE.PlaneGeometry(XW * 2 + 1.4, ZD * 2 + 1.4), M.rblob.clone());
  gblob.material.opacity = .22; gblob.rotation.x = -Math.PI / 2; gblob.position.y = -SLAB - .0005; root.add(gblob);

  // shadow-only ceiling, so sunlight only enters through the window
  const ceil = boxMM(-XW - WT, H, -ZD - WT, XW + WT, H + .05, ZD + WT, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  ceil.receiveShadow = false; root.add(ceil);

  // ---- outer walls
  const S = makeWall('S', [0, 0, 1]), N = makeWall('N', [0, 0, -1]), W = makeWall('W', [-1, 0, 0]), E = makeWall('E', [1, 0, 0]);
  wallRun(S, 'x', ZD + WT / 2, -XW - WT, XW + WT, [{ a0: WIN.x0, a1: WIN.x1, y0: WIN.y0, y1: WIN.y1 }]);
  wallRun(N, 'x', -ZD - WT / 2, -XW - WT, XW + WT);
  wallRun(W, 'z', -XW - WT / 2, -ZD, ZD);
  wallRun(E, 'z', XW + WT / 2, -ZD, ZD);
  for (const w of [S, N, W, E]) { root.add(w); out.walls.push(w); }

  // ---- French window (two leaves, three panes each)
  const win = new THREE.Group(); S.add(win); S.userData.decor.push(win);
  const wz = ZD + 0.035, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0, fT = .075;
  const fr = (x0, y0, x1, y1) => win.add(boxMM(x0, y0, wz - .03, x1, y1, wz + .03, M.frame));
  fr(WIN.x0, WIN.y0, WIN.x0 + fT, WIN.y1); fr(WIN.x1 - fT, WIN.y0, WIN.x1, WIN.y1);
  fr(WIN.x0, WIN.y1 - fT, WIN.x1, WIN.y1); fr(WIN.x0, WIN.y0, WIN.x1, WIN.y0 + .09);
  const mid = (WIN.x0 + WIN.x1) / 2; fr(mid - .035, WIN.y0, mid + .035, WIN.y1);
  for (const xx of [WIN.x0 + fT, mid - .035, mid + .035, WIN.x1 - fT]) fr(xx - .025, WIN.y0 + .09, xx + .025, WIN.y1 - fT); // sash frames
  fr(WIN.x0 + fT, WIN.y1 - fT - .05, WIN.x1 - fT, WIN.y1 - fT); fr(WIN.x0 + fT, WIN.y0 + .09, WIN.x1 - fT, WIN.y0 + .16);
  // handle
  win.add(boxMM(mid - .06, 1.05, wz - .08, mid - .045, 1.22, wz - .03, M.frame));
  const glass = mesh(new THREE.PlaneGeometry(ww, wh), M.glass, mid, (WIN.y0 + WIN.y1) / 2, wz, { cast: false, receive: false });
  glass.rotation.y = Math.PI; win.add(glass);
  // roller-shutter box above the window
  const sbox = new THREE.Group(); S.add(sbox); S.userData.decor.push(sbox);
  sbox.add(rbox(ww + .16, .24, .16, .02, M.frame, mid, WIN.y1 + .13, ZD - .08));
  for (const dx of [-.35, .35]) sbox.add(boxMM(mid + dx - .14, WIN.y1 + .12, ZD - .165, mid + dx + .14, WIN.y1 + .14, ZD - .16, M.cabinet));

  // outside view: a flat picture right behind the opening (sky, bare winter trees, rain or snow drawn in the shader)
  const skyU = { top: { value: new THREE.Color(0x9fc0e0) }, hor: { value: new THREE.Color(0xe3ecf2) }, trees: { value: T.outsideTex() }, treeTint: { value: new THREE.Color(0x222226) }, stars: { value: 0 }, time: { value: 0 }, rain: { value: 0 }, snow: { value: 0 } };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyU,
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,hor,treeTint; uniform sampler2D trees; uniform float stars,time,rain,snow; varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){ vec3 c=mix(hor,top,smoothstep(.1,1.,vUv.y));
        vec2 g=floor(vUv*vec2(70.,90.)); float s=step(.992,h(g))*stars*smoothstep(.45,.95,vUv.y); c+=vec3(s);
        vec4 t=texture2D(trees,vec2(vUv.x*.72+.14,vUv.y*.9)); c=mix(c,treeTint,t.a);
        // rain streaks
        vec2 r=vec2(vUv.x*60.,vUv.y*3.+time*2.4); vec2 ri=floor(r); float rr=h(vec2(ri.x,ri.y));
        float streak=step(.82,rr)*smoothstep(.0,.3,fract(r.y+rr))*(1.-smoothstep(.3,.4,fract(r.y+rr)))*smoothstep(.45,.5,abs(fract(r.x)-.5)+.5);
        c=mix(c,vec3(.92),streak*.35*rain);
        // snow flakes
        for(int k=0;k<2;k++){ float sc=18.+float(k)*14.; vec2 q=vec2(vUv.x*sc+sin(time*.6+vUv.y*6.+float(k))*.4,vUv.y*sc*1.2+time*(.6+float(k)*.3));
          vec2 qi=floor(q); vec2 qf=fract(q)-.5; float on=step(.7,h(qi+float(k)*7.)); c=mix(c,vec3(1.),on*smoothstep(.12,.05,length(qf))*snow*.9); }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const sky = mesh(new THREE.PlaneGeometry(ww + .02, wh + .02), skyMat, mid, (WIN.y0 + WIN.y1) / 2, ZD + WT - .01, { cast: false, receive: false });
  sky.rotation.y = Math.PI; S.add(sky); S.userData.decor.push(sky);
  out.sky = skyU;


  // ---- entrance end. From the room you see the wardrobe and the kitchenette against the bathroom wall;
  // the corridor runs along the right-hand wall to the front door, and the bathroom door opens off it next to the front door.
  const P = new THREE.Group(); root.add(P); out.partition = P;
  const pT = .08, bz = -1.39, bx = -0.65; // bathroom front wall (z) and the corridor-side wall (x)
  out.partCaps = [];
  const part = (x0, z0, x1, z1, y0 = 0, y1 = H, mat = M.wall) => {
    const m = boxMM(x0, y0, z0, x1, y1, z1, mat); P.add(m);
    const c = boxMM(x0, 0, z0, x1, .006, z1, M.cap); c.castShadow = false; c.userData = { y0, y1 }; c.position.y = y1 + .003; P.add(c); out.partCaps.push(c);
    return m;
  };
  const bdz0 = -3.08, bdz1 = -2.3; // bathroom door, right next to the front door
  part(bx - pT / 2, bz - pT / 2, XW, bz + pT / 2);
  part(bx - pT / 2, -ZD, bx + pT / 2, bdz0); part(bx - pT / 2, bdz1, bx + pT / 2, bz + pT / 2); part(bx - pT / 2, bdz0, bx + pT / 2, bdz1, 2.05, H);
  // bathroom door: white with a beige band, half open into the bathroom
  const bdp = new THREE.Group(); bdp.position.set(bx + pT / 2, 0, bdz0 + .01); bdp.rotation.y = -.6; P.add(bdp);
  const dl = bdz1 - bdz0 - .02;
  bdp.add(boxMM(0, 0, 0, dl, 2.03, .035, M.whiteMatte));
  bdp.add(boxMM(0, .72, -.001, dl, 1.12, .036, M.beige));
  bdp.add(boxMM(dl - .1, .95, .036, dl - .03, .97, .07, M.steel));
  // bathroom floor, shower (tray, tiles with a dark stripe, scale-pattern curtain, partition), toilet, vanity, towel radiator
  const ix0 = bx + pT / 2, iz1 = bz - pT / 2;
  P.add(boxMM(ix0, .002, -ZD, XW, .006, iz1, M.bathFloor));
  const shx0 = -.25, shx1 = .62, shz1 = -2.42;
  P.add(boxMM(shx0, 0, -ZD, shx1, .06, shz1, M.white));
  P.add(boxMM(shx0, .06, -ZD, shx1, 2.05, -ZD + .008, M.tile));
  P.add(boxMM(shx0 + .3, .06, -ZD + .008, shx0 + .4, 2.05, -ZD + .012, M.blackSoft));
  part(shx1, -ZD, shx1 + .08, shz1 + .05);
  P.add(boxMM(shx1 - .008, .06, -ZD, shx1, 2.05, shz1, M.tile));
  P.add(cyl(.008, .008, shx1 - shx0, M.steel, (shx0 + shx1) / 2, 2.0, shz1, 6)).children;
  P.children.at(-1).rotation.z = Math.PI / 2;
  const cg = new THREE.PlaneGeometry(.55, 1.9, 22, 1); const cpp = cg.attributes.position;
  for (let i = 0; i < cpp.count; i++) cpp.setZ(i, Math.sin(cpp.getX(i) * 40) * .025);
  cg.computeVertexNormals();
  const curtain = mesh(cg, M.scaleCurtain, shx0 + .3, 1.03, shz1, { cast: true, receive: true }); P.add(curtain);
  P.add(boxMM(shx0 + .5, 1.3, -ZD + .01, shx0 + .52, 2.0, -ZD + .03, M.steel));
  P.add(rbox(.36, .4, .52, .06, M.ceramic, XW - .27, .2, -2.15)); P.add(rbox(.18, .38, .44, .04, M.ceramic, XW - .09, .58, -2.15));
  P.add(rbox(.62, .62, .44, .015, M.vanity, .25, .31, iz1 - .22));
  P.add(rbox(.66, .1, .46, .03, M.ceramic, .25, .67, iz1 - .23));
  P.add(boxMM(-.05, .95, iz1 - .14, .55, .97, iz1, M.vanity));
  P.add(boxMM(-.05, 1.05, iz1 - .012, .55, 1.75, iz1 - .004, M.mirror));
  P.add(rbox(.08, .2, .06, .02, M.bottle, .45, 1.07, iz1 - .07));
  const tr = new THREE.Group(); P.add(tr);
  for (const x of [ix0 + .03, ix0 + .45]) tr.add(boxMM(x, .3, -ZD + .02, x + .03, 1.4, -ZD + .06, M.white));
  for (let i = 0; i < 12; i++) tr.add(cyl(.012, .012, .42, M.white, ix0 + .255, .38 + i * .085, -ZD + .04, 8)).children;
  tr.children.slice(2).forEach((c) => { c.rotation.z = Math.PI / 2; });
  tr.add(rbox(.36, .5, .03, .015, M.towel, ix0 + .255, .95, -ZD + .07));
  // front door at the end of the corridor, with a coat hook on the corridor wall
  N.add(boxMM(-1.55, 0, -ZD - .01, -.75, 2.08, -ZD + .035, M.whiteMatte)); N.userData.decor.push(N.children.at(-1));
  N.add(boxMM(-.9, .98, -ZD + .035, -.82, 1.0, -ZD + .09, M.steel)); N.userData.decor.push(N.children.at(-1));
  const coatG = new THREE.Group(); W.add(coatG); W.userData.decor.push(coatG);
  coatG.add(boxMM(-XW, 1.72, -1.15, -XW + .04, 1.76, -.85, M.steel));
  const coatGeo = new THREE.LatheGeometry([[0, 0], [.2, 0], [.2, .05], [.17, .5], [.15, .75], [.17, .85], [.12, .9], [0, .92]].map(([a, b]) => new THREE.Vector2(a, b)), 24);
  const coat = new THREE.Mesh(coatGeo, M.blackSoft); coat.scale.set(.4, 1, 1); coat.position.set(-XW + .1, .82, -1.0); coat.castShadow = true; coatG.add(coat);
  // white sliding-door wardrobe against the bathroom wall, with a narrow mirror on the right-hand door
  const wd = new THREE.Group(); root.add(wd); const wx0 = bx + pT / 2 + .01, wx1 = wx0 + .66, wz0 = bz + pT / 2, wz1 = wz0 + .6;
  wd.add(boxMM(wx0, 0, wz0, wx1, 2.25, wz1, M.whiteMatte));
  wd.add(boxMM(wx0 + .02, .02, wz1, (wx0 + wx1) / 2, 2.23, wz1 + .02, M.white));
  wd.add(boxMM((wx0 + wx1) / 2, .02, wz1 + .02, wx1 - .02, 2.23, wz1 + .04, M.white));
  wd.add(boxMM((wx0 + wx1) / 2 + .06, .7, wz1 + .041, (wx0 + wx1) / 2 + .18, 1.75, wz1 + .045, M.mirror));
  blob(root, (wx0 + wx1) / 2, (wz0 + wz1) / 2, 1.0, .9, true, .25);
  // kitchenette to the right of the wardrobe
  const kx0 = wx1 + .02, kx1 = kx0 + 1.02, kz1 = bz + pT / 2, kz0 = kz1 + .6;
  P.add(boxMM(kx0, 0, kz1, kx0 + .5, .85, kz0, M.white));
  P.add(boxMM(kx0 + .03, .42, kz0, kx0 + .47, .425, kz0 + .005, M.cabinet));
  P.add(boxMM(kx0 + .52, 0, kz1, kx1, .85, kz0, M.white));
  P.add(boxMM(kx0 + .55, .7, kz0, kx0 + .75, .72, kz0 + .02, M.steel));
  P.add(boxMM(kx0, .85, kz1, kx1, .89, kz0 + .02, M.steel));
  P.add(boxMM(kx0 + .06, .89, kz1 + .14, kx0 + .4, .895, kz1 + .46, M.black));
  for (const dx of [.14, .32]) P.add(cyl(.07, .07, .006, M.blackSoft, kx0 + dx, .897, kz1 + .3, 24));
  P.add(boxMM(kx0 + .62, .875, kz1 + .14, kx1 - .06, .892, kz1 + .5, M.steel));
  P.add(boxMM(kx0, .89, kz1, kx1, 1.45, kz1 + .012, M.tile));
  P.add(boxMM(kx1 - .012, .89, kz1, kx1, 1.45, kz1 + .6, M.tile));
  P.add(boxMM(kx0, 1.45, kz1, kx1, 2.05, kz1 + .33, M.white));
  P.add(boxMM(kx0 + .03, 1.75, kz1 + .01, kx1 - .03, 1.765, kz1 + .32, M.cabinet));
  P.add(boxMM(kx1 - .5, 1.46, kz1 + .33, kx1 - .02, 2.04, kz1 + .35, M.white));
  const kl = boxMM(kx0 + .05, 1.44, kz1 + .05, kx1 - .05, 1.45, kz1 + .3, M.kitchenGlow); kl.castShadow = false; P.add(kl);
  P.add(rbox(.12, .2, .12, .03, M.black, kx0 + .75, .99, kz1 + .2)); // kettle
  P.add(rbox(.34, .22, .26, .01, new THREE.MeshStandardMaterial({ color: 0xa47e55, roughness: 1 }), kx0 + .7, 2.17, kz1 + .16)); // box on top
  const kL = new THREE.PointLight(0xffd6a8, 0, 2.2, 2); kL.position.set((kx0 + kx1) / 2, 1.35, kz1 + .25); root.add(kL); out.lights.kitchen = kL;
  // TV on a low two-drawer cabinet, facing the bed
  const tv = new THREE.Group(); root.add(tv); const tvx = 1.38, tvz = -.78;
  tv.add(boxMM(tvx - .3, 0, tvz - .22, tvx + .3, .56, tvz + .22, M.oak));
  for (const y of [.08, .31]) tv.add(boxMM(tvx - .28, y, tvz + .22, tvx + .28, y + .21, tvz + .225, M.oakDark));
  tv.add(boxMM(tvx - .05, .56, tvz - .05, tvx + .05, .62, tvz + .05, M.white));
  tv.add(rbox(.74, .46, .05, .012, M.white, tvx, .9, tvz));
  tv.add(mesh(new THREE.PlaneGeometry(.69, .41), M.tvScreen, tvx, .9, tvz + .026, { cast: false }));
  blob(root, tvx, tvz, .9, .7, true, .25);
  // a chair under a pile of clothes between the kitchenette and the TV
  const cc = diningChair(M.plastic); cc.position.set(.92, 0, -.42); cc.rotation.y = -.4; root.add(cc);
  cc.add(rbox(.42, .12, .38, .05, M.cloth[2], 0, .52, .02)); cc.add(rbox(.4, .3, .08, .04, M.cloth[0], 0, .72, -.2));
  cc.add(rbox(.36, .08, .34, .04, M.cloth[1], .02, .62, 0));
  blob(root, .92, -.42, .6, .6, false, .25);

  // ---- bed along the left wall (looking at the window), with its tall shelf unit built into the head
  const bed = new THREE.Group(); root.add(bed);
  const bx0 = .74, bx1 = XW, hb = .3, bz1 = ZD - hb, bz0 = bz1 - 1.98, bcx = (bx0 + bx1) / 2 - .03, bw = bx1 - bx0 - .06;
  // headboard shelf unit: two side panels, back panel, five shelves
  bed.add(boxMM(bx0, 0, ZD - hb, bx0 + .022, 2.06, ZD, M.oak));
  bed.add(boxMM(bx1 - .022, 0, ZD - hb, bx1, 2.06, ZD, M.oak));
  bed.add(boxMM(bx0, .5, ZD - .02, bx1, 2.06, ZD, M.oak));
  bed.add(boxMM(bx0, 0, ZD - hb, bx1, .5, ZD, M.oak));
  const shelfYs = [.98, 1.28, 1.58, 2.06];
  for (const y of shelfYs) bed.add(boxMM(bx0, y - .02, ZD - hb + .02, bx1, y, ZD, y > 2 ? M.oak : M.whiteMatte));
  // what sits on the shelves: record sleeves (plain tones), a bottle, toiletries, glasses
  out.shelfSleeves = [];
  const sleeve = (x, y, rot, m) => { const s = boxMM(x - .155, y, ZD - .1, x + .155, y + .31, ZD - .09, m); s.rotation.x = rot; bed.add(s); out.shelfSleeves.push(s); };
  sleeve(bx0 + .19, .98, -.12, M.sleeve[0]); sleeve(bx0 + .49, .98, -.1, M.sleeve[1]); sleeve(bx0 + .78, .98, -.14, M.sleeve[2]);
  sleeve(bx0 + .45, 2.06, -.1, M.sleeve[3]); sleeve(bx0 + .76, 2.06, -.12, M.sleeve[0]);
  bed.add(cyl(.03, .035, .26, new THREE.MeshStandardMaterial({ color: 0x2e3a24, roughness: .2 }), bx0 + .12, 2.19, ZD - .12, 12));
  for (let i = 0; i < 5; i++) bed.add(cyl(.018, .018, .08 + (i % 3) * .03, M.spine[i + 3], bx0 + .16 + i * .06, 1.33 + (i % 3) * .015, ZD - .14, 10));
  bed.add(rbox(.04, .17, .1, .01, M.spine[9], bx0 + .07, 1.365, ZD - .14));
  bed.add(rbox(.42, .05, .1, .02, M.blackSoft, bx0 + .4, 1.61, ZD - .14)); bed.add(rbox(.2, .05, .1, .02, M.cloth[4], bx0 + .8, 1.61, ZD - .14));
  // base with drawer, mattress, back panel along the wall
  bed.add(boxMM(bx0, 0, bz0, bx1, .3, bz1, M.oak));
  bed.add(boxMM(bx0 - .005, .06, bz0 + .15, bx0, .26, bz1 - .15, M.oakDark));
  bed.add(boxMM(bx1 - .03, .3, bz0, bx1, .78, bz1, M.oak));
  bed.add(boxMM(bx0, .3, bz0, bx1, .4, bz0 + .025, M.oak));
  bed.add(rbox(bw, .18, bz1 - bz0 - .03, .05, M.mattress, bcx, .39, (bz0 + bz1) / 2));
  bed.add(rbox(.5, .16, .34, .08, M.pillowDark, bcx + .05, .56, bz1 - .2)); put(bed, rbox(.4, .14, .28, .07, M.pillow, bcx - .2, .55, bz1 - .25)).rotation.z = .12;
  // grey throw by day; quilt pulled up at night
  const tg = new THREE.PlaneGeometry(bw + .1, .9, 24, 18); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); let y = .545 + Math.sin(x * 13 + z * 5) * .025 + Math.sin(z * 9 - x * 4) * .02; const e = Math.abs(x) - bw / 2; if (e > 0) y -= e * 2.2; tp.setY(i, y); }
  tg.computeVertexNormals();
  const duvFold = mesh(tg, M.throwSoft, bcx, 0, bz0 + .55); bed.add(duvFold);
  const lieZ = bz0 + 1.05, qz0 = bz0 + .03, qz1 = bz1 - .35, qw = bw + .1;
  const dg = new THREE.PlaneGeometry(qw, qz1 - qz0, 30, 44); dg.rotateX(-Math.PI / 2);
  const dp = dg.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), zl = dp.getZ(i), z = (qz0 + qz1) / 2 + zl;
    const hx = Math.exp(-((x / .27) ** 4)), hz = THREE.MathUtils.smoothstep(z, lieZ - .1, lieZ + .22);
    let y = .5 + .36 * hx * hz + Math.sin(x * 17 + z * 3) * .006 + Math.sin(z * 11) * .008;
    const edge = Math.abs(x) - (bw / 2 - .02);
    if (edge > 0) y = THREE.MathUtils.lerp(y, .32, Math.min(1, edge / .07));
    if (z > qz1 - .06) y -= (z - (qz1 - .06)) * 1.2;
    dp.setY(i, y);
  }
  dg.computeVertexNormals();
  const duvMat = M.throwSoft.clone(); duvMat.side = THREE.DoubleSide;
  const duvUp = mesh(dg, duvMat, bcx, 0, (qz0 + qz1) / 2); duvUp.visible = false; bed.add(duvUp);
  out.duvet = { fold: duvFold, up: duvUp, t: 0 };
  blob(root, (bx0 + bx1) / 2, (bz0 + ZD) / 2, bx1 - bx0 + .45, ZD - bz0 + .4, true, .26);

  // ---- desk in front of the right half of the window, white chair on the wall side
  const desk = new THREE.Group(); root.add(desk);
  const dx0 = -1.05, dx1 = -.55, dz0 = 1.95, dz1 = ZD - .08;
  desk.add(boxMM(dx0, .73, dz0, dx1, .755, dz1, M.oak));
  desk.add(boxMM(dx1 - .02, 0, dz1 - .3, dx1, .73, dz1, M.oak)); // side panel at the window end
  for (const [x, z] of [[dx0 + .03, dz0 + .03], [dx1 - .03, dz0 + .03], [dx0 + .03, dz1 - .03]]) desk.add(boxMM(x - .012, 0, z - .012, x + .012, .73, z + .012, M.greyMetal));
  blob(root, (dx0 + dx1) / 2, (dz0 + dz1) / 2, .8, 1.6, true, .2);
  // laptop, facing the chair
  const lap = new THREE.Group(); lap.position.set(-.86, .755, 2.5); lap.rotation.y = -Math.PI / 2; desk.add(lap);
  lap.add(rbox(.33, .014, .23, .006, M.steel, 0, .007, 0));
  const lid = new THREE.Group(); lid.position.set(0, .014, -.115); lid.rotation.x = -1.85; lap.add(lid);
  lid.add(rbox(.33, .008, .22, .005, M.steel, 0, 0, .11));
  const scr = mesh(new THREE.PlaneGeometry(.3, .19), M.screen, 0, .0045, .11, { cast: false }); scr.rotation.x = -Math.PI / 2; lid.add(scr);
  out.screen = M.screen;
  // record player at the window end of the desk, with a sleeve leaning on it
  const rp = new THREE.Group(); rp.position.set(-.8, .755, 2.86); desk.add(rp);
  rp.add(rbox(.42, .1, .34, .012, M.walnut, 0, .05, 0));
  const plat = new THREE.Group(); plat.position.set(0, .106, 0); rp.add(plat); out.platter = plat;
  plat.add(cyl(.145, .145, .012, M.black, 0, 0, 0, 40)); out.recordLabel = cyl(.045, .045, .014, M.sleeve[2], 0, .002, 0, 24); plat.add(out.recordLabel);
  rp.add(boxMM(.14, .1, -.05, .155, .12, .1, M.steel));
  const lean = boxMM(-.155, .755, 2.99, .155, 1.065, 3.0, M.sleeve[1]); lean.position.set(-.82, .915, 3.12); lean.rotation.set(-.2, .55, 0, 'YXZ'); desk.add(lean); out.deskSleeve = lean;
  desk.add(cyl(.035, .035, .16, M.black, -.68, .835, 2.2, 16)); // thermos
  desk.add(rbox(.07, .13, .04, .005, M.sleeve[3], -.7, .82, 2.33));
  // white plastic armchair between the desk and the wall
  const chair = armChair(); chair.position.set(-1.38, 0, 2.5); chair.rotation.y = Math.PI / 2; root.add(chair);
  blob(root, -1.38, 2.5, .65, .65, false, .25);
  out.chair = chair;
  // floating box shelves on the right wall and the radiator
  const fs = new THREE.Group(); W.add(fs); W.userData.decor.push(fs);
  fs.add(boxMM(-XW, 1.3, 1.55, -XW + .26, 1.32, 2.2, M.oak)); fs.add(boxMM(-XW, 1.62, 1.55, -XW + .26, 1.64, 2.2, M.oak));
  fs.add(boxMM(-XW, 1.3, 2.2, -XW + .26, 1.98, 2.22, M.oak)); fs.add(boxMM(-XW, 1.3, 1.55, -XW + .26, 1.64, 1.57, M.oak));
  fs.add(boxMM(-XW, 1.98, 2.22, -XW + .26, 2.0, 2.62, M.oak)); fs.add(boxMM(-XW, 1.32, 2.22, -XW + .02, 1.98, 2.62, M.oak));
  fs.add(boxMM(-XW, 1.32, 2.6, -XW + .26, 1.98, 2.62, M.oak));
  for (let i = 0; i < 4; i++) fs.add(boxMM(-XW + .05, 1.32, 1.7 + i * .012, -XW + .2, 1.46, 1.71 + i * .012, M.sleeve[i % 4]));
  fs.add(rbox(.1, .06, .14, .02, new THREE.MeshStandardMaterial({ color: 0xb03028 }), -XW + .12, 1.67, 1.75));
  const rad = new THREE.Group(); W.add(rad); W.userData.decor.push(rad);
  rad.add(boxMM(-XW, .16, .55, -XW + .09, .76, 1.45, M.white));
  for (let i = 0; i < 18; i++) rad.add(boxMM(-XW + .09, .18, .58 + i * .049, -XW + .1, .74, .6 + i * .049, M.white));
  // pendant lamp in the middle of the room
  const pend = new THREE.Group(); root.add(pend); const px = -.1, pz = 1.3;
  pend.add(cyl(.004, .004, .45, M.white, px, H - .225, pz, 6));
  const dome = new THREE.LatheGeometry([[0, .16], [.05, .155], [.15, .09], [.2, .02], [.205, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 32);
  const domeM = new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: .5, side: THREE.DoubleSide, emissive: 0xffd8a8, emissiveIntensity: 0 });
  pend.add(mesh(dome, domeM, px, H - .61, pz, { cast: false }));
  pend.add(mesh(new THREE.SphereGeometry(.05, 16, 10), M.globe, px, H - .6, pz, { cast: false }));
  out.pendant = { group: pend, mat: domeM };
  const plL = new THREE.PointLight(0xffc68a, 0, 7, 1.5); plL.position.set(px, H - .7, pz);
  if (!isMobile) { plL.castShadow = true; plL.shadow.mapSize.set(1024, 1024); plL.shadow.bias = -.003; plL.shadow.radius = 5; }
  root.add(plL); out.lights.floor = plL;
  out.lights.desk = null;

  // ---- round grey pedestal table with two white stools
  const tx = -.5, tz = .95;
  root.add(cyl(.32, .32, .028, M.greyTop, tx, .745, tz, 48));
  root.add(cyl(.025, .025, .72, M.greyMetal, tx, .37, tz, 16));
  root.add(mesh(new THREE.LatheGeometry([[0, 0], [.24, 0], [.24, .015], [.16, .045], [.04, .06], [0, .06]].map(([a, b]) => new THREE.Vector2(a, b)), 40), M.greyMetal, tx, 0, tz));
  blob(root, tx, tz, .85, .85, false, .28);
  root.add(cyl(.035, .03, .1, M.ceramic, tx + .1, .81, tz - .1, 16));
  put(root, rbox(.15, .02, .21, .004, M.spine[0], tx - .1, .77, tz + .05)).rotation.y = .4;
  const st1 = stool(); st1.position.set(tx, 0, .42); root.add(st1); blob(root, tx, .42, .5, .5, false, .25);
  const st2 = stool(); st2.position.set(-1.05, 0, .75); st2.rotation.y = .8; root.add(st2); blob(root, -1.05, .75, .5, .5, false, .25);
  out.dining = st1;

  // ---- character spots (used for walking and posing)
  out.spots = {
    desk: { access: new THREE.Vector3(-1.36, 0, 1.68), seat: new THREE.Vector3(-1.36, .47, 2.5), heading: Math.PI / 2 },
    table: { access: new THREE.Vector3(-.05, 0, .42), seat: new THREE.Vector3(tx, .47, .44), heading: 0 },
    bed: { access: new THREE.Vector3(.46, 0, bz0 + .95), lie: new THREE.Vector3(bcx, .56, lieZ), heading: Math.PI },
    window: { stand: new THREE.Vector3(-.2, 0, 2.8), heading: 0 },
    hub: new THREE.Vector3(.15, 0, 1.68),
    shelf: { stand: new THREE.Vector3(1.2, 0, .25), heading: Math.PI },
    kitchen: { stand: new THREE.Vector3(.4, 0, -.45), heading: Math.PI, door: new THREE.Vector3(.4, 0, -.45) },
  };
  return out;
}

function shelfBooks(g, a0, y, c, len, axis, n, depthAxis) {
  const r = T.rng(13 + n); let a = a0;
  for (let i = 0; i < n && a < a0 + len; i++) {
    const th = .022 + r() * .025, hh = .15 + r() * .08, dd = .13 + r() * .05;
    const lean = i === n - 1 ? .25 : 0;
    const m = axis === 'x'
      ? boxMM(a, y, c - dd / 2, a + th, y + hh, c + dd / 2, M.spine[Math.floor(r() * M.spine.length)])
      : boxMM(c - dd / 2, y, a, c + dd / 2, y + hh, a + th, M.spine[Math.floor(r() * M.spine.length)]);
    if (lean) { if (axis === 'x') m.rotation.z = -lean; else m.rotation.x = lean; }
    g.add(m); a += th + .002;
  }
}
function plantSmall(x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
  g.add(cyl(.045, .035, .08, M.potLight, 0, .04, 0, 16));
  const r = T.rng(Math.floor(x * 100 + z * 10));
  for (let i = 0; i < 9; i++) {
    const l = mesh(new THREE.SphereGeometry(.035, 8, 6), i % 2 ? M.leaf : M.leaf2, (r() - .5) * .08, .1 + r() * .09, (r() - .5) * .08);
    l.scale.set(1, .45, .6); l.rotation.set(r() * 3, r() * 3, r()); g.add(l);
  }
  return g;
}
function vase(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  g.add(mesh(new THREE.LatheGeometry([[0, 0], [.035, 0], [.045, .05], [.02, .13], [.022, .16], [0, .16]].map(([a, b]) => new THREE.Vector2(a, b)), 20), M.potLight));
  for (let i = 0; i < 3; i++) { const s = mesh(new THREE.CylinderGeometry(.002, .002, .3, 4), M.leaf2, 0, .28, 0); s.rotation.set((i - 1) * .2, 0, (i - 1) * .25); g.add(s); }
  return g;
}
function treePlant() {
  const g = new THREE.Group(); const r = T.rng(5);
  g.add(mesh(new THREE.CylinderGeometry(.16, .12, .36, 24), M.pot, 0, .18, 0));
  const trunk = mesh(new THREE.CylinderGeometry(.015, .025, 1.1, 8), M.walnutDark, 0, .85, 0); trunk.rotation.z = .05; g.add(trunk);
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2, rr = r() * .3, h = 1.05 + r() * .55;
    const l = mesh(new THREE.SphereGeometry(.05, 6, 4), r() > .5 ? M.leaf : M.leaf2, Math.cos(a) * rr, h, Math.sin(a) * rr);
    l.scale.set(1, .3, .45); l.rotation.set(r() * 3, r() * 3, r() * 3); g.add(l);
  }
  return g;
}
function officeChair() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2; const leg = mesh(new THREE.BoxGeometry(.03, .025, .3), M.steel, Math.sin(a) * .14, .06, Math.cos(a) * .14);
    leg.rotation.y = a; g.add(leg);
    g.add(mesh(new THREE.SphereGeometry(.022, 10, 8), M.black, Math.sin(a) * .28, .025, Math.cos(a) * .28));
  }
  g.add(cyl(.022, .022, .34, M.steel, 0, .24, 0));
  g.add(rbox(.5, .08, .48, .035, M.black, 0, .44, .02));
  const back = new THREE.Group(); back.position.set(0, .48, -.22); back.rotation.x = -.12; g.add(back);
  back.add(rbox(.46, .52, .07, .035, M.black, 0, .3, 0));
  for (const s of [-1, 1]) put(back, mesh(new THREE.TorusGeometry(.06, .007, 6, 16, Math.PI), M.steel, s * .2, .45, -.03)).rotation.set(0, Math.PI / 2, 0);
  for (const s of [-1, 1]) { g.add(boxMM(s * .25 - .012, .44, -.12, s * .25 + .012, .66, -.1, M.steel)); g.add(rbox(.05, .025, .3, .012, M.black, s * .25, .67, .0)); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function stool() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(.17, .16, .035, 32), M.plastic, 0, .45, 0));
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = mesh(new THREE.CylinderGeometry(.018, .022, .46, 10), M.plastic, Math.sin(a) * .1, .22, Math.cos(a) * .1); l.rotation.set(Math.cos(a) * .16, 0, -Math.sin(a) * .16); g.add(l); }
  return g;
}
function armChair() {
  // white moulded armchair
  const g = new THREE.Group();
  for (const [x, z] of [[-.2, -.18], [.2, -.18], [-.2, .2], [.2, .2]]) g.add(cyl(.016, .014, .44, M.plastic, x, .22, z, 10));
  g.add(rbox(.5, .06, .46, .025, M.plastic, 0, .46, .01));
  put(g, rbox(.5, .36, .05, .025, M.plastic, 0, .68, -.21)).rotation.x = -.1;
  for (const x of [-.24, .24]) g.add(rbox(.04, .2, .42, .02, M.plastic, x, .58, 0));
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function diningChair(mat) {
  const g = new THREE.Group(); const m = mat || M.walnut;
  for (const [x, z] of [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]]) g.add(cyl(.014, .012, .44, m, x, .22, z, 8));
  g.add(rbox(.44, .035, .42, .012, m, 0, .45, 0));
  g.add(rbox(.44, .05, .025, .01, m, 0, .8, -.2));
  for (const x of [-.19, .19]) g.add(cyl(.012, .012, .38, m, x, .64, -.2, 8));
  return g;
}
