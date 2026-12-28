// Motor del juego: reglas y física, sin nada gráfico.
// Está separado a propósito para que el mismo archivo pueda ejecutarse en el servidor online.
// Ejes: x = derecha, z = hacia abajo en pantalla. Ángulo a: avance = (cos a, sin a).

export const DT = 1 / 60;
export const W = 9;              // mitad del ancho de la calle
export const GRACIA = 4;         // segundos iniciales sin eliminaciones
export const CAM = { H: 57, D: 33, FOV: 40, ASPECTO: 2.1 };
export const PODERES = ['ensaimada', 'pomada', 'avarca', 'tramuntana', 'cavall'];
export const NOMBRE_PODER = {
  ensaimada: 'Ensaimada', pomada: 'Pomada', avarca: 'Avarca', tramuntana: 'Tramuntana', cavall: 'Cavall'
};

const MAX_V = 38, ACEL = 30, FRENO = 62, GIRO = 2.7, AGARRE = 5.5, RADIO = 2.35;
const LIMITE = 90, LIMITE_PASO = 12; // si la ronda se alarga, a los 90 s cae el último y luego uno cada 12 s
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- Circuito: calles reales de Maó (circuitos.js), suavizadas y a pasos de ~1 unidad ----------
import { CIRCUITOS } from './circuitos.js';
const cachePistas = {};
export function crearPista(id) {
  if (cachePistas[id]) return cachePistas[id];
  const { eje, alt, nombre, calles, mercat } = CIRCUITOS[id];
  let pts = []; for (let i = 0; i < eje.length; i += 2) pts.push([eje[i], eje[i + 1], alt[i / 2]]);
  for (let v = 0; v < 2; v++) pts = pts.flatMap((a, i) => { const b = pts[(i + 1) % pts.length]; const m = f => a.map((v, k) => v * (1 - f) + b[k] * f); return [m(.25), m(.75)]; });
  const ac = [0];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ac.push(ac[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = ac[pts.length], N = Math.round(total), P = [];
  for (let i = 0, j = 0; i < N; i++) {
    const s = i * total / N; while (ac[j + 1] < s) j++;
    const f = (s - ac[j]) / (ac[j + 1] - ac[j] || 1), a = pts[j], b = pts[(j + 1) % pts.length];
    P.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, y: a[2] + (b[2] - a[2]) * f });
  }
  P.forEach((p, i) => { const a = P[(i + N - 2) % N], b = P[(i + 2) % N], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.cuesta = (b.y - a.y) / l; });
  return cachePistas[id] = { id, nombre, calles, mercat, P, N, at: s => P[((Math.round(s) % N) + N) % N] };
}
export const calleEn = (pista, s) => {
  const f = (((s / pista.N) % 1) + 1) % 1, c = pista.calles; let m = c[0], d = 9;
  for (const o of c) { const e = Math.min(Math.abs(o[1] - f), 1 - Math.abs(o[1] - f)); if (e < d) { d = e; m = o; } }
  return m[0];
};
export const enPista = (pista, s, lat) => {
  const p = pista.at(s);
  return { x: p.x - p.tz * lat, z: p.z + p.tx * lat, y: p.y, a: Math.atan2(p.tz, p.tx) };
};

// Dónde cae un punto del suelo en la imagen común (-1..1). Igual para todos los jugadores.
export function proyectar(cam, x, z, y = 0) { // y: altura del punto; la cámara sube y baja con la calle
  y -= cam.y;
  const L = Math.hypot(CAM.H, CAM.D), t = Math.tan(CAM.FOV * Math.PI / 360);
  const dz = z - cam.z, prof = L - (dz * CAM.D + y * CAM.H) / L;
  return { x: (x - cam.x) / (prof * t * CAM.ASPECTO), y: (y * CAM.D - dz * CAM.H) / L / (prof * t) };
}
export const puntosPorPuesto = (jugadores, puesto) => jugadores + 1 - 2 * puesto;

