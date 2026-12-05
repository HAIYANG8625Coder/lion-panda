// Frames raw emulator screenshots (1080x2424) as 1080x1920 Google Play screenshots with a caption,
// and draws the 1024x500 feature graphic. Usage: node compose.js <shotsDir> <outDir> <iconPng>
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const [shots, out, iconPng] = process.argv.slice(2);
const BG = '#17191C', ACCENT = '#F08A3E', FG = '#F4F2EE', SUB = '#9BA1A8';
const fontFiles = ['/System/Library/Fonts/Hiragino Sans GB.ttc', '/System/Library/Fonts/HelveticaNeue.ttc'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');

function render(svg, file, width) {
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Hiragino Sans GB' },
  }).render().asPng();
  fs.writeFileSync(file, png);
}

const captions = {
  en: [
    ['Spend in SGD and CNY', 'One ledger for Singapore and China'],
    ['Just say it', 'One sentence becomes several records'],
    ['See where it went', 'Monthly charts by category and by day'],
    ['Every record, findable', 'Search and filter in a tap'],
  ],
  zh: [
    ['新币人民币，一个账本', '在新加坡和中国生活都能记'],
    ['说一句，就记好', '一句话可以记好几笔'],
    ['钱花在哪，一眼看清', '按分类、按天的月度图表'],
    ['每一笔都找得到', '搜索、筛选，点一下就行'],
  ],
};
const names = ['1-home', '2-voice', '3-stats', '4-records'];

fs.mkdirSync(out, { recursive: true });
for (const lang of ['en', 'zh']) {
  fs.mkdirSync(path.join(out, lang), { recursive: true });
  names.forEach((n, i) => {
    const [title, sub] = captions[lang][i];
    // Phone image: 1080x2424 scaled to height 1500 -> width 668.
    const h = 1500, w = Math.round((1080 / 2424) * h), x = (1080 - w) / 2, y = 380;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1920">
  <rect width="1080" height="1920" fill="${BG}"/>
  <text x="540" y="200" text-anchor="middle" font-size="68" font-weight="bold" fill="${FG}">${esc(title)}</text>
  <text x="540" y="282" text-anchor="middle" font-size="40" fill="${SUB}">${esc(sub)}</text>
  <rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" rx="58" fill="#2A2E34"/>
  <clipPath id="c"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="48"/></clipPath>
  <image clip-path="url(#c)" x="${x}" y="${y}" width="${w}" height="${h}" xlink:href="${b64(path.join(shots, `${lang}-${n}.png`))}"/>
  <rect x="490" y="320" width="100" height="6" rx="3" fill="${ACCENT}"/>
</svg>`;
    render(svg, path.join(out, lang, `${n}.png`), 1080);
  });
}

// Feature graphic 1024x500: icon on the left, name and tagline on the right.
const fg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="500">
  <rect width="1024" height="500" fill="${BG}"/>
  <clipPath id="r"><rect x="90" y="110" width="280" height="280" rx="62"/></clipPath>
  <image clip-path="url(#r)" x="90" y="110" width="280" height="280" xlink:href="${b64(iconPng)}"/>
  <text x="430" y="215" font-size="66" font-weight="bold" fill="${FG}">狮熊账本</text>
  <text x="432" y="275" font-size="40" fill="${ACCENT}">Lion &amp; Panda</text>
  <text x="432" y="345" font-size="28" fill="${SUB}">SGD + CNY · voice · offline</text>
  <text x="432" y="390" font-size="28" fill="${SUB}">新币人民币记账 · 语音 · 离线</text>
</svg>`;
render(fg, path.join(out, 'feature-graphic.png'), 1024);
console.log('done');
