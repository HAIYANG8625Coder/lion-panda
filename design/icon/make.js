// Renders the 狮熊账本 icon: a lion (sun-like mane) and a panda face overlapping.
const { Resvg } = require('@resvg/resvg-js');
const fs = require('fs');

/** The mark only, centred in a 1024 box. scale < 1 leaves padding (Android safe zone, splash). */
function mark({ lion, mane, panda, patch, eye, lionInk = '#5A2A0C', scale = 1, cx = 530, cy = 525 }) {
  const s = scale;
  const L = { x: cx - 150 * s, y: cy }; // lion centre
  const P = { x: cx + 150 * s, y: cy }; // panda centre
  const r = 230 * s;
  // Mane: rounded petals around the lion
  const petals = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return `<circle cx="${L.x + Math.cos(a) * r * 0.98}" cy="${L.y + Math.sin(a) * r * 0.98}" r="${r * 0.26}" fill="${mane}"/>`;
  }).join('');
  const ears = [-1, 1].map((d) => `<circle cx="${P.x + d * r * 0.68}" cy="${P.y - r * 0.74}" r="${r * 0.3}" fill="${patch}"/>`).join('');
  const patches = [-1, 1].map((d) => `<ellipse cx="${P.x + d * r * 0.36}" cy="${P.y - r * 0.08}" rx="${r * 0.2}" ry="${r * 0.27}" fill="${patch}" transform="rotate(${d * -28} ${P.x + d * r * 0.36} ${P.y - r * 0.08})"/>`).join('');
  const eyes = [-1, 1].map((d) => `<circle cx="${P.x + d * r * 0.34}" cy="${P.y - r * 0.12}" r="${r * 0.075}" fill="${eye}"/>`).join('');
  const nose = `<ellipse cx="${P.x}" cy="${P.y + r * 0.25}" rx="${r * 0.11}" ry="${r * 0.075}" fill="${patch}"/>`;
  // Lion face on the part the panda doesn't cover
  const fx = L.x - r * 0.32;
  const lionFace = `<circle cx="${fx - r * 0.2}" cy="${L.y - r * 0.12}" r="${r * 0.07}" fill="${lionInk}"/>
    <circle cx="${fx + r * 0.2}" cy="${L.y - r * 0.12}" r="${r * 0.07}" fill="${lionInk}"/>
    <path d="M ${fx - r * 0.11} ${L.y + r * 0.14} L ${fx + r * 0.11} ${L.y + r * 0.14} L ${fx} ${L.y + r * 0.27} Z" fill="${lionInk}" stroke="${lionInk}" stroke-width="${r * 0.04}" stroke-linejoin="round"/>
    <path d="M ${fx} ${L.y + r * 0.27} q ${-r * 0.06} ${r * 0.14} ${-r * 0.17} ${r * 0.1} M ${fx} ${L.y + r * 0.27} q ${r * 0.06} ${r * 0.14} ${r * 0.17} ${r * 0.1}" fill="none" stroke="${lionInk}" stroke-width="${r * 0.045}" stroke-linecap="round"/>`;
  return `${petals}<circle cx="${L.x}" cy="${L.y}" r="${r}" fill="${lion}"/>${lionFace}${ears}<circle cx="${P.x}" cy="${P.y}" r="${r}" fill="${panda}"/>${patches}${eyes}${nose}`;
}

const THEMES = {
  ink: { bg: '#17191C', bg2: '#24272C', lion: '#F08A3E', mane: '#C9651F', panda: '#F4F2EE', patch: '#17191C', eye: '#F4F2EE' },
  light: { bg: '#FBF6EF', bg2: '#F3EADF', lion: '#E07A2F', mane: '#F2A766', panda: '#FFFFFF', patch: '#17191C', eye: '#FFFFFF' },
  amber: { bg: '#E07A2F', bg2: '#C95F1A', lion: '#FFD9B0', mane: '#F7B57A', panda: '#FFFFFF', patch: '#17191C', eye: '#FFFFFF' },
};

function iconSvg(t, { scale = 0.86, rounded = false } = {}) {
  const T = THEMES[t];
  const bg = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.bg2}"/><stop offset="1" stop-color="${T.bg}"/></linearGradient></defs>
  <rect width="1024" height="1024" ${rounded ? 'rx="228"' : ''} fill="url(#g)"/>`;
  // The light panda needs an outline on the light background
  const edge = t === 'light' ? `<circle cx="${530 + 150 * scale}" cy="525" r="${230 * scale + 6}" fill="#17191C" opacity="0.08"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${bg}${edge}${mark({ ...T, scale })}</svg>`;
}

const out = process.argv[2] || '.';
const png = (svg, file, w = 1024) => fs.writeFileSync(`${out}/${file}`, new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng());

if (process.argv[3] === 'preview') {
  // Three options side by side, with iOS-style rounded corners, plus small sizes to judge legibility.
  const names = ['ink', 'light', 'amber'];
  const big = names.map((n, i) => `<g transform="translate(${40 + i * 560} 40) scale(0.5)">${iconSvg(n, { rounded: true }).replace(/<\/?svg[^>]*>/g, '').replace(/id="g"/, `id="g${i}"`).replace(/url\(#g\)/, `url(#g${i})`)}</g>`).join('');
  const small = names.map((n, i) => `<g transform="translate(${40 + i * 560 + 196} 600) scale(0.117)">${iconSvg(n, { rounded: true }).replace(/<\/?svg[^>]*>/g, '').replace(/id="g"/, `id="s${i}"`).replace(/url\(#g\)/, `url(#s${i})`)}</g>`).join('');
  const labels = ['A  Ink', 'B  Light', 'C  Amber'].map((l, i) => `<text x="${40 + i * 560 + 256}" y="780" font-family="Helvetica" font-size="40" font-weight="700" text-anchor="middle" fill="#333">${l}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1720" height="820" viewBox="0 0 1720 820"><rect width="1720" height="820" fill="#E9E6E1"/>${big}${small}${labels}</svg>`;
  png(svg, 'preview.png', 1720);
} else {
  const t = process.argv[3];
  const T = THEMES[t];
  png(iconSvg(t), 'icon.png');
  // Android adaptive icon: foreground inside the 66% safe zone, on a solid background layer.
  png(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">${mark({ ...T, scale: 0.6, cy: 525 })}</svg>`, 'android-icon-foreground.png', 512);
  png(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${T.bg}"/></svg>`, 'android-icon-background.png', 512);
  // Monochrome (Android themed icons): the silhouette, with the faces cut out.
  const shape = mark({ lion: '#fff', mane: '#fff', panda: '#fff', patch: '#000', eye: '#fff', lionInk: '#000', scale: 0.6, cy: 525 });
  png(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#000"/>${shape}</mask><rect width="1024" height="1024" fill="#000" mask="url(#m)"/></svg>`, 'android-icon-monochrome.png', 432);
  png(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">${mark({ ...T, scale: 1, cy: 512 })}</svg>`, 'splash-icon.png', 400);
  png(iconSvg(t), 'favicon.png', 48);
  console.log('bg', T.bg);
}
