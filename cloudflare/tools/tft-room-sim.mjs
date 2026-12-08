import { tftRoomOp, ROUNDS } from '../src/tftroom.js';
const rooms = new Map(); let T = 1e12; const issues = [];
const op = (n, b) => tftRoomOp(rooms, { n, name: 'P' + n, power: false }, b, T);
const NP = Number(process.argv[2] || 4);
let r = op(1, { op: 'create', rid: 'x1' });
const dup = op(1, { op: 'create', rid: 'x1' });
if (dup.body.room.code !== r.body.room.code) issues.push('rid 중복 방 생성');
const code = r.body.room.code;
for (let i = 2; i <= NP; i++) { const j = op(i, { op: 'join', code }); if (!j.body.ok) issues.push('join ' + i + ' ' + JSON.stringify(j.body)); }
// 대기실 60초 방치 → 자동 퇴장
T += 1000; for (let i = 1; i <= NP; i++) op(i, { op: 'get', code });
const st = op(1, { op: 'start', code }); if (!st.body.ok) issues.push('start 실패');
let steps = 0, lastRound = -1, lastPhase = '';
const board = (n) => [{ name: '정보', star: 1, items: [], r: 0, c: n % 7, ag: {} }];
while (steps++ < 5000) {
  const v = op(1, { op: 'get', code }); const room = v.body.room;
  if (room.status === 'over') break;
  const alive = room.players.filter(p => p.alive).map(p => p.n);
  if (room.round !== lastRound || room.phase !== lastPhase) { lastRound = room.round; lastPhase = room.phase; }
  if (room.phase === 'prep') {
    for (const n of alive) {
      op(n, { op: 'car', code, x: 0.3, y: 0.3, tx: null, ty: null });
      op(n, { op: 'pool', code, take: { 정보: 1 }, cap: { 정보: 29 } });
      op(n, { op: 'ready', code, board: board(n), bench: [], gold: 10 });
    }
    T += 3000;
  } else if (room.phase === 'fight') {
    for (const n of alive) { const o = op(n, { op: 'get', code }).body.room; op(n, { op: 'fres', code, round: room.round, won: n % 2 === 0 ? (room.round % 2 === 0) : (room.round % 2 === 1), surv: 3 }); }
    T += 3000;
  } else T += 3000;
}
const fin = op(1, { op: 'get', code }).body.room;
console.log('steps', steps, 'status', fin.status, 'round', fin.round, 'players', JSON.stringify(fin.players.map(p => [p.n, p.hp, p.alive])));
const held = [...rooms.values()][0].taken; console.log('pool taken at end', JSON.stringify(held));
console.log('issues', issues.length ? issues : '없음');
