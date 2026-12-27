// Build: node build.mjs  ->  ../index.html
// Pre-renders <tex>..</tex> (display) and <itex>..</itex> (inline) to SVG with MathJax,
// so the watch needs no JavaScript math library and no web fonts.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(process.env.MATHJAX_DIR ? join(process.env.MATHJAX_DIR, 'x.js') : import.meta.url);
const { mathjax } = require('mathjax-full/js/mathjax.js');
const { TeX } = require('mathjax-full/js/input/tex.js');
const { SVG } = require('mathjax-full/js/output/svg.js');
const { liteAdaptor } = require('mathjax-full/js/adaptors/liteAdaptor.js');
const { RegisterHTMLHandler } = require('mathjax-full/js/handlers/html.js');
const { AllPackages } = require('mathjax-full/js/input/tex/AllPackages.js');

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const doc = mathjax.document('', {
  InputJax: new TeX({ packages: AllPackages }),
  OutputJax: new SVG({ fontCache: 'local' }),
});
const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function tex2svg(src, display) {
  const node = doc.convert(decode(src.trim()), { display });
  const svg = adaptor.innerHTML(node);
  if (/data-mjx-error|merror/.test(svg)) throw new Error('TeX error in: ' + src);
  return svg;
}

// Small SVG plot: BS call price vs payoff
function plot() {
  const K = 100, sig = 0.2, r = 0.02, tau = 1;
  const N = x => { // Abramowitz-Stegun 26.2.17
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989422804014327 * Math.exp(-x * x / 2);
    const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x >= 0 ? 1 - p : p;
  };
  const call = S => { const d1 = (Math.log(S / K) + (r + sig * sig / 2) * tau) / (sig * Math.sqrt(tau)); return S * N(d1) - K * Math.exp(-r * tau) * N(d1 - sig * Math.sqrt(tau)); };
  const W = 500, H = 260, L = 40, B = 30, Smin = 50, Smax = 150, Cmax = 55;
  const X = S => L + (S - Smin) / (Smax - Smin) * (W - L - 10);
  const Y = C => H - B - C / Cmax * (H - B - 10);
  let pc = '', pp = '';
  for (let S = Smin; S <= Smax; S += 1) {
    pc += (S === Smin ? 'M' : 'L') + X(S).toFixed(1) + ' ' + Y(call(S)).toFixed(1) + ' ';
    pp += (S === Smin ? 'M' : 'L') + X(S).toFixed(1) + ' ' + Y(Math.max(S - K, 0)).toFixed(1) + ' ';
  }
  let ticks = '';
  for (let S = 50; S <= 150; S += 25) ticks += `<line x1="${X(S)}" y1="${H - B}" x2="${X(S)}" y2="${H - B + 5}" stroke="#7d86ad"/><text x="${X(S)}" y="${H - 8}" text-anchor="middle">${S}</text>`;
  for (let C = 0; C <= 50; C += 25) ticks += `<line x1="${L - 5}" y1="${Y(C)}" x2="${L}" y2="${Y(C)}" stroke="#7d86ad"/><text x="${L - 8}" y="${Y(C) + 4}" text-anchor="end">${C}</text>`;
  return `<svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Prix du call et payoff">
<g font-size="13" fill="#a7afd6" font-family="-apple-system,system-ui,sans-serif">${ticks}<text x="${W - 10}" y="${H - B - 6}" text-anchor="end">S</text></g>
<line x1="${L}" y1="${H - B}" x2="${W - 10}" y2="${H - B}" stroke="#7d86ad"/><line x1="${L}" y1="10" x2="${L}" y2="${H - B}" stroke="#7d86ad"/>
<line x1="${X(K)}" y1="10" x2="${X(K)}" y2="${H - B}" stroke="#3a4472" stroke-dasharray="4 4"/>
<path d="${pp}" fill="none" stroke="#9aa0b8" stroke-width="2.5"/><path d="${pc}" fill="none" stroke="#4da3ff" stroke-width="3"/></svg>`;
}

const content = readFileSync(join(here, 'content.html'), 'utf8')
  .replace(/<tex>([\s\S]*?)<\/tex>/g, (_, t) => `<div class="math">${tex2svg(t, true)}</div>`)
  .replace(/<itex>([\s\S]*?)<\/itex>/g, (_, t) => `<span class="im">${tex2svg(t, false)}</span>`)
  .replace('{{PLOT}}', plot());
const shell = readFileSync(join(here, 'shell.html'), 'utf8');
writeFileSync(join(here, '..', 'index.html'), shell.replace('{{CONTENT}}', content));
console.log('index.html written,', Buffer.byteLength(shell) + Buffer.byteLength(content), 'bytes');
