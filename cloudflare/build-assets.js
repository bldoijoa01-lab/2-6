// public/ 의 정적 파일을 src/assets.js 로 내장 (Workers Assets 업로드 없이 배포)
const fs = require('fs'), path = require('path');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};
const zlib = require('zlib');
// 옵션: --min (esbuild 가 설치돼 있으면 .js/.css 공백·주석 제거, 없으면 경고 후 원본 그대로) / --out=파일경로 (기본 src/assets.js) / --quiet (크기 표 생략) / --no-mirror (../game 동기화 생략)
const argv = process.argv.slice(2), MIN = argv.includes('--min'), QUIET = argv.includes('--quiet'), MIRROR = !argv.includes('--no-mirror');
const crypto = require('crypto');
const outArg = argv.find((a) => a.startsWith('--out=')), OUT = outArg ? path.resolve(outArg.slice(6)) : path.join(__dirname, 'src/assets.js');
let esb = null;
if (MIN) { try { esb = require('esbuild'); } catch (e) { console.warn('[build-assets] --min: esbuild 가 없어 원본 그대로 내장합니다 (cd cloudflare && npm i -D esbuild 후 다시).'); } }
function minify(file, code) {
  const ext = path.extname(file);
  if (ext === '.json') {
    try { return JSON.stringify(JSON.parse(code)); } catch (e) { return code; }
  }
  if (!esb || /\.min\.js$/.test(file)) return code;   // three.min.js 등 이미 압축된 것은 그대로
  if (ext !== '.js' && ext !== '.css') return code;
  try { return esb.transformSync(code, { loader: ext === '.css' ? 'css' : 'js', minify: true, target: 'es2018', legalComments: 'none' }).code; }
  catch (e) { console.warn('[build-assets] 압축 실패, 원본 사용:', file, String(e.message).split('\n')[0]); return code; }
}
// 큰 스크립트는 game-src/<이름>/NN-*.js 조각으로 나눠 관리하고, 빌드 때 순서대로 이어 붙여 public/game/<이름>.js 로 만든다 (수정은 조각에서, public/game/*.js 는 생성물)
const pubGameDir = path.join(__dirname, 'public/game');
for (const name of ['app', 'renderer3d']) {
  const dir = path.join(__dirname, 'game-src', name);
  if (!fs.existsSync(dir)) continue;
  const parts = fs.readdirSync(dir).filter((f) => /^\d+-.*\.js$/.test(f)).sort();
  fs.writeFileSync(path.join(pubGameDir, name + '.js'), parts.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join(''));
}
// public/game/index.html 의 로컬 ./파일.(js|css)?v=... 캐시 버스팅 해시 자동 갱신
const gameHtmlPath = path.join(pubGameDir, 'index.html');
if (fs.existsSync(gameHtmlPath)) {
  const html0 = fs.readFileSync(gameHtmlPath, 'utf8');
  const html1 = html0.replace(/(["'])\.\/([a-zA-Z0-9_.-]+\.(?:js|css))(?:\?v=[^"']*)?\1/g, (m, q, fname) => {
    const fp = path.join(pubGameDir, fname);
    if (!fs.existsSync(fp)) return m;
    const h = crypto.createHash('sha1').update(fs.readFileSync(fp)).digest('hex').slice(0, 8);
    return q + './' + fname + '?v=' + h + q;
  });
  if (html1 !== html0) fs.writeFileSync(gameHtmlPath, html1);
}
// public/index.html 의 파일.(js|css)?v=... 도 내용 해시로 자동 갱신: ?v= 가 그대로면 칠판·폰이 1년 캐시된 옛 파일을 계속 씀
const idxPath = path.join(__dirname, 'public/index.html');
{
  const h0 = fs.readFileSync(idxPath, 'utf8');
  const h1 = h0.replace(/(["'])([a-zA-Z0-9_.-]+\.(?:js|css))\?v=[^"']*\1/g, (m, q, f) => {
    const fp = path.join(__dirname, 'public', f);
    return fs.existsSync(fp) ? q + f + '?v=' + crypto.createHash('sha1').update(fs.readFileSync(fp)).digest('hex').slice(0, 8) + q : m;
  });
  if (h1 !== h0) fs.writeFileSync(idxPath, h1);
}
// public/game/ → ../game/ 미러 동기화
if (MIRROR) {
  const mirrorDir = path.resolve(__dirname, '../game');
  if (fs.existsSync(mirrorDir)) {
    for (const ent of fs.readdirSync(pubGameDir, { withFileTypes: true })) {
      if (!ent.isFile()) continue;
      const srcF = path.join(pubGameDir, ent.name), dstF = path.join(mirrorDir, ent.name);
      const buf = fs.readFileSync(srcF);
      if (!fs.existsSync(dstF) || Buffer.compare(fs.readFileSync(dstF), buf) !== 0) fs.writeFileSync(dstF, buf);
    }
  }
}
const pubDir = path.join(__dirname, 'public');
const out = {}, rawSize = {};
function walk(dir, prefix) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const key = prefix + '/' + ent.name;
    if (ent.isDirectory()) walk(full, key);
    else { const raw = fs.readFileSync(full, 'utf8'); out[key] = { type: types[path.extname(ent.name)] || 'text/plain', body: minify(full, raw) }; rawSize[key] = Buffer.byteLength(raw); }
  }
}
walk(pubDir, '');
const BUILD = crypto.createHash('sha1').update(JSON.stringify(out)).digest('hex').slice(0, 10);   // 내용이 바뀔 때만 바뀌는 배포 버전
fs.writeFileSync(OUT, 'export default ' + JSON.stringify(out) + ';\nexport const BUILD = ' + JSON.stringify(BUILD) + ';\n');

if (!QUIET) {   // 용량 점검용 표: 큰 파일 순 (원본 → 내장본, gzip/brotli 은 엣지 압축 후 전송량의 근사치)
  const rows = Object.keys(out).map((k) => { const b = Buffer.from(out[k].body); return [k, rawSize[k], b.length, zlib.gzipSync(b, { level: 9 }).length, zlib.brotliCompressSync(b).length]; }).sort((a, b) => b[2] - a[2]);
  const sum = rows.reduce((t, r) => [t[0] + r[1], t[1] + r[2], t[2] + r[3], t[3] + r[4]], [0, 0, 0, 0]), kb = (n) => (n / 1024).toFixed(1).padStart(8) + 'KB';
  console.log('[build-assets] ' + Object.keys(out).length + '개 파일, BUILD=' + BUILD + (esb ? ' (--min 적용)' : '') + '\n' + '파일'.padEnd(26) + '    원본      내장본      gzip    brotli');
  rows.slice(0, 12).forEach((r) => console.log(r[0].padEnd(26) + kb(r[1]) + kb(r[2]) + kb(r[3]) + kb(r[4])));
  console.log('합계'.padEnd(26) + kb(sum[0]) + kb(sum[1]) + kb(sum[2]) + kb(sum[3]) + '   → ' + path.relative(process.cwd(), OUT));
}
