/* 챔피언 복셀 모델: 하나의 스펙 → 3D 메쉬 + 2D 도트 스프라이트 자동 생성
   part = [x,y,z,w,h,d,key] (정수 격자, x 중앙 0, y 위쪽, z 앞쪽 +) */
(function () {
  var S2 = function (x, y, w) { return [[x, y, 0, 2, 3, 1, 'E'], [x + w, y, 0, 2, 3, 1, 'E']]; };
  function eyes(xl, xr, y, z, h) { h = h || 3; return [[xl, y, z, 2, h, 1, 'E'], [xr, y, z, 2, h, 1, 'E'], [xl, y + h - 1, z + 1, 1, 1, 1, 'W'], [xr, y + h - 1, z + 1, 1, 1, 1, 'W']]; }
  function feet(y, z, h) { h = h || 2; return [[-6, y, z, 4, h, 4, 'Q'], [2, y, z, 4, h, 4, 'Q']]; }
  function rows(list, z0, key, zf) { return list.map(function (r) { return [-r[2], r[0], -r[2], r[2] * 2, r[1], r[2] * 2, key]; }); }
  function cat() { var o = []; for (var i = 0; i < arguments.length; i++) o = o.concat(arguments[i]); return o; }

  var M = {};
  M['공통국어'] = { pal: { P: '#e0607e', Q: '#8a3a52', G: '#fff3d6', R: '#f6c744', E: '#2a2030', W: '#ffffff', T: '#b56b7d' },
    parts: cat([[-8, 2, 0, 16, 22, 4, 'P'], [-8, 2, -4, 2, 22, 4, 'Q'], [-7, 3, -4, 14, 20, 4, 'G'], [-5, 15, 4, 10, 5, 1, 'G'], [-3, 17, 5, 6, 1, 1, 'T'], [3, 0, 4, 2, 8, 1, 'R'],
      [-5, 10, 4, 3, 1, 1, 'E'], [2, 10, 4, 3, 1, 1, 'E'], [-1, 7, 4, 2, 1, 1, 'E']], feet(0, 0)) };
  var btn = []; for (var by = 0; by < 3; by++) for (var bx = 0; bx < 3; bx++) btn.push([-5 + bx * 4, 4 + by * 3, 3, 3, 2, 1, bx === 2 && by === 0 ? 'R' : 'W']);
  M['공통수학'] = { pal: { P: '#5b8def', Q: '#2f4f9a', S: '#b9f0c4', M: '#aab4c4', R: '#f0605a', E: '#16301f', W: '#e8eefc' },
    parts: cat([[-8, 2, -3, 16, 22, 6, 'P'], [-6, 15, 3, 12, 7, 1, 'S'], [-5, 17, 4, 2, 3, 1, 'E'], [3, 17, 4, 2, 3, 1, 'E'], [-1, 15, 4, 2, 1, 1, 'E']], btn,
      [[-4, 24, -1, 2, 4, 2, 'M'], [2, 24, -1, 2, 4, 2, 'M'], [-1, 27, -1, 2, 1, 2, 'M']], feet(0, -1)) };
  M['공통영어'] = { pal: { W: '#ffffff', P: '#ef6aa0', Y: '#f6c744', B: '#5ea3f0', Q: '#8a3a52', E: '#2a2030', T: '#ef8a9a', L: '#e8eefc' },
    parts: cat([[-9, 6, -3, 18, 14, 6, 'W'], [3, 3, -3, 4, 3, 6, 'W'], [4, 1, -3, 2, 2, 6, 'W'], [-9, 19, -3, 18, 1, 6, 'L'],
      [-8, 21, -2, 5, 5, 4, 'P'], [-2, 21, -2, 5, 5, 4, 'Y'], [4, 21, -2, 5, 5, 4, 'B'], [-6, 23, 2, 1, 2, 1, 'W'], [0, 23, 2, 1, 2, 1, 'W'], [6, 23, 2, 1, 2, 1, 'W']],
      eyes(-5, 3, 11, 3), [[-2, 8, 3, 4, 2, 1, 'E'], [-1, 8, 4, 2, 1, 1, 'T']], [[-6, 2, -1, 4, 4, 4, 'Q'], [-1, 2, -1, 4, 4, 4, 'Q']]) };
  M['통합과학'] = { pal: { G: '#bfe9f5', L: '#6ad6b0', K: '#b7824a', W: '#ffffff', Q: '#2d6a73', E: '#16303a', P: '#6ad6b0' },
    parts: cat([[-3, 18, -3, 6, 8, 6, 'G'], [-4, 26, -3, 8, 2, 6, 'K'], [-5, 14, -4, 10, 4, 8, 'G'], [-7, 9, -5, 14, 5, 10, 'G'], [-9, 3, -6, 18, 6, 12, 'G'],
      [-8, 4, 6, 16, 6, 1, 'L'], [-6, 10, 5, 12, 4, 1, 'L'], [-6, 17, 4, 2, 2, 1, 'W'], [3, 21, 3, 2, 2, 1, 'W'], [-4, 23, 3, 1, 1, 1, 'W'],
      [-4, 6, 7, 2, 3, 1, 'E'], [2, 6, 7, 2, 3, 1, 'E'], [-1, 4, 7, 2, 1, 1, 'E']], feet(0, -1, 3)) };
  M['체육'] = { pal: { P: '#f08a3c', Q: '#c9582a', L: '#3a2418', R: '#e5365a', E: '#2a1a14', W: '#ffffff' },
    parts: cat(rows([[3, 2, 4], [5, 2, 6], [7, 10, 8], [17, 2, 6], [19, 2, 4]], 0, 'P'), [[-1, 7, 8, 2, 10, 1, 'L'], [-9, 13, -9, 18, 2, 18, 'R'],
      [-5, 9, 8, 2, 3, 1, 'E'], [3, 9, 8, 2, 3, 1, 'E'], [-5, 11, 9, 1, 1, 1, 'W'], [3, 11, 9, 1, 1, 1, 'W'], [-1, 8, 9, 2, 1, 1, 'E'],
      [-7, 0, -2, 6, 3, 7, 'W'], [1, 0, -2, 6, 3, 7, 'W'], [-7, 0, 4, 6, 1, 1, 'R'], [1, 0, 4, 6, 1, 1, 'R']]) };
  M['음악'] = { pal: { P: '#e09a4a', Q: '#8a5a2a', D: '#5a3a22', E: '#2a1a14', W: '#ffffff', S: '#d8d8d8' },
    parts: cat([[-8, 2, -4, 16, 10, 8, 'P'], [-6, 12, -4, 12, 6, 8, 'P'], [-1, 18, -1, 2, 8, 3, 'D'], [-2, 26, -1, 4, 3, 3, 'D'], [-3, 27, 2, 1, 1, 1, 'S'], [2, 27, 2, 1, 1, 1, 'S'],
      [-4, 3, 4, 8, 1, 1, 'D'], [-2, 5, 4, 4, 3, 1, 'E'], [-3, 5, 4, 1, 3, 1, 'Q'], [2, 5, 4, 1, 3, 1, 'Q'], [-1, 6, 5, 2, 1, 1, 'W']],
      eyes(-4, 2, 13, 4), feet(0, -1)) };
  M['미술'] = { pal: { W: '#ecd2a2', Q: '#8a5a2a', R: '#e5365a', Y: '#f6d23a', B: '#4a8ef0', G: '#4cc16a', D: '#6a4a2a', E: '#2a1a14', P: '#e5365a' },
    parts: cat([[-9, 4, -3, 18, 16, 6, 'W'], [-8, 15, 3, 3, 3, 1, 'R'], [-3, 15, 3, 3, 3, 1, 'Y'], [2, 15, 3, 3, 3, 1, 'B'], [6, 12, 3, 2, 3, 1, 'G'],
      [-7, 20, -3, 14, 3, 6, 'R'], [-1, 23, -1, 2, 2, 2, 'R'], [9, 8, 0, 2, 12, 2, 'D'], [9, 20, 0, 2, 3, 2, 'R'], [5, 5, 3, 3, 3, 1, 'Q'],
      [-4, 11, 3, 2, 3, 1, 'E'], [1, 11, 3, 2, 3, 1, 'E'], [-1, 8, 3, 3, 1, 1, 'E']], feet(0, -1)) };
  M['한국사'] = { pal: { W: '#f1e4c1', D: '#8a5a2a', Q: '#6a4a2a', E: '#1b1a24', T: '#b89a6a', P: '#8a5a2a' },
    parts: cat([[-7, 5, -3, 14, 17, 6, 'W'], [-9, 2, -4, 18, 3, 8, 'D'], [-9, 22, -4, 18, 3, 8, 'D'], [-11, 2, -1, 2, 3, 2, 'Q'], [9, 2, -1, 2, 3, 2, 'Q'],
      [-8, 25, -4, 16, 1, 8, 'E'], [-4, 26, -2, 8, 2, 4, 'E'], [-4, 18, 3, 8, 1, 1, 'T'], [-4, 16, 3, 5, 1, 1, 'T'],
      [-4, 11, 3, 2, 3, 1, 'E'], [2, 11, 3, 2, 3, 1, 'E'], [-1, 8, 3, 2, 1, 1, 'E']], feet(0, -1)) };
  M['정보'] = { pal: { P: '#3b4252', B: '#c9ced6', S: '#0e1a2b', G: '#7dff9a', Q: '#4b5563', Y: '#f6c744', K: '#9aa3b2', E: '#0e1a2b' },
    parts: cat([[-9, 10, -1, 18, 14, 2, 'P'], [-8, 11, 1, 16, 12, 1, 'S'], [-10, 6, -5, 20, 4, 12, 'B'], [-8, 10, -3, 16, 1, 6, 'K'],
      [-5, 16, 2, 3, 3, 1, 'G'], [2, 16, 2, 3, 3, 1, 'G'], [-2, 13, 2, 4, 1, 1, 'G'], [6, 21, 2, 2, 2, 1, 'Y']], [[-6, 0, -1, 4, 6, 4, 'Q'], [2, 0, -1, 4, 6, 4, 'Q']]) };
  M['통합사회'] = { pal: { B: '#4aa0e8', G: '#4cc16a', D: '#8a5a2a', E: '#102a3a', W: '#ffffff', P: '#4aa0e8', Q: '#6a4a2a' },
    parts: cat([[-6, 2, -5, 12, 2, 10, 'D'], [-2, 4, -2, 4, 4, 4, 'D']], rows([[8, 2, 4], [10, 2, 6], [12, 10, 8], [22, 2, 6], [24, 2, 4]], 0, 'B'),
      [[-7, 18, 8, 5, 3, 1, 'G'], [2, 18, 8, 3, 2, 1, 'G'], [-6, 10, 8, 3, 3, 1, 'G'], [8, 12, -3, 1, 6, 6, 'G'], [-9, 14, -2, 1, 5, 5, 'G'],
       [-5, 14, 8, 2, 3, 1, 'E'], [3, 14, 8, 2, 3, 1, 'E'], [-5, 16, 9, 1, 1, 1, 'W'], [3, 16, 9, 1, 1, 1, 'W'], [-1, 11, 8, 2, 1, 1, 'E']]) };

  function pal(name, foe) {
    var p = {}, src = M[name].pal; for (var k in src) p[k] = src[k];
    if (foe) { p.P = '#e5365a'; p.Q = '#9a1f42'; }
    return p;
  }
  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mul(h, f) { var c = rgb(h); return hex([c[0] * f, c[1] * f, c[2] * f]); }

  var sc = {};
  function sprite(name, team, flash) {
    var key = name + '|' + team + '|' + flash; if (sc[key]) return sc[key];
    var N = 32, p = pal(name, team === 1), parts = M[name].parts.slice();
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
  function mesh(name, foe) {
    var p = pal(name, foe), U = 0.036, pos = [], nor = [], col = [];
    M[name].parts.forEach(function (q) {
      var c = rgb(p[q[6]] || '#ff00ff');
      FACES.forEach(function (f) {
        var v = f[2].map(function (o) { return [(q[0] + o[0] * q[3]) * U, (q[1] + o[1] * q[4]) * U, (q[2] + o[2] * q[5]) * U]; });
        [0, 1, 2, 0, 2, 3].forEach(function (i) { pos.push(v[i][0], v[i][1], v[i][2]); nor.push(f[0][0], f[0][1], f[0][2]); col.push(c[0] / 255 * f[1], c[1] / 255 * f[1], c[2] / 255 * f[1]); });
      });
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.castShadow = true; m.position.y = 0.04;
    var grp = new THREE.Group(); grp.add(m); return grp;
  }
  window.ChampModels = { has: function (n) { return !!M[n]; }, names: Object.keys(M), sprite: sprite, mesh: mesh };
})();
