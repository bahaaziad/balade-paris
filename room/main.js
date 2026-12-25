import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildRoom, XW, ZD, H } from './world.js?v=7';
import { Character } from './character.js?v=7';
import { Lighting, codeToLook, HOME } from './sky.js?v=7';
import { StatusHub, PLAN, LABELS } from './status.js?v=7';
import { Music } from './music.js?v=7';

{
  const $ = (id) => document.getElementById(id);
  const isMobile = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
  const lang = (navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  const L = LABELS[lang];
  const stage = $('stage');

  // ---------- renderer / scene / camera
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 2 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 100);
  const BG_DAY = new THREE.Color(0xefeeea), BG_NIGHT = new THREE.Color(0x111214);
  // soft ambient occlusion (contact darkening in corners and under furniture)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 2, 2);
  ao.updateGtaoMaterial({ radius: .35, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: isMobile ? 8 : 12 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: isMobile ? 8 : 16 });
  ao.blendIntensity = .9;
  composer.addPass(ao); composer.addPass(new OutputPass());
  const world = buildRoom(isMobile); scene.add(world.root);
  const light = new Lighting(scene, world, renderer, isMobile);
  const kid = new Character(world.spots, isMobile); kid.addTo(scene);
  const music = new Music(world);

  // clipping planes: walls between the camera and the room sink down; partitions drop to half height
  for (const w of world.walls) {
    w.userData.plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), H);
    w.userData.mat.clippingPlanes = [w.userData.plane]; w.userData.mat.clipShadows = false;
  }
  const pPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), H); let pClip = H;
  world.partition.traverse((o) => {
    if (!o.isMesh || o.userData.y1 != null) return;
    o.material = o.material.clone(); o.material.clippingPlanes = [pPlane]; o.material.clipShadows = false;
  });

  // ---------- controls (drag to rotate, pinch / wheel to zoom, two fingers or right-drag to pan)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minPolarAngle = .42; controls.maxPolarAngle = 1.2;
  controls.minZoom = .75; controls.maxZoom = 5; controls.zoomToCursor = true;
  controls.screenSpacePanning = true; controls.rotateSpeed = .7;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  const HOME_T = new THREE.Vector3(0, .55, .35);
  const HOME_AZ = 2.72, HOME_POL = .96;
  function setView(az, pol, target, zoom) {
    controls.target.copy(target);
    camera.position.copy(target).add(new THREE.Vector3().setFromSphericalCoords(30, pol, az));
    if (zoom) camera.zoom = zoom; camera.updateProjectionMatrix(); controls.update();
  }
  // frame the whole model: centre it on screen and zoom to fill the stage
  let homeZoom = 1;
  function fitHome() {
    setView(HOME_AZ, HOME_POL, new THREE.Vector3(0, .8, 0), 1); camera.updateMatrixWorld();
    const inv = camera.matrixWorldInverse; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const x of [-XW - .14, XW + .14]) for (const y of [-.14, H]) for (const z of [-ZD - .14, ZD + .14]) {
      const v = new THREE.Vector3(x, y, z).applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    HOME_T.set(0, .8, 0).addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2);
    homeZoom = Math.min((camera.right - camera.left) / (x1 - x0), (camera.top - camera.bottom) / (y1 - y0)) * .92;
    controls.minZoom = homeZoom * .8; controls.maxZoom = homeZoom * 6;
    setView(HOME_AZ, HOME_POL, HOME_T, homeZoom);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    const aspect = w / h; // fit the room: by width on phones, by height on wide screens
    const halfH = aspect < .78 ? 3.2 / aspect : 3.45, halfW = halfH * aspect;
    camera.left = -halfW; camera.right = halfW; camera.top = halfH; camera.bottom = -halfH; camera.updateProjectionMatrix();
  }
  let userMoved = false;
  new ResizeObserver(() => { resize(); if (!userMoved && !follow) fitHome(); }).observe(stage); resize(); fitHome();

  // animated camera moves (buttons)
  let tween = null;
  function animateView(daz, toTarget, toZoom) {
    const off = new THREE.Vector3().subVectors(camera.position, controls.target);
    const sph = new THREE.Spherical().setFromVector3(off);
    tween = { t: 0, az0: sph.theta, az1: sph.theta + daz, pol0: sph.phi, pol1: toTarget ? HOME_POL : sph.phi, tg0: controls.target.clone(), tg1: (toTarget || controls.target).clone(), z0: camera.zoom, z1: toZoom ?? camera.zoom };
  }
  let follow = false;
  $('bLeft').onclick = () => animateView(-Math.PI / 2);
  $('bRight').onclick = () => animateView(Math.PI / 2);
  $('bHome').onclick = () => { follow = false; $('bFollow').setAttribute('aria-pressed', 'false'); const sph = new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(camera.position, controls.target)); let d = ((HOME_AZ - sph.theta) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; animateView(d, HOME_T, homeZoom); };
  $('bFollow').onclick = () => { follow = !follow; $('bFollow').setAttribute('aria-pressed', String(follow)); if (follow) animateView(0, kid.focus(new THREE.Vector3()), homeZoom * 2.6); else $('bHome').onclick(); };
  controls.addEventListener('start', () => { tween = null; userMoved = true; });

  // ---------- time (live, or a chosen time of day for previewing)
  let timeOffset = 0;
  const now = () => new Date(Date.now() + timeOffset);
  const partsFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', month: '2-digit', day: '2-digit', weekday: 'short' });
  const paris = (d) => Object.fromEntries(partsFmt.formatToParts(d).map((p) => [p.type, p.value]));

  // ---------- weather: Open-Meteo (free, no key). Some hosts block outside requests; the room then shows "–".
  let wxMode = 'live', wxLive = null;
  try { wxMode = localStorage.getItem('room.wx') || 'live'; } catch {}
  async function fetchWeather() {
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${HOME.lat}&longitude=${HOME.lon}&current=temperature_2m,weather_code,is_day&timezone=Europe%2FParis`;
      const ctl = new AbortController(); setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(u, { signal: ctl.signal }); const j = await r.json();
      wxLive = { t: Math.round(j.current.temperature_2m), code: j.current.weather_code, at: new Date() };
    } catch { wxLive = wxLive || null; }
    applyWeather();
  }
  const ICON = {
    clear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/></svg>',
    cloudy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M7 18h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18z"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 15h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></svg>',
    snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 15h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 15z"/><path d="M8 19h.01M12 20h.01M16 19h.01M10 22h.01M14 22h.01"/></svg>',
  };
  let look = 'clear', wxTarget = { rain: 0, snow: 0 };
  function applyWeather() {
    look = wxMode === 'live' ? (wxLive ? codeToLook(wxLive.code) : 'clear') : wxMode;
    light.setWeather(look);
    const night = (light.state.alt ?? 10) < -4;
    const icon = look === 'clear' && night ? ICON.moon : ICON[look];
    const temp = wxMode === 'live' ? (wxLive ? `${wxLive.t}°C` : '–°') : '';
    $('wx').innerHTML = `<span></span>${icon}`; $('wx').firstChild.textContent = temp;
    $('wxNote').textContent = wxMode !== 'live' ? 'Preview: the sky shows this weather instead of the live forecast.'
      : wxLive ? `Live for Neuilly-Plaisance from Open-Meteo, updated ${wxLive.at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.`
        : 'Live weather could not be reached from this page, so the sky shows a clear day. Pick a look above to preview the others.';
    wxTarget = { rain: look === 'rain' ? 1 : 0, snow: look === 'snow' ? 1 : 0 };
    for (const b of document.querySelectorAll('#segWx button')) b.setAttribute('aria-pressed', String(b.dataset.w === wxMode));
  }
  fetchWeather(); setInterval(fetchWeather, 15 * 60000);

  // ---------- status
  const status = new StatusHub();
  let lastState = null;
  const timelineEl = $('tl');
  function renderPlan(cur) {
    const rows = PLAN.map(([t, s, lab], i) => `<li class="${cur && cur.source === 'plan' && cur.idx === i ? 'cur' : ''}"><b>${t}</b><span></span></li>`).join('');
    timelineEl.innerHTML = rows;
    [...timelineEl.children].forEach((li, i) => { li.lastChild.textContent = L[PLAN[i][1]] + (PLAN[i][2] ? ' · ' + PLAN[i][2] : ''); });
    $('plan').innerHTML = timelineEl.innerHTML;
    for (const b of document.querySelectorAll('#segMode button')) b.setAttribute('aria-pressed', String(b.dataset.m === status.mode));
    $('srcNote').textContent = status.mode === 'demo' ? 'Demo: cycles through work, walk, rest and sleep every 20 seconds.' : status.mode !== 'auto' ? 'Manual: the character stays on this until you pick Auto again.'
      : status.live ? `Live data: ${L[status.live.state]}${status.live.label ? ' · ' + status.live.label : ''}.`
        : 'Auto follows the day plan below. Real task data can take over through the RoomStatus connector.';
  }
  status.on(() => tick(true));

  // ---------- sheets
  const scrim = $('scrim');
  function openSheet(id) { for (const s of document.querySelectorAll('.sheet')) s.classList.toggle('open', s.id === id); scrim.classList.toggle('open', !!id); }
  $('bStatus').onclick = () => openSheet('sStatus'); $('bMore').onclick = () => openSheet('sMore'); scrim.onclick = () => openSheet(null);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') openSheet(null); });
  $('segMode').onclick = (e) => { const m = e.target.closest('button')?.dataset.m; if (m) status.setMode(m); };
  $('segWx').onclick = (e) => { const w = e.target.closest('button')?.dataset.w; if (!w) return; wxMode = w; try { localStorage.setItem('room.wx', w); } catch {} applyWeather(); };
  $('segTime').onclick = (e) => {
    const t = e.target.closest('button')?.dataset.t; if (!t) return;
    if (t === 'live') timeOffset = 0;
    else { const p = paris(new Date()); const cur = +p.hour + p.minute / 60 + p.second / 3600; let d = +t - cur; timeOffset = d * 3600000; }
    for (const b of document.querySelectorAll('#segTime button')) b.setAttribute('aria-pressed', String(b.dataset.t === t));
    tick(true);
  };
  document.querySelector('#segTime button').setAttribute('aria-pressed', 'true');
  $('now').onclick = () => { const o = !timelineEl.classList.contains('open'); timelineEl.classList.toggle('open', o); $('now').setAttribute('aria-expanded', String(o)); };

  // ---------- per-second UI tick
  let curStatus = null;
  function tick(force) {
    const d = now(); const p = paris(d);
    $('clock').innerHTML = `${p.hour}<span>:</span>${p.minute}`;
    $('date').innerHTML = `${p.month}.${p.day}<small></small>`; $('date').lastChild.textContent = p.weekday;
    const min = +p.hour * 60 + +p.minute;
    const st = status.resolve(min);
    const key = st.state + '|' + st.label + '|' + st.source + '|' + (st.idx ?? '');
    if (force || key !== lastState) {
      lastState = key; curStatus = st;
      kid.setActivity(st.state, !kid.started); kid.started = true;
      $('nowT').textContent = st.time || (st.source === 'live' ? 'live' : `${p.hour}:${p.minute}`);
      $('nowL').textContent = L[st.state] + (st.label ? ' · ' + st.label : '');
      $('face').classList.toggle('sleep', st.state === 'sleep');
      renderPlan(st);
    }
    const s = light.state;
    if (s.alt != null) $('sunInfo').textContent = s.alt > 0 ? `Sun ${Math.round(s.alt)}° up` : `Sun ${Math.round(-s.alt)}° below`;
    document.documentElement.classList.toggle('night', (s.alt ?? 10) < -4);
    document.querySelector('meta[name=theme-color]').content = (s.alt ?? 10) < -4 ? '#111214' : '#efeeea';
    // the wall clock in the room
    const h = (+p.hour % 12) + p.minute / 60, m = +p.minute + p.second / 60;
    if (world.clock) world.clock.h.rotation.z = -h / 12 * Math.PI * 2;
    if (world.clock) { world.clock.m.rotation.z = -m / 60 * Math.PI * 2; world.clock.s.rotation.z = -p.second / 60 * Math.PI * 2; }
  }

  // ---------- frame loop
  const clock = new THREE.Clock(); let t = 0; let wxTick = 0;
  const camDir = new THREE.Vector3(), tmp = new THREE.Vector3();
  let lampFloor = 0, kitchen = 0, tvOn = 0;
  let perfN = 0, perfSum = 0, perfDone = false;
  function frame() {
    const raw = clock.getDelta(); const dt = Math.min(raw, .1); t += dt;
    // adaptive quality: if the first seconds run slow, drop ambient occlusion and resolution
    if (!perfDone && t > 1.5) { perfN++; perfSum += raw; if (perfN === 90) { perfDone = true; if (perfSum / perfN > 1 / 40) { ao.enabled = false; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); resize(); } } }
    const s = light.update(now(), dt);
    if ((wxTick -= dt) < 0) { wxTick = 1; tick(false); applyWeather(); }

    // camera tween / follow
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / .7); const k = 1 - (1 - tween.t) ** 3;
      const az = THREE.MathUtils.lerp(tween.az0, tween.az1, k), pol = THREE.MathUtils.lerp(tween.pol0, tween.pol1, k);
      const tg = tmp.copy(tween.tg0).lerp(tween.tg1, k);
      controls.target.copy(tg); camera.position.copy(tg).add(new THREE.Vector3().setFromSphericalCoords(30, pol, az));
      camera.zoom = THREE.MathUtils.lerp(tween.z0, tween.z1, k); camera.updateProjectionMatrix();
      if (tween.t >= 1) tween = null;
    } else if (follow) {
      const f = kid.focus(tmp); const delta = f.sub(controls.target).multiplyScalar(Math.min(1, dt * 2.5));
      controls.target.add(delta); camera.position.add(delta);
    }
    // keep the target inside the room
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -XW - 1, XW + 1); controls.target.z = THREE.MathUtils.clamp(controls.target.z, -ZD - 1, ZD + 1);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, -.5, 2);
    controls.update();

    // walls facing the camera sink away
    camDir.subVectors(camera.position, controls.target).setY(0).normalize();
    for (const w of world.walls) {
      const u = w.userData; const facing = camDir.dot(u.normal) > .2;
      u.clipTo = facing ? .0 : H;
      u.clip += (u.clipTo - u.clip) * Math.min(1, dt * 6);
      u.plane.constant = u.clip + .001;
      for (const c of u.caps) { c.visible = u.clip > c.userData.y0 + .01 && u.clip > .03; c.position.y = Math.min(u.clip, c.userData.y1) + .003; }
      for (const d of u.decor) d.visible = u.clip > 2.0;
    }
    const pTo = camDir.z < -.15 ? 1.05 : H; pClip += (pTo - pClip) * Math.min(1, dt * 6); pPlane.constant = pClip + .001;
    for (const c of world.partCaps) { c.visible = pClip > c.userData.y0 + .01; c.position.y = Math.min(pClip, c.userData.y1) + .003; }

    // lights: the pendant comes on when it is dark (off while sleeping), the kitchen strip glows in the evening,
    // the laptop is lit while working and the TV while resting after dark
    const st = curStatus?.state; const dark = s.dark ?? 0;
    const lampTo = st === 'sleep' ? 0 : dark;
    lampFloor += (lampTo - lampFloor) * Math.min(1, dt * 1.5);
    kitchen += ((st === 'sleep' ? 0 : dark * .8) - kitchen) * Math.min(1, dt);
    world.lights.floor.intensity = lampFloor * 6; world.pendant.mat.emissiveIntensity = lampFloor * .9; world.mats.globe.emissiveIntensity = lampFloor * 3;
    world.mats.kitchenGlow.emissiveIntensity = kitchen * 2.2; world.lights.kitchen.intensity = kitchen * 1.6;
    world.mats.screen.color.setScalar(st === 'work' ? 1.0 : .12);
    tvOn += ((st === 'rest' && dark > .3 ? 1 : 0) - tvOn) * Math.min(1, dt * 2);
    world.mats.tvScreen.color.setRGB(.04 + .25 * tvOn, .05 + .35 * tvOn, .07 + .6 * tvOn);
    renderer.toneMappingExposure = .92 + (1 - s.day) * .3;

    // duvet: pulled up while sleeping
    const du = world.duvet; const want = st === 'sleep' && kid.where === 'bed' ? 1 : 0;
    du.t += (want - du.t) * Math.min(1, dt * 2.5);
    du.up.visible = du.t > .02; du.up.scale.y = Math.max(.001, du.t);
    du.fold.visible = du.t < .9; du.fold.scale.setScalar(1 - du.t * .6);

    // rain / snow outside the window
    const sk = world.sky; sk.time.value = t;
    sk.rain.value += (wxTarget.rain - sk.rain.value) * Math.min(1, dt); sk.snow.value += (wxTarget.snow - sk.snow.value) * Math.min(1, dt);

    kid.update(dt, t); music.update(dt);
    composer.render(dt);
  }
  tick(true);
  document.getElementById('loading').remove();
  renderer.setAnimationLoop(frame);

  // for screenshots and debugging: ?t=21.5 sets the time of day, ?wx=rain the weather, ?state=sleep the status
  const q = new URLSearchParams(location.search);
  if (q.get('t')) { const p = paris(new Date()); timeOffset = (+q.get('t') - (+p.hour + p.minute / 60)) * 3600000; tick(true); }
  if (q.get('wx')) { wxMode = q.get('wx'); applyWeather(); }
  if (q.get('state')) { status.mode = q.get('state'); kid.started = false; tick(true); }
  if (q.get('az') || q.get('zoom')) { userMoved = true; const sph = new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(camera.position, controls.target)); const lk = q.get('look') ? q.get('look').split(',').map(Number) : null;
    setView(q.get('az') ? +q.get('az') : sph.theta, q.get('pol') ? +q.get('pol') : sph.phi, lk ? new THREE.Vector3(lk[0], .6, lk[1]) : controls.target, homeZoom * +(q.get('zoom') || 1)); }
  if (q.get('seq')) { const sq = q.get('seq').split(','); let i = 0; setInterval(() => { i = (i + 1) % sq.length; status.mode = sq[i]; tick(true); }, (+q.get('every') || 4) * 1000); }
  if (q.get('follow')) setTimeout(() => $('bFollow').onclick(), 300);
  window.__room = { scene, camera, controls, kid, world, light, renderer, setView };
}
