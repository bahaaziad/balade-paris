// Sun position, weather and lighting for the room.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { XW, ZD, H, WIN } from './world.js?v=6';

export const HOME = { lat: 48.862, lon: 2.509 }; // Neuilly-Plaisance
// Direction the French window faces, in degrees from north (clockwise). Not in the scan: a guess (south-south-west).
export const WINDOW_AZ = 200;

const D2R = Math.PI / 180;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (h) => new THREE.Color(h);

// Low-precision solar position (good to a fraction of a degree, plenty for lighting).
export function sunPosition(date, lat = HOME.lat, lon = HOME.lon) {
  const n = (date.getTime() - 946728000000) / 86400000;
  const L = (280.46 + .9856474 * n) % 360, g = ((357.528 + .9856003 * n) % 360) * D2R;
  const lam = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D2R, eps = (23.439 - 4e-7 * n) * D2R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  const Hh = ((gmst + lon) * D2R - ra), la = lat * D2R;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(Hh));
  const az = Math.atan2(-Math.sin(Hh), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(Hh));
  return { alt: alt / D2R, az: ((az / D2R) + 360) % 360 };
}
// Moon is approximated as opposite the sun; only used for a faint cool light at night.

// Open-Meteo weather codes -> our 5 looks
export function codeToLook(code) {
  if (code == null) return 'clear';
  if (code <= 1) return 'clear';
  if (code <= 3 || code === 45 || code === 48) return 'cloudy';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return 'rain';
}
const CLOUD = { clear: .08, cloudy: .8, rain: .95, snow: .9 };

export class Lighting {
  constructor(scene, world, renderer, isMobile) {
    RectAreaLightUniformsLib.init();
    this.world = world; this.scene = scene;
    this.hemi = new THREE.HemisphereLight(0xdfe8f2, 0xb9ad9c, .6); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff1df, 3);
    sun.castShadow = true; const sz = isMobile ? 1024 : 2048;
    sun.shadow.mapSize.set(sz, sz); const sc = sun.shadow.camera; sc.left = -4.6; sc.right = 4.6; sc.top = 4.6; sc.bottom = -4.6; sc.near = .5; sc.far = 30;
    sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; sun.shadow.radius = 3;
    scene.add(sun, sun.target); sun.target.position.set(0, .5, .8);
    // soft light from the window opening
    const ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0;
    const ra = this.win = new THREE.RectAreaLight(0xdfe9f5, 2, ww, wh);
    ra.position.set((WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, ZD - .02); ra.lookAt(ra.position.x, ra.position.y, 0); scene.add(ra);
    // a faint fill so shadows never go pure black (like light bouncing off the walls)
    this.fill = new THREE.DirectionalLight(0xffffff, .3); this.fill.position.set(-3, 5, -4); scene.add(this.fill);
    this.look = 'clear'; this.cloud = CLOUD.clear; this.state = {};
  }
  setWeather(look) { this.look = look; }

  update(date, dt) {
    const { alt, az } = sunPosition(date);
    const targetCloud = CLOUD[this.look] ?? .1;
    this.cloud += (targetCloud - this.cloud) * Math.min(1, dt * .8);
    const c = this.cloud;
    const day = smooth(-6, 6, alt);
    const golden = smooth(18, 2, alt) * smooth(-4, 2, alt);
    // sun vector in room coords: +z = outwards through the window; looking out, your right hand is -x
    const rel = (az - WINDOW_AZ) * D2R, ca = Math.cos(alt * D2R);
    const dir = new THREE.Vector3(-Math.sin(rel) * ca, Math.sin(alt * D2R), Math.cos(rel) * ca);
    const sun = this.sun;
    sun.position.copy(sun.target.position).addScaledVector(dir, 12);
    sun.intensity = 5.5 * smooth(-1, 8, alt) * (1 - .9 * c);
    sun.color.copy(C(0xffa86a)).lerp(C(0xfff3e4), smooth(3, 28, alt));
    this.hemi.intensity = .14 + .62 * day * (1 - .25 * c);
    this.hemi.color.copy(C(0x3a4766)).lerp(C(0xe2ebf4), day).lerp(C(0xffc89a), golden * .35);
    this.hemi.groundColor.copy(C(0x2a2622)).lerp(C(0xb9ad9c), day);
    this.win.intensity = .3 + 3.2 * day * (1 - .35 * c);
    this.win.color.copy(C(0x5a6c9a)).lerp(C(0xdde8f4), day).lerp(C(0xffd2a8), golden * .5);
    this.fill.intensity = .12 + .25 * day;
    this.scene.environmentIntensity = .08 + .3 * day;
    // sky through the window
    const s = this.world.sky;
    const top = C(0x060a17).lerp(C(0x6383b5), smooth(-10, 2, alt)).lerp(C(0x8db5dd), smooth(4, 20, alt));
    const hor = C(0x141b31).lerp(C(0xf0ad78), smooth(-8, 1, alt) * (1 - smooth(4, 18, alt))).lerp(C(0xdbe7f0), smooth(6, 22, alt));
    const grey = C(0x2a2d33).lerp(C(0xaeb2b7), day);
    s.top.value.copy(top.lerp(grey, c * .85)); s.hor.value.copy(hor.lerp(grey.clone().lerp(C(0xd2d5d7), day * .6), c * .85));
    s.treeTint.value.copy(C(0x050608).lerp(C(0x2b2b30), day));
    s.stars.value = (1 - day) * (1 - c);
    // lamps come on as it gets dark (or on a gloomy day)
    const dark = 1 - smooth(-3, 10, alt) * (1 - .45 * c * day);
    this.state = { alt, az, day, dark, cloud: c, golden };
    return this.state;
  }
}
