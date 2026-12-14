/* 챔피언 복셀 모델: 하나의 스펙 → 3D 메쉬 + 2D 도트 스프라이트 자동 생성
   part = [x,y,z,w,h,d,key] (정수 격자, x 중앙 0, y 위쪽, z 앞쪽 +)
   과목마다 [원형|메인색|소품] 스펙 → 원형(템플릿)에서 모델 생성 */
(function () {
  function eyes(xl, xr, y, z, h) { h = h || 3; return [[xl, y, z, 2, h, 1, 'E'], [xr, y, z, 2, h, 1, 'E'], [xl, y + h - 1, z + 1, 1, 1, 1, 'H'], [xr, y + h - 1, z + 1, 1, 1, 1, 'H']]; }
  function feet(y, z, h) { h = h || 2; return [[-6, y, z, 4, h, 4, 'Q'], [2, y, z, 4, h, 4, 'Q']]; }
  function rows(list, key, d) { return list.map(function (r) { return [-r[2], r[0], -(d || r[2]), r[2] * 2, r[1], (d || r[2]) * 2, key]; }); }
  function flat(a, o) { a.forEach(function (e) { if (Array.isArray(e[0])) flat(e, o); else o.push(e); }); return o; }
  function cat() { return flat(Array.prototype.slice.call(arguments), []); }
  function T(mk, ex, ew, eh, ey, ez, pal, parts) { return { mk: mk, ex: ex, ew: ew, eh: eh, ey: ey, ez: ez, pal: pal, parts: parts }; }

  var ARCH = {
    book: function () { return T('P', [-5, 2], 3, 1, 10, 4, { P: '#e0607e', Q: '#8a3a52', G: '#fff3d6', R: '#f6c744', E: '#2a2030', T: '#b56b7d' },
      cat([[-8, 2, 0, 16, 22, 4, 'P'], [-8, 2, -4, 2, 22, 4, 'Q'], [-7, 3, -4, 14, 20, 4, 'G'], [-5, 15, 4, 10, 5, 1, 'G'], [-3, 17, 5, 6, 1, 1, 'T'], [3, 0, 4, 2, 8, 1, 'R'],
        [-5, 10, 4, 3, 1, 1, 'E'], [2, 10, 4, 3, 1, 1, 'E'], [-1, 7, 4, 2, 1, 1, 'E']], feet(0, 0))); },
    calc: function () { var btn = []; for (var by = 0; by < 3; by++) for (var bx = 0; bx < 3; bx++) btn.push([-5 + bx * 4, 4 + by * 3, 3, 3, 2, 1, bx === 2 && by === 0 ? 'R' : 'H']);
      return T('P', [-5, 3], 2, 3, 17, 4, { P: '#5b8def', Q: '#2f4f9a', S: '#b9f0c4', M: '#aab4c4', R: '#f0605a', E: '#16301f' },
        cat([[-8, 2, -3, 16, 22, 6, 'P'], [-6, 15, 3, 12, 7, 1, 'S'], [-5, 17, 4, 2, 3, 1, 'E'], [3, 17, 4, 2, 3, 1, 'E'], [-1, 15, 4, 2, 1, 1, 'E']], btn,
          [[-4, 24, -1, 2, 4, 2, 'M'], [2, 24, -1, 2, 4, 2, 'M'], [-1, 27, -1, 2, 1, 2, 'M']], feet(0, -1))); },
    bubble: function () { return T('W', [-5, 3], 2, 3, 11, 3, { W: '#ffffff', P: '#ef6aa0', Y: '#f6c744', B: '#5ea3f0', Q: '#8a3a52', E: '#2a2030', T: '#ef8a9a', L: '#e8eefc' },
      cat([[-9, 6, -3, 18, 14, 6, 'W'], [3, 3, -3, 4, 3, 6, 'W'], [4, 1, -3, 2, 2, 6, 'W'], [-9, 19, -3, 18, 1, 6, 'L'],
        [-8, 21, -2, 5, 5, 4, 'P'], [-2, 21, -2, 5, 5, 4, 'Y'], [4, 21, -2, 5, 5, 4, 'B'], [-6, 23, 2, 1, 2, 1, 'H'], [0, 23, 2, 1, 2, 1, 'H'], [6, 23, 2, 1, 2, 1, 'H'],
        eyes(-5, 3, 11, 3), [[-2, 8, 3, 4, 2, 1, 'E'], [-1, 8, 4, 2, 1, 1, 'T']], [[-6, 2, -1, 4, 4, 4, 'Q'], [-1, 2, -1, 4, 4, 4, 'Q']]])); },
    flask: function () { return T('L', [-4, 2], 2, 3, 6, 7, { G: '#bfe9f5', L: '#6ad6b0', K: '#b7824a', Q: '#2d6a73', E: '#16303a', P: '#6ad6b0' },
      cat([[-3, 18, -3, 6, 8, 6, 'G'], [-4, 26, -3, 8, 2, 6, 'K'], [-5, 14, -4, 10, 4, 8, 'G'], [-7, 9, -5, 14, 5, 10, 'G'], [-9, 3, -6, 18, 6, 12, 'G'],
        [-8, 4, 6, 16, 6, 1, 'L'], [-6, 10, 5, 12, 4, 1, 'L'], [-6, 17, 4, 2, 2, 1, 'H'], [3, 21, 3, 2, 2, 1, 'H'], [-4, 23, 3, 1, 1, 1, 'H'],
        [-4, 6, 7, 2, 3, 1, 'E'], [2, 6, 7, 2, 3, 1, 'E'], [-1, 4, 7, 2, 1, 1, 'E']], feet(0, -1, 3))); },
    ball: function () { return T('P', [-5, 3], 2, 3, 9, 8, { P: '#f08a3c', Q: '#c9582a', L: '#3a2418', R: '#e5365a', E: '#2a1a14' },
      cat(rows([[3, 2, 4], [5, 2, 6], [7, 10, 8], [17, 2, 6], [19, 2, 4]], 'P'), [[-1, 7, 8, 2, 10, 1, 'L'], [-9, 13, -9, 18, 2, 18, 'R'],
        [-5, 9, 8, 2, 3, 1, 'E'], [3, 9, 8, 2, 3, 1, 'E'], [-5, 11, 9, 1, 1, 1, 'H'], [3, 11, 9, 1, 1, 1, 'H'], [-1, 8, 9, 2, 1, 1, 'E'],
        [-7, 0, -2, 6, 3, 7, 'H'], [1, 0, -2, 6, 3, 7, 'H'], [-7, 0, 4, 6, 1, 1, 'R'], [1, 0, 4, 6, 1, 1, 'R']])); },
    guitar: function () { return T('P', [-4, 2], 2, 3, 13, 4, { P: '#e09a4a', Q: '#8a5a2a', D: '#5a3a22', E: '#2a1a14', S: '#d8d8d8' },
      cat([[-8, 2, -4, 16, 10, 8, 'P'], [-6, 12, -4, 12, 6, 8, 'P'], [-1, 18, -1, 2, 8, 3, 'D'], [-2, 26, -1, 4, 3, 3, 'D'], [-3, 27, 2, 1, 1, 1, 'S'], [2, 27, 2, 1, 1, 1, 'S'],
        [-4, 3, 4, 8, 1, 1, 'D'], [-2, 5, 4, 4, 3, 1, 'E'], [-3, 5, 4, 1, 3, 1, 'Q'], [2, 5, 4, 1, 3, 1, 'Q'], [-1, 6, 5, 2, 1, 1, 'H']],
        eyes(-4, 2, 13, 4), feet(0, -1))); },
    palette: function () { return T('W', [-4, 1], 2, 3, 11, 3, { W: '#ecd2a2', Q: '#8a5a2a', R: '#e5365a', Y: '#f6d23a', B: '#4a8ef0', G: '#4cc16a', D: '#6a4a2a', E: '#2a1a14', P: '#e5365a' },
      cat([[-9, 4, -3, 18, 16, 6, 'W'], [-8, 15, 3, 3, 3, 1, 'R'], [-3, 15, 3, 3, 3, 1, 'Y'], [2, 15, 3, 3, 3, 1, 'B'], [6, 12, 3, 2, 3, 1, 'G'],
        [-7, 20, -3, 14, 3, 6, 'R'], [-1, 23, -1, 2, 2, 2, 'R'], [9, 8, 0, 2, 12, 2, 'D'], [9, 20, 0, 2, 3, 2, 'R'], [5, 5, 3, 3, 3, 1, 'Q'],
        [-4, 11, 3, 2, 3, 1, 'E'], [1, 11, 3, 2, 3, 1, 'E'], [-1, 8, 3, 3, 1, 1, 'E']], feet(0, -1))); },
    scroll: function () { return T('W', [-4, 2], 2, 3, 11, 3, { W: '#f1e4c1', D: '#8a5a2a', Q: '#6a4a2a', E: '#1b1a24', T: '#b89a6a', P: '#8a5a2a' },
      cat([[-7, 5, -3, 14, 17, 6, 'W'], [-9, 2, -4, 18, 3, 8, 'D'], [-9, 22, -4, 18, 3, 8, 'D'], [-11, 2, -1, 2, 3, 2, 'Q'], [9, 2, -1, 2, 3, 2, 'Q'],
        [-8, 25, -4, 16, 1, 8, 'E'], [-4, 26, -2, 8, 2, 4, 'E'], [-4, 18, 3, 8, 1, 1, 'T'], [-4, 16, 3, 5, 1, 1, 'T'],
        [-4, 11, 3, 2, 3, 1, 'E'], [2, 11, 3, 2, 3, 1, 'E'], [-1, 8, 3, 2, 1, 1, 'E']], feet(0, -1))); },
    laptop: function () { return T('P', [-5, 2], 3, 3, 16, 2, { P: '#3b4252', B: '#c9ced6', S: '#0e1a2b', G: '#7dff9a', Q: '#4b5563', Y: '#f6c744', K: '#9aa3b2', E: '#0e1a2b' },
      cat([[-9, 10, -1, 18, 14, 2, 'P'], [-8, 11, 1, 16, 12, 1, 'S'], [-10, 6, -5, 20, 4, 12, 'B'], [-8, 10, -3, 16, 1, 6, 'K'],
        [-5, 16, 2, 3, 3, 1, 'G'], [2, 16, 2, 3, 3, 1, 'G'], [-2, 13, 2, 4, 1, 1, 'G'], [6, 21, 2, 2, 2, 1, 'Y']], [[-6, 0, -1, 4, 6, 4, 'Q'], [2, 0, -1, 4, 6, 4, 'Q']])); },
    globe: function () { return T('B', [-5, 3], 2, 3, 14, 8, { B: '#4aa0e8', G: '#4cc16a', D: '#8a5a2a', E: '#102a3a', P: '#4aa0e8', Q: '#6a4a2a' },
      cat([[-6, 2, -5, 12, 2, 10, 'D'], [-2, 4, -2, 4, 4, 4, 'D']], rows([[8, 2, 4], [10, 2, 6], [12, 10, 8], [22, 2, 6], [24, 2, 4]], 'B'),
        [[-7, 18, 8, 5, 3, 1, 'G'], [2, 18, 8, 3, 2, 1, 'G'], [-6, 10, 8, 3, 3, 1, 'G'], [8, 12, -3, 1, 6, 6, 'G'], [-9, 14, -2, 1, 5, 5, 'G'],
         [-5, 14, 8, 2, 3, 1, 'E'], [3, 14, 8, 2, 3, 1, 'E'], [-5, 16, 9, 1, 1, 1, 'H'], [3, 16, 9, 1, 1, 1, 'H'], [-1, 11, 8, 2, 1, 1, 'E']])); },
    bookstack: function () { return T('B', [-5, 3], 2, 3, 13, 4, { P: '#e0607e', A: '#f0b040', B: '#4a8ef0', Q: '#2a3a6a', G: '#fff3d6', E: '#1a2030' },
      cat([[-8, 0, -4, 16, 5, 8, 'P'], [-9, 5, -4, 16, 5, 8, 'A'], [-8, 10, -4, 16, 11, 8, 'B'], [-6, 2, 4, 12, 1, 1, 'G'], [-7, 7, 4, 12, 1, 1, 'G'], [-5, 18, 4, 10, 2, 1, 'G'],
        eyes(-5, 3, 13, 4), [[-1, 11, 4, 2, 1, 1, 'E']]])); },
    mic: function () { return T('P', [-5, 3], 2, 3, 17, 7, { P: '#c9ced6', Q: '#6a7384', D: '#3a3f4e', R: '#e5365a', E: '#1a2030' },
      cat([[-2, 2, -2, 4, 10, 4, 'D']], rows([[12, 2, 4], [14, 2, 6], [16, 6, 7], [22, 2, 6], [24, 2, 4]], 'P'), [[-8, 13, -6, 16, 1, 12, 'R'], [-6, 0, -2, 4, 2, 4, 'Q'], [2, 0, -2, 4, 2, 4, 'Q']],
        eyes(-5, 3, 17, 7), [[-1, 14, 7, 2, 1, 1, 'E']])); },
    pencil: function () { return T('P', [-4, 2], 2, 3, 14, 4, { P: '#f6c744', Q: '#b8860b', R: '#f08aa0', M: '#c9ced6', W: '#f1d9a8', E: '#1a1a1a' },
      cat([[-5, 6, -4, 10, 16, 8, 'P'], [-5, 22, -4, 10, 3, 8, 'R'], [-5, 21, -4, 10, 1, 8, 'M'], [-4, 3, -3, 8, 3, 6, 'W'], [-2, 1, -1, 4, 2, 2, 'E'], [-6, 6, -1, 1, 15, 2, 'Q'],
        eyes(-4, 2, 14, 4), [[-1, 11, 4, 2, 1, 1, 'E']]])); },
    clapper: function () { return T('P', [-5, 3], 2, 3, 8, 3, { P: '#2a2f3e', Q: '#14161e', W: '#ffffff', E: '#ffffff', Y: '#f6c744' },
      cat([[-8, 2, -3, 16, 14, 6, 'P'], [-9, 16, -3, 18, 5, 6, 'W'], [-7, 16, 3, 3, 5, 1, 'P'], [-1, 16, 3, 3, 5, 1, 'P'], [5, 16, 3, 3, 5, 1, 'P'], [-8, 12, 3, 6, 1, 1, 'Y'],
        eyes(-5, 3, 8, 3), [[-1, 5, 3, 2, 1, 1, 'E']], feet(0, -1)])); },
    tv: function () { return T('P', [-5, 3], 2, 3, 14, 4, { P: '#e0507a', Q: '#8a2a4a', S: '#bfe8ff', M: '#aab4c4', E: '#1a3050', Y: '#f6c744' },
      cat([[-9, 6, -3, 18, 16, 6, 'P'], [-7, 8, 3, 14, 12, 1, 'S'], [-5, 22, -1, 2, 4, 2, 'M'], [3, 22, -1, 2, 4, 2, 'M'], [-7, 26, -1, 2, 2, 2, 'M'], [5, 26, -1, 2, 2, 2, 'M'], [6, 7, 3, 2, 1, 1, 'Y'],
        eyes(-5, 3, 14, 4), [[-1, 10, 4, 2, 1, 1, 'E']], [[-6, 0, -1, 4, 6, 4, 'Q'], [2, 0, -1, 4, 6, 4, 'Q']]])); },
    phone: function () { return T('P', [-4, 1], 2, 3, 15, 4, { P: '#6a7be0', Q: '#3a4590', S: '#d0f0ff', E: '#1a3050', Y: '#f6c744' },
      cat([[-6, 4, -3, 12, 20, 6, 'P'], [-5, 6, 3, 10, 16, 1, 'S'], [-1, 22, 3, 2, 1, 1, 'E'], [-2, 4, 3, 4, 1, 1, 'Y'],
        eyes(-4, 1, 15, 4), [[-1, 12, 4, 2, 1, 1, 'E']], feet(0, -1, 4)])); },
    integral: function () { return T('P', [-3, 1], 2, 3, 13, 3, { P: '#e0507a', Q: '#8a2a4a', E: '#2a1020' },
      cat([[-4, 4, -3, 8, 18, 6, 'P'], [-4, 22, -3, 12, 3, 6, 'P'], [5, 18, -3, 3, 4, 6, 'P'], [-10, 3, -3, 6, 3, 6, 'P'], [-10, 5, -3, 3, 3, 6, 'P'],
        eyes(-3, 1, 13, 3), [[-1, 10, 3, 2, 1, 1, 'E']], feet(0, -1, 4)])); },
    dice: function () { return T('P', [-3, 1], 2, 3, 9, 7, { W: '#ffffff', P: '#ffffff', Q: '#9aa3b2', E: '#2a2030', R: '#e5365a' },
      cat([[-7, 3, -7, 14, 14, 14, 'W'], [-5, 15, 7, 2, 2, 1, 'R'], [3, 15, 7, 2, 2, 1, 'R'], [-5, 4, 7, 2, 2, 1, 'R'], [3, 4, 7, 2, 2, 1, 'R'],
        eyes(-3, 1, 9, 7), [[-1, 7, 7, 2, 1, 1, 'E']], feet(0, -1, 3)])); },
    triangle: function () { var t = []; for (var i = 0; i < 9; i++) t.push([-9 + i, 2 + i * 2, -3, 18 - 2 * i, 2, 6, 'P']);
      return T('P', [-4, 1], 2, 3, 8, 3, { P: '#f0a030', Q: '#a86a10', E: '#3a2410', M: '#ffffff' },
        cat(t, [[-1, 14, 3, 2, 2, 1, 'E'], [-8, 2, 3, 1, 2, 1, 'E'], [6, 2, 3, 1, 2, 1, 'E']], eyes(-4, 1, 8, 3), [[-1, 6, 3, 2, 1, 1, 'E']], feet(0, -1))); },
    coin: function () { return T('Y', [-4, 2], 2, 3, 11, 4, { Y: '#f6c744', Q: '#b8860b', E: '#5a3a10', M: '#fff0a0' },
      cat(rows([[3, 2, 4], [5, 2, 6], [7, 12, 8], [19, 2, 6], [21, 2, 4]], 'Q', 3), rows([[5, 2, 4], [7, 12, 6], [19, 2, 4]], 'Y', 3).map(function (r) { r[2] = 3; r[5] = 1; return r; }),
        [[-4, 17, 4, 2, 2, 1, 'M']], eyes(-4, 2, 11, 4), [[-1, 8, 4, 2, 1, 1, 'E']], feet(0, -1, 3))); },
    robot: function () { return T('P', [-5, 3], 3, 3, 15, 6, { P: '#6a7be0', Q: '#3a4590', M: '#aab4c4', R: '#e5365a', S: '#0e1a2b', G: '#7dff9a', E: '#7dff9a' },
      cat([[-8, 10, -5, 16, 12, 10, 'P'], [-1, 22, -1, 2, 4, 2, 'M'], [-2, 26, -2, 4, 2, 4, 'R'], [-6, 12, 5, 12, 8, 1, 'S'], [-10, 13, -2, 2, 5, 4, 'M'], [8, 13, -2, 2, 5, 4, 'M'],
        [-5, 4, -3, 10, 6, 6, 'Q'], [-5, 15, 6, 3, 3, 1, 'E'], [2, 15, 6, 3, 3, 1, 'E'], [-3, 13, 6, 6, 1, 1, 'G'], [-6, 0, -2, 4, 4, 4, 'M'], [2, 0, -2, 4, 4, 4, 'M']])); },
    atom: function () { return T('P', [-5, 3], 2, 3, 14, 7, { P: '#9a70e0', Q: '#5a3a9a', R: '#f0a030', Y: '#fff0a0', E: '#2a1a40' },
      cat(rows([[8, 2, 4], [10, 2, 6], [12, 8, 7], [20, 2, 6], [22, 2, 4]], 'P'), [[-11, 8, -1, 2, 16, 2, 'R'], [9, 8, -1, 2, 16, 2, 'R'], [-11, 24, -1, 22, 2, 2, 'R'], [-12, 14, -1, 2, 2, 2, 'Y'], [10, 20, -1, 2, 2, 2, 'Y'],
        eyes(-5, 3, 14, 7), [[-1, 12, 7, 2, 1, 1, 'E']], feet(2, -1, 6)])); },
    cell: function () { return T('P', [-5, 3], 2, 3, 11, 8, { P: '#f0a0c0', Q: '#c0607a', N: '#9a60c0', O: '#f0c040', E: '#3a1a2a' },
      cat(rows([[4, 2, 4], [6, 2, 6], [8, 2, 7], [10, 10, 8], [20, 2, 7], [22, 2, 6], [24, 2, 4]], 'P'), [[2, 16, 8, 5, 4, 1, 'N'], [-7, 17, 8, 3, 2, 1, 'O'], [-7, 8, 8, 3, 2, 1, 'O'],
        eyes(-5, 3, 11, 8), [[-1, 9, 8, 2, 1, 1, 'E']], feet(0, -1, 4)])); },
    planet: function () { return T('P', [-5, 3], 2, 3, 16, 8, { P: '#4aa0e8', Q: '#2a6aa8', R: '#f6c744', Y: '#fff0a0', E: '#10304a' },
      cat(rows([[6, 2, 4], [8, 2, 6], [10, 12, 8], [22, 2, 6], [24, 2, 4]], 'P'), [[-12, 10, -9, 24, 2, 18, 'R'], [5, 20, 8, 3, 2, 1, 'Q'], [-7, 14, 8, 2, 2, 1, 'Q'], [10, 24, -1, 2, 2, 2, 'Y'],
        eyes(-5, 3, 16, 8), [[-1, 13, 8, 2, 1, 1, 'E']], feet(0, -1, 6)])); },
    magnet: function () { return T('P', [-5, 3], 2, 3, 20, 3, { P: '#e5365a', Q: '#8a1a3a', S: '#d8dde8', E: '#2a1020' },
      cat([[-8, 0, -3, 5, 18, 6, 'P'], [3, 0, -3, 5, 18, 6, 'P'], [-8, 18, -3, 16, 6, 6, 'P'], [-8, 0, -3, 5, 5, 6, 'S'], [3, 0, -3, 5, 5, 6, 'S'],
        eyes(-5, 3, 20, 3), [[-1, 18, 3, 2, 1, 1, 'E']]])); },
    rocket: function () { return T('H', [-4, 2], 2, 3, 14, 6, { H: '#f4f6fb', P: '#e5365a', Q: '#8a1a3a', B: '#7ac8f0', Y: '#f6c744', O: '#f08a3c', E: '#10304a' },
      cat([[-5, 6, -5, 10, 16, 10, 'H'], [-4, 22, -4, 8, 3, 8, 'P'], [-2, 25, -2, 4, 3, 4, 'P'], [-9, 4, -2, 4, 8, 4, 'P'], [5, 4, -2, 4, 8, 4, 'P'], [-4, 12, 5, 8, 6, 1, 'B'],
        eyes(-4, 2, 14, 6), [[-1, 12, 6, 2, 1, 1, 'E']], [[-3, 2, -3, 6, 4, 6, 'Y'], [-2, 0, -2, 4, 2, 4, 'O']]])); },
    tree: function () { return T('G', [-5, 3], 2, 3, 10, 8, { G: '#58b868', D: '#8a5a2a', R: '#e5365a', E: '#14301a', Q: '#8a5a2a' },
      cat([[-2, 0, -2, 4, 8, 4, 'D'], [-8, 8, -8, 16, 6, 16, 'G'], [-7, 14, -7, 14, 4, 14, 'G'], [-5, 18, -5, 10, 4, 10, 'G'], [-3, 22, -3, 6, 3, 6, 'G'], [-6, 15, 7, 2, 2, 1, 'R'], [4, 12, 8, 2, 2, 1, 'R'],
        eyes(-5, 3, 10, 8), [[-1, 8, 8, 2, 1, 1, 'E']]])); },
    trophy: function () { return T('Y', [-5, 3], 2, 3, 18, 4, { Y: '#f6c744', Q: '#b8860b', D: '#6a4a2a', E: '#4a2a10' },
      cat([[-7, 14, -4, 14, 10, 8, 'Y'], [-6, 12, -3, 12, 2, 6, 'Y'], [-2, 8, -2, 4, 4, 4, 'Y'], [-6, 4, -4, 12, 4, 8, 'D'], [-10, 17, -1, 3, 5, 2, 'Y'], [7, 17, -1, 3, 5, 2, 'Y'],
        eyes(-5, 3, 18, 4), [[-1, 16, 4, 2, 1, 1, 'E']], feet(0, -1, 4)])); },
    dumbbell: function () { return T('P', [-4, 2], 2, 3, 11, 3, { P: '#4a8ef0', Q: '#2a4a9a', M: '#aab4c4', E: '#1a2030' },
      cat([[-12, 3, -4, 6, 18, 8, 'P'], [6, 3, -4, 6, 18, 8, 'P'], [-6, 7, -3, 12, 10, 6, 'M'], eyes(-4, 2, 11, 3), [[-1, 8, 3, 2, 1, 1, 'E']], feet(0, -1, 3)])); },
    note: function () { return T('P', [-4, 1], 2, 3, 9, 4, { P: '#7a5ae0', Q: '#3a2a8a', E: '#1a1030' },
      cat([[-6, 3, -4, 12, 10, 8, 'P'], [3, 13, -1, 3, 13, 2, 'P'], [6, 22, -1, 4, 3, 2, 'P'], [8, 19, -1, 3, 4, 2, 'P'], eyes(-4, 1, 9, 4), [[-1, 6, 4, 2, 1, 1, 'E']], feet(0, -1, 3)])); },
    lantern: function () { return T('P', [-5, 3], 2, 3, 11, 8, { P: '#e5365a', Q: '#8a1a3a', Y: '#f6c744', D: '#4a2a1a', E: '#3a0a14' },
      cat([[-1, 20, -1, 2, 3, 2, 'D'], [-4, 18, -4, 8, 2, 8, 'Y'], [-6, 16, -6, 12, 2, 12, 'P'], [-8, 8, -8, 16, 8, 16, 'P'], [-6, 6, -6, 12, 2, 12, 'P'], [-4, 4, -4, 8, 2, 8, 'Y'], [-1, 0, -1, 2, 4, 2, 'Y'],
        [-8, 12, -8, 16, 1, 16, 'Q'], eyes(-5, 3, 11, 8), [[-1, 9, 8, 2, 1, 1, 'E']]])); },
    torii: function () { return T('P', [-4, 2], 2, 3, 8, 2, { P: '#e5365a', D: '#2a2a34', W: '#f4efe4', Q: '#8a1a3a', E: '#2a1a14' },
      cat([[-6, 0, -2, 3, 18, 4, 'P'], [3, 0, -2, 3, 18, 4, 'P'], [-5, 3, -1, 10, 12, 2, 'W'], [-11, 18, -3, 22, 3, 6, 'D'], [-7, 13, -2, 14, 2, 4, 'P'],
        eyes(-4, 2, 8, 2), [[-1, 6, 2, 2, 1, 1, 'E']]])); },
    briefcase: function () { return T('P', [-5, 3], 2, 3, 8, 4, { P: '#8a5a2a', Q: '#5a3a1a', D: '#3a2410', Y: '#f6c744', E: '#1a0a04' },
      cat([[-8, 2, -4, 16, 13, 8, 'P'], [-3, 15, -1, 6, 3, 2, 'D'], [-1, 10, 4, 2, 2, 1, 'Y'], eyes(-5, 3, 8, 4), [[-1, 5, 4, 2, 1, 1, 'E']], feet(0, -1, 2)])); },
    brain: function () { return T('P', [-5, 3], 2, 3, 12, 8, { P: '#f0a0c0', Q: '#c0607a', E: '#3a1a2a' },
      cat(rows([[6, 2, 4], [8, 2, 6], [10, 12, 8], [22, 2, 6], [24, 2, 4]], 'P'), [[-1, 18, 8, 2, 6, 1, 'Q'], [-6, 20, 8, 3, 1, 1, 'Q'], [4, 20, 8, 3, 1, 1, 'Q'],
        eyes(-5, 3, 12, 8), [[-1, 10, 8, 2, 1, 1, 'E']], feet(0, -1, 6)])); },
    firstaid: function () { return T('P', [-5, 3], 2, 3, 12, 4, { P: '#ffffff', Q: '#aab4c4', R: '#e5365a', M: '#aab4c4', E: '#1a2030' },
      cat([[-8, 2, -4, 16, 14, 8, 'P'], [-5, 6, 4, 10, 3, 1, 'R'], [-2, 3, 4, 4, 9, 1, 'R'], [-3, 16, -1, 6, 3, 2, 'M'], eyes(-5, 3, 12, 4), feet(0, -1, 2)])); },
    bulb: function () { return T('Y', [-5, 3], 2, 3, 17, 7, { Y: '#ffe680', Q: '#b89a30', M: '#aab4c4', E: '#4a3a10', P: '#ffe680' },
      cat([[-3, 8, -3, 6, 4, 6, 'M'], [-2, 6, -2, 4, 2, 4, 'Q'], rows([[12, 2, 4], [14, 2, 6], [16, 8, 7], [24, 2, 5]], 'Y')[0], rows([[12, 2, 4], [14, 2, 6], [16, 8, 7], [24, 2, 5]], 'Y')[1], rows([[12, 2, 4], [14, 2, 6], [16, 8, 7], [24, 2, 5]], 'Y')[2], rows([[12, 2, 4], [14, 2, 6], [16, 8, 7], [24, 2, 5]], 'Y')[3],
        eyes(-5, 3, 17, 7), [[-1, 14, 7, 2, 1, 1, 'E']], [[-6, 0, -1, 4, 6, 4, 'Q'], [2, 0, -1, 4, 6, 4, 'Q']]])); },
    scale: function () { return T('Y', [-4, 2], 2, 3, 7, 4, { Y: '#f6c744', Q: '#b8860b', M: '#c9ced6', E: '#4a2a10' },
      cat([[-7, 2, -4, 14, 10, 8, 'Y'], [-1, 12, -1, 2, 8, 2, 'Y'], [-10, 20, -1, 20, 2, 2, 'Y'], [-10, 12, -1, 1, 8, 1, 'M'], [9, 12, -1, 1, 8, 1, 'M'], [-12, 10, -2, 6, 2, 4, 'M'], [6, 10, -2, 6, 2, 4, 'M'],
        eyes(-4, 2, 7, 4), [[-1, 4, 4, 2, 1, 1, 'E']]])); },
    gear: function () { return T('M', [-5, 3], 2, 3, 14, 8, { M: '#c0c8d8', Q: '#6a7384', E: '#1a2030', P: '#c0c8d8' },
      cat(rows([[6, 2, 5], [8, 2, 7], [10, 10, 8], [20, 2, 7], [22, 2, 5]], 'M'), [[-2, 24, -2, 4, 3, 4, 'Q'], [-12, 13, -2, 4, 4, 4, 'Q'], [8, 13, -2, 4, 4, 4, 'Q'], [-2, 3, -2, 4, 3, 4, 'Q'],
        eyes(-5, 3, 14, 8), [[-1, 11, 8, 2, 1, 1, 'E']], feet(0, -1, 6)])); },
    hourglass: function () { return T('G', [-4, 2], 2, 3, 19, 4, { G: '#cfeaf5', D: '#8a5a2a', Y: '#f6c744', E: '#2a1a10', Q: '#6a4a2a' },
      cat([[-7, 16, -4, 14, 8, 8, 'G'], [-2, 12, -2, 4, 4, 4, 'G'], [-7, 4, -4, 14, 8, 8, 'G'], [-8, 24, -5, 16, 2, 10, 'D'], [-8, 2, -5, 16, 2, 10, 'D'], [-5, 6, 4, 10, 4, 1, 'Y'], [-5, 16, 4, 10, 2, 1, 'Y'],
        eyes(-4, 2, 19, 4), [[-1, 8, 4, 2, 1, 1, 'E']]])); },
    pagoda: function () { return T('H', [-4, 2], 2, 3, 11, 4, { H: '#f4efe4', P: '#6a8a5a', Q: '#4a6a3a', Y: '#f6c744', E: '#2a2a1a' },
      cat([[-6, 2, -5, 12, 6, 10, 'H'], [-9, 8, -8, 18, 2, 16, 'P'], [-5, 10, -4, 10, 5, 8, 'H'], [-8, 15, -7, 16, 2, 14, 'P'], [-3, 17, -3, 6, 4, 6, 'H'], [-6, 21, -6, 12, 2, 12, 'P'], [-1, 23, -1, 2, 4, 2, 'Y'],
        eyes(-4, 2, 11, 4), [[-1, 9, 4, 2, 1, 1, 'E']], feet(0, -1, 2)])); }
  };

  /* 과목 → 원형|메인색|소품 */
  var SPEC = {};
  function add(s) { s.split('\n').forEach(function (l) { l = l.trim(); if (!l) return; var i = l.indexOf(':'), a = l.slice(i + 1).split('|'); SPEC[l.slice(0, i)] = { a: a[0], c: a[1] || '', x: a[2] || '' }; }); }
  add([
    '공통국어1:book', '공통국어2:book|#5b9be0|glasses', '문학:book|#a070e0|bow', '화법과 언어:mic|#e0607e', '독서와 작문:pencil', '주제 탐구 독서:bookstack', '독서 토론과 글쓰기:bookstack|#8a6ad0|glasses', '문학과 영상:clapper', '매체 의사소통:tv',
    '공통수학1:calc', '공통수학2:calc|#3fb68b', '대수:calc|#9b6be0|glasses', '미적분Ⅰ:integral', '확률과 통계:dice', '기하:triangle', '경제 수학:coin', '인공지능 수학:robot', '미적분Ⅱ:integral|#3a8de0|glasses', '수학과제 탐구:calc|#e08a3c|glasses', '전문 수학:calc|#2f3a5a|glasses', '수학과 문화:triangle|#3fb68b|bow',
    '공통영어1:bubble', '공통영어2:bubble|#d8f0ff', '영어Ⅰ:bubble|#ffe3f0', '영어Ⅱ:bubble|#e0ffe0', '심화 영어:bubble|#fff3c0|glasses', '영어 발표와 토론:mic|#4a8ef0', '세계 문화와 영어:globe|#58b8c8', '영미 문학 읽기:book|#3a5aa0|crown', '미디어 영어:tv|#4a8ef0', '심화 영어 독해와 작문:pencil|#4a8ef0|glasses',
    '한국사1:scroll', '한국사2:scroll|#e0d0f0', '통합사회1:globe', '통합사회2:globe|#6a8ae0', '세계시민과 지리:globe|#58c8a8|cap', '세계사:hourglass', '정치:scale|#6a8ae0', '경제:coin|#c0c8d8', '윤리와 사상:scroll|#e8e0f0|glasses', '인문학과 윤리:book|#8a6ad0|halo', '사회문제 탐구:mic|#e08a3c|cap',
    '기후변화와 지속가능한 세계:tree', '사회와 문화:lantern|#e8883c', '현대사회와 윤리:scale|#d08040|glasses', '한국지리 탐구:globe|#6ac86a|cap', '동아시아 역사 기행:pagoda', '법과 사회:scale|#8a6ad0|crown', '여행지리:briefcase|#4a8ef0|cap', '역사로 탐구하는 현대 세계:hourglass|#ffe0a0|glasses', '윤리문제 탐구:scale|#8a8aa8', '금융과 경제생활:coin|#e0a0c0|bow',
    '통합과학1:flask', '통합과학2:flask|#ffb0d0', '과학탐구실험1:flask|#ffd060', '과학탐구실험2:flask|#b090ff|glasses', '물리학:atom', '화학:flask|#ff7a7a', '생명과학:cell', '지구과학:planet', '역학과 에너지:magnet', '물질과 에너지:flask|#ff9a4a', '세포와 물질대사:cell|#9ad060', '지구시스템과학:planet|#58c878|cap', '전자기와 양자:magnet|#4a6ae0', '화학 반응의 세계:flask|#c070ff', '생물의 유전:cell|#e08ac0|bow',
    '행성우주과학:planet|#9a70e0', '과학의 역사와 문화:flask|#d0b070|glasses', '기후변화와 환경생태:tree|#7cc060', '융합과학 탐구:rocket', '물리 과제연구:atom|#4aa0e8|glasses', '화학 세미나:flask|#60e0b0', '생명과학세미나:cell|#60c0e0|glasses', '천문학 세미나:planet|#e0b040|crown',
    '체육1:ball', '체육2:ball|#4a8ef0', '스포츠 문화:trophy', '스포츠 과학:dumbbell', '스포츠 생활1:ball|#f0d040', '스포츠 생활2:ball|#58c070',
    '음악:guitar', '미술:palette', '음악 연주와 창작:note', '미술 창작:palette|#d0e8f0', '음악과 미디어:note|#4a8ef0|cap', '미술과 매체:phone|#e0507a',
    '기술･가정:gear|#e0a040', '정보:laptop', '지식 재산 일반:bulb|#ffd040|cap', '소프트웨어와 생활:phone', '로봇과 공학세계:robot|#e08a3c', '인공지능 기초:robot|#e05a8a|glasses', '데이터 과학:laptop|#2a5a9a', '창의 공학 설계:gear|#4a8ef0|hard',
    '중국어:lantern', '일본어:torii', '중국어 회화:bubble|#ffd0d0|cap', '일본어 회화:bubble|#ffe8f0|bow', '중국 문화:pagoda|#e04040', '일본 문화:torii|#e0507a',
    '진로와 직업:briefcase', '생태와 환경:tree|#58b868|leaf', '인간과 심리:brain', '교육의 이해:book|#e0a040|grad', '보건:firstaid', '인간과 철학:bulb|#b0a0ff|glasses', '논리와 사고:bulb|#60d0e0|cap', '인간과 경제활동:coin|#c0c8d8|hard', '논술:pencil|#e0507a|cap'
  ].join('\n'));


  /* 리틀 레전드(펫) 6종 */
  function petBase(P, Q, eyeY) { return [[-5, 3, -4, 10, 8, 8, 'P'], [-7, 9, -6, 14, 12, 12, 'P'], [-6, 0, -3, 4, 3, 5, 'Q'], [2, 0, -3, 4, 3, 5, 'Q']].concat(eyes(-5, 3, eyeY || 14, 6, 3)); }
  ARCH.pet0 = function () { return T('P', [-5, 3], 2, 3, 14, 6, { P: '#fbae4a', Q: '#d9822b', N: '#ff9ac0', E: '#2b2347', K: '#ffffff' },
    cat(petBase(), [[-7, 21, -4, 4, 3, 4, 'P'], [3, 21, -4, 4, 3, 4, 'P'], [-6, 21, -3, 2, 2, 2, 'N'], [4, 21, -3, 2, 2, 2, 'N'], [-1, 17, 6, 2, 3, 1, 'Q'], [-4, 18, 6, 1, 3, 1, 'Q'], [3, 18, 6, 1, 3, 1, 'Q'],
      [-1, 12, 7, 2, 1, 1, 'N'], [-9, 12, 3, 2, 1, 1, 'K'], [-9, 10, 3, 2, 1, 1, 'K'], [7, 12, 3, 2, 1, 1, 'K'], [7, 10, 3, 2, 1, 1, 'K'], [6, 3, -6, 2, 9, 2, 'P'], [6, 11, -6, 3, 2, 2, 'Q']])); };
  ARCH.pet1 = function () { return T('P', [-5, 3], 2, 3, 14, 6, { P: '#e8c9a0', Q: '#9a6a3a', K: '#fff3df', E: '#2b2347', N: '#2b2347', T: '#ff7a9a' },
    cat(petBase(), [[-9, 8, -2, 2, 9, 5, 'Q'], [7, 8, -2, 2, 9, 5, 'Q'], [-3, 9, 6, 6, 5, 2, 'K'], [-1, 12, 8, 2, 2, 1, 'N'], [-1, 9, 8, 2, 1, 1, 'T'], [5, 4, -6, 2, 6, 2, 'Q'], [-3, 21, -3, 6, 1, 6, 'Q']])); };
  ARCH.pet2 = function () { return T('P', [-5, 3], 2, 3, 14, 6, { P: '#fde047', Q: '#fb923c', B: '#fb923c', E: '#2b2347', W: '#f5b800' },
    cat([[-6, 5, -5, 12, 7, 10, 'P'], [-7, 9, -6, 14, 12, 12, 'P'], [-9, 6, -2, 2, 6, 5, 'W'], [7, 6, -2, 2, 6, 5, 'W'], [-1, 21, -1, 2, 3, 2, 'P'], [-1, 24, -1, 1, 2, 2, 'P'], [-2, 12, 6, 4, 2, 3, 'B'], [-4, 0, -1, 2, 5, 3, 'Q'], [2, 0, -1, 2, 5, 3, 'Q'], [-5, 0, 1, 4, 1, 3, 'Q'], [1, 0, 1, 4, 1, 3, 'Q']], eyes(-5, 3, 14, 6, 3))); };
  ARCH.pet3 = function () { return T('P', [-5, 3], 2, 3, 10, 7, { P: '#6ee7b7', Q: '#34d399', K: '#d8fff0', E: '#1a3a2a', W: '#ffffff' },
    cat([[-8, 1, -7, 16, 4, 14, 'P'], [-9, 5, -8, 18, 8, 16, 'P'], [-8, 13, -7, 16, 3, 14, 'P'], [-6, 16, -5, 12, 2, 10, 'P'], [-1, 18, -1, 2, 3, 2, 'P'], [-3, 15, 8, 3, 1, 1, 'W'], [-7, 7, 8, 2, 2, 1, 'K'],
      [-5, 9, 8, 2, 4, 1, 'E'], [3, 9, 8, 2, 4, 1, 'E'], [-5, 12, 9, 1, 1, 1, 'W'], [3, 12, 9, 1, 1, 1, 'W'], [-1, 7, 8, 2, 1, 1, 'E'], [-8, 1, -7, 16, 1, 14, 'Q']])); };
  ARCH.pet4 = function () { return T('P', [-5, 3], 2, 3, 14, 6, { P: '#ffffff', Q: '#e8e8f0', N: '#ff9ac0', E: '#2b2347', K: '#ffc0d8' },
    cat(petBase(), [[-6, 22, -2, 3, 8, 3, 'P'], [3, 22, -2, 3, 8, 3, 'P'], [-5, 23, -1, 1, 6, 2, 'N'], [4, 23, -1, 1, 6, 2, 'N'], [-7, 11, 6, 2, 2, 1, 'K'], [5, 11, 6, 2, 2, 1, 'K'], [-1, 12, 7, 2, 1, 1, 'N'], [-3, 4, -7, 6, 5, 3, 'P']])); };
  ARCH.pet5 = function () { return T('P', [-5, 3], 2, 3, 14, 6, { P: '#c08457', Q: '#8a5a32', K: '#f0d8b0', E: '#2b2347', N: '#2b2347' },
    cat(petBase(), [[-8, 20, -3, 4, 4, 4, 'P'], [4, 20, -3, 4, 4, 4, 'P'], [-7, 21, -1, 2, 2, 2, 'K'], [5, 21, -1, 2, 2, 2, 'K'], [-3, 10, 6, 6, 4, 2, 'K'], [-1, 12, 8, 2, 2, 1, 'N'], [-3, 5, 4, 6, 5, 1, 'K']])); };
  for (var pi = 0; pi < 6; pi++) SPEC['@pet' + pi] = { a: 'pet' + pi, c: '', x: '' };

  function R(n) { return SPEC[n] ? n : (SPEC[n + '1'] ? n + '1' : null); }   // 게임은 '공통국어1'을 '공통국어'로 합쳐 씀
  function topOf(parts) { var t = 0; parts.forEach(function (p) { if (p[1] + p[4] > t) t = p[1] + p[4]; }); return t; }
  function acc(kind, t, top) {
    var ex = t.ex, ey = t.ey, ez = t.ez + 1, ew = t.ew, eh = t.eh;
    if (kind === 'glasses') {
      var o = [];
      ex.forEach(function (x) { o.push([x - 1, ey + eh, ez, ew + 2, 1, 1, 'F'], [x - 1, ey - 1, ez, ew + 2, 1, 1, 'F'], [x - 1, ey, ez, 1, eh, 1, 'F'], [x + ew, ey, ez, 1, eh, 1, 'F']); });
      o.push([ex[0] + ew + 1, ey + 1, ez, ex[1] - ex[0] - ew - 2, 1, 1, 'F']); return o;
    }
    if (top > 26) return acc('glasses', t, top);
    var y = top;
    switch (kind) {
      case 'cap': return [[-5, y, -3, 10, 3, 7, 'X'], [-5, y, 4, 10, 1, 3, 'X'], [-1, y + 3, -1, 2, 1, 2, 'X']];
      case 'crown': return [[-4, y, -2, 8, 2, 4, 'Y'], [-4, y + 2, -2, 2, 2, 4, 'Y'], [-1, y + 2, -2, 2, 2, 4, 'Y'], [2, y + 2, -2, 2, 2, 4, 'Y']];
      case 'halo': return [[-4, y + 2, -1, 8, 1, 2, 'Y']];
      case 'grad': return [[-7, y, -6, 14, 2, 12, 'F'], [-2, y + 2, -2, 4, 1, 4, 'F'], [6, y - 3, 0, 1, 3, 1, 'Y']];
      case 'hard': return [[-5, y, -4, 10, 3, 8, 'Y'], [-6, y, -5, 12, 1, 10, 'Y']];
      case 'bow': return [[1, y, -1, 3, 3, 2, 'R'], [4, y, -1, 2, 2, 2, 'Y'], [6, y, -1, 3, 3, 2, 'R']];
      case 'leaf': return [[-1, y, -1, 2, 2, 2, 'D'], [0, y + 2, -1, 3, 2, 2, 'G']];
    }
    return [];
  }

  var MC = {}, BASE = { H: '#ffffff', F: '#222a3a', X: '#e5365a', Y: '#f6c744', R: '#e5365a' };
  function get(name, foe) {
    name = R(name); var key = name + (foe ? '|f' : ''); if (MC[key]) return MC[key];
    var sp = SPEC[name], t = ARCH[sp.a](), p = {}, k;
    for (k in BASE) p[k] = BASE[k];
    for (k in t.pal) p[k] = t.pal[k];
    if (sp.c) { p[t.mk] = sp.c; if (t.mk === 'P') p.Q = mul(sp.c, 0.6); else if (t.mk === 'W') p.Q = mul(sp.c, 0.55); }
    var parts = t.parts, top = topOf(parts);
    if (sp.x) { if (sp.x === 'cap') p.X = sp.c || '#e5365a'; parts = parts.concat(acc(sp.x, t, top)); }
    if (sp.x === 'cap' && !sp.c) p.X = '#e5365a';
    if (foe) for (k in p) if (k !== 'E' && k !== 'H' && k !== 'F') p[k] = mix(p[k], '#e5365a', 0.38);
    return (MC[key] = { pal: p, parts: parts, top: top, t: t });
  }
  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mul(h, f) { var c = rgb(h); return hex([c[0] * f, c[1] * f, c[2] * f]); }
  function mix(a, b, f) { var x = rgb(a), y = rgb(b); return hex([x[0] + (y[0] - x[0]) * f, x[1] + (y[1] - x[1]) * f, x[2] + (y[2] - x[2]) * f]); }

  var sc = {};
  function sprite(name, team, flash) {
    var key = name + '|' + team + '|' + flash; if (sc[key]) return sc[key]; name = R(name);
    var N = 32, m = get(name, team === 1), p = m.pal, parts = m.parts.slice();
    parts.sort(function (a, b) { return (a[2] + a[5]) - (b[2] + b[5]) || b[5] - a[5]; });
    var A = []; for (var i = 0; i < N; i++) A.push(new Array(N).fill(null));
    parts.forEach(function (q) {
      var col = p[q[6]] || '#ff00ff', top = 30 - (q[1] + q[4] - 1);
      for (var j = 0; j < q[4]; j++) for (var k = 0; k < q[3]; k++) {
        var X = q[0] + k + 16, Y = top + j; if (X < 0 || X >= N || Y < 0 || Y >= N) continue;
        A[Y][X] = (j === 0 && q[4] > 2 && q[3] > 2) ? mul(col, 1.15) : (j === q[4] - 1 && q[4] > 3 ? mul(col, 0.88) : col);
      }
    });
    var cv = document.createElement('canvas'); cv.width = N; cv.height = N; var c = cv.getContext('2d');
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      if (A[y][x]) { c.fillStyle = flash ? '#ffffff' : A[y][x]; c.fillRect(x, y, 1, 1); }
      else if ((y > 0 && A[y - 1][x]) || (y < N - 1 && A[y + 1][x]) || (x > 0 && A[y][x - 1]) || (x < N - 1 && A[y][x + 1])) { c.fillStyle = flash ? '#ffffff' : '#1b1f2e'; c.fillRect(x, y, 1, 1); }
    }
    return (sc[key] = cv);
  }

  var FACES = [[[1, 0, 0], .85, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], .85, [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
    [[0, 1, 0], 1.12, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], .6, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
    [[0, 0, 1], 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], .8, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]]];
  var GCACHE = {};
  /* star: 2 = 은관, 3 = 금관 + 반짝이 */
  function geoFor(name, foe, star) {   // 지오메트리만 만들어 GCACHE 에 넣음 (mesh·prewarm 공용)
    name = R(name); var gk = name + '|' + (foe ? 1 : 0) + '|' + (star >= 3 ? 3 : star >= 2 ? 2 : 1), geo = GCACHE[gk];
    if (!geo) {
      var m = get(name, foe), p = m.pal, U = 0.036, pos = [], nor = [], col = [], parts = m.parts;
      if (star >= 2) { var tp = m.top, hasHat = !!SPEC[name].x && SPEC[name].x !== 'glasses'; var cy = hasHat ? tp + 4 : tp; p = Object.assign({}, p, { S2: star >= 3 ? '#ffd23a' : '#dfe6f2', S3: '#fffbe0' });
        parts = parts.concat([[-3, cy, -1, 6, 1, 2, 'S2'], [-3, cy + 1, -1, 1, 1, 2, 'S2'], [-1, cy + 1, -1, 2, 2, 2, 'S2'], [2, cy + 1, -1, 1, 1, 2, 'S2']]);
        if (star >= 3) parts = parts.concat([[-13, 12, -1, 2, 2, 2, 'S3'], [11, 16, -1, 2, 2, 2, 'S3'], [-11, 24, 1, 2, 2, 2, 'S3']]); }
      parts.forEach(function (q) {
        var c = rgb(p[q[6]] || '#ff00ff');
        FACES.forEach(function (f) {
          var v = f[2].map(function (o) { return [(q[0] + o[0] * q[3]) * U, (q[1] + o[1] * q[4]) * U, (q[2] + o[2] * q[5]) * U]; });
          [0, 1, 2, 0, 2, 3].forEach(function (i) { pos.push(v[i][0], v[i][1], v[i][2]); nor.push(f[0][0], f[0][1], f[0][2]); col.push(c[0] / 255 * f[1], c[1] / 255 * f[1], c[2] / 255 * f[1]); });
        });
      });
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.userData.shared = 1;   // 여러 유닛이 공유 → renderer3d 의 disposeObj 가 해제하지 않음
      GCACHE[gk] = geo;
    }
    return geo;
  }
  var _sharedVertMat = null;
  function mesh(name, foe, star) {
    var geo = geoFor(name, foe, star);
    if (!_sharedVertMat) { _sharedVertMat = new THREE.MeshLambertMaterial({ vertexColors: true }); _sharedVertMat.userData = { shared: 1 }; }
    var m2 = new THREE.Mesh(geo, _sharedVertMat);
    m2.castShadow = true; m2.position.y = 0.04;
    var grp = new THREE.Group(); grp.add(m2); grp.userData.mats = [_sharedVertMat]; return grp;
  }
  /* 유휴 시간에 모델·스프라이트를 미리 만들어 캐시(MC/GCACHE/sc)를 채운다 → 상점에 새 챔피언이 처음 뜰 때·전투 시작 때 생성 비용이 프레임에 얹히지 않음.
     한 번에 약 3ms 이내만 쓰고 쉬며, 탭이 가려져 있으면 건너뛴다. 3D 지오메트리는 1성(일반/적군)만 — 2·3성은 실제로 쓸 때 만든다. */
  var warmed = false;
  function prewarm(done) {
    if (warmed) return; warmed = true;
    var names = Object.keys(SPEC), i = 0, ric = window.requestIdleCallback;
    function step(dl) {
      if (document.hidden) { next(); return; }
      var t0 = performance.now(), budget = dl && dl.timeRemaining ? Math.min(6, Math.max(2, dl.timeRemaining())) : 3;
      while (i < names.length && performance.now() - t0 < budget) {
        var n = names[i++];
        try { sprite(n, 0, false); sprite(n, 1, false); geoFor(n, false, 1); geoFor(n, true, 1); } catch (e) {}
      }
      if (i < names.length) next(); else if (done) done(i);
    }
    function next() { if (ric) ric(step, { timeout: 1500 }); else setTimeout(step, 40); }
    next();
  }
  window.ChampModels = { has: function (n) { return !!R(n); }, names: Object.keys(SPEC), sprite: sprite, mesh: mesh, prewarm: prewarm, cacheSize: function () { return Object.keys(GCACHE).length; } };
})();
