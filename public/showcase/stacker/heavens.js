// One upward-scrolling illustration. Altitudes are measured from the roofline.
(() => {
  'use strict';
  const { sin, cos, min, max, PI } = Math;
  const tau = PI * 2;
  const ink = '#543449', cream = '#fff6ce';
  const brushes = new WeakMap();
  const sprites = new Map();
  const colors = [
    [-500,'#d0f9e8'], [0,'#76e6e3'], [500,'#25c7da'], [850,'#359bde'],
    [1170,'#436cc3'], [1470,'#414198'], [1770,'#292961'], [2150,'#201d4c'],
    [2650,'#2a2159'], [3100,'#48265e'], [3660,'#282054'], [4040,'#342465'],
    [4610,'#1e2458'], [5100,'#163769'], [5600,'#252053'],
  ];
  const beyond = ['#432459','#32246b','#1b3567','#422566','#30225c','#252053'];
  for (let step = 1; step <= 8; step++) colors.push([5600 + step * 850, beyond[(step - 1) % 6]]);
  const loop = ['Galaxy','Rocket','Jupiter','Galaxy','Rocket','Mint'];
  const milestones = [[2200,'Moon'], [3100,'Mars'], [4100,'Saturn'], [5100,'Neptune']];
  const ease = x => (x = min(1, max(0, x)), x * x * (3 - 2 * x));
  function random(seed) {
    return () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  }
  function panel(key, width, height, draw) {
    if (!sprites.has(key)) {
      const bitmap = document.createElement('canvas');
      bitmap.width = width;
      bitmap.height = height;
      const g = bitmap.getContext('2d');
      draw(illustrator(g), g);
      sprites.set(key, bitmap);
    }
    return sprites.get(key);
  }

  function illustrator(c) {
    let starPattern;
    function finish(fill, line, weight) {
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (line) {
        c.strokeStyle = line;
        c.lineWidth = weight;
        c.stroke();
      }
    }
    function path(d, fill, line, weight = 2) {
      const p = new Path2D(d);
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (line) {
        c.strokeStyle = line;
        c.lineWidth = weight;
        c.stroke(p);
      }
    }
    function oval(x, y, rx, ry, color, line, weight = 2, angle = 0) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, angle, 0, tau);
      finish(color, line, weight);
    }
    function place(x, y, s = 1, angle = 0) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(s, s);
      c.lineCap = c.lineJoin = 'round';
    }
    function glow(x, y, r, color) {
      const grad = c.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color.slice(0, 7) + '00');
      c.fillStyle = grad;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function sparkle(x, y, size, color) {
      c.beginPath();
      c.moveTo(x, y - size);
      c.quadraticCurveTo(x + size * .09, y - size * .1, x + size * .78, y);
      c.quadraticCurveTo(x + size * .09, y + size * .1, x, y + size);
      c.quadraticCurveTo(x - size * .09, y + size * .1, x - size * .78, y);
      c.quadraticCurveTo(x - size * .09, y - size * .1, x, y - size);
      finish(color);
    }
    function starfield(w, h) {
      const rnd = random(8255);
      for (let i = 0; i < 40; i++) {
        const x = 202 + rnd() * (w - 404), y = h * .5 + 244 * sin(x / w * 6.6) + rnd() * 80;
        glow(x, y, 64 + rnd() * 136, i % 3 ? '#9283ff0d' : '#ed86d115');
      }
      for (let i = 0; i < w * 1.04; i++) {
        const x = rnd() * w, y = rnd() * h;
        const r = .43 + rnd() ** 5 * 1.83;
        const a = .24 + rnd() * .62;
        const hue = [cream, '#d4eeff', '#ffcfcb'][i % 3];
        c.globalAlpha = a;
        if (r > 2 && y > 17 && y < h - 17 && x > 17 && x < w - 17) {
          glow(x, y, r * 7, hue + '40');
          sparkle(x, y, r * 2.6, hue);
        } else oval(x, y, r, r * .96, hue);
      }
      c.globalAlpha = 1;
    }
    function cloud() {
      const line = '#587a90';
      path('M-140 11Q-138 -12 -107 -12C-105 -30 -83 -43 -64 -29C-60 -65 -16 -74 6 -53C26 -96 94 -72 86 -24C101 -31 119 -20 118 -4Q142 -5 146 12Q145 23 118 24Q80 35 43 29Q18 40 -15 31Q-56 40 -74 28Q-136 32 -140 11Z', '#fff9da', line, 2.6);
      path('M-137 14Q-118 18 -98 8Q-72 26 -39 3Q-9 26 22 4Q66 16 83 -10Q104 1 115 -9Q116 -7 116 -2Q140 -3 144 11Q143 20 117 22Q77 33 43 27Q19 38 -14 29Q-53 37 -74 26Q-131 31 -137 14', '#c2e5e8');
      path('M-114 -6Q-102 -13 -96 -3M-64 -29Q-65 -19 -60 -16M6 -53Q12 -47 12 -38M86 -24Q76 -21 73 -11M-71 20Q-53 18 -47 9M26 22Q52 27 61 15', null, '#8bacb4', 1.8);
      path('M-48 -40Q-35 -57 -17 -52M23 -55Q39 -72 64 -57M70 -51L72 -48', null, '#fffef5', 6);
      path('M-144 33Q-106 35 -88 33M84 37L127 35M138 35L148 34', null, '#fffbd7', 3);
      oval(-136, -5, 5.2, 3.4, '#fff9da');
      oval(155, 15, 7, 4, '#f8f8da');
    }
    function balloon() {
      path('M-20 20L-10 51L10 51L20 20M0 24V51', null, ink, 2.2);
      path('M-12 48H12L9 63H-9Z', '#ba7548', ink, 2.7);
      path('M-12 52H12', null, '#fed575', 3);
      const body = 'M-15 35C-20 20 -51 3 -51 -30C-51 -91 51 -91 51 -30C51 3 20 20 15 35Z';
      path(body, '#ed6549', ink, 3);
      path('M-13 34C-14 16 -34 2 -34 -30C-34 -54 -18 -73 -6 -74Q-29 -42 -5 34ZM13 34C14 16 34 2 34 -30C34 -54 18 -73 6 -74Q29 -42 5 34Z', cream);
      path('M-49 -18Q-30 -10 -14 -21Q0 -12 14 -21Q31 -10 49 -18', null, '#ffc148', 5);
      path('M-14 34H14', null, ink, 4);
      path('M-39 -39Q-36 -54 -25 -59', null, '#ffedb2', 4.5);
    }
    function satellite(w, y, t) {
      place(w * .21 + 8 * sin(.42 * t), y - 1030, min(w / 600, 1.38), -.33 + .065 * cos(t));
      path('M-45 0H45M0 -15V-33', null, ink, 5);
      for (const side of [1, -1]) {
        c.save();
        c.scale(side, 1);
        path('M33 -20H98V20H33Z', '#4170b8', ink, 3);
        path('M34 -17H95M34 1H96M50 -18V19M66 -18V19M82 -18V19', null, '#89bce9', 2);
        path('M33 -17H63L41 18H33Z', '#e1fcff48');
        c.restore();
      }
      path('M-21 -21L17 -22L23 -13V12L14 23H-17L-23 12V-13Z', '#ffd271', ink, 3.5);
      path('M-18 11H17L12 20H-14Z', '#ed8b4c');
      oval(0,-4,10,10,cream,ink,2);
      oval(0,-4,6,6,'#41b2cd',ink,1.6);
      place(0, -38, 1, .6);
      path('M-22 0Q0 30 22 0Z', cream, ink, 3);
      path('M0 0V-13', null, ink, 2.8);
      oval(0,-12,3,3,'#ff855b',ink,1.6);
      path('M-10 -25Q0 -33 10 -25M-18 -32Q0 -45 18 -32', null, '#fdf6c7ba', 2.5);
      c.restore();
      c.restore();
    }
    function constellation(w, y, right) {
      const points = right ? [[-79,-35],[-35,-25],[-15,0],[18,3],[39,35],[81,23],[82,-13],[18,3]]
        : [[-55,-16],[-67,-37],[-87,-30],[-83,-4],[-94,9],[-79,31],[-53,17],
          [51,16],[62,33],[86,29],[81,6],[94,-14],[77,-35],[53,-16],[-55,-16]];
      place((right ? .79 : .18) * w, y, min(w / 650,1.39), right ? .27 : -.49);
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      finish(null, '#c3dcff6a', 1.6);
      for (const [x, y] of points) {
        const distance = right ? 6 : 4.5;
        glow(x, y, 13,'#d7ecff6b');
        sparkle(x, y, distance,'#ffeac3e0');
      }
      c.restore();
    }
    function daytime(w, y, t) {
      const cloudArt = panel('cloud', 676, 266, (b, g) => {
        g.translate(336, 166); g.scale(2, 2); b.cloud();
      });
      const s = min(1, w / 990);
      // Feather the horizon with little distant puffs, larger banks up front.
      const banks = [
        [.2,-245,.86], [.52,-377,1.35], [.78,-310,1.08], [.94,-182,.92],
        [.02,-86,1.98], [.46,-91,.69], [.8,61,.76], [1,93,1.75],
        [.24,215,.75], [.05,331,1.45], [.65,400,.67], [.9,515,1.18],
        [.14,670,.93], [.98,809,1.07], [.43,828,.4], [.22,1000,.52],
      ];
      for (let i = 0; i < banks.length; i++) {
        const [u, h, size] = banks[i], cy = 500 + y - h;
        if (cy < -135 || cy > 1195) continue;
        const x = u * w + sin(t * .087 + i * 1.92) * 31 * s;
        place(x, cy, size * (.22 + .78 * s), sin(i) * .036);
        c.globalAlpha *= size < 1 ? .52 : .95;
        if (i % 2) c.scale(-1, 1);
        c.drawImage(cloudArt, -168, -83, 338, 133);
        c.restore();
      }
      if (y < 1510) {
        place(w * .8 + 15 * sin(t * .19), y - 355 + 7 * sin(.63 * t), .86 + s * .48, .07 * sin(t));
        balloon();
        c.restore();
      }
    }
    function crater(x, y, rx, ry, tilt) {
      place(x, y, rx / 10, tilt);
      c.scale(1, ry / rx);
      oval(0, 1.4, 11.5, 11, '#fffde2');
      oval(0, 0, 10, 10, '#d8caba', '#90778b', 1.3);
      path('M-9 2Q-9 -9 0 -9Q7 -9 9 -3Q-3 -7 -9 2', '#a08b9f');
      path('M-8 9Q-4 13 4 12', null, '#ae98a2', 1.1);
      c.restore();
    }
    function ring(front, tint) {
      const [start, end] = front ? [0, PI] : [PI, tau];
      c.lineCap = 'butt';
      for (const [r, color, width] of [
        [174,ink,47], [174,tint ? '#d8a7ff' : '#f59262',41],
        [163,tint ? '#fff2fa' : '#ffeda6',17], [172,ink,2.1], [178,'#ffebb9',3],
        [190,'#fff3b7',5], [203,ink,2.4], [213,'#ffdda9',1.9],
      ]) {
        c.beginPath();
        c.ellipse(0, 0, r, r * .236, 0, start, end);
        finish(null, color, r === 203 ? 1.9 : width * .69);
      }
      c.lineCap = 'round';
    }
    function planet(kind) {
      const moon = kind === 'Moon', mars = kind === 'Mars', cold = kind === 'Neptune';
      const mint = kind === 'Mint', jupiter = kind === 'Jupiter', ringed = mint || kind === 'Saturn';
      const rnd = random(kind.length * 100 + 341);
      const [base, light, mid, deep] = moon ? ['#f9f2d4','#fffef0','#e1d6c1','#9c8795']
        : mars ? ['#ee774b','#ffce83','#ffac5b','#af403e']
        : cold ? ['#397fe7','#9af6ec','#58c5fb','#334ba4']
        : mint ? ['#59c7b2','#fff7d2','#9af6cf','#288597']
        : jupiter ? ['#ffb982','#ffe8ae','#f69a68','#c3564f']
        : ['#ffca68','#fff1b0','#f79b60','#ce6250'];
      if (ringed) ring(false, mint);
      c.save();
      oval(0, 0, 100, 100, base);
      c.clip();
      if (moon) {
        path('M-98 20Q-80 -14 -66 -4C-48 6 -41 -29 -20 -24Q0 -22 0 2C-1 26 32 20 54 54Q59 74 89 76L-4 111L-110 69Z', '#e8dec7');
        for (const args of [[-61,-47,19,12,.77],[12,-66,14,8,-.17],[56,-29,21,16,-.97],
          [82,5,8,4,1.46],[-22,-12,8,7,-.25],[20,10,13,11,-.3],[-51,33,24,17,-.76],
          [-8,70,16,9,.15],[51,52,12,7,.7],[-82,-11,7,4,1.27]]) crater(...args);
      } else if (mars) {
        path('M-105 -33L-73 -46L-48 -39L-27 -42L-5 -30L9 -30L17 -19L39 -16L41 -7L-11 -9L-14 -14L-70 -8L-82 -2L-107 -4ZM112 -3L88 8L69 6L62 14L37 18L33 29L2 37L43 43L52 58L66 60L79 72L97 72Z', deep);
        path('M-100 0Q-45 -5 -27 5L-12 12L12 10L29 14L17 20L-24 18L-26 23L-53 21L-69 33L-97 30ZM-4 -78L65 -72L80 -51L46 -54L36 -44L17 -43L24 -55L-12 -59Z', mid);
        path('M-75 -78Q-59 -71 -37 -74L-23 -69L-5 -75L13 -70L39 -73L58 -82L75 -79V-108H-75Z', cream);
        path('M-80 43L-56 37L-7 42L12 36M-71 47L-59 44L-34 46M26 -36L54 -33L75 -40L91 -35', null, deep, 2.4);
        for (let i = 0; i < 18; i++) {
          const x = 177 * rnd() - 88, y = 140 * rnd() - 70, r = 1 + rnd() * 5;
          oval(x, y, r, r * .54, '#a2393c8a');
        }
      } else {
        // Painted weather bands. The kink in each stripe wraps around an eddy.
        for (let i = 0; i < 10; i++) {
          const y = i * 22 - 106;
          place(0, y);
          c.scale(i % 2 ? 1 : -1, .43 + rnd() * .66);
          path('M-110 -13Q-45 7 49 -3C64 -4 67 -14 83 -13L110 -17V-3C76 0 73 13 50 11Q-34 22 -110 4Z',
            [mid,light,deep][i % 3]);
          path('M-110 10Q-65 26 31 16M47 15Q60 14 68 12', null, i % 2 ? light : deep, 2);
          c.restore();
        }
        if (cold || jupiter) {
          oval(-27, 14, 38, 15, light, null, 0, -.04);
          oval(-23, 15, 31, 12, deep);
          path('M-44 18Q-43 11 -26 11C-5 10 -6 21 -28 18', null, mid, 2);
        }
      }
      for (let i = 0; i < 330; i++) {
        const r = rnd() ** 2 * 1.3 + .24;
        oval(200 * rnd() - 100, 200 * rnd() - 100, r, r, i % 3 ? '#562f441e' : '#fffbea77');
      }
      path('M46 -92C122 14 11 117 -88 52L-59 108L128 122L130 -83Z', '#54275934');
      path('M78 -71C123 38 8 118 -77 69L-14 116H109V-54Z', '#47254b30');
      path('M-87 -36Q-79 -58 -59 -73M-50 -79L-44 -82', null, '#fffbd8bf', 5.6);
      c.restore();
      oval(0, 0, 100, 100, null, ink, 3.1);
      if (ringed) {
        ring(true, mint);
        path('M-192 7Q-175 22 -124 30M-108 34L-92 36', null, '#fff9dd', 3);
      }
    }
    function flag(t) {
      place(-26, -96, 1, -.1);
      path('M0 0V-52', null, ink, 3.1);
      path('M0 -2V-51', null, '#f9c987', 1.2);
      oval(0, -52, 2.5, 2.5, '#f28755', ink, 1);
      function wave(x) { return sin(x * .15 - t * 3) * x * .084; }
      for (let i = 0; i < 5; i++) {
        const x = i * 8;
        for (let j = 0; j < 3; j++) {
          const y = -49 + 7 * j;
          c.beginPath();
          c.moveTo(x, y + wave(x));
          c.lineTo(x + 8, y + wave(x + 8));
          c.lineTo(x + 8, y + 7 + wave(x + 8));
          c.lineTo(x, y + 7 + wave(x));
          c.closePath();
          const color = (i + j) % 2 ? cream : '#493449';
          finish(color, color, .55);
        }
      }
      c.beginPath();
      for (let x = 0; x <= 40; x += 8) c.lineTo(x, -49 + wave(x));
      for (let x = 40; x >= 0; x -= 8) c.lineTo(x, -28 + wave(x));
      c.closePath();
      finish(null, ink, 1.2);
      c.restore();
    }
    function rover() {
      place(12, -99, .86, .12);
      path('M-17 -7L-27 -32M8 -14V-28L18 -38', null, ink, 2.9);
      oval(-27,-32,3,3,'#ee6351',ink,1.6);
      path('M-25 -22L20 -22L18 -8H-21ZM9 -43H31V-32H9Z', '#fed575', ink, 2.2);
      for (const x of [-20, 0, 20]) oval(x, -5, 6, 6, '#534354', ink, 2);
      for (const x of [15, 26]) oval(x, -37.5, 3.4, 3.4, '#8dfafa', ink, 1.5);
      c.restore();
    }
    function galaxy() {
      const rnd = random(672);
      glow(0, 0, 130, '#e786cf72');
      c.save();
      c.scale(1, .58);
      for (let i = 0; i < 3; i++) {
        c.rotate(tau / 3);
        path('M0 0C14 -36 66 -22 63 28C60 82 -40 118 -123 22C-29 147 90 77 76 9C66 -41 4 -53 -11 -7Z',
          ['#86c6f1','#ef96b9','#c4b6f9'][i], '#64558d', 1.5);
        path('M18 -41C65 -44 108 20 71 66M70 32C62 69 1 97 -69 59', null, cream, 2.3);
      }
      c.restore();
      for (let i = 0; i < 240; i++) {
        const a = rnd() * tau, r = (rnd() + .15) * 128, size = rnd() * 1.6 + .19;
        oval(cos(a) * r, sin(a) * r * .55, size, size, '#ffefcdac');
      }
      glow(0,0,60,'#ffbe77');
      oval(0,0,23,13,'#ffdd88');
      oval(0,0,14,8,cream);
      sparkle(0,0,30,'#fffbee');
    }
    function rocket(t) {
      place(0, 0, 1, .53 + sin(.8 * t) * .06);
      place(0, 50);
      c.scale(1, .8 + sin(t * 11) * .12);
      path('M-16 0Q-34 35 0 73Q36 27 17 0Z', '#f66d4a',ink,3.6);
      path('M-10 6Q-15 32 0 53Q20 28 10 6Z', '#ffe788');
      c.restore();
      path('M-28 4Q-65 19 -54 68Q-40 48 -20 43H20Q40 48 54 68Q65 19 28 4Z', '#ed6150',ink,4);
      path('M-22 40L-26 56H26L22 40Z','#8d86a0',ink,4);
      path('M-24 43Q-53 -24 0 -88Q53 -24 24 43Z', cream, ink, 4);
      path('M-23 -48Q-12 -76 0 -88Q12 -76 23 -48Q0 -41 -23 -48Z', '#fa6d57', ink, 3.5);
      oval(0,-11,20,20,'#ffae50',ink,3.5);
      oval(0,-11,14,14,'#46cde4',ink,2.8);
      path('M-8 -11Q-7 -17 0 -19', null, cream, 4);
      path('M-7 47Q-10 16 0 16Q10 16 7 47L0 65Z', '#e76752',ink,3.2);
      c.restore();
    }
    function pass(kind, right, w, dy, t) {
      const leftX = min(w * .2, 398);
      const x = right ? w - leftX : leftX;
      const rings = kind === 'Saturn' || kind === 'Mint';
      const radius = kind === 'Moon' ? min(w * .247, 247) : kind === 'Rocket' ? min(w * .134, 112)
        : rings ? min(w * .162, 174) : min(w * .218, 209);
      const turn = rings ? -.37 : kind === 'Neptune' ? .24 : kind === 'Galaxy' ? -.49 : 0;
      place(x, dy, radius / 100, turn);
      if (kind === 'Rocket') {
        if (right) c.scale(-1,1);
        rocket(t);
      } else {
        const scale = kind === 'Moon' ? 2.5 : rings ? 1.8 : 2.16;
        const rx = Math.ceil((rings ? 216 : 158) * scale), ry = Math.ceil(158 * scale);
        const image = panel(kind, rx * 2, ry * 2, (b,g) => {
          g.translate(rx,ry);
          g.scale(scale,scale);
          g.lineJoin = g.lineCap = 'round';
          if (kind === 'Galaxy') b.galaxy();
          else {
            b.glow(0, 0, 156, kind === 'Neptune' ? '#8afaff88' : '#ffcd916d');
            b.planet(kind);
          }
        });
        c.drawImage(image, -rx / scale, -ry / scale, rx * 2 / scale, ry * 2 / scale);
        if (kind === 'Moon') flag(t);
        if (kind === 'Mars') rover();
      }
      c.restore();
    }
    function backdrop(w, y, t) {
      // Sample a continuous stretch of color, wrapping only after a full orbit.
      const z = y < 6100 ? y : 6100 + (y - 6100) % 5100;
      let low = 0;
      while (colors[low + 1][0] <= z - 500) low++;
      let high = low + 1;
      while (colors[high][0] < z + 500) high++;
      const start = colors[low][0], end = colors[high][0];
      const grad = c.createLinearGradient(0, 500 + z - start, 0, 500 + z - end);
      for (let k = low; k <= high; k++) grad.addColorStop((colors[k][0] - start) / (end - start), colors[k][1]);
      c.fillStyle = grad;
      c.fillRect(0, 0, w, 1000);

      // Slower movement behind the planets gives depth to the distant stars.
      if (y > 305) {
        if (!starPattern) {
          const field = panel('stars', 1536, 1095, b => b.starfield(1536,1095));
          starPattern = c.createPattern(field, 'repeat');
        }
        const h = (y * .68) % 1095;
        c.save();
        c.globalAlpha *= ease((y - 305) / 1080);
        c.fillStyle = starPattern;
        c.translate(0, h);
        c.fillRect(0, -h, w, 1000);
        c.restore();
      }
      if (y < 1625 && y > -1150) daytime(w, y, t);
      if (y > 790 && y < 2270) satellite(w,y,t);
      if (y > 1760 && y < 3130) constellation(w, y - 1930, false);
      if (y > 2670 && y < 4080) constellation(w, y - 2860, true);
      for (let i = 0; i < w / 46; i++) {
        const x = ((i * .61803399 + .103) % 1) * w;
        const dy = ((y * .76 + i * 323) % 1100 + 1100) % 1100 - 50;
        const k = .5 + .5 * sin(t * (1.24 + i % 3 * .42) + i * 1.77);
        sparkle(x, dy, (i % 4 ? 5.5 : 11.5) * (.33 + .67 * k), i % 3 ? '#ffffe8bd' : '#ffe78fcb');
      }
      for (let i = 0; i < milestones.length; i++) {
        const [h, kind] = milestones[i];
        if (Math.abs(y - h) < 960) pass(kind, i % 2 === 0, w, 500 + y - h, t);
      }
      const first = max(0, Math.floor((y - 6000) / 850) - 1);
      for (let i = first; 6000 + i * 850 < y + 960; i++) {
        const h = 6000 + i * 850;
        if (Math.abs(y - h) < 960) pass(loop[i % loop.length], i % 2 === 0, w, 500 + y - h, t);
      }
    }
    return { backdrop, starfield, glow, cloud, planet, galaxy };
  }
  window.paintHeavens = function paintHeavens(ctx, width, y, t) {
    if (!brushes.has(ctx)) brushes.set(ctx, illustrator(ctx));
    ctx.save();
    brushes.get(ctx).backdrop(width, y, t);
    ctx.restore();
  };
})();
