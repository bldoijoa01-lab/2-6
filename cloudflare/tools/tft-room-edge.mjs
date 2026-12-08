import { tftRoomOp } from '../src/tftroom.js';
const rooms = new Map(); let T = 1e12;
const op = (n, b) => tftRoomOp(rooms, { n, name: 'P' + n }, b, T);
const code = op(1, { op: 'create' }).body.room.code;
[2, 3].forEach(n => op(n, { op: 'join', code }));
op(1, { op: 'start', code });
const log = (s) => { const r = op(1, { op: 'get', code }).body.room; console.log(s, '| r', r.round, r.phase, r.players.map(p => p.n + ':' + (p.alive ? p.hp : 'x')).join(' ')); return r; };
// 3번은 무응답(AFK), 2번은 준비 중 퇴장, 1번만 진행
op(2, { op: 'leave', code }); log('2 leave');
for (let i = 0; i < 40; i++) {
  T += 4000;
  const r = op(1, { op: 'get', code }).body.room; if (r.status === 'over') break;
  if (r.phase === 'prep') { op(1, { op: 'car', code, x: 0, y: 0 }); op(1, { op: 'ready', code, board: [], bench: [], gold: 0 }); }
  else if (r.phase === 'fight') op(1, { op: 'fres', code, round: r.round, won: true, surv: 3 });
}
log('end');
// 늦은 참가 / 없는 방 / 풀 초과
console.log('late join', JSON.stringify(op(9, { op: 'join', code }).body));
console.log('no room', JSON.stringify(op(9, { op: 'get', code: '0000' })));