// ---------- Partida ----------
// Busca un tramo recto para la parrilla, distinto en cada ronda
function salida(pista, ronda) {
  const b = Math.round(pista.N * (ronda * .382 % 1)); let mejor = 9, s0 = b;
  for (let k = 0; k < 400; k += 10) {
    let giro = 0; for (let q = -30; q < 40; q += 5) { const u = pista.at(b + k + q), v = pista.at(b + k + q + 5); giro += Math.abs(u.tx * v.tz - u.tz * v.tx); }
    if (giro < mejor - .05) { mejor = giro; s0 = b + k; }
  }
  return s0;
}
export function crearPartida(jugadores, nivel = 1, rondas = 8, circuitos = Object.keys(CIRCUITOS), sigue = {}) {
  const g = {
    pista: null, circuitos, nivel, rondas, ronda: 0, fase: 'cuenta', t: 0, eventos: [], coches: [], cajas: [], fruta: [], charcos: [], avarcas: [],
    sigue, viento: null, cam: { x: 0, z: 0, y: 0 }, campeon: null
  };
  g.coches = jugadores.map((j, i) => ({
    id: i, nombre: j.nombre, bot: !!j.bot, puntos: 0, delta: 0,
    ctrl: { gas: 0, freno: 0, giro: 0, accion: false }
  }));
  nuevaRonda(g);
  return g;
}
export function nuevaRonda(g) {
  g.ronda++; g.fase = 'cuenta'; g.t = 0; g.charcos = []; g.avarcas = []; g.viento = null; g.limite = LIMITE; g.ultimo = g.coches.length;
  g.pista = crearPista(g.circuitos[(g.ronda - 1) % g.circuitos.length]); g.cajas = [];
  for (let s = 60; s < g.pista.N - 30; s += 95) for (const lat of [-5, 0, 5]) g.cajas.push({ ...enPista(g.pista, s, lat), s, espera: 0 });
  // Mercadillo: cajas de fruta sueltas por la plaza, que revientan al chocar y frenan un poco
  g.fruta = []; if (g.pista.mercat) { const [a, b] = g.pista.mercat.map(f => f * g.pista.N); let i = 0; for (let s = a + 8; s < b - 4; s += 9.5, i++) { const lat = [-5.5, 2.2, 6.2, -2, -6.4, 4.2, .4][i % 7]; g.fruta.push({ ...enPista(g.pista, s, lat), espera: 0 }); } }
  const s0 = g.sigue[g.pista.id] ?? salida(g.pista, g.ronda); // se retoma donde acabó la última ronda de este circuito
  // Parrilla: sale delante quien menos puntos tiene
  const orden = [...g.coches].sort((a, b) => a.puntos - b.puntos || Math.random() - .5);
  orden.forEach((c, i) => {
    const s = s0 - Math.floor(i / 2) * 9 - (i % 2) * 3, p = enPista(g.pista, s, i % 2 ? 4 : -4);
    Object.assign(c, {
      x: p.x, z: p.z, y: p.y, a: p.a, px: p.x, pz: p.z, py: p.y, pa: p.a, vx: 0, vz: 0, s, lat: 0, vivo: true, puesto: 0, delta: 0,
      poder: null, escudo: 0, turbo: 0, trompo: 0, resbala: 0, tocado: 0,
      ia: { lat: (Math.random() - .5) * 9, t: 0, hab: [.86, .94, 1][g.nivel] + Math.random() * .05, usa: 0 }
    });
  });
  const l = enPista(g.pista, s0, 0);
  g.cam = { x: l.x, z: l.z, y: l.y, px: l.x, pz: l.z, py: l.y };
}
// ---------- Modo online: foto compacta del estado, su lectura y el paso local de quien no es anfitrión ----------
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, CODIGO = Object.keys(NOMBRE_PODER);
export const foto = g => ({
  f: g.fase, r: g.ronda, pi: g.pista.id, g: g.ganador ?? -1, w: g.campeon ?? -1, tt: r2(g.t), li: g.limite, m: [r2(g.cam.x), r2(g.cam.z), r2(g.cam.y)],
  c: g.coches.map(c => [r2(c.x), r2(c.z), r3(c.a), r2(c.vx), r2(c.vz), r2(c.s), r2(c.lat), +c.vivo, CODIGO.indexOf(c.poder), r2(c.escudo), r2(c.turbo), r2(c.trompo), r2(c.resbala), +!!c.ctrl.gas, +!!c.ctrl.freno, r2(c.ctrl.giro || 0), c.puesto, c.puntos, c.delta]),
  q: g.charcos.map(o => [r2(o.x), r2(o.z), r2(o.y), r2(o.vida), o.de]), v: g.avarcas.map(o => [r2(o.s), r2(o.lat), r2(o.vida), o.de]), u: g.viento ? [g.viento.de, r2(g.viento.t)] : 0,
  k: g.cajas.flatMap((k, i) => k.espera > 0 ? [i, r2(k.espera)] : []), h: g.fruta.flatMap((k, i) => k.espera > 0 ? [i, r2(k.espera)] : [])
});
const FASES = ['cuenta', 'carrera', 'fin'];
export function aplicar(g, e) { // los números se comprueban: vienen de otro navegador
  const n = (v, d = 0) => Number.isFinite(v) ? v : d; if (!FASES.includes(e.f) || !Array.isArray(e.c) || e.c.length !== g.coches.length) return false;
  g.fase = e.f; g.t = n(e.tt); g.ganador = e.g >= 0 && e.g < g.coches.length ? e.g : null; g.campeon = e.w >= 0 && e.w < g.coches.length ? e.w : null; g.limite = n(e.li, LIMITE); [g.cam.x, g.cam.z, g.cam.y] = e.m.map(v => n(v));
  g.coches.forEach((c, i) => { const q = e.c[i].map(v => n(v)); [c.x, c.z, c.a, c.vx, c.vz, c.s, c.lat] = q; c.vivo = !!q[7]; c.poder = CODIGO[q[8]] ?? null; [c.escudo, c.turbo, c.trompo, c.resbala] = q.slice(9, 13); c.ctrl.gas = q[13]; c.ctrl.freno = q[14]; c.ctrl.giro = clamp(q[15], -1, 1); [c.puesto, c.puntos, c.delta] = q.slice(16, 19); c.y = g.pista.at(c.s).y; });
  g.charcos = (e.q || []).slice(0, 30).map(o => ({ x: n(o[0]), z: n(o[1]), y: n(o[2]), vida: n(o[3]), de: o[4], gracia: 0 })); g.avarcas = (e.v || []).slice(0, 20).map(o => { const p = enPista(g.pista, n(o[0]), n(o[1])); return { s: n(o[0]), lat: n(o[1]), vida: n(o[2]), de: o[3], x: p.x, z: p.z, y: p.y }; }); g.viento = e.u ? { de: e.u[0], t: n(e.u[1]), dx: 0, dz: 1 } : null;
  for (const [l, d] of [[g.cajas, e.k], [g.fruta, e.h]]) { for (const k of l) k.espera = 0; for (let i = 0; i < (d || []).length; i += 2) if (l[d[i]]) l[d[i]].espera = n(d[i + 1]); }
  return true;
}
export function pasoLocal(g) { // solo mueve: quién cae, coge o acierta lo decide el anfitrión
  const ev = g.eventos; g.eventos = []; g.t += DT; g.cam.px = g.cam.x; g.cam.pz = g.cam.z; g.cam.py = g.cam.y; for (const c of g.coches) { c.px = c.x; c.pz = c.z; c.py = c.y; c.pa = c.a; }
  const vivos = g.coches.filter(c => c.vivo), l = lider(g); if (!l) { g.eventos = ev; return; }
  if (g.fase !== 'cuenta') {
    for (const c of vivos) { if (g.fase === 'fin') Object.assign(c.ctrl, { gas: 0, giro: 0, freno: c.vx * Math.cos(c.a) + c.vz * Math.sin(c.a) > 1.5 ? 1 : 0 }); moverCoche(g, c); }
    for (let i = 0; i < vivos.length; i++) for (let j = i + 1; j < vivos.length; j++) { const a = vivos[i], b = vivos[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01; if (d < RADIO * 2) { const e = (RADIO * 2 - d) / 2 / d; a.x -= dx * e; a.z -= dz * e; b.x += dx * e; b.z += dz * e; } }
    for (const k of g.cajas) if (k.espera > 0) k.espera -= DT; for (const k of g.fruta) if (k.espera > 0) k.espera -= DT;
    for (const o of g.avarcas) { o.vida -= DT; o.s += 72 * DT; const p = enPista(g.pista, o.s, o.lat); o.x = p.x; o.z = p.z; o.y = p.y; } if (g.viento && (g.viento.t -= DT) <= 0) g.viento = null;
    if (g.fase === 'carrera' && g.t > GRACIA) for (const c of vivos) { const q = proyectar(g.cam, c.x, c.z, c.y); c.borde = c === l ? 0 : Math.max(Math.abs(q.x), Math.abs(q.y)) / 1.03; } else for (const c of vivos) c.borde = 0;
  } else g.t = Math.min(g.t, 2.99);
  moverCamara(g, lider(g)); g.eventos = ev;
}
export const lider = g => g.coches.filter(c => c.vivo).reduce((a, b) => !a || b.s > a.s ? b : a, null);

function golpear(g, c, fuerza = 1) {
  if (c.escudo > 0) { c.escudo = 0; g.eventos.push({ tipo: 'escudo', c: c.id }); return; }
  c.trompo = fuerza; c.vx *= .35; c.vz *= .35;
  g.eventos.push({ tipo: 'golpe', c: c.id });
}
function sortear(g, c) {
  const vivos = g.coches.filter(o => o.vivo), pos = vivos.filter(o => o.s > c.s).length / Math.max(1, vivos.length - 1);
  // Delante: defensa. Detrás: poderes para remontar.
  const peso = { ensaimada: 3 - 2 * pos, pomada: 3.5 - 3 * pos, avarca: .3 + 2.5 * pos, tramuntana: 1.3 * pos, cavall: .4 + 3 * pos };
  let r = Math.random() * Object.values(peso).reduce((a, b) => a + b);
  for (const k of PODERES) if ((r -= peso[k]) <= 0) return k;
  return 'cavall';
}
function usarPoder(g, c) {
  const p = c.poder; if (!p) return;
  c.poder = null; g.eventos.push({ tipo: 'poder', p, c: c.id });
  if (p === 'ensaimada') c.escudo = 7;
  if (p === 'cavall') c.turbo = 1.7;
  if (p === 'pomada') g.charcos.push({ x: c.x - Math.cos(c.a) * 6.5, z: c.z - Math.sin(c.a) * 6.5, y: g.pista.at(c.s - 6).y, vida: 14, de: c.id, gracia: .6 });
  if (p === 'avarca') g.avarcas.push({ s: c.s + 4, lat: c.lat, vida: 2.6, de: c.id, x: c.x, z: c.z, y: c.y });
  if (p === 'tramuntana') g.viento = { t: 2.4, de: c.id, dx: 0, dz: 1 }; // la tramuntana sopla del norte
}

function pilotar(g, c) {
  const ia = c.ia, v = Math.hypot(c.vx, c.vz), P = g.pista;
  if ((ia.t -= DT) <= 0) { ia.t = 1 + Math.random() * 2; ia.lat = (Math.random() - .5) * 11; }
  let lat = ia.lat;
  for (const o of g.charcos) { // esquivar charcos
    const dx = o.x - c.x, dz = o.z - c.z;
    if (dx * dx + dz * dz < 700 && dx * Math.cos(c.a) + dz * Math.sin(c.a) > 0) { const p = P.at(c.s + 12); lat = ((o.x - p.x) * -p.tz + (o.z - p.z) * p.tx) > 0 ? -6 : 6; }
  }
  const m = enPista(P, c.s + 9 + v * .3, lat);
  const e = angulo(Math.atan2(m.z - c.z, m.x - c.x) - c.a);
  const A = P.at(c.s + v * .3), B = P.at(c.s + v * .3 + 18);
  const curva = Math.abs(angulo(Math.atan2(B.tz, B.tx) - Math.atan2(A.tz, A.tx)));
  const vObj = (MAX_V - curva * 11) * ia.hab;
  c.ctrl.giro = clamp(e * 3.2, -1, 1);
  c.ctrl.gas = v < vObj ? 1 : 0;
  c.ctrl.freno = v > vObj + 7 ? 1 : 0;
  c.ctrl.accion = false;
  if (c.poder && (ia.usa += DT) > 1) {
    const otros = g.coches.filter(o => o.vivo && o !== c);
    const delante = otros.some(o => o.s > c.s + 5 && o.s < c.s + 60), detras = otros.some(o => o.s < c.s - 5 && o.s > c.s - 25);
    const ya = { ensaimada: ia.usa > 2, pomada: detras, avarca: delante, tramuntana: delante, cavall: curva < .2 }[c.poder];
    if (ya) { c.ctrl.accion = true; ia.usa = 0; }
  }
}

function moverCoche(g, c) {
  const k = c.ctrl, P = g.pista;
  for (const t of ['escudo', 'turbo', 'trompo', 'resbala', 'tocado']) c[t] = Math.max(0, c[t] - DT);
  let ca = Math.cos(c.a), sa = Math.sin(c.a);
  let vf = c.vx * ca + c.vz * sa, vl = -c.vx * sa + c.vz * ca;
  const q0 = P.at(c.s), max = (c.turbo ? MAX_V * 1.4 : MAX_V) * (1 - 1.1 * q0.cuesta * (ca * q0.tx + sa * q0.tz)); // cuesta arriba se corre algo menos
  if (c.trompo) { c.a += 11 * DT; vf *= 1 - 1.5 * DT; }
  else {
    const g1 = GIRO * clamp(vf / 11, -1, 1) * (c.resbala ? .55 : 1);
    c.a += k.giro * g1 * DT;
    if (k.freno) vf = vf > 0 ? Math.max(0, vf - FRENO * DT) : Math.max(-13, vf - ACEL * .7 * DT);
    else if (k.gas || c.turbo) { if (vf < max) vf = Math.min(max, vf + (c.turbo ? 75 : ACEL * (1.25 - .5 * vf / MAX_V)) * DT); }
    else vf *= 1 - .9 * DT;
    if (vf > max) vf -= 34 * DT;
  }
  vl *= Math.exp(-(c.resbala ? .8 : c.trompo ? 1.5 : AGARRE) * DT);
  c.vx = ca * vf - sa * vl; c.vz = sa * vf + ca * vl;
  if (g.viento && g.viento.de !== c.id && !c.escudo) { c.vx += g.viento.dx * 30 * DT; c.vz += g.viento.dz * 30 * DT; }
  c.x += c.vx * DT; c.z += c.vz * DT;
  // Posición en el circuito: solo se busca cerca, para no saltar a la calle de al lado
  let mejor = 1e9, si = 0; const base = Math.round(c.s);
  for (let i = -10; i <= 10; i++) { const p = P.at(base + i), d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d < mejor) { mejor = d; si = base + i; } }
  const p = P.at(si), dx = c.x - p.x, dz = c.z - p.z;
  c.s = si + clamp(dx * p.tx + dz * p.tz, -.5, .5);
  c.lat = -dx * p.tz + dz * p.tx;
  c.y = p.y + p.cuesta * (c.s - si);
  const lim = W - 1.6;
  if (Math.abs(c.lat) > lim) {
    const sg = Math.sign(c.lat), nx = -p.tz * sg, nz = p.tx * sg, vn = c.vx * nx + c.vz * nz, ex = Math.abs(c.lat) - lim;
    c.x -= nx * ex; c.z -= nz * ex; c.lat = lim * sg;
    if (vn > 0) {
      c.vx -= nx * vn * 1.25; c.vz -= nz * vn * 1.25;
      const roce = 1 - Math.min(.35, vn * .012); c.vx *= roce; c.vz *= roce;
      if (vn > 9 && !c.tocado) { c.tocado = .3; g.eventos.push({ tipo: 'muro', c: c.id }); }
    }
  }
}

