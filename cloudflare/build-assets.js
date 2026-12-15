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
const pubDir = path.join(__dirname, 'public');
const out = {};
function walk(dir, prefix) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const key = prefix + '/' + ent.name;
    if (ent.isDirectory()) walk(full, key);
    else out[key] = { type: types[path.extname(ent.name)] || 'text/plain', body: fs.readFileSync(full, 'utf8') };
  }
}
walk(pubDir, '');
const BUILD = require('crypto').createHash('sha1').update(JSON.stringify(out)).digest('hex').slice(0, 10);   // 내용이 바뀔 때만 바뀌는 배포 버전
fs.writeFileSync(path.join(__dirname, 'src/assets.js'), 'export default ' + JSON.stringify(out) + ';\nexport const BUILD = ' + JSON.stringify(BUILD) + ';\n');
