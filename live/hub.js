// The Live hub: a brain, engraved like the skyline on the cover, and the three
// products wired to it. The shape is computed here; the hatching is its light.
(function () {
  'use strict';
  const hub = document.querySelector('.hub');
  if (!hub) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = hub.querySelector('.hub-stage'), canvas = hub.querySelector('.hub-brain');
  const wires = hub.querySelector('.hub-wires'), nodes = [...hub.querySelectorAll('.hub-node')];

  // ── Noise ──
  const perm = new Uint8Array(512);
  (function () {
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255, s = 2026; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  })();
  const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    x -= X; y -= Y; z -= Z;
    const f = t => t * t * t * (t * (t * 6 - 15) + 10), u = f(x), v = f(y), w = f(z);
    const a = perm[X & 255] + (Y & 255), b = perm[(X + 1) & 255] + (Y & 255);
    const aa = perm[a] + (Z & 255), ab = perm[a + 1] + (Z & 255), ba = perm[b] + (Z & 255), bb = perm[b + 1] + (Z & 255);
    const l = (t, p, q) => p + t * (q - p);
    return l(w, l(v, l(u, grad(perm[aa], x, y, z), grad(perm[ba], x - 1, y, z)), l(u, grad(perm[ab], x, y - 1, z), grad(perm[bb], x - 1, y - 1, z))),
      l(v, l(u, grad(perm[aa + 1], x, y, z - 1), grad(perm[ba + 1], x - 1, y, z - 1)), l(u, grad(perm[ab + 1], x, y - 1, z - 1), grad(perm[bb + 1], x - 1, y - 1, z - 1))));
  }
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ── The shapes: direction on a sphere → point and how deep in a fold it is ──
  // x: left/right, y: up, z: front.
  function cerebrum(dx, dy, dz) {
    let x = dx * .70, y = dy * .74, z = dz * .96;
    // flat below, fuller at the back, a narrower forehead
    if (y < 0) y *= .62 + .12 * smooth(.1, .9, Math.abs(dx));
    x *= 1 - .16 * smooth(0, 1, dz) + .05 * smooth(0, 1, -dz);
    y += .07 * (1 - dz * dz) - .07 * smooth(.2, 1, -dz);
    // the temporal lobe, and the fissure above it
    const side = smooth(.35, .85, Math.abs(dx));
    const lobe = side * Math.exp(-Math.pow((dy + .42) / .26, 2) - Math.pow((dz - .28) / .55, 2));
    x *= 1 + .16 * lobe; y -= .10 * lobe; z += .08 * lobe;
    const syl = side * Math.exp(-Math.pow((dy + .10 - .34 * (-dz + .25)) / .05, 2)) * smooth(-.55, -.2, dz) * smooth(.9, .55, dz);
    // folds: winding bands, the same on no two hemispheres
    const s = dx < 0 ? 17.3 : 0, q = 1.75;
    const wx = noise(x * 1.9 + s, y * 1.9, z * 1.9) * .55, wy = noise(x * 1.9, y * 1.9 + 9 + s, z * 1.9) * .55, wz = noise(x * 1.9, y * 1.9, z * 1.9 + 23 + s) * .55;
    const n = noise((x + wx) * q + s, (y + wy) * q, (z + wz) * q) + .16 * noise((x + wy) * q * 2.2 + s, (y + wz) * q * 2.2, (z + wx) * q * 2.2);
    const band = Math.abs(Math.sin(Math.PI * 4.6 * n));
    let fold = Math.pow(1 - band, 2.6);
    // the cleft between the hemispheres
    const cleft = Math.exp(-Math.pow(dx / .055, 2)) * smooth(-.45, -.1, dy);
    fold = Math.max(fold, syl);
    const deep = Math.max(fold, cleft), k = 1 + .05 * Math.sqrt(band) - .07 * fold - .05 * syl - .2 * cleft;
    return [x * k, y * k, z * k, deep];
  }
  function cerebellum(dx, dy, dz) {
    const v = dy * .22 - .46, leaf = Math.abs(Math.sin((dy * .22 + dz * .05 + .02 * noise(dx * 3, dy * 3, dz * 3)) * 62));
    const mid = Math.exp(-Math.pow(dx / .12, 2)), fold = Math.pow(1 - leaf, 1.6), k = 1 - .05 * fold - .10 * mid;
    return [dx * .47 * k, v, (dz * .30) * k - .53, Math.max(fold * .9, mid * .5)];
  }
  function stem(dx, dy, dz) {
    const t = (1 - dy) / 2, r = .135 - .045 * t + .03 * Math.exp(-Math.pow((t - .3) / .14, 2)), c = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(dy), 8)));
    const l = Math.hypot(dx, dz) || 1;
    return [dx / l * r * c, -.36 - t * .56, dz / l * r * c - .16 - .10 * t, .15 * Math.abs(Math.sin(t * 9))];
  }

  function mesh(shape, cols, rows, out) {
    const base = out.pos.length / 3, P = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      // rings around the front-back axis, so no seam shows on top
      const a = Math.PI * j / rows, b = 2 * Math.PI * i / cols, r = Math.sin(a);
      const d = shape === stem ? [r * Math.cos(b), Math.cos(a), r * Math.sin(b)] : [r * Math.sin(b), r * Math.cos(b), Math.cos(a)];
      const p = shape(...d);
      P.push(p); out.pos.push(p[0], p[1], p[2]); out.fold.push(p[3]);
    }
    const at = (i, j) => P[Math.max(0, Math.min(rows, j)) * (cols + 1) + ((i % cols) + cols) % cols];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const u0 = at(i - 1, j), u1 = at(i + 1, j), v0 = at(i, j - 1), v1 = at(i, j + 1);
      const ux = u1[0] - u0[0], uy = u1[1] - u0[1], uz = u1[2] - u0[2], vx = v1[0] - v0[0], vy = v1[1] - v0[1], vz = v1[2] - v0[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz);
      const p = at(i, j);
      if (l < 1e-9) { const m = Math.hypot(...p.slice(0, 3)); nx = p[0] / m; ny = p[1] / m; nz = p[2] / m; } else { nx /= l; ny /= l; nz /= l; }
      out.nor.push(nx, ny, nz);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = base + j * (cols + 1) + i, b = a + cols + 1;
      out.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  const VS = `#version 300 es
  in vec3 pos, nor; in float fold; uniform mat3 rot; uniform float aspect; out vec3 vP, vN, vO; out float vF;
  void main(){ vec3 p = rot * (pos + vec3(0., .08, .05)); vO = pos; vP = p; vN = rot * nor; vF = fold;
    float w = 1. - p.z * .16; gl_Position = vec4(p.x * 1.0 / aspect, p.y * 1.0, -p.z * .4, w); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vP, vN, vO; in float vF; uniform float px; out vec4 o;
  float hatch(float c, float ink){ float w = fwidth(c); float d = abs(fract(c) - .5); return smoothstep(-w, w, ink * .5 - d) ; }
  void main(){
    vec3 n = normalize(vN); if (n.z < 0.) n = -n;
    vec3 l = normalize(vec3(-.55, .75, .62));
    float lit = max(0., dot(n, l)), rim = 1. - abs(n.z);
    float f = smoothstep(.12, .85, vF);
    float dark = clamp(.96 - lit * 1.04 + .46 * f + .26 * rim * rim, 0., 1.);
    float c = (vO.y * .93 + vO.z * .30 + vO.x * .12) * px;
    float ink = hatch(c, clamp(dark * 1.05 - .10, 0., .92));
    float c2 = (vO.z * .86 - vO.y * .46 + vO.x * .2) * px;
    ink = max(ink, hatch(c2, clamp((dark - .62) * 1.5, 0., .7)));
    ink = max(ink, smoothstep(.62, .98, vF) * .96);
    ink = max(ink, smoothstep(.80, .93, rim));
    o = vec4(mix(vec3(1.), vec3(.039), ink), 1.);
  }`;

  let draw = null;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (gl) {
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program); gl.useProgram(program);
    const out = { pos: [], nor: [], fold: [], idx: [] };
    mesh(cerebrum, 420, 300, out); mesh(cerebellum, 160, 120, out); mesh(stem, 48, 40, out);
    for (const [name, size] of [['pos', 3], ['nor', 3], ['fold', 1]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out[name]), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(out.idx), gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    const U = n => gl.getUniformLocation(program, n), uRot = U('rot'), uAspect = U('aspect'), uPx = U('px'), count = out.idx.length;
    draw = (yaw, pitch) => {
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(1, 1, 1, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch);
      gl.uniformMatrix3fv(uRot, false, [a, d * b, -c * b, 0, c, d, b, -d * a, c * a]);
      gl.uniform1f(uAspect, w / h);
      gl.uniform1f(uPx, canvas.clientHeight / 2 / 4.6);      // a line every 4.6 px, whatever the size
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    };
  }

  // ── The wires: from the brain to each name, with a signal running along ──
  const NS = 'http://www.w3.org/2000/svg';
  const links = nodes.map(node => {
    const path = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', 4.5);
    wires.append(path, dot);
    const link = { node, path, dot, on: false, t: 0, len: 0 };
    ['pointerenter', 'focus'].forEach(e => node.addEventListener(e, () => { link.on = true; path.classList.add('on'); }));
    ['pointerleave', 'blur'].forEach(e => node.addEventListener(e, () => { link.on = false; path.classList.remove('on'); }));
    return link;
  });
  function lay() {
    const s = stage.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    const cx = c.left - s.left + c.width / 2, cy = c.top - s.top + c.height / 2;
    wires.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`);
    const first = links[0].node.querySelector('.hub-name').getBoundingClientRect();
    const trunk = first.top - s.top + first.height * .55 - 22;      // where the list's branches start, on a phone
    links.forEach(k => {
      const r = k.node.querySelector('.hub-name').getBoundingClientRect(), side = getComputedStyle(k.node).getPropertyValue('--side').trim();
      const l = r.left - s.left, t = r.top - s.top;
      let x, y, d;
      if (side === 'left') { x = l + r.width + 18; y = t + r.height * .55; d = `M${cx},${cy} C${cx - c.width * .42},${cy + 40} ${x + (cx - x) * .45},${y} ${x},${y}`; }
      else if (side === 'right') { x = l - 18; y = t + r.height * .55; d = `M${cx},${cy} C${cx + c.width * .42},${cy + 40} ${x - (x - cx) * .45},${y} ${x},${y}`; }
      else if (side === 'down') { x = l + r.width / 2; y = t - 34; d = `M${cx},${cy} C${cx + 46},${cy + (y - cy) * .55} ${x - 46},${y - (y - cy) * .25} ${x},${y}`; }
      else { x = l - 20; y = t + r.height * .55; const bx = 10; d = `M${cx},${cy} C${cx},${trunk - 20} ${bx},${trunk - 70} ${bx},${trunk} L${bx},${y - 22} Q${bx},${y} ${x},${y}`; }
      k.path.setAttribute('d', d);
      k.len = k.path.getTotalLength();
      k.path.style.strokeDasharray = k.len;
    });
  }

  // ── One loop, only while the hub is on screen ──
  let yaw = -.95, aim = 0, lean = 0, shown = 0, seen = false, last = 0, mx = 0, my = 0;
  function paint(now) {
    const dt = Math.min(60, now - last); last = now;
    const r = stage.getBoundingClientRect();
    const p = still ? 1 : Math.max(0, Math.min(1, (innerHeight * .75 - r.top) / (innerHeight * .55)));
    shown = Math.max(shown, p);
    const hot = links.find(k => k.on);
    aim = hot ? { left: -.5, right: .5, down: 0 }[getComputedStyle(hot.node).getPropertyValue('--side').trim()] || 0 : 0;
    lean += ((aim || mx * .35) - lean) * .06;
    if (!still) yaw += dt * .00016;
    if (draw) draw(yaw + lean, .16 + my * .18);
    links.forEach((k, i) => {
      const q = Math.max(0, Math.min(1, shown * 1.5 - i * .25));
      k.path.style.strokeDashoffset = k.len * (1 - q);
      k.node.style.opacity = Math.max(0, Math.min(1, q * 3 - 2));
      k.t = (k.t + dt / (k.on ? 900 : 2600)) % 1.35;
      const go = q === 1 && k.t < 1 && !still;
      k.dot.style.opacity = go ? 1 : 0;
      if (go) { const pt = k.path.getPointAtLength(k.len * k.t); k.dot.setAttribute('cx', pt.x); k.dot.setAttribute('cy', pt.y); }
    });
    if (seen && !still) requestAnimationFrame(paint);
  }
  links.forEach((k, i) => { k.t = i * .42; });
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * 2 - 1; my = (e.clientY - r.top) / r.height * 2 - 1; });
  stage.addEventListener('pointerleave', () => { mx = my = 0; });
  new IntersectionObserver(es => {
    const was = seen; seen = es[es.length - 1].isIntersecting;
    if (seen && !was) { last = performance.now(); requestAnimationFrame(paint); }
  }, { rootMargin: '100px' }).observe(stage);
  const refit = () => { lay(); if (still) requestAnimationFrame(paint); };
  new ResizeObserver(refit).observe(stage);
  if (document.fonts) document.fonts.ready.then(refit);
  lay();
  // Back from a product page: the page above grows while it loads, so aim again
  // once it has settled, unless the visitor is already scrolling.
  if (location.hash === '#live') {
    let moved = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, () => { moved = true; }, { once: true, passive: true }));
    const aimHere = () => {
      if (moved) return;
      const y = hub.getBoundingClientRect().top + scrollY;
      scrollTo({ top: y, behavior: 'instant' });
    };
    const settle = () => { aimHere(); setTimeout(aimHere, 250); setTimeout(aimHere, 900); };
    settle();
    addEventListener('load', settle);
  }
  hub.brain = draw;        // for checks from the console
})();