function eliminar(g, c) {
  const n = g.coches.length;
  c.vivo = false; c.puesto = g.ultimo--; c.delta = puntosPorPuesto(n, c.puesto); c.puntos += c.delta;
  g.eventos.push({ tipo: 'fuera', c: c.id });
  const vivos = g.coches.filter(o => o.vivo);
  if (vivos.length === 1) {
    const w = vivos[0]; w.puesto = 1; w.delta = puntosPorPuesto(n, 1); w.puntos += w.delta;
    g.fase = 'fin'; g.t = 0; g.ganador = w.id; g.sigue[g.pista.id] = ((Math.round(w.s) % g.pista.N) + g.pista.N) % g.pista.N; g.eventos.push({ tipo: 'gana', c: w.id });
    const top = Math.max(...g.coches.map(o => o.puntos)), prim = g.coches.filter(o => o.puntos === top);
    if (g.ronda >= g.rondas && prim.length === 1) g.campeon = prim[0].id; // si hay empate, ronda extra
  }
}

function moverCamara(g, l) {
  const vivos = g.coches.filter(c => c.vivo), p = g.pista.at(l.s + 6);
  let mx = 0, mz = 0; vivos.forEach(c => { mx += c.x / vivos.length; mz += c.z / vivos.length; });
  let dx = (mx - l.x) * .3, dz = (mz - l.z) * .3; const d = Math.hypot(dx, dz), f = d > 8 ? 8 / d : 1;
  const av = Math.min(1, Math.hypot(l.vx, l.vz) / MAX_V) * (g.fase === 'carrera' ? Math.min(15, 5 + g.t * 2.5) : 15), k = 1 - Math.exp(-4 * DT);
  g.cam.x += (l.x + dx * f + p.tx * av - g.cam.x) * k; g.cam.z += (l.z + dz * f + p.tz * av - g.cam.z) * k; g.cam.y += (l.y - g.cam.y) * k;
}

