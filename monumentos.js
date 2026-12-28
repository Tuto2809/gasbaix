// Monumentos de Maó redibujados en 3D a partir de fotografías. Las unidades son las del juego.
export function crearMonumentos(T, h, G, puerta, port, alt, tramos, punta, centre, arboles) {
  const lienzo = (w, a, f) => { const c = document.createElement('canvas'); c.width = w; c.height = a; f(c.getContext('2d'), w, a); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  // Texturas de piedra: 8 unidades por repetición
  const piedra = (base, junta, manchas, filas, irregular) => {
    const t = lienzo(256, 256, x => {
      let s = 11; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
      x.fillStyle = base; x.fillRect(0, 0, 256, 256); const a = 256 / filas;
      for (let f = 0; f < filas; f++) for (let c = -1; c < 5; c++) {
        const w = 64, px = c * w + (f % 2) * 32 + (irregular ? (az() - .5) * 18 : 0); x.fillStyle = manchas[az() * manchas.length | 0]; x.globalAlpha = .5; x.fillRect(px, f * a, w - 2, a - 2); x.globalAlpha = 1;
        x.fillStyle = junta; if (c >= 0) x.fillRect(px, f * a, 2, a);
      }
      x.fillStyle = junta; for (let f = 0; f < filas; f++) x.fillRect(0, f * a, 256, 2);
    }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 8, 1 / 8); return t;
  };
  const M = {}; const mat = (k, o) => M[k] ??= new T.MeshLambertMaterial(o);
  const C = c => mat(c, { color: c });
  const MARES = mat('mares', { tipo: 'piedra', map: piedra('#e6d2ab', '#cdb488', ['#eedcb8', '#dcc498', '#e9d6b0'], 8) });
  const TOSCA = mat('tosca', { tipo: 'piedra', map: piedra('#cda671', '#a98350', ['#dcb988', '#bd945c', '#d3ad79', '#b28a58'], 10, true) });
  const CARME = mat('carme', { tipo: 'piedra', map: piedra('#d6ab6e', '#b98d50', ['#e0b87f', '#c89a5a', '#dcb377'], 9) });
  const TEJA = mat('teja', { tipo: 'teja', map: (() => { const t = lienzo(64, 64, x => { x.fillStyle = '#cf6335'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 4; i++) { x.fillStyle = '#e8834e'; x.fillRect(i * 16, 0, 7, 64); x.fillStyle = '#a84a24'; x.fillRect(i * 16 + 12, 0, 4, 64); } }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 3, 1 / 3); return t; })(), side: T.DoubleSide });
  const HIERRO = C('#1d2a30'), VERDE = C('#1f5a46'), OSCURO = C('#2b2620'), BLANCO = C('#fffaf0');
  // ---- piezas ----
  let g; const grupos = [], en = (p, ry) => { g = new T.Group(); grupos.push(g); g.position.set(p[0], p[2] === 'cero' ? 0 : alt(p[0], p[1]), p[1]); g.rotation.y = ry; G.add(g); return g; };
  const pon = (geo, m, x = 0, y = 0, z = 0, ry = 0) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = ry; q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  // caja apoyada en y, con la textura a escala real
  const caja = (w, a, f, m, x, y, z, ry) => {
    const q = new T.BoxGeometry(w, a, f), u = q.attributes.uv, d = [[f, a], [f, a], [w, f], [w, f], [w, a], [w, a]];
    for (let i = 0; i < 24; i++) { const k = d[i >> 2]; u.setXY(i, u.getX(i) * k[0], u.getY(i) * k[1]); } return pon(q, m, x, y + a / 2, z, ry);
  };
  const cil = (r, R, a, n, m, x, y, z) => pon(new T.CylinderGeometry(r, R, a, n), m, x, y + a / 2, z);
  const bola = (r, m, x, y, z) => pon(new T.SphereGeometry(r, 10, 8), m, x, y, z);
  // ---- Superficies de revolución: cada perfil [radio, altura] gira sobre su eje.
  // Hay dos versiones de cada pieza: fina para las vistas a pie de calle y ligera para la carrera.
  const palmaTronco = [[1.35, 0], [1.1, .04]]; for (let i = 0; i < 11; i++) { const y = .08 + i * .083, k = 1 - y * .34; palmaTronco.push([k * .88, y], [k * 1.06, y + .06]); } palmaTronco.push([.8, 1]);
  const PERFIL = {
    balaustre: [[.95, 0], [.95, .09], [.56, .13], [.5, .17], [.8, .26], [1, .36], [.9, .47], [.6, .61], [.42, .74], [.4, .8], [.64, .83], [.62, .87], [.95, .91], [.95, 1]],
    jarron: [[.55, 0], [.55, .08], [.25, .14], [.22, .24], [.5, .34], [.85, .5], [.95, .66], [.8, .78], [.72, .84], [1, .95], [1, 1], [.84, 1], [.7, .9], [0, .88]],
    remate: [[.8, 0], [.8, .08], [.4, .15], [.34, .23], [.7, .31], [1, .48], [.92, .65], [.58, .79], [.26, .86], [.2, .92], [0, 1]],
    farola: [[1, 0], [1, .025], [.78, .045], [.86, .1], [.5, .13], [.42, .2], [.36, .5], [.33, .85], [.58, .86], [.58, .88], [.3, .9], [.28, 1]],
    globo: [[.4, 0], [.62, .08], [1, .4], [.95, .64], [.6, .84], [.34, .88], [.34, .93], [0, 1]],
    maceta: [[.6, 0], [.68, .06], [.86, .68], [1, .73], [1, .93], [.88, .93], [.84, .8], [0, .8]],
    columna: [[1.28, 0], [1.28, .04], [1.05, .06], [1.12, .08], [.92, .1], [.96, .36], [.86, .86], [1, .88], [.9, .9], [1.1, .94], [1.28, .96], [1.28, 1]],
    palma: palmaTronco,
    tronco: [[1.55, 0], [1.12, .07], [.86, .2], [.76, .5], [.8, .82], [1.08, 1]],
    noray: [[.95, 0], [.95, .1], [.56, .2], [.5, .58], [1, .76], [1, .9], [.6, 1], [0, 1]],
    campana: [[1, 0], [.9, .07], [.72, .28], [.62, .58], [.5, .8], [.24, .93], [0, 1]],
    boya: [[0, 0], [.7, .06], [1, .22], [1, .4], [.62, .5], [.3, .8], [.36, .84], [.3, .9], [0, 1]]
  };
  const piezas = {}, torno = (tipo, x, y, z, r, h, color = '#fffaf0') => { g.updateWorldMatrix(true, false); const w = g.localToWorld(new T.Vector3(x, y, z)), k = tipo + '|' + Math.floor(w.x / 200) + '|' + Math.floor(w.z / 200); (piezas[k] ??= []).push([w, r, h, color]); };
  const finas = [], ligeras = [];
  function tornear() {
    const geo = {}, D = new T.Object3D(), pt = l => l.map(p => new T.Vector2(p[0], p[1]));
    for (const [n, p] of Object.entries(PERFIL)) {
      const lig = p.filter((_, i) => i === 0 || i === p.length - 1 || (n === 'palma' ? i % 4 === 1 : p.length < 9 || i % 2 === 0)), fino = [];
      p.forEach((a, i) => { fino.push(a); const b = p[i + 1]; if (b && Math.abs(b[1] - a[1]) > .07 && n !== 'palma') { const o = p[i - 1] || a, c = p[i + 2] || b; fino.push([Math.max(0, (-o[0] + 9 * a[0] + 9 * b[0] - c[0]) / 16), (a[1] + b[1]) / 2]); } });
      geo[n] = [new T.LatheGeometry(pt(fino), n === 'balaustre' ? 12 : 18), new T.LatheGeometry(pt(lig), n === 'balaustre' ? 6 : 8)];
    }
    for (const [k, l] of Object.entries(piezas)) { const n = k.split('|')[0]; geo[n].forEach((q, v) => {
      const m = new T.InstancedMesh(q, v ? TORNO : TORNO, l.length); l.forEach(([w, r, h, c], i) => { D.position.copy(w); D.scale.set(r, h, r); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, new T.Color(c)); });
      m.castShadow = !v || n !== 'balaustre'; m.receiveShadow = true; m.computeBoundingSphere(); m.visible = !!v; (v ? ligeras : finas).push(m); G.add(m); }); }
  }
  const TORNO = new T.MeshLambertMaterial({ tipo: 'piedra', roughness: .62, color: '#fff', side: T.DoubleSide });
  const arco = (S, cx, y0, w, a) => { S.moveTo(cx - w / 2, y0); S.lineTo(cx - w / 2, y0 + a - w / 2); S.absarc(cx, y0 + a - w / 2, w / 2, Math.PI, 0, true); S.lineTo(cx + w / 2, y0); S.closePath(); return S; };
  const forma = pts => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; };
  // muro en el plano xy, grosor hacia -z desde la cara z
  const muro = (s, f, m, x, y, z, ry = 0) => { const q = new T.ExtrudeGeometry(s, { depth: f, bevelEnabled: false, curveSegments: 14 }); q.translate(0, 0, -f); return pon(q, m, x, y, z, ry); };
  const ventana = (x, y, z, w = 1.5, a = 2.4, ry = 0, cierre = VERDE) => { caja(w + .5, a + .5, .2, MARES, x, y - .25, z, ry); const q = caja(w, a, .34, cierre, x, y, z, ry); const n = Math.floor(a / .45); for (let i = 1; i < n; i++) { const l = caja(w * .92, .07, .42, HIERRO, x, y + i * a / n, z, ry); l.castShadow = false; } return q; };
  const baranda = (x, y, z, w, ry = 0) => { const b = new T.Group(); b.position.set(x, y, z); b.rotation.y = ry; g.add(b); const p = (gw, ga, px, py) => { const q = new T.Mesh(new T.BoxGeometry(gw, ga, .12), HIERRO); q.position.set(px, py, 0); b.add(q); }; p(w, .14, 0, 1.5); p(w, .14, 0, .1); for (let i = 0; i <= w / .4; i++) p(.07, 1.5, -w / 2 + i * .4, .8); };
  const rotulo = (txt, w, a, fondo, tinta, x, y, z, ry = 0) => { const t = lienzo(1024, Math.round(1024 * a / w), (c, W, H) => { if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, W, H); } c.fillStyle = tinta; c.textAlign = 'center'; c.textBaseline = 'middle'; let k = H * .72; do c.font = `700 ${k -= 2}px Georgia,serif`; while (c.measureText(txt).width > W * .94); c.fillText(txt, W / 2, H * .54); }); const q = new T.Mesh(new T.PlaneGeometry(w, a), new T.MeshBasicMaterial({ map: t, transparent: !fondo, side: T.DoubleSide })); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); };
  let HOJA_G; const planos = []; const plano = (id, nombre, circuitos, a, b, mira) => { g.updateMatrixWorld(true); const w = v => g.localToWorld(new T.Vector3(...v)); planos.push({ id, nombre, circuitos, a: w(a), b: w(b), mira: w(mira) }); };

  // ================= AJUNTAMENT: fachada de marés con tres arcos, escalinata y reloj =================
  {
    en(h.ajuntament, -h.ajuntament[2]); const F = 13, W = 20, X = -2; // F: plano de la fachada
    caja(W, 13, 24, MARES, X, 0, 0); // cuerpo
    const s = forma([[-W / 2, 0], [W / 2, 0], [W / 2, 13], [-W / 2, 13]]); for (const x of [-6.2, 0, 6.2]) s.holes.push(arco(new T.Path(), x, x ? 4.6 : 3.4, 3.7, x ? 7 : 8.2)); for (const x of [-6.2, 6.2]) { const v = new T.Path(); v.moveTo(x - .8, 1.2); v.lineTo(x + .8, 1.2); v.lineTo(x + .8, 3); v.lineTo(x - .8, 3); v.closePath(); s.holes.push(v); }
    muro(s, 1, MARES, X, 0, F); caja(W - .4, 12.6, .2, C('#8a7455'), X, .1, 12.05);
    for (const x of [-6.2, 6.2]) { caja(3.7, .25, 1, MARES, X + x, 4.4, F + .1); baranda(X + x, 4.6, F + .1, 3.7); caja(1.6, 1.8, .2, OSCURO, X + x, 1.2, 12.2); }
    baranda(X - 1.2, 3.4, F - .6, 1.4, 1); caja(2.6, 6, .2, OSCURO, X, 3.4, 12.2);
    for (const x of [-9.4, -3.1, 3.1, 9.4]) { caja(1.3, 12.2, .5, MARES, X + x, 0, F + .2); caja(1.7, .5, .8, BLANCO, X + x, 10.9, F + .25); } // pilastras
    for (const x of [-6.2, 0, 6.2]) caja(.7, 1.1, .5, BLANCO, X + x, 11.3, F + .2); // claves
    for (let i = 0; i < 6; i++) { const r = 5.6 - i * .55; const e = pon(new T.CylinderGeometry(r, r, .57, 24, 1, false, -Math.PI / 2, Math.PI), C('#e9d9b5'), X, .28 + i * .57, F); e.scale.z = .5; }
    caja(W + 1.4, .9, 26.4, C('#efe0be'), X, 12.6, .3); // cornisa
    caja(W, 1.7, .7, MARES, X, 13.5, F - .2); caja(.7, 1.7, 24, MARES, X - W / 2 + .3, 13.5, 0);
    caja(W - 1, .3, 23, C('#d9b48a'), X, 13.4, -.6);
    muro(forma([[-4.6, 0], [4.6, 0], [3.1, 2.2], [2.8, 5.2], [-2.8, 5.2], [-3.1, 2.2]]), 1.4, MARES, X, 13.5, F + .2); // remate del reloj
    caja(6.8, .6, 2, C('#efe0be'), X, 18.6, F - .5);
    const r = pon(new T.CylinderGeometry(1.75, 1.75, .3, 28), BLANCO, X, 16.4, F + .3); r.rotation.x = Math.PI / 2; const q = pon(new T.CylinderGeometry(1.4, 1.4, .34, 28), C('#3f9c98'), X, 16.4, F + .36); q.rotation.x = Math.PI / 2;
    caja(.14, 1.1, .1, BLANCO, X, 16.4, F + .56); caja(.8, .14, .1, BLANCO, X - .35, 16.4, F + .56);
    for (const k of [-1, 1]) { cil(.09, .09, 2.6, 5, HIERRO, X + k * .8, 19.2, F - .5); } cil(.09, .09, 3.4, 5, HIERRO, X, 19.2, F - .5); const ar = pon(new T.TorusGeometry(.9, .09, 5, 14, Math.PI), HIERRO, X, 21.4, F - .5); torno('campana', X, 19.9, F - .5, .68, 1.3, '#a87c3a');
    for (const [x, z] of [[-9.5, F - .2], [-5.6, F - .2], [5.6, F - .2], [9.5, F - .2], [-9.6, 5], [-9.6, -3], [-9.6, -11]]) torno('jarron', X + x, 15.2, z, .85, 2.2, '#e9d6ae');
    [[['#1f4aa8']], [['#c8202c'], ['#f6c21c'], ['#c8202c']], [['#f6c21c'], ['#c8202c'], ['#f6c21c'], ['#c8202c']], [['#ffffff']]].forEach((f, i) => { const x = X - 8.6 + i * 1.5, z = F - 2; cil(.07, .07, 6.5, 5, BLANCO, x, 13.6, z); f.forEach((c, j) => caja(2, 1.5 / f.length, .08, C(c[0]), x + 1, 20 - (j + 1) * 1.5 / f.length, z, .15)); });
    for (let i = 0; i < 5; i++) { const z = 9.6 - i * 4.6; ventana(X - W / 2 - .05, 5.4, z, 1.7, 4.4, -Math.PI / 2, OSCURO); caja(1, .3, 3, MARES, X - W / 2 - .5, 4.9, z); baranda(X - W / 2 - 1, 5.2, z, 3, Math.PI / 2); ventana(X - W / 2 - .05, .9, z, 1.6, 2.7, -Math.PI / 2); caja(.3, 1, 2.4, BLANCO, X - W / 2 - .1, 10.4, z); }
    caja(5.5, 11.5, 20, C('#ecdcc0'), 10.7, 0, -.5); caja(6.1, .5, 20.8, TEJA, 10.7, 11.5, -.5); for (const x of [9.4, 12]) { ventana(x, 8, 9.6, 1.3, 2); ventana(x, 4.4, 9.6, 1.3, 2.2); } caja(2.2, 3, .3, OSCURO, 10.7, 0, 9.6);
    { // espadaña blanca del fondo
      caja(6, 13, 2.4, BLANCO, -9, 0, -13.6); const e = forma([[-2.4, 0], [2.4, 0], [2.4, 4], [0, 6.6], [-2.4, 4]]); for (const x of [-1, 1]) e.holes.push(arco(new T.Path(), x, 1, 1.2, 2.4)); muro(e, 1, BLANCO, -9, 13, -13); for (const x of [-1, 1]) torno('campana', -9 + x, 14.5, -13.5, .46, .95, '#8d6a35'); cil(.07, .07, 1.6, 4, HIERRO, -9, 19.4, -13.5); caja(.9, .1, .1, HIERRO, -9, 20.3, -13.5); }
    plano('ajuntament', "Ajuntament de Maó", ['centre'], [-22, 4, 44], [5, 5, 45], [-1, 10.4, 10]);
  }

  // ================= MERCAT DES PEIX: pabellones ocres, verja y rótulo de 1927 =================
  {
    en(h.mercat, -h.mercat[2]); const OCRE = C('#f6bb58'), PEANA = C('#f3e4c8');
    caja(35, .3, 21, C('#d99f78'), 0, 0, 0);
    for (const k of [-1, 1]) {
      const x = k * 10.6, L = 13, z = 5.4, D = 7;
      caja(L, 5.2, D, OCRE, x, .3, z); caja(L + .3, 1.5, D + .3, BLANCO, x, .3, z);
      for (const e of [-1, 1]) for (const f of [-1, 1]) { caja(1.5, 5.9, 1.5, BLANCO, x + e * (L / 2 - .4), .3, z + f * (D / 2 - .4)); caja(2, .7, 2, BLANCO, x + e * (L / 2 - .4), 6.1, z + f * (D / 2 - .4)); }
      for (const f of [-1, 1]) { muro(forma([[-L / 2, 0], [L / 2, 0], [L / 2, .8], [3.8, .8], [3.2, 1.6], [-3.2, 1.6], [-3.8, .8], [-L / 2, .8]]), .9, BLANCO, x, 5.2, z + f * D / 2 + (f > 0 ? .5 : .4)); }
      const t = new T.ConeGeometry(1, 1, 4, 1); t.rotateY(Math.PI / 4); const tn = t.toNonIndexed(); { const p = tn.attributes.position, u = tn.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 9, p.getZ(i) * 5); } tn.computeVertexNormals(); const te = pon(tn, TEJA, x, 7.1, z); te.scale.set((L + 1) * .707, 2.3, (D + 1) * .707);
      torno('remate', x, 7.9, z, .62, 1.9, '#a4532a');
      for (const w of [-2.6, 0, 2.6]) { const a = w ? 1.5 : 2, b = w ? 1.7 : 2.1; caja(a + .9, b * .55, .25, BLANCO, x + w, 2.9 + b * .22, z + D / 2); caja(a + .4, b + .6, .25, BLANCO, x + w, 2.6, z + D / 2); caja(a, b, .34, C('#23463c'), x + w, 2.9, z + D / 2 + .02); caja(.1, b, .42, BLANCO, x + w, 2.9, z + D / 2 + .02); }
      caja(1, 1.4, .2, C('#d8d5cc'), x - 4.9 * k, 3.2, z + D / 2);
    }
    // verja abierta y arco de forja
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) caja(.12, 4.7, .12, HIERRO, k * (3.7 - i * .1), .3, 8 + i * .4);
    for (const k of [-1, 1]) for (const y of [.5, 2.6, 4.9]) { const b = caja(.14, .14, 3.4, HIERRO, k * 3.3, y, 9.6); b.rotation.y = -k * .24; }
    caja(8, 1.1, .3, HIERRO, 0, 5.6, 8); rotulo('MERCADO DE PESCADOS', 7.4, .95, '#1d2a30', '#fffaf0', 0, 6.15, 8.17); rotulo('1927', 2, .8, '#1d2a30', '#fffaf0', 0, 7.1, 8.17);
    for (const [x, R] of [[-2.2, .7], [2.2, .7], [-1, .9], [1, .9]]) { const e = pon(new T.TorusGeometry(R, .1, 5, 16, Math.PI * 1.5), HIERRO, x, 7.1, 8); e.rotation.z = x < 0 ? .4 : 1.1; } pon(new T.TorusGeometry(3.4, .12, 5, 22, Math.PI), HIERRO, 0, 6.6, 8).scale.y = .55; cil(.02, .22, 1.4, 5, HIERRO, 0, 8.2, 8);
    caja(24, 4.2, 5, BLANCO, 0, .3, -7); { const s = new T.ExtrudeGeometry(forma([[-3.4, 0], [3.4, 0], [0, 1.8]]), { depth: 25, bevelEnabled: false }); s.translate(0, 0, -12.5); pon(s, TEJA, 0, 4.5, -7, Math.PI / 2); } for (const x of [-8, -4, 4, 8]) caja(1.7, 2.7, .3, VERDE, x, .3, -4.5); caja(2.2, 3.2, .3, OSCURO, 0, .3, -4.5);
    for (const x of [-9, -4.6, 4.8, 11]) { caja(3.6, 1.3, 1.5, PEANA, x, 0, 11.6); for (const d of [-1, 0, 1]) { const b = pon(new T.IcosahedronGeometry(.95, 1), C('#3f7f3c'), x + d, 1.9, 11.6); b.scale.y = .8; } }
    for (const z of [3.2, 5.4, 7.6]) { caja(.3, 2.6, 1.9, BLANCO, -17.1, 2.6, z); caja(.4, 1.8, 1.2, C('#23463c'), -17.15, 3, z); }
    plano('mercat', "Mercat des Peix", ['port'], [-13, 3, 31], [5, 3.6, 27], [0, 4.6, 6]);
    { const w = v => g.localToWorld(new T.Vector3(...v)), p = planos.at(-1); p.dur = 6.5; p.curva = new T.CatmullRomCurve3([[-46, 9, 30], [-34, 7, 36], [-14, 4.6, 36], [4, 3.8, 28]].map(w)); p.miras = new T.CatmullRomCurve3([[-20, 7, -4], [-15, 6.5, -1], [-6, 5.2, 4], [0, 4.6, 6]].map(w)); }
  }

  // ================= ESGLÉSIA DEL CARME: fachada sobria entre dos torres y claustro =================
  {
    en(h.carme, -h.carme[2]); const A = 21; // la fachada mira a -x
    caja(40, 14.5, 17, CARME, 2, 0, 0); { const s = new T.ExtrudeGeometry(forma([[-9.2, 0], [9.2, 0], [0, 3.6]]), { depth: 40, bevelEnabled: false }); s.translate(0, 0, -20); pon(s, TEJA, 2, 14.5, 0, Math.PI / 2); }
    const f = new T.Group(); f.rotation.y = -Math.PI / 2; f.position.set(-A, 0, 0); g.add(f); const padre = g; g = f; // eje local: +z sale hacia la plaza
    const s = forma([[-8, 0], [8, 0], [8, 15.4], [0, 18.6], [-8, 15.4]]); s.holes.push(arco(new T.Path(), 0, 0, 6.4, 10.4)); muro(s, 2, CARME, 0, 0, 1); caja(6.4, 10.4, .3, MARES, 0, 0, -.5);
    { const c = forma([[-8.2, 15.4], [0, 18.6], [8.2, 15.4], [8.2, 16], [0, 19.3], [-8.2, 16]]); muro(c, 2.4, MARES, 0, 0, 1.2); }
    pon(new T.TorusGeometry(3.45, .32, 6, 24, Math.PI), MARES, 0, 7.2, 1.05); for (const k of [-1, 1]) caja(.6, 7.2, .5, MARES, k * 3.45, 0, 1);
    for (const k of [-1, 1]) { torno('columna', k * 1.9, .8, .3, .36, 5, '#ecd9b2'); caja(1, .8, 1, MARES, k * 1.9, 0, .3); } caja(5, .7, 1, MARES, 0, 5.8, .1); muro(forma([[-2.5, 0], [2.5, 0], [0, 1.3]]), .8, MARES, 0, 6.5, .5); muro(arco(new T.Shape(), 0, 6.6, 1.3, 2.6), .3, C('#b48a55'), 0, 0, .7);
    muro(arco(new T.Shape(), 0, 0, 2.6, 5.4), .3, C('#24443c'), 0, .3, .1); caja(.1, 5, .1, HIERRO, 0, .3, .15);
    caja(2.9, 3.6, .3, MARES, 0, 11.4, 1.05); caja(2, 2.8, .4, C('#3f5a66'), 0, 11.8, 1.08); for (const x of [-.5, 0, .5]) caja(.08, 2.8, .5, HIERRO, x, 11.8, 1.1); for (const y of [12.6, 13.6]) caja(2, .08, .5, HIERRO, 0, y, 1.1);
    for (const k of [-1, 1]) caja(1, .9, 1, MARES, k * 4.8, 1.2, 1.3); for (let i = 0; i < 3; i++) caja(18 - i * 3, .3, 4 - i, C('#e3cda2'), 0, i * .3, 2.4 - i * .5);
    { // torre izquierda con campana, torre derecha más ancha
      caja(4.2, 16.5, 5, CARME, -9.6, 0, -.6); const t = forma([[-2.1, 0], [2.1, 0], [2.1, 4.4], [-2.1, 4.4]]); t.holes.push(arco(new T.Path(), 0, .8, 1.5, 3)); muro(t, 1, CARME, -9.6, 16.5, 1.9); caja(4.2, 4.4, .2, OSCURO, -9.6, 16.5, .7); caja(1, 4.4, 4, CARME, -11.2, 16.5, -1.1); caja(1, 4.4, 4, CARME, -8, 16.5, -1.1); torno('campana', -9.6, 17.8, 1.3, .6, 1.2, '#8d6a35'); caja(4.7, .5, 5.5, MARES, -9.6, 20.9, -.6);
      caja(5, 20, 6, CARME, 9.8, 0, -.8); caja(5.5, .5, 6.5, MARES, 9.8, 18.8, -.8); caja(4.6, 1.6, 5.6, CARME, 9.8, 20, -.8); }
    { // claustro, hoy mercado
      caja(9, 9.5, 12, MARES, -17, 0, 1); caja(9.8, .5, 12.8, TEJA, -17, 9.5, 1); caja(2.4, 4, .3, OSCURO, -15, .6, 7); rotulo('CLAUSTRE DEL CARME', 4.8, .65, null, '#5a4022', -15.1, 6.4, 7.06); rotulo('MERCAT', 3.6, .9, null, '#5a4022', -15.2, 5.5, 7.06); caja(1.3, 4, .2, C('#a5312a'), -20.2, 4, 7.05); const o = pon(new T.CylinderGeometry(.6, .6, .3, 16), OSCURO, -18.4, 6.4, 7); o.rotation.x = Math.PI / 2; for (const x of [-19.5, -17, -14.5]) caja(.8, .7, .2, OSCURO, x, 8.3, 7); }
    for (const z of [9.5]) { torno('farola', 5, .4, z, .42, 6.4, '#1d2a30'); cil(.8, 1, .5, 8, C('#cdbb95'), 5, 0, z); for (let i = 0; i < 5; i++) { const a = i * 1.257; caja(1.1, .08, .08, HIERRO, 5 + Math.cos(a) * .55, 5.7, z + Math.sin(a) * .55, -a); torno('globo', 5 + Math.cos(a) * 1.1, 5.7, z + Math.sin(a) * 1.1, .42, 1, '#fffbe9'); } torno('globo', 5, 6.7, z, .46, 1.1, '#fffbe9'); }
    plano('carme', "Església del Carme", ['port'], [13, 3.4, 33], [-5, 4.4, 30], [-1.6, 9.4, 0]); g = padre;
    for (let i = 0; i < 5; i++) { caja(1.6, 13, 1.6, CARME, -10 + i * 7, 0, 9); caja(4.6, 7, 2.2, CARME, -6.5 + i * 7, 0, 9.4); caja(1.2, 2.4, .3, C('#3f5a66'), -6.5 + i * 7, 9, 8.55); }
  }

  // ================= PONT DE SANT ROC: puerta medieval sobre el circuito =================
  let pont; {
    const p = en([puerta.x, puerta.z], Math.PI - Math.atan2(puerta.tz, puerta.tx) - Math.PI / 2); // +z mira hacia donde llegan los coches
    const mp = TOSCA.clone(), mc = MARES.clone(), mv = VERDE.clone(), mo = OSCURO.clone(); for (const m of [mp, mc, mv, mo]) m.transparent = true;
    const s = forma([[-17, 0], [17, 0], [17, 16], [9, 16], [9, 17.2], [-7, 17.2], [-7, 16.4], [-17, 16.4]]); s.holes.push(arco(new T.Path(), 0, 0, 20.6, 12.4)); muro(s, 7, mp, 0, 0, 3.5);
    for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20, b = caja(1.62, 1.5, 7.3, mc, Math.cos(a) * 11.1, 2.1 + Math.sin(a) * 11.1 - .75, 0); b.rotation.z = a - Math.PI / 2; } // dovelas
    caja(5, 14, 2, mp, -13.4, 0, 4.2); // contrafuerte
    for (const [x, a, w] of [[-13.6, 25, 6.8], [13.4, 20.5, 6.8]]) { // torres con matacanes
      caja(w, a - 16, 7, mp, x, 16, 0); for (let i = 0; i < 5; i++) for (const z of [-1, 1]) { const q = caja(.55, 2.4, 1, mc, x - w / 2 + .5 + i * (w - 1) / 4, a - 2.4, z * 3.7); q.rotation.x = z * .32; } for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const q = caja(1, 2.4, .55, mc, x + k * (w / 2 + .2), a - 2.4, -3 + i * 1.5); q.rotation.z = -k * .32; }
      caja(w + 1.9, 2, 8.9, mp, x, a, 0); }
    caja(2.3, 3.1, .4, mc, .6, 12.9, 3.6).position.y = 14.6; const n = muro(arco(new T.Shape(), 0, 0, 1.3, 2.1), .1, mo, .6, 13.6, 3.9); const te = muro(forma([[-1.5, 0], [1.5, 0], [0, .9]]), .5, mc, .6, 16.1, 4); const sr = caja(.55, 1.3, .3, mc, .6, 13.7, 3.95);
    for (const [x, y] of [[13.4, 12.2], [13.4, 7.2]]) { caja(2, 2.3, .3, mc, x, y, 3.55); caja(1.5, 1.8, .4, mv, x, y + .25, 3.6); } caja(2, 4, .3, mv, 13.6, 0, 3.6); caja(1.4, 1.2, .2, mc, 11.4, 2.6, 3.6);
    plano('pont', "Pont de Sant Roc", ['centre'], [-5, 3, 38], [3.5, 3.6, 25], [0, 10.4, 0]);
    // Se vuelve translúcido cuando pasan coches por debajo
    pont = { x: p.position.x, z: p.position.z, poner(o) { for (const m of [mp, mc, mv, mo]) m.opacity = o; } };
  }

  // ================= SANTA MARIA: gran muro ocre a la plaza y campanario octogonal =================
  {
    en(h.maria, -h.maria[2]); const OC = mat('ocre-maria', { tipo: 'piedra', map: piedra('#e3b668', '#d8a857', ['#e8be74', '#dfb060', '#e5b96c'], 6) }), RIBETE = C('#f3e3bf'), X = -11;
    caja(22, 15.5, 38, OC, 0, 0, 0); { const e = new T.ExtrudeGeometry(forma([[-11.6, 0], [11.6, 0], [0, 4]]), { depth: 38, bevelEnabled: false }); e.translate(0, 0, -19); pon(e, TEJA, 0, 15.7, 0); }
    caja(.8, .5, 38.6, RIBETE, X, 14.9, 0); caja(22.6, .5, .8, RIBETE, 0, 14.9, 19); caja(.4, .22, 38, C('#cf9c4c'), X, 9.6, 0); caja(.4, .22, 38, C('#cf9c4c'), X, 5, 0);
    { caja(.7, 9.4, 5.4, RIBETE, X, 0, -1); caja(.9, 6.4, 2.8, C('#5b3a22'), X, 0, -1); for (const k of [-1, 1]) torno('columna', X - .5, .9, -1 + k * 2.1, .38, 6.5); caja(1.6, .7, 6.2, RIBETE, X - .3, 7.4, -1); const f = muro(forma([[-2.8, 0], [2.8, 0], [0, 1.6]]), .8, RIBETE, X - .2, 9.3, -1, -Math.PI / 2); for (let i = 0; i < 3; i++) caja(2.6 - i * .7, .3, 7 - i * .7, C('#e6d6b4'), X - 1, i * .3, -1); }
    for (const z of [-14, -8, 6.5, 12.5]) { caja(.5, 3, 2.1, RIBETE, X, 10.3, z); caja(.7, 2.1, 1.3, C('#8a7248'), X, 10.7, z); } for (const z of [6.5, 12.5]) { caja(.5, 2, 1.7, RIBETE, X, 6.4, z); } { const o = pon(new T.CylinderGeometry(1, 1, .5, 18), RIBETE, X, 13.4, 15.5); o.rotation.z = Math.PI / 2; } caja(.4, 3.8, 2.6, C('#f4eee2'), X, 5.4, 16); caja(.5, 1.5, 2.2, C('#a93f35'), X - .02, 5.7, 16);
    const tx = -6.4, tz = 14.4; caja(9.2, 1, 9.2, RIBETE, tx, 15.6, tz); caja(8.6, 2.4, 8.6, MARES, tx, 16.4, tz); caja(9.6, .5, 9.6, RIBETE, tx, 18.8, tz);
    for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { torno('balaustre', tx - 4.2 + i * 1.4, 19.3, tz + k * 4.4, .3, 1.1, '#f3e3bf'); torno('balaustre', tx + k * 4.4, 19.3, tz - 4.2 + i * 1.4, .3, 1.1, '#f3e3bf'); } for (const k of [-1, 1]) { caja(9.4, .3, .6, RIBETE, tx, 20.3, tz + k * 4.4); caja(.6, .3, 9.4, RIBETE, tx + k * 4.4, 20.3, tz); }
    const oct = (r, R, a, m, y) => pon(new T.CylinderGeometry(r, R, a, 8), m, tx, y + a / 2, tz, Math.PI / 8); oct(3.4, 3.5, 2, MARES, 19.3); oct(2.4, 2.4, 6, OSCURO, 21); torno('campana', tx, 23.4, tz, .95, 1.8, '#8d6a35');
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = forma([[-1.36, 0], [1.36, 0], [1.36, 5.8], [-1.36, 5.8]]); l.holes.push(arco(new T.Path(), 0, .7, 1.5, 4)); muro(l, .6, MARES, tx + Math.sin(a) * 3.25, 21.2, tz + Math.cos(a) * 3.25, a); }
    oct(4.3, 3.6, .8, RIBETE, 27); oct(.5, 3.9, 2.2, MARES, 27.8); cil(.1, .1, 2, 5, HIERRO, tx, 29.8, tz);
    plano('maria', "Santa Maria", ['centre'], [-34, 3.4, 50], [-39, 4.6, 33], [-8, 12.6, 2]);
  }

  // ================= COSTA DE SES VOLTES: escalera central, balaustradas, palmeras y farolas =================
  {
    en([0, 0, 'cero'], 0); const GRADA = C('#f1e8d6'), CANTO = C('#a8987c'), balaustres = [];
    const banda = (a, b, ya, yb) => { // balaustrada entre dos puntos, también en pendiente
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.05)); for (let i = 0; i <= n; i++) { const f = i / n; balaustres.push([a[0] + (b[0] - a[0]) * f, ya + (yb - ya) * f, a[1] + (b[1] - a[1]) * f]); }
      for (const [y, h, w] of [[2.05, .42, 1.05], [.2, .5, 1.05]]) { const q = pon(new T.BoxGeometry(Math.hypot(l, yb - ya) + .35, h, w), BLANCO, (a[0] + b[0]) / 2, (ya + yb) / 2 + y, (a[1] + b[1]) / 2); q.rotation.set(0, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(yb - ya, l), 'YXZ'); }
    };
    // ---- Escaleras: peldaños claros con el canto oscuro, rellanos y balaustrada blanca
    for (const [a, b, ha, hb, w] of tramos) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1], u[0]], n = Math.round(l / 1.7), ry = -Math.atan2(u[1], u[0]), A = w / 2, d = l / n;
      const rell = i => l > 60 ? i % 14 > 11 : Math.abs(i - (n - 1) / 2) < 1.2, sube = [...Array(n).keys()].filter(i => !rell(i)).length; let y = ha; const ys = [];
      // Nada de la escalera pasa del borde de la acera: cada peldaño se recorta donde la calle lo pide
      const cabe = (c, o, m) => { const x = a[0] + u[0] * c + v[0] * o, z = a[1] + u[1] * c + v[1] * o; return port.P.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > m * m); };
      for (let i = 0; i < n; i++) {
        if (!rell(i)) y += (hb - ha) / sube; ys.push(y); const c = (i + .5) * d, hondo = 3.5; let lo = null, hi = null;
        for (let o = -A; o <= A + .01; o += .5) if (cabe(c, o, 13.4)) { lo ??= o; hi = o; }
        if (lo === null || hi - lo < .6) continue; const o = (lo + hi) / 2, an = hi - lo, x = a[0] + u[0] * c + v[0] * o, z = a[1] + u[1] * c + v[1] * o;
        caja(d + .02, hondo - .3, an, CANTO, x, y - hondo, z, ry); caja(d - .32, .3, an, GRADA, x + u[0] * .16, y - .3, z + u[1] * .16, ry);
      }
      for (const k of [-1, 1]) {
        const o = k * (A + .55), P = c => [a[0] + u[0] * c + v[0] * o, a[1] + u[1] * c + v[1] * o], poste = (c, y) => { const q = P(c); caja(1.7, 6.2, 1.7, BLANCO, q[0], y - 3.4, q[1], ry); torno('remate', q[0], y + 2.8, q[1], .85, 2); };
        let e = 0, f = n; while (e < n && !cabe(e * d, o, 14.4)) e++; while (f > e && !cabe(f * d, o, 14.4)) f--; if (f - e < 2) continue;
        let i0 = e, yi = e ? ys[e - 1] : ha; poste(e * d, yi);
        for (let i = e + 1; i <= f; i++) if (i === f || rell(i) !== rell(i - 1)) { banda(P(i0 * d), P(i * d), yi, ys[i - 1]); poste(i * d, ys[i - 1]); i0 = i; yi = ys[i - 1]; }
        for (let i = e; i < f; i++) { const c = P((i + .5) * d); caja(d + .05, 5, .9, BLANCO, c[0], ys[i] - 4.8, c[1], ry); } // zanca
      }
    }
    // Balaustrada a ambos lados de las curvas, abierta donde llega la escalera
    const dentro = (x, z) => x > -272 && x < -112 && z > -108 && z < 34, libre = (x, z) => tramos.every(t => t.slice(0, 2).every(q => Math.hypot(x - q[0], z - q[1]) > t[4] / 2 + 2.6));
    for (const k of [-1, 1]) for (let i = 0, P = port.P, D = 12.9 * k; i < P.length; i += 4) { const p = P[i], q = P[(i + 4) % P.length], a = [p.x - p.tz * D, p.z + p.tx * D], b = [q.x - q.tz * D, q.z + q.tx * D]; if (!dentro(p.x, p.z) || !libre(...a) || !libre(...b)) continue; const lejos = P.every((o, j) => j % 4 || (a[0] - o.x) ** 2 + (a[1] - o.z) ** 2 > 134); if (lejos && Math.hypot(a[0] - b[0], a[1] - b[1]) > .8) banda(a, b, p.y - .1, q.y - .1); }
    for (const b of balaustres) torno('balaustre', b[0], b[1] + .3, b[2], .36, 1.75);
    // Palmeras canarias
    const hoja = HOJA_G = new T.BufferGeometry(); { const v = [], n = 6; for (let i = 0; i < n; i++) { const f = q => { const t = q / n; return [t * 5.4, 1.7 * Math.sin(t * 2.5) - t * t * 2.3, .95 * Math.sin(Math.PI * Math.min(1, t * .9 + .1))]; }, a = f(i), b = f(i + 1); for (const s of [-1, 1]) v.push(a[0], a[1], 0, b[0], b[1], 0, b[0], b[1] - .4, s * b[2], a[0], a[1], 0, b[0], b[1] - .4, s * b[2], a[0], a[1] - .4, s * a[2]); } hoja.setAttribute('position', new T.Float32BufferAttribute(v, 3)); hoja.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); hoja.computeVertexNormals(); }
    const PALMA = mat('palma', { color: '#4f9a3c', side: T.DoubleSide }), hojas = [], palmeras = [[-138, -47, 9], [-161, -69, 9], [-184, -66, 8.5], [-157, -21, 9], [-134, -36, 9.5], [-125, -44, 8], [-104, -112, 9.5], [-130, -112, 9], [-148, -100, 9.5], [-94, -104, 9], [-100, -44, 9], [-196, -4, 8.5], [-204, 1, 9]];
    for (const [x, z, a] of palmeras) { if (port.P.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 190)) continue; const s0 = alt(x, z); torno('palma', x, s0, z, .56, a, '#94704a'); bola(.95, C('#a77b3f'), x, s0 + a, z); for (let i = 0; i < 13; i++) hojas.push([x, s0 + a + .3, z, i * 2.4, i < 5 ? .55 : i < 9 ? .12 : -.3]); }
    { const D = new T.Object3D(), m = new T.InstancedMesh(hoja, PALMA, hojas.length); D.rotation.order = 'YXZ'; hojas.forEach(([x, y, z, r, e], i) => { D.position.set(x, y, z); D.rotation.set(0, r, e); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.castShadow = true; m.computeBoundingSphere(); g.add(m); }
    // Farolas negras de dos brazos
    for (let i = 0, P = port.P; i < P.length; i += 34) { const p = P[i]; if (!dentro(p.x, p.z)) continue; const k = (i / 34) % 2 ? 1 : -1, x = p.x - p.tz * k * 11.6, z = p.z + p.tx * k * 11.6; if (!libre(x, z)) continue; const ry = -Math.atan2(p.tz, p.tx); torno('farola', x, p.y, z, .4, 7.1, '#1d2a30'); caja(3, .14, .14, HIERRO, x, p.y + 6.9, z, ry); for (const s of [-1, 1]) torno('globo', x + p.tx * s * 1.4, p.y + 6.7, z + p.tz * s * 1.4, .46, 1.1, '#fff3c4'); }
    const V = (...a) => new T.Vector3(...a);
    planos.unshift({ id: 'voltes', nombre: 'Costa de ses Voltes', circuitos: ['port'], dur: 7.5, sol: -30,
      curva: new T.CatmullRomCurve3([V(-266, 74, -66), V(-240, 66, -112), V(-170, 44, -150), V(-98, 17, -134)]), miras: new T.CatmullRomCurve3([V(-158, 4, -44), V(-166, 6, -46), V(-172, 9, -40), V(-176, 13, -30)]) });
    planos.push({ id: 'punta', nombre: 'Port de Maó', circuitos: ['punta'], a: new T.Vector3(h.sirena[0] - 75, 26, h.sirena[1] - 62), b: new T.Vector3(h.sirena[0] - 25, 16, h.sirena[1] - 52), mira: new T.Vector3(h.sirena[0] + 45, 0, h.sirena[1] + 32) });
  }
  // ================= ÁRBOLES DEL MERCAT hacia ses Voltes, COSTA D'EN REYNÉS y sirena =================
  // Sitio de la sirena: a la orilla, junto a la curva donde acaba la bajada de Reynés, sin pisar ninguna calle
  let SIR; {
    let punto, e = 1e9; for (const p of port.P) { const d = (p.x - h.sirena[0] + 41) ** 2 + (p.z - h.sirena[1] - 21) ** 2; if (d < e) { e = d; punto = p; } }
    let m = 1e9; for (let x = punto.x - 45; x < punto.x + 45; x += 1.5) for (let z = punto.z - 60; z < punto.z; z += 1.5) { const d = Math.hypot(x - punto.x + 4, z - punto.z); if (d < m && [port, punta].every(q => q.P.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > 19 ** 2))) { m = d; SIR = [x, z]; } }
  }
  {
    en([0, 0, 'cero'], 0); const V = (...a) => new T.Vector3(...a), HOJA = [C('#3f8a37'), C('#357a31'), C('#549c3f')], TRONCO = C('#7a5636');
    const libreVia = (x, z, d) => [port, punta].every(q => q.P.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > d * d));
    const frondoso = (x, z, k) => { const y = alt(x, z); torno('tronco', x, y - .5, z, .95 * k, 7.5 * k, '#7a5636'); for (const [a, b, c, R, i] of [[0, 10.5, 0, 4.6, 0], [3.4, 8.8, 1.2, 3.5, 1], [-3.3, 8.9, .8, 3.6, 2], [.6, 8.6, -3.4, 3.4, 1], [-.8, 8.2, 3.3, 3.2, 0], [1.4, 13.4, -.6, 3, 2]]) pon(new T.IcosahedronGeometry(R * k, 1), HOJA[i], x + a * k, y + b * k, z + c * k, a + c); };
    const m = h.mercat, co = Math.cos(m[2]), si = Math.sin(m[2]), puestos = [];
    // hilera entre el lateral del mercado y la curva de ses Voltes, con sitio para no tapar la calle
    for (const [a, b, k] of [[-20, -2, 1.3], [-19, -13, 1.25], [-14, -21, 1.15], [-4, -24, 1], [6, -24, .9]]) {
      let mejor = null; for (let u = -8; u <= 12; u += 1) for (let w = -8; w <= 8; w += 1) { const lx = a + u, lz = b + w; if (Math.abs(lx) < 20 && lz > -13 && lz < 11) continue; const x = m[0] + lx * co - lz * si, z = m[1] + lx * si + lz * co, d = u * u + w * w; if ((!mejor || d < mejor[0]) && libreVia(x, z, 15.5 + k * 1.5) && puestos.every(q => Math.hypot(q[0] - x, q[1] - z) > 7.5)) mejor = [d, x, z]; }
      if (mejor) { puestos.push([mejor[1], mejor[2]]); frondoso(mejor[1], mejor[2], k); }
    }
    // ---- Costa d'en Reynés: muralla de piedra a un lado, murete blanco y árboles al lado del mar
    const P = port.P, n = P.length, cerca = (x, z) => { let b = 0, e = 1e9; P.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < e) { e = d; b = i; } }); return b; };
    const [sx, sz] = h.sirena, i0 = cerca(sx - 330, sz + 185), i1 = cerca(sx - 62, sz + 32), lado = (i, D, y = 0) => { const p = P[(i + n) % n]; return [p.x - p.tz * D, p.y + y, p.z + p.tx * D]; };
    const libre = (q, d) => P.every(p => (p.x - q[0]) ** 2 + (p.z - q[2]) ** 2 > d * d) && punta.P.every(p => (p.x - q[0]) ** 2 + (p.z - q[2]) ** 2 > d * d);
    const tramo = (a, b, alto, f, mt) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), q = caja(l + .5, alto, f, mt, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1, (a[2] + b[2]) / 2); q.rotation.set(0, -Math.atan2(b[2] - a[2], b[0] - a[0]), Math.atan2(b[1] - a[1], l), 'YXZ'); return q; };
    for (let i = i0, j = 0; i < i1; i += 5, j++) {
      const a = lado(i, -13.6), b = lado(i + 5, -13.6); if (libre(a, 13.2) && libre(b, 13.2)) { tramo(a, b, 3.1, 1, mat('cal', { color: '#fffaf0', emissive: '#6b6258' })); }
      const c = lado(i, 14.2), d = lado(i + 5, 14.2), t = lado(i, 25); if (!libre(c, 13.6) || !libre(d, 13.6)) continue;
      const sube = Math.max(3.6, Math.min(8, alt(t[0], t[2]) - c[1] + 1)); tramo(c, d, sube + 1, 1.8, TOSCA); tramo([c[0], c[1] + sube + .2, c[2]], [d[0], d[1] + sube + .2, d[2]], .6, 2.3, MARES);
      if (j % 3 === 0) { const k = lado(i, 13.5), k2 = lado(i + 3, 13.6); for (const [u, w, R] of [[k, .3, 1.1], [k, .55, .8], [k2, .8, 1.2], [k2, .62, .7]]) pon(new T.IcosahedronGeometry(R, 1), HOJA[(j + (R > 1 ? 0 : 1)) % 3], u[0], u[1] + sube * w, u[2]).scale.y = 1.25; }
    }
    for (let i = i0 + 14, j = 0; i < i1 - 10; i += 24, j++) { const a = lado(i, -16.6); if (!libre(a, 15)) continue; const y = P[i % n].y; torno('tronco', a[0], y - 1.5, a[2], .38, 5.2, '#7a5636'); for (const [u, w, v, R] of [[0, 5.4, 0, 2.7], [1.5, 4.5, .6, 2], [-1.4, 4.6, -.6, 2.1]]) pon(new T.IcosahedronGeometry(R, 1), HOJA[(j + (R > 2.5 ? 0 : 2)) % 3], a[0] + u, y + w, a[2] + v); }
    for (let i = i0 + 26; i < i1 - 10; i += 48) { const p = P[i % n], a = lado(i, -11.4), ry = -Math.atan2(p.tz, p.tx), AZUL = C('#2c4a78'); caja(3.4, .2, 1, AZUL, a[0], a[1] + .8, a[2], ry); const e = lado(i, -11.9); caja(3.4, .8, .18, AZUL, e[0], e[1] + 1.1, e[2], ry); for (const k of [-1.3, 1.3]) caja(.16, .8, .9, HIERRO, a[0] + p.tx * k, a[1], a[2] + p.tz * k, ry); }
    { const k = f => i0 + Math.round((i1 - i0) * f), q = (f, D, y) => V(...lado(k(f), D, y)), S = y => V(SIR[0], y, SIR[1]);
      planos.push({ id: 'reynes', nombre: "Costa d'en Reynés", circuitos: ['port'], sol: -30, dur: 7, curva: new T.CatmullRomCurve3([q(.2, 1, 9), q(.45, 0, 9), q(.72, -2, 9), S(8).add(V(-16, 0, 25))]), miras: new T.CatmullRomCurve3([q(.55, -2, 0), q(.85, -4, 0), S(5), S(6.4)]) }); }
  }
  { // ---- Sirena del port: diseño propio, recostada en las rocas con un farol para guiar a las barcas
    en([...SIR, 'cero'], .1); g.scale.setScalar(1.3); const BR = C('#e88a4a'), BR2 = C('#f5c25a'), MARINO = C('#1f3d6b'), PELO = C('#23262e'), PIEL = C('#e2b48c'), RC = [C('#b99a6b'), C('#a5875a'), C('#c9ad7e')];
    for (const [x, y, z, R, i] of [[-1.5, -2, 1, 3.4, 1], [2, -2, -1, 3.3, 2], [-4.6, -1.6, 0, 2.2, 0], [4.8, -1.4, 1.4, 2, 1], [0, 1, 0, 2.9, 0], [-3, .5, .8, 2.2, 1], [2.9, .7, .4, 2.3, 2], [.6, .3, 2.6, 1.9, 1], [-1.4, .2, -2.4, 2, 2]]) pon(new T.DodecahedronGeometry(R), RC[i], x, y, z, i);
    const o = (R, m, x, y, z, a, b, c, rz = 0) => { const q = pon(new T.SphereGeometry(R, 12, 9), m, x, y, z); q.scale.set(a, b, c); q.rotation.z = rz; return q; };
    const cola = new T.CatmullRomCurve3([[-1, 4.4, .3], [.6, 4.3, .5], [2.4, 3.7, .6], [4, 4.2, .4], [4.7, 5.9, .1]].map(v => new T.Vector3(...v))); pon(new T.TubeGeometry(cola, 18, .62, 9), BR);
    for (const k of [-1, 1]) { const f = pon(new T.ConeGeometry(.75, 2.3, 5), BR2, 4.9 + k * .75, 7, 0); f.scale.z = .3; f.rotation.z = Math.PI - k * .65; }
    o(1, BR, -1.1, 4.6, .3, 1, .8, .85); o(1, BLANCO, -1.7, 5.9, .3, .74, 1.25, .62, .3); for (const y of [-.7, -.25, .2, .65]) { const k = Math.sqrt(1 - (y / 1.3) ** 2), q = pon(new T.CylinderGeometry(.77 * k, .77 * k, .2, 14), MARINO, -1.7 - y * .3, 5.9 + y, .3); q.scale.z = .85; q.rotation.z = .3; } o(.62, PIEL, -2.2, 7.7, .3, 1, 1.1, 1); o(.74, PELO, -2.35, 7.95, .1, 1, 1, 1); o(.7, PELO, -2.75, 6.7, 0, .7, 1.7, .7, -.15);
    const brazo = (a, b) => { const A = new T.Vector3(...a), B = new T.Vector3(...b); pon(new T.TubeGeometry(new T.LineCurve3(A, B), 1, .24, 7), BLANCO); o(.27, PIEL, ...b, 1, 1, 1); }; brazo([-1.4, 6.8, .4], [-.1, 8.6, .4]); brazo([-2.2, 6.6, .3], [-3.2, 4.6, .8]);
    caja(.9, 1.2, .9, C('#fff0a8'), -.1, 8.7, .4); caja(1.2, .25, 1.2, HIERRO, -.1, 8.5, .4); pon(new T.ConeGeometry(.85, .7, 4), HIERRO, -.1, 10.2, .4, Math.PI / 4);
    planos.unshift({ id: 'sirena', nombre: 'La sirena del port', circuitos: ['punta'], a: g.localToWorld(new T.Vector3(-14, 8, 17)), b: g.localToWorld(new T.Vector3(4, 6, 14)), mira: g.localToWorld(new T.Vector3(.6, 5, 0)) });
  }
  // ================= SA PUNTA: pantalanes, Club Marítim, explanada del muelle y rotonda =================
  const instancias = (geo, m, l, sombra = true) => { const D = new T.Object3D(), q = new T.InstancedMesh(geo, m, l.length); l.forEach(([x, y, z, ry, k, c], i) => { D.position.set(x, y, z); D.rotation.set(0, ry, 0); D.scale.setScalar(k || 1); D.updateMatrix(); q.setMatrixAt(i, D.matrix); if (c) q.setColorAt(i, new T.Color(c)); }); q.castShadow = sombra; q.receiveShadow = true; q.computeBoundingSphere(); g.add(q); return q; };
  const palmera = (x, y, z, a, G2 = 9) => { torno('palma', x, y, z, .46, a, '#94704a'); bola(.7, C('#a77b3f'), x, y + a, z); for (let i = 0; i < G2; i++) { const q = pon(HOJA_G.clone(), mat('palma'), x, y + a + .2, z); q.rotation.set(0, i * 2.4, i < 3 ? .55 : i < 7 ? .12 : -.3, 'YXZ'); q.scale.setScalar(.85); } };
  {
    // ---- Pantalanes con yates amarrados a ambos lados
    en([0, 0, 'cero'], 0); const TABLA = C('#c3b299'), CANTO = C('#8b8172'), cascos = [], bandas = [], cristal = [], techo = [], palos = []; let s = 5; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
    h.amarres.forEach(([x0, z0, x1, z1, libreA, libreB]) => {
      const l = Math.hypot(x1 - x0, z1 - z0), u = [(x1 - x0) / l, (z1 - z0) / l], v = [-u[1], u[0]], ry = -Math.atan2(u[1], u[0]); caja(l, .5, 3, TABLA, (x0 + x1) / 2, -.9, (z0 + z1) / 2, ry); caja(l, .9, 2.4, CANTO, (x0 + x1) / 2, -1.8, (z0 + z1) / 2, ry);
      caja(3, .5, l > 80 ? 26 : 18, TABLA, x1, -.9, z1, ry); // remate en T
      for (let c = 0; c < l; c += 11) for (const k of [-1, 1]) torno('noray', x0 + u[0] * c + v[0] * k * 1.2, -.42, z0 + u[1] * c + v[1] * k * 1.2, .3, .75, '#2b343a'); torno('boya', x1 + u[0] * 9, -3.1, z1 + u[1] * 9, 1.1, 3.4, '#e2452f'); torno('boya', x1 + u[0] * 5 + v[0] * 17, -3, z1 + u[1] * 5 + v[1] * 17, .8, 2.4, '#ffc42e');
      for (const k of [-1, 1]) for (let c = (k < 0 ? libreA : libreB) + az() * 2; c < l - 3; c += 6.2 + az() * 1.4) {
        if (az() < .13) continue; const e = .85 + az() * .45, o = k * (2.4 + 5.6 * e), x = x0 + u[0] * c + v[0] * o, z = z0 + u[1] * c + v[1] * o, r2 = -Math.atan2(v[1] * k, v[0] * k);
        cascos.push([x, -2.9, z, r2, e]); (az() < .5 ? bandas : []).push([x, -2.35, z, r2, e, az() < .6 ? '#1c3050' : '#2f6fb0']); if (az() < .78) { cristal.push([x, -2.9, z, r2, e]); techo.push([x, -2.9, z, r2, e]); } else palos.push([x, -2.9, z, r2, e]);
      }
    });
    const F = (k, y0) => { const q = new T.Shape(); q.moveTo(-5.2, -1.75 * k); q.lineTo(1.5, -1.85 * k); q.quadraticCurveTo(4.4, -1.4 * k, 6.2, 0); q.quadraticCurveTo(4.4, 1.4 * k, 1.5, 1.85 * k); q.lineTo(-5.2, 1.75 * k); q.closePath(); const e = new T.ExtrudeGeometry(q, { depth: y0, bevelEnabled: false }); e.rotateX(-Math.PI / 2); return e; };
    const cab = (x, y, w, a, f) => { const q = new T.BoxGeometry(w, a, f); q.translate(x, y, 0); return q; };
    const LACA = mat('laca', { color: '#fbfaf6', tipo: 'laca', flota: true }); instancias(F(1, 2), LACA, cascos); instancias(F(1.02, .55), mat('laca2', { color: '#fefefe', tipo: 'laca', flota: true }), bandas, false); instancias(cab(-.6, 2.6, 5, 1.2, 2.5), mat('cristal-yate', { color: '#22384c', flota: true }), cristal); instancias(cab(-1, 3.4, 4.6, .4, 2.7), LACA, techo); instancias(cab(-.4, 2.4, 3.4, .8, 2), LACA, palos); { const q = new T.CylinderGeometry(.1, .1, 13, 5); q.translate(.6, 8, 0); instancias(q, mat('palo-yate', { color: '#d9dde0', flota: true }), palos); }
  }
  {
    // ---- Club Marítim: tres alturas blancas y acristaladas contra la pared del acantilado
    en(h.club, -h.club[2]); const VID = C('#2c4a60'), GRIS = C('#d9dcdc'), L = 58;
    caja(L, 11.6, 13, C('#eef0ee'), 0, 0, -1.8); caja(L + 1, .5, 16, BLANCO, 0, 11.6, -.6);
    for (const [y, a] of [[.6, 4], [6.2, 4.2]]) { caja(L - 13, a, .3, VID, 0, y, 4.8); for (let i = 0; i <= 26; i++) caja(.16, a, .42, BLANCO, -22.5 + i * 1.73, y, 4.85); caja(L - 13, .2, .42, BLANCO, 0, y + a * .55, 4.85); }
    caja(L - 8, .45, 4, GRIS, 0, 5.3, 6); for (const y of [5.7]) baranda(0, y, 7.9, L - 8); for (let i = 0; i < 6; i++) caja(.7, 11.6, .7, BLANCO, -24 + i * 9.6, 0, 7.4);
    for (const k of [-1, 1]) { caja(6.4, 11.6, 14.4, BLANCO, k * (L / 2 - 3.2), 0, -.8); for (let i = 0; i < 4; i++) caja(4.4, .3, .3, GRIS, k * (L / 2 - 3.2), 2.4 + i * 2.5, 6.5); }
    caja(17, 3, 7, C('#f4f5f2'), -7, 12.1, -3); caja(15, 1.8, .3, VID, -7, 12.7, .6); cil(3.5, 3.5, 5.4, 24, C('#1d3f7c'), -7, 14.8, -2.6); cil(3.6, 3.6, .3, 24, C('#d9b45a'), -7, 16.4, -2.6); rotulo('CLUB MARÍTIM', 6.2, 1.3, '#1d3f7c', '#fffaf0', -7, 18.3, .96); baranda(9, 12.1, 6.9, 32); for (let i = 0; i < 7; i++) caja(1.6, 1, 1.6, C('#4d9142'), 5 + i * 3.4, 12.1, -5);
    for (let i = 0; i < 5; i++) palmera(-19 + i * 9.6, 0, 9.4, 6.2, 8);
    plano('club', 'Club Marítim', ['punta'], [-104, 30, 88], [-20, 13, 64], [-6, 6, 4]); Object.assign(planos.at(-1), { sol: 40, solx: 55, dur: 6 });
  }
  {
    // ---- Explanada al final del Moll: casa blanca de aleros de teja, árbol, motos y jardineras
    en(h.jagaro, -h.jagaro[2]); const TOLDO = C('#1f6a54');
    caja(17, 5, 12, BLANCO, 0, 0, -.6); caja(18.4, .5, 13.8, TEJA, 0, 5, -.4); caja(11, 4.6, 9, BLANCO, 2.4, 5.4, -1.4); caja(12.8, .5, 11, TEJA, 2.4, 10, -1.4); const te = pon(new T.ConeGeometry(1, 1, 4), TEJA, 2.4, 11.2, -1.4, Math.PI / 4); te.scale.set(8.6, 1.6, 7.4);
    for (let i = 0; i < 6; i++) { caja(2.1, 3.2, .3, C('#4a6d7a'), -6.6 + i * 2.6, .7, 5.45); caja(.2, 3.2, .4, BLANCO, -5.5 + i * 2.6, .7, 5.5); caja(2.1, .12, .4, BLANCO, -6.6 + i * 2.6, 2.6, 5.5); }
    for (const x of [0, 4.6]) { caja(1.6, 1.9, .3, OSCURO, x, 6.7, 3.15); } caja(5, 2.6, 4, C('#dfe7ea'), -6, 5.5, 1); for (let i = 0; i < 4; i++) caja(.2, 2.6, 4.1, BLANCO, -8.4 + i * 1.6, 5.5, 1);
    { const q = caja(9, .25, 2.6, TOLDO, 3.6, 4, 6.7); q.rotation.x = .28; } rotulo('RESTAURANT', 7, 1.1, null, '#1f6a54', 2.6, 9.1, 3.2);
    const suelo = (x, z) => { g.updateMatrixWorld(true); const w = g.localToWorld(new T.Vector3(x, 0, z)); return [port, punta].every(q => q.P.every(p => (p.x - w.x) ** 2 + (p.z - w.z) ** 2 > 200)); };
    for (const [x, z] of [[-7, 9.5], [-3, 10], [1, 10], [5, 9.5], [12, 6], [12, 1]]) if (suelo(x, z)) { caja(2.2, 1, 1, C('#eadfca'), x, 0, z); bola(.8, C('#4d9142'), x, 1.3, z); }
    const motos = ['#f08a2c', '#4a5560', '#c8332a', '#f3f0e8', '#2f6fb0', '#222a33', '#f0c23a']; motos.forEach((c, i) => { const x = -13 - (i % 2) * .4, z = -5 + i * 1.9; if (!suelo(x, z)) return; caja(2.2, .5, .55, C(c), x, .7, z); caja(.4, 1.1, .5, C(c), x + 1, .8, z); caja(.9, .25, .6, OSCURO, x - .4, 1.2, z); for (const k of [-1, 1]) { const q = cil(.45, .45, .25, 10, OSCURO, x + k * .95, .3, z); q.rotation.x = Math.PI / 2; } });
    for (const [x, z, k] of [[14, -7, 1.2], [9, -12, 1]]) if (suelo(x, z)) { torno('tronco', x, 0, z, .76 * k, 6.6 * k, '#7a5636'); for (const [a, b, c, R] of [[0, 8, 0, 3.6], [2.6, 7, 1, 2.6], [-2.4, 7.2, -.8, 2.7]]) pon(new T.IcosahedronGeometry(R * k, 1), C('#3f8a37'), x + a * k, b * k, z + c * k); }
    plano('corea', 'Final del Moll de Llevant', ['punta'], [-22, 9, 40], [-8, 6, 34], [1, 5.5, 0]); planos.at(-1).sol = -60;
  }
  {
    // ---- Rotonda de Fort de l'Eau, con sus dos grandes bloques de pisos
    en(h.rotonda, 0); const S1 = [C('#6fb552'), C('#86c566')]; cil(6.6, 6.9, .9, 28, BLANCO, 0, .1, 0); cil(6.2, 6.2, .5, 28, S1[0], 0, .7, 0); cil(3, 3.4, .5, 18, S1[1], 0, 1.1, 0);
    palmera(0, 1.4, 0, 8, 12); for (let i = 0; i < 7; i++) { const a = i * .9; bola(i % 2 ? .9 : 1.15, C(i % 2 ? '#c8557a' : '#3f8a37'), Math.cos(a) * 4.5, 1.5, Math.sin(a) * 4.5); }
    const bloque = (p, w, f, n, muro_, franja, bajo, vid) => { en(p, -p[2]); caja(w, 4, f - 2, bajo, 0, 0, 0); for (let i = 0; i < Math.floor(w / 5); i++) caja(3.4, 2.7, .3, vid, -w / 2 + 3.2 + i * 5, .4, f / 2 - .95); for (let k = 0; k < n; k++) { const y = 4 + k * 3.5; caja(w, 3.5, f - 2.6, muro_, 0, y, 0); caja(w + 1.4, 1.2, f, franja, 0, y, 0); for (const s of [-1, 1]) for (let i = 0; i < Math.floor(w / 4.2); i++) caja(2.6, 1.9, .3, vid, -w / 2 + 2.6 + i * 4.2, y + 1.3, s * (f / 2 - 1.25)); } caja(w + 1.8, .7, f + .6, franja, 0, 4 + n * 3.5, 0); caja(w * .3, 1.8, f * .4, muro_, w * .15, 4.7 + n * 3.5, 0); };
    bloque(h.maons, 58, 13, 5, C('#c98a5c'), C('#b36f45'), C('#efe3cf'), C('#e9eef0')); bloque(h.modern, 56, 13, 3, C('#7c5a50'), C('#66747f'), C('#8f3a37'), C('#a9c3d0'));
  }
  {
    // ---- Rotonda d'Abu Omar: jardín seco con estrella blanca y torre-linterna de hierro (diseño propio)
    en(h.abu, 0); const OXIDO = C('#8a4a2c'), OX2 = C('#6d3821'), GRAVA = C('#d8c49a'), CAL = C('#fbf6ea'); cil(13.2, 13.6, .9, 40, BLANCO, 0, .1, 0); cil(12.7, 12.7, .4, 40, GRAVA, 0, .75, 0);
    { const e = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, R = i % 2 ? 5.6 : 11.6; e[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } e.closePath(); const q = new T.ExtrudeGeometry(e, { depth: .2, bevelEnabled: false }); q.rotateX(-Math.PI / 2); pon(q, CAL, 0, 1.15, 0); }
    caja(6.4, 1.3, 6.4, OX2, 0, 1.2, 0); caja(5.4, .6, 5.4, OXIDO, 0, 2.5, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = new T.Vector3(x * 2.3, 3, z * 2.3), b = new T.Vector3(x * 1, 21, z * 1); pon(new T.TubeGeometry(new T.LineCurve3(a, b), 1, .34, 6), OXIDO); }
    for (const [y, w] of [[8, 4], [14, 3.1]]) caja(w, .5, w, OX2, 0, y, 0); // descansillos
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const m = forma([[-2.1, 0], [2.1, 0], [1.75, 4.6], [-1.75, 4.6]]); m.holes.push(arco(new T.Path(), 0, .4, 2.2, 3.7)); muro(m, .3, OXIDO, Math.sin(ry) * 1.95, 3.2, Math.cos(ry) * 1.95, ry); }
    bola(1, C('#ffd873'), 0, 17, 0); caja(3.4, .5, 3.4, OX2, 0, 21, 0); { const q = pon(new T.ConeGeometry(2.5, 3.4, 4), OXIDO, 0, 23.2, 0, Math.PI / 4); } cil(.1, .1, 2, 5, HIERRO, 0, 24.6, 0);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; bola(i % 2 ? 1.2 : .9, C(i % 2 ? '#4a8a3c' : '#7fa650'), Math.cos(a) * 10.2, 1.7, Math.sin(a) * 10.2); }
    planos.push({ id: 'abu', nombre: "Rotonda d'Abu Omar", circuitos: ['punta'], sol: 45, dur: 6.5, curva: new T.CatmullRomCurve3([[-26, 9, 46], [4, 9, 47], [44, 14, 30]].map(v => g.localToWorld(new T.Vector3(...v)))), miras: new T.CatmullRomCurve3([[6, 10, -8], [-2, 11, -4], [-12, 7, -14]].map(v => g.localToWorld(new T.Vector3(...v)))) });
  }
  {
    // ---- Edificio de esquina curva: ladrillo, galerías oscuras y pérgola blanca
    en(h.corba, -h.corba[2]); const LAD = C('#c08a55'), CRE = C('#efe4cd'), VID = C('#33424e'), R = 30, sect = (r, a, m, y, ang = 1.28) => pon(new T.CylinderGeometry(r, r, a, 22, 1, false, -ang / 2, ang), m, 0, y + a / 2, 13 - R);
    const cuerpo = (r, a, m, y) => { const q = new T.Shape(), n = 20, an = 1.3; for (let i = 0; i <= n; i++) { const t = -an / 2 + an * i / n; q[i ? 'lineTo' : 'moveTo'](Math.sin(t) * r, 13 - R + Math.cos(t) * r); } q.lineTo(15, -12); q.lineTo(-15, -12); q.closePath(); const e = new T.ExtrudeGeometry(q, { depth: a, bevelEnabled: false }); e.rotateX(Math.PI / 2); return pon(e, m, 0, y + a, 0); };
    cuerpo(29, 4, C('#d8cdb8'), 0); cuerpo(30, 14, CRE, 4); cuerpo(29.2, 4, CRE, 18); cuerpo(30.4, .6, BLANCO, 18); 
    const pared = (t, r, w, a, f, m, y) => caja(w, a, f, m, Math.sin(t) * r, y, 13 - R + Math.cos(t) * r, t);
    for (let i = -3; i <= 3; i++) pared(i * .17, 29.1, 3.8, 2.8, .4, VID, .5);
    for (const [t, w] of [[-.5, 6.4], [-.17, 6.4], [.32, 5.6]]) pared(t, 30, w, 12.6, .7, LAD, 4.7); for (const t of [-.5, -.17, .17, .5]) { pared(t, 30.2, 3.2, 3.4, 1.1, VID, 13); pared(t, 30.2, 3.2, 2.6, 1.1, VID, 5.6); } for (const y of [6.2, 9.9, 13.6]) for (const t of [-.58, -.41, -.26, -.08, .07, .27, .4, .6]) pared(t, 30.25, 1.1, 1.3, .7, VID, y);
    for (let i = -4; i <= 4; i++) { pared(i * .145, 30, .5, 3.8, .5, BLANCO, 18.6); } for (let i = -3; i <= 3; i++) pared(i * .18, 29.3, 3.6, 2.2, .3, VID, 19.2); { const a = new T.TorusGeometry(30.2, .45, 5, 30, 1.24); a.rotateX(Math.PI / 2); a.rotateY(-Math.PI / 2 + .62); pon(a, BLANCO, 0, 22.6, 13 - R); }
    // ---- Gasolinera de marquesina roja
    en(h.benzina, -h.benzina[2]); const ROJO = C('#d8342a'), R2 = C('#a92a22'), AS = C('#6b737b'), LUZ = mat('luz', { color: '#fffdf2', emissive: '#8a8468' }), METAL = C('#c9ced2');
    caja(43.4, .22, 20.6, AS, 0, 0, 0); for (const x of [-15, -5, 5, 15]) caja(.3, .06, 7, BLANCO, x, .22, 6.4);
    // marquesina en voladizo sobre la acera, con faja blanca y luces
    caja(40, 2.8, 13.4, ROJO, 0, 7.4, 3.2); caja(40.3, .55, 13.7, BLANCO, 0, 7.1, 3.2); caja(40.3, .5, 13.7, BLANCO, 0, 9.9, 3.2); caja(37, .4, 10.6, C('#e8e3d8'), 0, 10.2, 3.2); for (let i = 0; i < 8; i++) for (const z of [.6, 5.8]) caja(2.6, .16, 1.2, LUZ, -16.4 + i * 4.7, 6.95, z);
    rotulo('BENZINERA', 17, 2.4, null, '#ffffff', -7, 8.85, 9.98); for (const k of [-1, 1]) rotulo('BENZINERA', 9, 1.7, null, '#ffffff', k * 20.08, 8.8, 3.2, k * Math.PI / 2); for (const [x, y] of [[8, .9], [9.8, 0], [11.6, -.9]]) { const q = caja(1.1, 2.3, .2, C('#ffc42e'), x, 7.8, 9.95); q.rotation.z = -.35; }
    // surtidores sobre isletas y pilares
    for (const x of [-14.5, -4.8, 4.8, 14.5]) { caja(6.4, .5, 2.6, BLANCO, x, .2, 3.4); caja(1.5, 7, 1.5, R2, x, .3, 3.4); caja(1.56, 1, 1.56, BLANCO, x, 4.4, 3.4); for (const k of [-1, 1]) { caja(1.6, 3.2, 1.3, ROJO, x + k * 2.1, .6, 3.4); caja(1.3, 1, 1.4, C('#eef6fa'), x + k * 2.1, 2.3, 3.4); caja(1.7, .35, 1.4, BLANCO, x + k * 2.1, 3.8, 3.4); for (const w of [-1, 1]) { const m = pon(new T.TorusGeometry(.6, .09, 5, 10, Math.PI), OSCURO, x + k * 2.1, 1.7, 3.4 + w * .75, Math.PI / 2); m.rotation.z = Math.PI; } } }
    // tienda iluminada
    caja(38, 5.6, 5.4, C('#f4efe4'), 0, .2, -7.4); caja(38.6, .8, 6, ROJO, 0, 5.8, -7.4); for (let i = 0; i < 9; i++) caja(3.4, 3.2, .3, i === 4 ? C('#35505e') : C('#8fc6d8'), -16 + i * 4, .8, -4.6); caja(38, .5, .35, C('#ffc42e'), 0, 4.5, -4.6); rotulo('BOTIGA', 6, 1.1, null, '#d8342a', 0, 5.45, -4.48);
    // tótem alto junto a la calzada
    caja(3.8, 1, 1.8, BLANCO, 19.4, 0, 8.4); caja(3.2, 13.4, 1.2, ROJO, 19.4, 1, 8.4); caja(3.4, .5, 1.4, BLANCO, 19.4, 14.4, 8.4); for (const k of [-1, 1]) { for (let i = 0; i < 3; i++) caja(2.5, 1.5, .2, C('#1d2a30'), 19.4, 3 + i * 2.1, 8.4 + k * .6); for (let i = 0; i < 3; i++) caja(1.6, .5, .24, C('#ffd76a'), 19.4, 3.5 + i * 2.1, 8.4 + k * .62); const q = caja(1.5, 2.6, .24, C('#ffc42e'), 19.4, 10.4, 8.4 + k * .6); q.rotation.z = -.35; }
    // coches repostando, jardineras y papeleras
    const auto = (x, z, c, ry = 0) => { const g0 = g, q = new T.Group(); q.position.set(x, .2, z); q.rotation.y = ry; g.add(q); g = q; caja(5, 1.2, 2.3, C(c), 0, .5, 0); caja(2.8, 1, 2.1, C('#22384c'), -.2, 1.7, 0); caja(2.5, .16, 2, C(c), -.2, 2.7, 0); for (const a of [-1.6, 1.6]) for (const b of [-1.1, 1.1]) { const w = cil(.5, .5, .32, 10, OSCURO, a, .3, b); w.rotation.x = Math.PI / 2; } g = g0; };
    auto(-9.6, 6.6, '#f3f3f0'); auto(4.6, 6.8, '#2f6fb0'); auto(-4.8, .4, '#2b3340', Math.PI); auto(14.5, .3, '#e9b93a', Math.PI);
    for (const x of [-19.6, 0, 9.6]) { caja(2, 1, 1.4, C('#e6d6b8'), x, .2, 9.2); bola(.95, C('#4a8a3c'), x, 1.6, 9.2); } for (const x of [-9.7, 9.7]) cil(.5, .42, 1.4, 8, METAL, x, .3, 3.4);
    planos.push({ id: 'benzina', nombre: "Rotonda d'Abu Omar", circuitos: [], a: g.localToWorld(new T.Vector3(-24, 8, 46)), b: g.localToWorld(new T.Vector3(16, 9, 40)), mira: g.localToWorld(new T.Vector3(0, 5, 0)) });
  }
  {
    // ---- Passeig Marítim: palmeras, murete blanco, farolas y bancos asomados al puerto
    en([0, 0, 'cero'], 0); const P = punta.P, n = P.length, V = (...a) => new T.Vector3(...a), lado = (i, D, y = 0) => { const p = P[(i + n) % n]; return [p.x - p.tz * D, p.y + y, p.z + p.tx * D]; };
    const libre = (q, d) => P.every(p => (p.x - q[0]) ** 2 + (p.z - q[2]) ** 2 > d * d), cl = punta.calles.filter(c => c[0] === 'Passeig Marítim').map(c => c[1] * n), i0 = Math.round(Math.min(...cl)) - 60, i1 = Math.round(Math.max(...cl)) - 90, eL = h.escales, cima = [eL[0] + Math.sin(eL[2]) * eL[3], eL[1] - Math.cos(eL[2]) * eL[3]], paso = q => Math.hypot(q[0] - cima[0], q[2] - cima[1]) < 10, AZUL = C('#2c4a78');
    for (let i = i0; i < i1; i += 6) { const a = lado(i, 13.6), b = lado(i + 6, 13.6); if (!libre(a, 13.2) || !libre(b, 13.2) || paso(a) || paso(b)) continue; const l = Math.hypot(b[0] - a[0], b[2] - a[2]); caja(l + .4, 2.6, .9, mat('cal', { color: '#fffaf0', emissive: '#6b6258' }), (a[0] + b[0]) / 2, a[1] - .8, (a[2] + b[2]) / 2, -Math.atan2(b[2] - a[2], b[0] - a[0])); }
    for (let i = i0 + 10, j = 0; i < i1; i += 21, j++) {
      const p = P[(i + n) % n], ry = -Math.atan2(p.tz, p.tx), a = lado(i, 16.8); if (libre(a, 15.5) && !paso(a) && alt(a[0], a[2]) > p.y - 5) palmera(a[0], alt(a[0], a[2]) - .4, a[2], 7.5, 10);
      if (j % 2) { const f = lado(i + 10, 12); if (libre(f, 11.5)) { torno('farola', f[0], f[1], f[2], .4, 7.1, '#1d2a30'); caja(.14, .14, 2, HIERRO, f[0], f[1] + 6.9, f[2], ry); torno('globo', f[0], f[1] + 6.9, f[2], .5, 1.2, '#fff3c4'); } }
      else { const f = lado(i + 10, 12); if (libre(f, 11.5)) { caja(3.2, .2, 1, AZUL, f[0], f[1] + .8, f[2], ry); const e = lado(i + 10, 11.5); caja(3.2, .8, .18, AZUL, e[0], e[1] + 1, e[2], ry); } }
    }
    const k = f => Math.round(i0 + (i1 - i0) * f), q = (f, D, y) => V(...lado(k(f), D, y));
    planos.push({ id: 'passeig', nombre: 'Passeig Marítim', circuitos: ['punta'], solx: 50, sol: 30, dur: 6, curva: new T.CatmullRomCurve3([q(.1, -3, 11), q(.24, -2, 11), q(.4, -2, 13)]), miras: new T.CatmullRomCurve3([q(.38, 6, 1), q(.52, 14, -2), q(.66, 24, -6)]) });
  }
  {
    // ================= ESCALERAS DEL PASSEIG AL MOLL: tramo central, doble ida y vuelta, balaustradas y muros de piedra =================
    const [ex, ez, ro, L] = h.escales; en([ex, ez, 'cero'], -ro); const GR = C('#e6dcc8'), CA = C('#a8987c'); // +z mira al puerto
    const baluste = (a, b, ya, yb) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.max(1, Math.round(l / 1.05)); for (const [y, w] of [[1.75, .8], [.1, .8]]) { const q = pon(new T.BoxGeometry(Math.hypot(l, yb - ya) + .3, .34, w), BLANCO, (a[0] + b[0]) / 2, (ya + yb) / 2 + y, (a[1] + b[1]) / 2); q.rotation.set(0, ry, Math.atan2(yb - ya, l), 'YXZ'); } for (let i = 0; i <= n; i++) { const f = i / n; torno('balaustre', a[0] + (b[0] - a[0]) * f, ya + (yb - ya) * f + .25, a[1] + (b[1] - a[1]) * f, .32, 1.5); } };
    const pilar = (x, z, y) => { caja(1.2, 2.5, 1.2, BLANCO, x, y - .2, z); caja(1.5, .3, 1.5, BLANCO, x, y + 2.3, z); };
    const sube = (a, b, ya, yb, w, lados = [-1, 1]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1], u[0]], n = Math.round(l / 1.05), d = l / n, ry = -Math.atan2(u[1], u[0]); for (let i = 0; i < n; i++) { const c = (i + .5) * d, y = ya + (yb - ya) * (i + 1) / n; caja(d + .02, 2.6, w, CA, a[0] + u[0] * c, y - 2.9, a[1] + u[1] * c, ry); caja(d - .2, .3, w, GR, a[0] + u[0] * (c + .1), y - .3, a[1] + u[1] * (c + .1), ry); } for (const k of lados) { const o = k * w / 2; baluste([a[0] + v[0] * o, a[1] + v[1] * o], [b[0] + v[0] * o, b[1] + v[1] * o], ya, yb); } };
    // macizos de piedra escalonados
    caja(34, 5.8, 5.4, TOSCA, 0, 0, -11.7); caja(34, 11.8, 6, TOSCA, 0, 0, -17.2); caja(34, 18.8, 11, TOSCA, 0, 0, -25.6); for (const k of [-1, 1]) caja(13.2, 26, 11, TOSCA, k * 10.4, 0, -25.8);
    for (const k of [-1, 1]) caja(12.6, 5.8, 2, TOSCA, k * 10.7, 0, -8.2);
    caja(34, .3, 5.2, GR, 0, 5.8, -11.7); caja(34, .3, 5.4, GR, 0, 11.8, -17.4); caja(9, .3, 4, GR, 0, 18.8, -20.4);
    sube([0, -.4], [0, -9.2], 0, 6, 8); for (const k of [-1, 1]) { baluste([k * 4, -.4], [k * 5.2, 1.2], 0, 0); pilar(k * 5.3, 1.4, 0); pilar(k * 4, -9.2, 6); baluste([k * 4.6, -9.3], [k * 16.8, -9.3], 6, 6); pilar(k * 16.8, -9.3, 6);
      sube([k * 4.6, -12.4], [k * 14, -12.4], 6, 12, 3.8, k > 0 ? [1] : [-1]); caja(3.4, 6, 4.6, TOSCA, k * 15.4, 6, -12.6); caja(3.4, .3, 4.6, GR, k * 15.4, 11.9, -12.6); baluste([k * 13.8, -10.4], [k * 16.9, -10.4], 12, 12); pilar(k * 16.9, -10.4, 12); baluste([k * 16.9, -10.4], [k * 16.9, -19.6], 12, 12);
      sube([k * 13.4, -17.2], [k * 4.6, -17.2], 12, 19, 3.8, k > 0 ? [-1] : [1]); pilar(k * 4.4, -15.2, 19);
      baluste([k * 4.4, -20.4], [k * 16.8, -20.4], 26, 26); pilar(k * 4.2, -20.4, 26); pilar(k * 16.8, -20.4, 26); }
    baluste([-4.4, -15.2], [4.4, -15.2], 19, 19); caja(8.8, 7, 3.6, TOSCA, 0, 12, -17.2); caja(8.8, .3, 3.8, GR, 0, 18.9, -17.2); caja(7.6, 1.5, 1.2, C('#3f7f3c'), 0, 6, -13.6); caja(9, 5.6, .5, TOSCA, 0, 6, -14.4);
    sube([0, -21.6], [0, -31], 19, 26.1, 6.6); if (L > 34) { caja(9, .25, L - 31, GR, 0, 25.95, -31 - (L - 31) / 2); for (const k of [-1, 1]) for (let z = -35; z > -L + 3; z -= 7) { caja(2, .9, 2, C('#e6d6b8'), k * 6.2, 26, z); bola(1, C('#4a8a3c'), k * 6.2, 27.4, z); } }
    // casas blancas a los lados y macetones
    for (const k of [-1, 1]) { const x = k * 25.6; caja(15, 19, 12, BLANCO, x, 0, -7); caja(16, .5, 13, TEJA, x, 19, -7); for (const y of [5.4, 9.6, 13.8]) for (const dx of [-4.4, 0, 4.4]) { caja(2, 2.7, .3, OSCURO, x + dx, y, -.95); if (dx * k < 0 || y > 9) continue; caja(3, .2, 1.4, BLANCO, x + dx, y - .3, -.4); baranda(x + dx, y - .1, .25, 3); } caja(3.6, 3.6, .3, k > 0 ? C('#2f5d8c') : C('#8b949a'), x - k * 2, 0, -.95); torno('maceta', k * 9.4, 0, 1, 1.15, 1.3, '#b5623a'); bola(1, C('#4a8a3c'), k * 9.4, 1.5, 1); bola(.45, C('#d8405a'), k * 9.4 + .5, 2.2, 1.4); }
    planos.push({ id: 'escales', nombre: 'Escales del Passeig al port', circuitos: ['punta'], solx: 50, sol: 20, dur: 6, curva: new T.CatmullRomCurve3([[-10, 6, 34], [0, 7, 30], [14, 24, 44]].map(v => g.localToWorld(new T.Vector3(...v)))), miras: new T.CatmullRomCurve3([[0, 9, -10], [0, 12, -12], [0, 14, -18]].map(v => g.localToWorld(new T.Vector3(...v)))) });
  }
  {
    // ================= HOTEL del Passeig: rojo y blanco, frontón, galerías de arcos y terraza =================
    en(h.hotel, -h.hotel[2]); const ROJO = C('#c5443b'), OCRE = C('#e3b878'), VID = C('#5b7f93'), Z = 2, W = 46, MAD = C('#8a5634'); // Z: plano de la fachada
    caja(W, 5, 15, OCRE, 0, 0, Z - 7.5); { const m = forma([[-W / 2, 0], [W / 2, 0], [W / 2, 5], [-W / 2, 5]]); for (let i = 0; i < 8; i++) m.holes.push(arco(new T.Path(), -W / 2 + 3.4 + i * 5.6, 0, 3.6, 4.1)); muro(m, .8, OCRE, 0, 0, Z + .8); caja(W - 1, 4.2, .2, VID, 0, .1, Z + .02); }
    caja(W + 2, .5, 19, BLANCO, 0, 5, Z - 5.6); const T2 = Z + 3.8; { const l = W + 1.4, n = 44; for (const [y, a] of [[7.2, .35], [5.6, .3]]) caja(l, a, .7, BLANCO, 0, y, T2); for (let i = 0; i <= n; i++) torno('balaustre', -l / 2 + i * l / n, 5.8, T2, .3, 1.4); for (let i = 0; i <= 8; i++) { caja(.9, 2.1, .9, BLANCO, -l / 2 + i * l / 8, 5.5, T2); torno('jarron', -l / 2 + i * l / 8, 7.6, T2, .75, 1.6); } }
    caja(W - 2, 3.6, 14, BLANCO, 0, 5.5, Z - 7.4); for (let i = 0; i < 9; i++) { caja(3.6, 2.6, .3, VID, -20 + i * 5, 5.8, Z - .35); if (i % 2 === 0) { const q = caja(4.4, .18, 2, C('#efe3c8'), -20 + i * 5, 8.4, Z + .6); q.rotation.x = .3; } }
    caja(W - 2, 10, 14, ROJO, 0, 9.1, Z - 7.4); for (const y of [9, 13.8, 18.9]) caja(W - .6, .5, 15, BLANCO, 0, y, Z - 7.2); caja(W - 1.6, 1.2, 14.4, ROJO, 0, 19.4, Z - 7.4); caja(W - 1, .35, 15, BLANCO, 0, 20.6, Z - 7.4);
    for (const y of [9.5, 14.3]) {
      const m = forma([[-10.6, 0], [10.6, 0], [10.6, 4.4], [-10.6, 4.4]]); for (let i = 0; i < 4; i++) m.holes.push(arco(new T.Path(), -7.8 + i * 5.2, 0, 4.3, 4)); muro(m, .5, ROJO, 0, y, Z + 1.3); caja(21, 4.3, .2, BLANCO, 0, y, Z - .25);
      for (let i = 0; i < 4; i++) { const x = -7.8 + i * 5.2; caja(1.6, 2.9, .3, VID, x, y + .1, Z - .1); for (const k of [-1, 1]) caja(.8, 2.9, .3, C('#f4f6f7'), x + k * 1.25, y + .1, Z - .05); caja(4.3, .22, .5, BLANCO, x, y + 1.2, Z + 1.1); for (let j = 0; j < 7; j++) torno('balaustre', x - 1.8 + j * .6, y + .1, Z + 1.1, .24, 1.1); }
      for (let i = 0; i < 5; i++) caja(.7, 4.8, .7, BLANCO, -10.4 + i * 5.2, y - .1, Z + 1.4);
      for (const k of [-1, 1]) for (const dx of [14, 19.4]) { const x = k * dx; caja(1.7, 3, .3, VID, x, y + .1, Z - .2); for (const q of [-1, 1]) caja(.9, 3, .35, C('#f4f6f7'), x + q * 1.35, y + .1, Z - .2); caja(4.8, .4, 2.6, BLANCO, x, y - .35, Z + .8); caja(4.8, .14, .14, BLANCO, x, y + 1.3, Z + 2); for (let j = 0; j <= 10; j++) caja(.07, 1.3, .07, BLANCO, x - 2.3 + j * .46, y, Z + 2); caja(.5, 4.6, .3, BLANCO, x + k * 2.65, y - .1, Z - .2); }
    }
    muro(forma([[-11.6, 0], [11.6, 0], [0, 3.8]]), 13, BLANCO, 0, 19.2, Z + 1.7); muro(forma([[-9.6, 0], [9.6, 0], [0, 3]]), .3, ROJO, 0, 19.6, Z + 1.95);
    // pérgola, setos y rosales
    for (const x of [-4, 2, 8, 14, 20]) for (const z of [Z + 5, Z + 9.4]) caja(.35, 4, .35, MAD, x, 0, z); for (let i = 0; i < 27; i++) caja(.22, .22, 5.6, MAD, -4.4 + i * .95, 4.1, Z + 7.2); for (const z of [Z + 5, Z + 9.4]) caja(25.4, .35, .3, MAD, 8, 3.9, z);
    for (const [x, w] of [[-16, 12], [6, 24]]) caja(w, 1.2, 1.1, C('#4a8a3c'), x, 0, Z + 10.6); for (const [x, z, R] of [[-20, 8.6, 1.9], [-15.5, 9.4, 1.5], [22, 10, 1.7]]) { bola(R, C('#3f7f3c'), x, R * .8, z); for (let i = 0; i < 7; i++) bola(.28, C('#d02c46'), x + Math.cos(i * 1.7) * R * .85, R * .8 + Math.sin(i * 2.3) * R * .5, z + Math.abs(Math.sin(i * 1.7)) * R * .75); }
    planos.push({ id: 'hotel', nombre: 'Hotel del Passeig Marítim', circuitos: ['punta'], solx: 50, sol: 30, dur: 5.5, a: g.localToWorld(new T.Vector3(-34, 9, 46)), b: g.localToWorld(new T.Vector3(8, 12, 46)), mira: g.localToWorld(new T.Vector3(-1, 9.5, 0)) });
  }
  { // Vuelo sobre Cala Figuera
    const f = punta.calles.find(c => c[0] === 'Cala Figuera')[1] * punta.N, p = punta.at(f), V = (x, y, z) => new T.Vector3(p.x + x, p.y + y, p.z + z);
    planos.push({ id: 'cala', nombre: 'Cala Figuera', circuitos: ['punta'], solx: 50, sol: -20, dur: 6, curva: new T.CatmullRomCurve3([V(70, 34, -95), V(74, 28, -40), V(66, 26, 20)]), miras: new T.CatmullRomCurve3([V(4, 2, 20), V(-4, 6, 30), V(-6, 8, 70)]) });
  }
  { const o = ['club', 'escales', 'cala', 'abu', 'hotel', 'passeig', 'sirena', 'corea', 'punta'], q = o.map(i => planos.find(p => p.id === i)); for (const p of q) planos.splice(planos.indexOf(p), 1); planos.push(...q); }
  // ================= TEATRE PRINCIPAL en la Costa d'en Deià, con una Talia de diseño propio =================
  const BRONCE = mat('bronce', { color: '#5f452c', tipo: 'metal', roughness: .5, metalness: .6 }); let gente = null;
  {
    en(h.teatre, -h.teatre[2]); const F = 10, X = -7.5, W = 27, CREMA = mat('teatre', { tipo: 'piedra', map: piedra('#ecdcb9', '#cdb78c', ['#f3e6c8', '#e2cfa6', '#efdfbd'], 9) }), LISO = C('#f1e4c6'), OCRE = C('#f0bf84'), VID = C('#22384c'), MAD = C('#5b3a22');
    caja(W, 18.5, 16.5, C('#efd9ae'), X, 0, 1); // cuerpo
    // Planta baja almohadillada con tres arcos
    const b = forma([[-W / 2, 0], [W / 2, 0], [W / 2, 7.4], [-W / 2, 7.4]]); for (const x of [-8.6, 0, 8.6]) b.holes.push(arco(new T.Path(), x, 1.1, 4.6, 5.7)); muro(b, 1.1, CREMA, X, 0, F + .3);
    for (const x of [-8.6, 0, 8.6]) { caja(4.6, 5.8, .2, VID, X + x, 1.1, F - .7); caja(.25, 5.6, .3, MAD, X + x, 1.1, F - .6); caja(4.6, .25, .3, MAD, X + x, 4.2, F - .6); caja(.9, 1.3, .6, LISO, X + x, 6.3, F + .45); }
    for (let i = 1; i < 7; i++) for (const x of [-12.9, -4.3, 4.3, 12.9]) caja(1.2, .1, .12, C('#cdb78c'), X + x, i * 1.02, F + .34); // juntas
    for (let i = 0; i < 3; i++) caja(W + 1 - i, .37, 3.6 - i * 1.1, LISO, X, i * .37, F + 1.9 - i * .5); // escalones
    caja(W + 1, .55, 1.6, LISO, X, 7.4, F + .3); // imposta
    // Dos plantas de balcones con balaustrada, pilastras y cornisas
    for (const [y, a, bal] of [[8, 4.4, true], [14.1, 3, true]]) {
      const m = forma([[-W / 2, 0], [W / 2, 0], [W / 2, y < 10 ? 5.6 : 4.5], [-W / 2, y < 10 ? 5.6 : 4.5]]); for (const x of [-8.6, 0, 8.6]) { const v = new T.Path(); v.moveTo(x - 1.45, .5); v.lineTo(x - 1.45, .5 + a); v.lineTo(x + 1.45, .5 + a); v.lineTo(x + 1.45, .5); v.closePath(); m.holes.push(v); } muro(m, .9, CREMA, X, y, F);
      for (const x of [-8.6, 0, 8.6]) {
        caja(2.9, a, .2, VID, X + x, y + .5, F - .7); caja(.18, a, .3, MAD, X + x, y + .5, F - .62); caja(2.9, .18, .3, MAD, X + x, y + a * .62, F - .62);
        for (const k of [-1, 1]) caja(.45, a + .5, .35, LISO, X + x + k * 1.7, y + .4, F + .1); caja(4.4, .4, .8, LISO, X + x, y + a + .7, F + .25);
        if (bal) { caja(3.8, .25, .9, LISO, X + x, y + .15, F + .35); caja(3.8, .22, .7, LISO, X + x, y + 1.75, F + .45); for (let i = 0; i < 7; i++) torno('balaustre', X + x - 1.5 + i * .5, y + .4, F + .45, .2, 1.35, '#f3e6c8'); }
      }
      for (const x of [-12.9, -4.3, 4.3, 12.9]) { caja(1.3, y < 10 ? 5.5 : 4.4, .55, LISO, X + x, y, F + .1); caja(1.7, .4, .75, LISO, X + x, y + (y < 10 ? 5 : 3.9), F + .15); }
      caja(W + 1.2, .75, 2, LISO, X, y < 10 ? 13.4 : 18.4, F + .1);
    }
    muro(forma([[-.95, 1.9], [.95, 1.9], [.95, .75], [.6, .2], [0, -.15], [-.6, .2], [-.95, .75]]), .4, LISO, X, 13, F + 1.45); muro(forma([[-.65, 1.6], [.65, 1.6], [.65, .8], [.4, .45], [0, .2], [-.4, .45], [-.65, .8]]), .4, C('#b9985e'), X, 13, F + 1.55); caja(1.7, .35, .5, LISO, X, 14.95, F + 1.2); for (const k of [-.6, 0, .6]) caja(.3, .4, .4, LISO, X + k, 15.25, F + 1.2); for (const k of [-1, 1]) { const q = pon(new T.TorusGeometry(.75, .16, 5, 10, Math.PI), LISO, X + k * 1.15, 13.9, F + 1.2); q.rotation.z = k * -1.57; } // escudo
    caja(W - 1, 1.7, .8, CREMA, X, 19.1, F - .3); caja(W, .35, 1.3, LISO, X, 20.8, F - .2); caja(9, 1.5, .8, CREMA, X, 21.1, F - .3); caja(9.8, .35, 1.3, LISO, X, 22.6, F - .2); caja(W - .4, .3, 16, C('#d9a986'), X, 18.5, .8);
    for (const x of [-4.3, 4.3]) { caja(.14, .14, 2, HIERRO, X + x, 8.4, F + 1.4); torno('globo', X + x, 7.2, F + 2.3, .5, 1.1, '#fff0b8'); }
    // Ala moderna, ocre y con ventanales verticales
    caja(15, 17.5, 14.5, OCRE, 13.5, 0, .3); caja(15.8, .6, 15.4, LISO, 13.5, 17.5, .3); for (const [x, y, a] of [[10.6, 7.5, 8.2], [16.2, 7.5, 8.2], [10.6, 2.2, 3], [16.2, 2.2, 3]]) { caja(3, a + .5, .3, C('#8d6a48'), x, y - .25, 7.6); caja(2.4, a, .4, VID, x, y, 7.65); }
    // Pedestal, barandilla y banderola
    caja(5, 2.6, 3, MARES, 8.8, 0, F + 2.2); caja(5.5, .3, 3.4, LISO, 8.8, 2.6, F + 2.2); caja(8, 1.5, 1, MARES, 15, 0, F + 3); caja(8, .22, 1.3, LISO, 15, 1.5, F + 3);
    cil(.12, .12, 11, 6, HIERRO, 5.2, 0, F + 2.4); { const t = lienzo(256, 1024, (c, w, a) => { c.fillStyle = '#7c1f26'; c.fillRect(0, 0, w, a); c.fillStyle = '#c65a3a'; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(40 + j * 60 + (i % 2) * 28 - 14, 60 + i * 50, 20, Math.PI, 0); c.fill(); } c.fillStyle = '#fff3dc'; c.textAlign = 'center'; c.font = '700 58px Georgia,serif'; ['TEATRE', 'PRINCIPAL', 'DE MAÓ'].forEach((q, i) => { let k = 60; do c.font = `700 ${k -= 2}px Georgia,serif`; while (c.measureText(q).width > w * .86); c.fillText(q, w / 2, 560 + i * 90); }); }); pon(new T.PlaneGeometry(2.3, 8.6), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }), 6.5, 6.6, F + 2.4); }
    // Talia, musa de la comedia: túnica plisada, corona de hiedra y la máscara sonriente en alto
    { const x = 8.8, y = 2.9, z = F + 2.2; const o = (R, m, a, b, c, sx = 1, sy = 1, sz = 1, rz = 0) => { const q = pon(new T.SphereGeometry(R, 14, 10), m, x + a, y + b, z + c); q.scale.set(sx, sy, sz); q.rotation.z = rz; return q; };
      const tu = [[1.35, 0], [1.25, .3], [.95, 1.4], [.88, 2.4], [.98, 3.1], [.66, 3.7], [.74, 4.5], [.72, 5], [.34, 5.4], [.22, 5.8]].map(p => new T.Vector2(...p)), ge = new T.LatheGeometry(tu, 28), A = ge.attributes.position; for (let i = 0; i < A.count; i++) { const Y = A.getY(i), an = Math.atan2(A.getZ(i), A.getX(i)), k = 1 + .1 * Math.sin(an * 9 + Y) * Math.max(0, 1 - Y / 3.8); A.setXYZ(i, A.getX(i) * k + (Y > 2 ? .12 : 0) * Math.sin(Y), Y, A.getZ(i) * k * .8); } ge.computeVertexNormals(); pon(ge, BRONCE, x, y, z);
      o(.52, BRONCE, .1, 6.25, .05, .88, 1.1, .95); o(.3, BRONCE, .1, 6.45, -.55); const co = pon(new T.TorusGeometry(.5, .1, 6, 16), C('#7f7a3c'), x + .1, y + 6.5, z); co.rotation.x = Math.PI / 2 - .2;
      const br = (...v) => pon(new T.TubeGeometry(new T.CatmullRomCurve3(v.map(a => new T.Vector3(x + a[0], y + a[1], z + a[2]))), 12, .19, 8), BRONCE); br([.6, 5, 0], [1.4, 5.3, .4], [1.7, 6.5, .7]); br([-.6, 5, 0], [-1.25, 4.1, .2], [-.75, 3.3, .75]);
      const ma = pon(new T.SphereGeometry(.85, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), C('#c9a45a'), x + 1.75, y + 7.1, z + .7); ma.rotation.x = Math.PI / 2; ma.scale.set(.85, .5, 1.05); for (const k of [-1, 1]) { const oj = pon(new T.SphereGeometry(.14, 8, 6), OSCURO, x + 1.75 + k * .28, y + 7.3, z + 1.08); oj.scale.y = .6; } const bo = pon(new T.TorusGeometry(.33, .08, 6, 12, Math.PI), OSCURO, x + 1.75, y + 6.95, z + 1.06); bo.rotation.z = Math.PI; }
    plano('teatre', 'Teatre Principal', ['centre'], [22, 5, 38], [2, 8, 41], [-1, 10.5, 8]);
  }
  // ================= ARAUCÀRIA de la Plaça d'Espanya, frente al Mercat des Peix =================
  {
    en([0, 0, 'cero'], 0); const m = h.mercat, x = m[0] - 60, z = m[1] + 19.5; // al otro lado de la calzada, frente al mercado
    const y = alt(x, z), rama = new T.BufferGeometry(), v = [], n = 7; // rama de araucaria: abanico plano que cae y se levanta en la punta
    for (let i = 0; i < n; i++) { const f = q => { const t = q / n; return [t, -.16 * Math.sin(t * 3.1) + .16 * t * t, (.05 + .2 * Math.sin(Math.PI * Math.min(1, t * .82 + .12))) * (q % 2 ? 1 : .72)]; }, a = f(i), b = f(i + 1); for (const s of [-1, 1]) v.push(a[0], a[1] + .05, 0, b[0], b[1] + .05, 0, a[0], a[1] - .03, a[2] * s, b[0], b[1] + .05, 0, b[0], b[1] - .03, b[2] * s, a[0], a[1] - .03, a[2] * s); }
    rama.setAttribute('position', new T.Float32BufferAttribute(v, 3)); rama.computeVertexNormals();
    const pt = [[1.5, 0], [1.1, .8], [.95, 3], [.75, 12], [.4, 21], [.08, 27]].map(p => new T.Vector2(...p)); pon(new T.LatheGeometry(pt, 10), C('#6b4022'), x, y - .3, z);
    const L = [], D = new T.Object3D(); D.rotation.order = 'YXZ'; for (let k = 0; k < 13; k++) { const f = k / 12, r = 7.6 * (1 - f) ** .8 + .9, q = f > .8 ? 5 : 6; for (let i = 0; i < q; i++) L.push([y + 6.5 + f * 20, k * .52 + i * 6.283 / q, r, -.06 + f * .55]); }
    const I = new T.InstancedMesh(rama, mat('araucaria', { color: '#3f8048', tipo: 'hoja', side: T.DoubleSide }), L.length); L.forEach(([Y, a, r, e], i) => { D.position.set(x, Y, z); D.rotation.set(0, a, e); D.scale.set(r, r, r * 1.15); D.updateMatrix(); I.setMatrixAt(i, D.matrix); }); I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); g.add(I);
    for (let i = 0; i < 14; i++) { const a = i * 6.283 / 14; caja(1.35, .55, .7, MARES, x + Math.cos(a) * 3, y - .05, z + Math.sin(a) * 3, -a + Math.PI / 2); } cil(2.9, 2.9, .3, 18, C('#7a5636'), x, y, z);
    const V = (a, b, c) => new T.Vector3(x + a, y + b, z + c); planos.push({ id: 'araucaria', nombre: "Plaça d'Espanya", circuitos: ['port'], dur: 6, sol: 40, a: V(-26, 23, 40), b: V(-8, 21, 42), mira: V(17, 8, -8) });
  }
  // ================= MERCADILLO de los sábados cruzando s'Esplanada =================
  {
    en([0, 0, 'cero'], 0); const P = centre.P, N = P.length, i0 = Math.round(centre.mercat[0] * N), i1 = Math.round(centre.mercat[1] * N), lona = [], pata = [], mesa = [], falda = [], genero = [], ban = [], gen = []; let s = 77; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
    const lejos = (x, z, d, i) => P.every((p, j) => Math.abs(j - i) < 14 || (p.x - x) ** 2 + (p.z - z) ** 2 > d * d) && arboles.every(([a, b]) => (a - x) ** 2 + (b - z) ** 2 > 20);
    const PALETA = ['#e5392f', '#ffb01f', '#4aa84e', '#f2e2c0', '#2f7fc4', '#7c4fa3', '#ff8a1f', '#d9482b', '#f6e04a'];
    for (let i = i0 + 2; i < i1 - 2; i += 1) for (const k of [-1, 1]) {
      const p = P[i], D = 17.6 + az() * .8, x = p.x - p.tz * k * D, z = p.z + p.tx * k * D, ry = -Math.atan2(p.tz, p.tx) + (k > 0 ? 0 : Math.PI), y = alt(x, z); if (!lejos(x, z, 17.2, i) || lona.some(o => (o[0] - x) ** 2 + (o[2] - z) ** 2 < 104)) continue;
      const c = Math.cos(ry), sn = Math.sin(ry), R = (a, b) => [x + a * c + b * sn, z - a * sn + b * c], color = ['#fbfaf4', '#fbfaf4', '#fffdf6', '#3a3f45', '#fbfaf4', '#d9482b', '#2f7fc4'][az() * 7 | 0];
      lona.push([x, y + 5.1, z, ry, color]); for (const a of [-4.4, 4.4]) for (const b of [-2.6, 2.6]) { const q = R(a, b); pata.push([q[0], y + 2.5, q[1]]); }
      const q = R(0, -1.6); mesa.push([q[0], y + 1.5, q[1], ry, '#8a5a33']); falda.push([...(() => { const f = R(0, -2.75); return [f[0], y + .75, f[1]]; })(), ry, ['#f2e2c0', '#e8d2a4', '#c9d8de'][az() * 3 | 0]]);
      const ropa = az() < .4, base = az() * PALETA.length | 0; if (ropa) for (let a = -3.8; a <= 3.8; a += .62) { const w = R(a, .6); genero.push([w[0], y + 2.9, w[1], ry, PALETA[(base + (az() * 4 | 0)) % PALETA.length], .5, 2.3, 1.5]); }
      for (let a = -3.7; a <= 3.7; a += .82) for (const b of [-2.2, -1.2]) { const w = R(a + az() * .2, b); genero.push([w[0], y + 1.85, w[1], ry, PALETA[(base + Math.floor((a + 4) / 2)) % PALETA.length], .7, .35 + az() * .5, .8]); }
      for (const b of az() < .6 ? [2.2, -3.9] : [2.2]) { const w = R(az() * 6 - 3, b); if (b > 0 || Math.min(...P.map(p => (p.x - w[0]) ** 2 + (p.z - w[1]) ** 2)) > 170) gen.push([w[0], y, w[1], az() * 6]); }
    }
    // Banderitas de lado a lado de la calle
    const F = ['#e5392f', '#ffc42e', '#fff', '#2f7fc4', '#4aa84e']; for (let i = i0 + 8, j = 0; i < i1; i += 24, j++) { const p = P[i], r = -Math.atan2(p.tz, p.tx); for (const k of [-1, 1]) { const x = p.x - p.tz * k * 13.4, z = p.z + p.tx * k * 13.4; cil(.13, .16, 9.5, 6, BLANCO, x, p.y, z); }
      for (let q = -11; q <= 11; q++) { const o = q * 1.18, y = p.y + 9.2 - 1.7 * (1 - (q / 11.5) ** 2); ban.push([p.x - p.tz * o, y, p.z + p.tx * o, r + Math.PI / 2, F[(q + 11 + j) % 5]]); } }
    const D = new T.Object3D(), I = (ge, m, l, sombra, f) => { const q = new T.InstancedMesh(ge, m, l.length); l.forEach((o, i) => { D.position.set(o[0], o[1], o[2]); D.rotation.set(0, o[3] || 0, 0); D.scale.set(1, 1, 1); f?.(o); D.updateMatrix(); q.setMatrixAt(i, D.matrix); if (typeof o[4] === 'string') q.setColorAt(i, new T.Color(o[4])); }); q.castShadow = sombra; q.receiveShadow = true; q.computeBoundingSphere(); g.add(q); return q; };
    const lo = new T.BufferGeometry(), e = [[-5, 0, 3.2], [5, 0, 3.2], [5, 1.6, 0], [-5, 1.6, 0], [-5, 0, -3.2], [5, 0, -3.2]], tri = [0, 1, 2, 0, 2, 3, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2], fa = []; for (const a of tri) fa.push(...e[a]); for (const z of [3.2, -3.2]) for (const a of [[-5, 0], [-5, -.6], [5, -.6], [-5, 0], [5, -.6], [5, 0]]) fa.push(a[0], a[1], z); lo.setAttribute('position', new T.Float32BufferAttribute(fa, 3)); lo.computeVertexNormals();
    const B = (n, x = {}) => mat(n, { color: '#fff', tipo: 'laca', roughness: .85, ...x }), uno = new T.BoxGeometry(1, 1, 1);
    I(lo, B('lona', { side: T.DoubleSide }), lona, true); I(new T.CylinderGeometry(.09, .09, 5.2, 5), C('#c9ced2'), pata, false); I(new T.BoxGeometry(9, .2, 2.4), B('mesa'), mesa, true); I(new T.BoxGeometry(9, 1.5, .12), B('falda'), falda, false); I(uno, B('genero'), genero, true, o => D.scale.set(o[5], o[6], o[7]));
    const tr = new T.BufferGeometry(); tr.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, -1.25, .15], 3)); tr.computeVertexNormals(); I(tr, new T.MeshBasicMaterial({ side: T.DoubleSide }), ban, false);
    gente = l => { const ro = ['#e5392f', '#2f7fc4', '#f2e2c0', '#ffb01f', '#4aa84e', '#ffffff', '#1f3d6b', '#d98fb0'], pi = ['#e2b48c', '#c98f66', '#f0c8a4', '#8a5a3c'], pe = ['#2b2018', '#5b3a22', '#b98d50', '#8d8d8d', '#1c1c20']; const c = l.map(([x, y, z, r], i) => [x, y + 1.95, z, r, ro[i * 5 % 8]]), p = l.map(([x, y, z, r], i) => [x, y + .65, z, r, ['#26364a', '#5b6470', '#8a6b45', '#1f2226'][i % 4]]), k = l.map(([x, y, z, r], i) => [x, y + 3.1, z, r, pi[i % 4]]), t = l.map(([x, y, z, r], i) => [x, y + 3.24, z, r, pe[i * 3 % 5]]);
      I(new T.CapsuleGeometry(.5, .8, 3, 8), B('gente'), c, true, () => D.scale.set(1, 1, .72)); I(new T.CylinderGeometry(.42, .36, 1.3, 8), B('gente'), p, true); I(new T.SphereGeometry(.4, 10, 8), B('gente'), k, true); I(new T.SphereGeometry(.44, 10, 6, 0, 6.3, 0, 1.7), B('gente'), t, false); };
    gente(gen);
    // Gente, bancos y macetas en la Plaça d'Espanya
    { const m = h.mercat, co = Math.cos(m[2]), si = Math.sin(m[2]), l = [], Q = (a, b) => [m[0] + a * co - b * si, m[1] + a * si + b * co], ok = q => port.P.every(p => (p.x - q[0]) ** 2 + (p.z - q[1]) ** 2 > 178); for (let a = -22; a <= 44; a += 5.5) for (const b of [13.5, 17]) { const q = Q(a, b), y = alt(...q); if (!ok(q)) continue; if (b === 13.5) { torno('maceta', q[0], y, q[1], .95, 1, '#3f4448'); const f = pon(new T.IcosahedronGeometry(.95, 1), C('#4f9a3c'), q[0], y + 1.5, q[1]); f.scale.y = .8; } else l.push([q[0], y, q[1], az() * 6]); } if (l.length) gente(l); }
    const c = f => P[Math.round(i0 + (i1 - i0) * f)], V = (f, a, b) => { const p = c(f); return new T.Vector3(p.x - p.tz * a, p.y + b, p.z + p.tx * a); };
    planos.push({ id: 'mercadillo', nombre: "Mercadillo de s'Esplanada", circuitos: ['centre'], dur: 6.5, sol: 35, curva: new T.CatmullRomCurve3([V(-.2, 2, 20), V(.06, 3, 15), V(.32, 1, 13)]), miras: new T.CatmullRomCurve3([V(.25, 0, 2), V(.52, 0, 2), V(.8, 0, 2)]) });
  }
  // ================= AUTORITAT PORTUÀRIA, al pie de ses Voltes =================
  {
    en(h.autoritat, -h.autoritat[2]); const F = 11, W = 84, CREMA = C('#e3c4a0'), LISO = C('#f6ead2'), ZOC = C('#a4573a'), VID = C('#22384c'), MARCO = C('#1f3f38');
    caja(W - 13, 10.6, 22, CREMA, 6.5, 0, 0); caja(13, 6.2, 22, CREMA, -35.5, 0, 0); caja(W + .4, 1.1, 22.5, ZOC, 0, 0, 0); caja(W - 12, .5, 23.4, LISO, 6.5, 10.4, 0);
    { const s = forma([[-12.2, 0], [12.2, 0], [0, 3.6]]), q = new T.ExtrudeGeometry(s, { depth: W - 12, bevelEnabled: false }); q.translate(0, 0, -(W - 12) / 2); const r = pon(q, TEJA, 6.5, 10.9, 0, Math.PI / 2); r.receiveShadow = true; }
    // terraza con balaustrada y banderas
    caja(13.6, .5, 22.6, LISO, -35.5, 6.1, 0); for (const z of [-10.8, 10.8]) { caja(13.4, .3, .6, LISO, -35.5, 8.4, z); for (let i = 0; i < 17; i++) torno('balaustre', -41.4 + i * .74, 6.6, z, .26, 1.8, '#f6ead2'); } caja(.6, .3, 21.6, LISO, -41.9, 8.4, 0); for (let i = 0; i < 26; i++) torno('balaustre', -41.9, 6.6, -10 + i * .8, .26, 1.8, '#f6ead2');
    [['#1f4aa8'], ['#c8202c', '#f6c21c', '#c8202c'], ['#f6c21c', '#c8202c', '#f6c21c', '#c8202c']].forEach((f, i) => { const x = -36 + i * 2.2; cil(.08, .1, 7, 6, BLANCO, x, 6.6, -4); f.forEach((c, j) => caja(2, 1.4 / f.length, .08, C(c), x + 1.1, 12 + 1.4 - (j + 1) * 1.4 / f.length, -4)); });
    const hueco = (x, y, w, a, n) => { caja(w + .9, a + .9, .3, LISO, x, y - .45, F + .05); caja(w, a, .3, VID, x, y, F + .18); for (let i = 0; i <= n; i++) caja(.16, a, .2, MARCO, x - w / 2 + i * w / n, y, F + .32); caja(w, .16, .2, MARCO, x, y + a * .66, F + .32); };
    for (const [x, w, n] of [[-35, 7.6, 5], [-23, 6.4, 4], [-11.5, 6.4, 4], [16, 5, 3], [27, 4, 3], [36, 4, 3]]) hueco(x, 1.7, w, 3.2, n);
    for (const [x, w, n] of [[-23.5, 7, 5], [-15.5, 2, 1], [-11, 2, 1], [-3.8, 4.2, 3], [2.6, 1.8, 1], [6.2, 1.8, 1], [13, 5.2, 4], [20, 4.4, 4], [25.2, 1.4, 1], [27.6, 1.4, 1], [32.6, 3.6, 3], [38.4, 2.4, 2]]) hueco(x, 6.9, w, 2.4, n);
    caja(3.4, 5.4, .3, LISO, -4.2, 0, F + .1); caja(2.4, 4.7, .3, VID, -4.2, .2, F + .22); caja(.14, 4.7, .2, MARCO, -4.2, .2, F + .36); caja(5.6, 5.2, .3, LISO, 5.4, 0, F + .1); caja(4.7, 4.6, .3, MARCO, 5.4, .2, F + .22); for (let i = 1; i < 9; i++) caja(4.7, .08, .1, HIERRO, 5.4, .2 + i * .5, F + .4);
    caja(1.7, .9, .25, C('#c98f66'), -4.2, 5.6, F + .15); rotulo('PORT DE MAÓ', 9.5, 1.25, null, '#26404f', 11.8, 5.95, F + .3); rotulo('Autoritat Portuària', 9.5, .85, null, '#26404f', 22.6, 5.95, F + .3); { const q = pon(new T.CylinderGeometry(.75, .75, .15, 20), C('#2f7fc4'), 6, 6, F + .25); q.rotation.x = Math.PI / 2; }
    for (const [x, a] of [[14, 6], [17, 7.5], [19, 5], [30, 7]]) { cil(.06, .09, a, 5, C('#d9dde0'), x, 13, -1); for (const k of [.6, .8]) caja(1.1, .07, .07, C('#d9dde0'), x, 13 + a * k, -1); } caja(2.2, 3.4, 1.6, CREMA, -8, 12.4, -2); caja(2.7, .4, 2, TEJA, -8, 15.8, -2);
    for (const x of [-14, 1]) { torno('maceta', x, 0, F + 5.4, 1.1, 1.1, '#3f4448'); const f = pon(new T.IcosahedronGeometry(1, 1), C('#4f9a3c'), x, 1.6, F + 5.4); f.scale.y = .75; } for (const x of [10, 24, 38, -30]) palmera(x, 0, F + 5.4, 11, 11);
    plano('autoritat', 'Autoritat Portuària', ['port'], [-44, 8, 46], [-18, 9, 48], [-6, 6, 8]);
  }
  // ================= PLAÇA DE LA MIRANDA: parque infantil, árboles grandes y mirador =================
  {
    en(h.miranda, -h.miranda[2]); const c = (w, a, f, col, x, y, z, ry = 0) => caja(w, a, f, C(col), x, y, z, ry);
    caja(30, .3, 24, mat('losa-mir', { color: '#c4bfb4', tipo: 'losa' }), 0, -.1, 0); // enlosado
    const suelo = (r, sx, col, x, z, k) => { const q = pon(new T.CylinderGeometry(r, r, .1, 24), mat('goma' + col, { color: col, tipo: 'arena' }), x, .28 + k * .012, z); q.scale.x = sx; }; caja(24, .12, 15, mat('goma-v', { color: '#5fa88c', tipo: 'arena' }), 1, .2, 1); for (const [r, sx, col, x, z] of [[3.4, 1.5, '#d99a4e', 6, 4.4], [2.2, 1.6, '#c96a5a', -5.5, 5.2], [1.7, 1.3, '#d99a4e', -7, -2.6], [2, 1.5, '#c96a5a', 6.6, -3.6]]) suelo(r, sx, col, x, z, 1 + (x + 9) / 9);
    // Barco pirata de juegos, de diseño propio: casco negro con olas, torres de colores, vela y tobogán
    { const X = 1.5, Z = -.4, casco = forma([[-4.6, 2.6], [-3.6, .5], [3.2, .5], [5.4, 3.1], [3.2, 2.5], [-3.4, 2.4]]); for (const k of [-1.7, 1.7]) { muro(casco, .22, C('#23262e'), X, .25, Z + k + .1); const o = forma([[-3.4, .5], [-3.2, 1.3], [-2.4, .9], [-2, 1.5], [-1.2, .9], [-.8, 1.5], [0, .9], [.4, 1.5], [1.2, .9], [1.6, 1.4], [2.6, .5]]); muro(o, .12, C('#2f6fd0'), X, .25, Z + k + (k > 0 ? .2 : -.1)); for (const x of [-1.2, .4, 2]) { const q = pon(new T.CylinderGeometry(.33, .33, .1, 14), C('#ffc42e'), X + x, 2.4, Z + k + (k > 0 ? .2 : -.2)); q.rotation.x = Math.PI / 2; } }
      c(7, .2, 3.3, '#b98d50', X - .2, 2.6, Z); for (const x of [-3.2, 0, 3.2]) for (const z of [-1.5, 1.5]) cil(.12, .12, 6, 6, C('#8d949b'), X + x, .2, Z + z);
      for (const z of [-1.6, 1.6]) { c(2.9, 1.5, .16, '#e5392f', X - 1.6, 2.8, Z + z); c(2.9, 1.5, .16, '#f2dfb0', X + 1.6, 2.8, Z + z); } c(.16, 1.5, 3, '#2f7fc4', X + 3.3, 2.8, Z);
      { const t = pon(new T.ConeGeometry(2.5, 1.9, 4), C('#d9382e'), X - 1.6, 7.1, Z, Math.PI / 4); t.castShadow = true; const u = pon(new T.ConeGeometry(2.1, 1.5, 4), C('#2f7fc4'), X + 1.7, 6.9, Z, Math.PI / 4); }
      const vela = new T.Shape(); vela.moveTo(0, 0); vela.quadraticCurveTo(2.2, 1.6, 0, 4.4); vela.quadraticCurveTo(-.7, 2.2, 0, 0); muro(vela, .12, C('#f7efdc'), X + 3.6, 3, Z + 1.75);
      const to = c(4.6, .18, 1.5, '#c9ced2', X - 5.4, 1.5, Z); to.rotation.z = .52; for (const k of [-.75, .75]) { const q = c(4.6, .5, .12, '#e5392f', X - 5.4, 1.5, Z + k); q.rotation.z = .52; } { const r = c(3, .12, 1.3, '#b98d50', X + 5, 1.3, Z); r.rotation.z = -.75; } for (let i = 0; i < 4; i++) { const a = pon(new T.TorusGeometry(.95, .08, 6, 14, Math.PI), C('#8d949b'), X - 3.4 + i * .1, 4.4, Z); a.rotation.y = Math.PI / 2; } }
    // Balancín y muelles
    { const b = c(5.4, .22, .5, '#b98d50', -7, 1.1, 5); b.rotation.z = .16; cil(.3, .45, 1, 8, C('#3f4448'), -7, .2, 5); for (const [x, y, col] of [[-9.4, 1, '#e5392f'], [-4.6, 1.7, '#2f7fc4']]) { c(.9, .9, .2, col, x, y - .25, 5); } for (const [x, z, col] of [[-8.5, -3.6, '#ffc42e'], [9.6, 1, '#4aa84e']]) { cil(.22, .22, .8, 8, C('#8d949b'), x, .2, z); const q = c(1.9, .8, .4, col, x, 1, z); c(.6, .8, .4, col, x + .8, 1.6, z); } }
    // Bancos corridos de madera, murete y barandilla de cristal
    for (const [x, z, w, ry] of [[-11.8, 1, 13, Math.PI / 2], [1, -8.2, 20, 0]]) { caja(w, .35, 1.3, C('#7a5636'), x, .9, z, ry); for (let i = -1; i <= 1; i++) { const q = i * w * .4; caja(.5, .9, 1.1, C('#5b3a22'), x + (ry ? 0 : q), 0, z + (ry ? q : 0), ry); } }
    const CR = new T.MeshLambertMaterial({ color: '#bfe0e6', tipo: 'vidrio', transparent: true, opacity: .32 }); caja(25, .9, .8, MARES, 1, 0, 9.6); caja(25, 1.7, .1, CR, 1, .9, 9.6); caja(25, .12, .2, C('#c9ced2'), 1, 2.6, 9.6); for (let i = 0; i <= 8; i++) caja(.12, 1.8, .12, C('#c9ced2'), -11.5 + i * 3.12, .9, 9.6);
    { const x = 13.6, z = -4; caja(5, 4.2, 9, CR, x + 1, 0, z); caja(5.4, .4, 9.6, HIERRO, x + 1, 4.2, z); for (const a of [-2.5, 2.5]) for (const b of [-4.5, -1.5, 1.5, 4.5]) caja(.2, 4.2, .2, HIERRO, x + 1 + a, 0, z + b); } // pabellón acristalado
    for (const [x, z] of [[-12.6, -9.6], [13.6, 9.8], [-12.6, 9.8]]) { cil(.13, .2, 9, 8, HIERRO, x, 0, z); torno('globo', x, 8.8, z, .5, 1, '#fff0b8'); }
    { const l = []; for (const [x, z] of [[-9.8, 8], [-3, 7], [5, 7.4], [9.6, -6], [-10, -6.4], [12, 8], [4, -6.6]]) { const p = g.localToWorld(new T.Vector3(x, .25, z)); l.push([p.x, p.y, p.z, x * 2 + z]); } g.updateMatrixWorld(true); plano('miranda', 'Plaça de la Miranda', ['port'], [-34, 13, 27], [-13, 13, 33], [1, 3, -5]); en([0, 0, 'cero'], 0); gente(l); }
    // Los dos árboles grandes del mirador, en el lado del puerto
    const libre = (x, z, d) => port.P.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > d * d), copa = [C('#3a7d38'), C('#2f6b33'), C('#4b9443')];
    for (const [dx, dz, k] of [[-5, -52, 1.75], [18, -48, 1.5]]) { let S = null; for (let u = -12; u <= 12; u += 1.5) for (let w = -12; w <= 12; w += 1.5) { const x = h.miranda[0] + dx + u, z = h.miranda[1] + dz + w; if (libre(x, z, 17) && alt(x, z) > 24 && (!S || u * u + w * w < S[0])) S = [u * u + w * w, x, z]; } if (!S) continue; const [, x, z] = S, y = alt(x, z); for (const a of [0, 2.1, 4.2]) torno('tronco', x + Math.cos(a) * .7 * k, y - .5, z + Math.sin(a) * .7 * k, .8 * k, 6.4 * k, '#6b4a2e'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (i ? 3.4 : 0) * k; const q = pon(new T.IcosahedronGeometry((i ? 2.7 : 3.4) * k, 2), copa[i % 3], x + Math.cos(a) * r, y + (8.4 + (i % 3) * .9) * k, z + Math.sin(a) * r); q.scale.y = .78; } }
  }
  { const o = ['teatre', 'mercadillo'], q = o.map(i => planos.find(p => p.id === i)); for (const p of q) planos.splice(planos.indexOf(p), 1); planos.unshift(...q); ['autoritat', 'miranda', 'araucaria'].reverse().forEach(i => { const a = planos.find(p => p.id === i); planos.splice(planos.indexOf(a), 1); planos.splice(planos.findIndex(p => p.id === 'voltes') + 1, 0, a); }); }
  tornear();
  // Une las piezas de cada monumento que comparten material: muchas menos órdenes de dibujo
  G.updateMatrixWorld(true);
  for (const grupo of [...new Set(grupos)]) {
    const inv = grupo.matrixWorld.clone().invert(), lotes = new Map(), quitar = [];
    grupo.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { if (!lotes.has(o.material)) lotes.set(o.material, []); lotes.get(o.material).push(o); quitar.push(o); } });
    for (const [m, l] of lotes) {
      const p = [], n = [], u = []; for (const o of l) { const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)); for (const [d, k] of [[p, 'position'], [n, 'normal'], [u, 'uv']]) { const a = q.attributes[k].array; for (let i = 0; i < a.length; i++) d.push(a[i]); } }
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); const f = new T.Mesh(q, m); f.castShadow = f.receiveShadow = true; grupo.add(f);
    }
    quitar.forEach(o => { o.parent.remove(o); o.geometry.dispose(); });
  }
  return { planos, pont, tramos, sirena: SIR, detalle(si) { for (const m of finas) m.visible = si; for (const m of ligeras) m.visible = !si; }, cuenta: () => Object.fromEntries(Object.entries(piezas).reduce((a, [k, l]) => a.set(k.split('|')[0], (a.get(k.split('|')[0]) || 0) + l.length), new Map())) };
}