export function paso(g) {
  g.t += DT; g.cam.px = g.cam.x; g.cam.pz = g.cam.z; g.cam.py = g.cam.y;
  for (const c of g.coches) { c.px = c.x; c.pz = c.z; c.py = c.y; c.pa = c.a; }
  if (g.fase === 'cuenta') { moverCamara(g, lider(g)); if (g.t >= 3) { g.fase = 'carrera'; g.t = 0; g.eventos.push({ tipo: 'ya' }); } return; }
  const vivos = g.coches.filter(c => c.vivo);
  for (const c of vivos) {
    if (g.fase === 'fin') Object.assign(c.ctrl, { gas: 0, giro: 0, accion: false, freno: c.vx * Math.cos(c.a) + c.vz * Math.sin(c.a) > 1.5 ? 1 : 0 }); // el ganador se para a celebrarlo
    else if (c.bot) pilotar(g, c);
    if (c.ctrl.accion && !c.trompo) usarPoder(g, c);
    c.ctrl.accion = false;
    moverCoche(g, c);
  }
  for (let i = 0; i < vivos.length; i++) for (let j = i + 1; j < vivos.length; j++) { // choques entre coches
    const a = vivos[i], b = vivos[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01;
    if (d < RADIO * 2) {
      const nx = dx / d, nz = dz / d, e = (RADIO * 2 - d) / 2, v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      a.x -= nx * e; a.z -= nz * e; b.x += nx * e; b.z += nz * e;
      if (v > 0) { const q = v * .8; a.vx -= nx * q; a.vz -= nz * q; b.vx += nx * q; b.vz += nz * q; if (v > 7) g.eventos.push({ tipo: 'choque', c: a.id }); }
    }
  }
  for (const k of g.cajas) {
    if (k.espera > 0) { k.espera -= DT; continue; }
    const c = vivos.find(c => (c.x - k.x) ** 2 + (c.z - k.z) ** 2 < 11);
    if (c) { k.espera = 4; if (!c.poder) { c.poder = sortear(g, c); c.ia.usa = 0; g.eventos.push({ tipo: 'caja', c: c.id }); } }
  }
  for (const k of g.fruta) {
    if (k.espera > 0) { k.espera -= DT; continue; }
    const c = vivos.find(c => (c.x - k.x) ** 2 + (c.z - k.z) ** 2 < 9.5);
    if (c) { k.espera = 11; if (!c.escudo) { c.vx *= .8; c.vz *= .8; } g.eventos.push({ tipo: 'fruta', c: c.id }); }
  }
  for (const o of g.charcos) {
    o.vida -= DT; o.gracia -= DT;
    for (const c of vivos) if ((c.id !== o.de || o.gracia < 0) && (c.x - o.x) ** 2 + (c.z - o.z) ** 2 < 13 && !c.resbala) {
      if (c.escudo) { c.escudo = 0; o.vida = 0; g.eventos.push({ tipo: 'escudo', c: c.id }); }
      else { c.resbala = 1.3; c.a += (Math.random() < .5 ? -1 : 1) * .5; g.eventos.push({ tipo: 'resbala', c: c.id }); }
    }
  }
  g.charcos = g.charcos.filter(o => o.vida > 0);
  for (const o of g.avarcas) {
    o.vida -= DT; o.s += 72 * DT;
    const obj = vivos.filter(c => c.id !== o.de && c.s > o.s - 4).sort((a, b) => a.s - b.s)[0];
    if (obj && obj.s - o.s < 45) o.lat += clamp(obj.lat - o.lat, -14 * DT, 14 * DT);
    const p = enPista(g.pista, o.s, o.lat); o.x = p.x; o.z = p.z; o.y = p.y;
    for (const c of vivos) if (c.id !== o.de && o.vida > 0 && (c.x - o.x) ** 2 + (c.z - o.z) ** 2 < 12) { o.vida = 0; golpear(g, c); }
  }
  g.avarcas = g.avarcas.filter(o => o.vida > 0);
  if (g.viento && (g.viento.t -= DT) <= 0) g.viento = null;

  const l = lider(g); moverCamara(g, l);
  if (g.fase !== 'carrera') return;
  if (g.t < GRACIA) return;
  const borde = 1.03;
  const fuera = vivos.filter(c => { if (c === l) return false; const q = proyectar(g.cam, c.x, c.z, c.y); c.borde = Math.max(Math.abs(q.x), Math.abs(q.y)) / borde; return c.borde > 1; });
  if (g.t > g.limite - 10 && g.t - DT <= g.limite - 10) g.eventos.push({ tipo: 'aviso' });
  if (g.t > g.limite) { g.limite += LIMITE_PASO; if (!fuera.length) fuera.push(vivos.reduce((a, b) => a.s < b.s ? a : b)); }
  for (const c of fuera.sort((a, b) => a.s - b.s)) if (g.fase === 'carrera') eliminar(g, c);
}
