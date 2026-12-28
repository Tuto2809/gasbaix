// Sonido sintetizado: motores con marchas, derrapes, roces, golpes y turbo. Sin grabaciones.
// Caja de cambios que se oye. El coche real llega a tope en un segundo; esta "velocidad de motor" sube más despacio,
// cae en las curvas y al frenar, y así las cinco marchas van pasando durante toda la carrera.
const MARCHA = [.2, .38, .58, .8, 1.12];
export function cambiar(v, r, c, dt) {
  const gas = c.ctrl.gas || c.turbo > 0; v.gi += (Math.abs(c.ctrl.giro || 0) - v.gi) * Math.min(1, dt * 5);
  const suelo = r * (!gas || c.ctrl.freno ? .34 : .5); // a buena velocidad no reduce hasta primera
  if (!gas || c.ctrl.freno || v.gi > .4 || v.baja) v.ve = v.ve > suelo ? Math.max(suelo, v.ve - dt * (c.ctrl.freno ? .8 : v.baja ? .75 : .42)) : v.ve + dt * .2; else v.ve += dt * (c.turbo > 0 ? .7 : .29 * (1 - .4 * v.ve));
  if (v.ve > .98) v.alto = (v.alto || 0) + dt; else if (v.ve < .56) v.baja = v.alto = 0; if (v.alto > .7) v.baja = 1; // sin curvas a la vista: reduce y vuelve a estirar, para no quedarse en una nota fija
  v.ve = Math.max(0, Math.min(v.ve, r * 1.3, 1.1)); const antes = v.marcha;
  if (v.corte <= 0) { if (v.marcha < 4 && v.ve > MARCHA[v.marcha]) { v.marcha++; v.corte = .17; } else if (v.marcha > 0 && v.ve < MARCHA[v.marcha - 1] - .07) { v.marcha--; v.golpe = .16; } }
  v.corte = Math.max(0, v.corte - dt); v.golpe = Math.max(0, v.golpe - dt);
  const a = v.marcha ? MARCHA[v.marcha - 1] - .07 : 0, f = Math.max(0, Math.min(1, (v.ve - a) / (MARCHA[v.marcha] - a)));
  v.obj = (v.marcha ? 3100 : 1500) + f * (v.marcha ? 3300 : 4900) + (c.trompo > 0 ? 1500 : 0) + (v.golpe > 0 ? 900 : 0); // al reducir, golpe de gas
  return v.marcha - antes;
}
export function crearSonido(ac, destino, nCoches, maxV, estilo = 'rally') {
  const SR = ac.sampleRate, lazo = (seg, f) => { const n = Math.round(SR * seg), b = ac.createBuffer(1, n, SR); f(b.getChannelData(0), n); return b; };
  const norma = (d, pico) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= pico / m; };
  // Resonador de dos polos: ruido -> chirrido
  const reson = (n, f, q) => { const w = 6.28318 * f / SR, r = 1 - w / (2 * q), a = 2 * r * Math.cos(w), b = -r * r, o = new Float32Array(n); let y1 = 0, y2 = 0; for (let i = -8000; i < n; i++) { const y = (Math.random() * 2 - 1) * (1 - r) + a * y1 + b * y2; y2 = y1; y1 = y; if (i >= 0) o[i] = y; } return o; };
  const cerrar = (d, n, extra, src) => { for (let i = 0; i < n; i++) { const k = Math.min(1, i / extra); d[i] = src[i] * Math.sqrt(k) + (i < extra ? src[n + i] * Math.sqrt(1 - k) : 0); } }; // funde el final con el principio

  // Cuatro cilindros: una explosión cada 12,5 ms a velocidad 1, todas algo distintas
  const BASE = 80; const MOTORES = {
  actual: () => lazo(1.2, (d, n) => {
    const paso = SR / BASE, m = Math.round(n / paso), cil = [1, .82, .95, .74]; for (let k = 0; k < m; k++) { const A = cil[k % 4] * (.93 + Math.random() * .14), i0 = Math.round(k * n / m + (Math.random() - .5) * paso * .03);
      for (let i = 0; i < paso * 3; i++) { const t = i / SR, v = Math.exp(-t * 230) * Math.sin(6.283 * 170 * t) + .55 * Math.exp(-t * 330) * Math.sin(6.283 * 410 * t + .4) + .3 * Math.exp(-t * 480) * Math.sin(6.283 * 930 * t) + (Math.random() - .5) * .28 * Math.exp(-t * 260); d[(i0 + i + n) % n] += v * A; } }
    norma(d, 1); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 2.2); let med = 0; for (const v of d) med += v / n; for (let i = 0; i < n; i++) d[i] -= med; norma(d, .9);
  }),
  // Coche de rally clásico: grave, con explosiones desiguales y borboteo
  rally: () => lazo(1.6, (d, n) => {
    const m = 96, p = n / m, A = [1, .62, .9, .7, .97, .55, .82, .74], O = [0, .13, -.05, .1, 0, .16, -.08, .06];
    for (let k = 0; k < m; k++) { const i0 = Math.round((k + O[k % 8]) * p), a = A[k % 8] * (.92 + Math.random() * .16), f = 92 * (.97 + Math.random() * .06); for (let i = 0; i < p * 5; i++) { const t = i / SR, at = Math.min(1, i / 30); d[(i0 + i + n) % n] += a * at * (Math.exp(-t * 62) * Math.sin(6.283 * f * t) + .62 * Math.exp(-t * 95) * Math.sin(6.283 * 205 * t + .5) + .26 * Math.exp(-t * 170) * Math.sin(6.283 * 470 * t) + (Math.random() - .5) * .2 * Math.exp(-t * 120)); } }
    norma(d, 1); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.5); norma(d, .9); }),
  // Kart de feria: redondo y simpático, casi una vocal
  kart: () => lazo(1.6, (d, n) => {
    const m = 144, p = n / m; for (let k = 0; k < m; k++) { const i0 = Math.round((k + (Math.random() - .5) * .05) * p), a = (k % 2 ? .78 : 1) * (.95 + Math.random() * .1); for (let i = 0; i < p * 1.6; i++) { const u = i / (p * .62), t = i / SR; d[(i0 + i) % n] += a * ((u < 1 ? Math.sin(Math.PI * u) ** 2 : 0) + .35 * Math.exp(-t * 210) * Math.sin(6.283 * 360 * t) + .1 * Math.exp(-t * 260) * Math.sin(6.283 * 760 * t)); } }
    let s = 0; for (const v of d) s += v / n; for (let i = 0; i < n; i++) d[i] -= s; norma(d, .9); }),
  // Motor de llaüt: tuf-tuf-tuf de un solo cilindro
  llaut: () => lazo(1.6, (d, n) => {
    const m = 16, p = n / m; for (let k = 0; k < m; k++) { const i0 = Math.round((k + (Math.random() - .5) * .04) * p), a = .88 + Math.random() * .2; let lp = 0, bp = 0; for (let i = 0; i < p * 1.3; i++) { const t = i / SR, at = Math.min(1, i / 60); lp += ((Math.random() * 2 - 1) - lp) * .12; bp += (lp - bp) * .02; d[(i0 + i) % n] += a * at * (1.1 * Math.exp(-t * 34) * Math.sin(6.283 * (78 * t + 1.1 * (1 - Math.exp(-t * 40)))) + 1.5 * (lp - bp) * Math.exp(-t * 30) + .16 * Math.exp(-t * 90) * Math.sin(6.283 * 640 * t) + .07 * Math.exp(-t * 130) * Math.sin(6.283 * 1480 * t)); } }
    norma(d, 1); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * 1.6); norma(d, .9); })
  };
  // Cómo responde cada uno: velocidad del bucle según las vueltas, brillo con y sin gas, volumen y resonancias
  const E = { actual: { v: r => r / 2400, f: (r, g) => (g ? 1500 : 650) + r * (g ? .55 : .2), a: 1, eco: 5, pec: 3 },
    rally: { v: r => .5 + r / 3300, f: (r, g) => (g ? 620 : 300) + r * (g ? .32 : .1), a: 1.7, eco: 1, pec: 1, petardos: 1 },
    kart: { v: r => .55 + r / 4300, f: (r, g) => (g ? 950 : 480) + r * (g ? .22 : .08), a: 1.75, eco: 3, pec: -2 },
    llaut: { v: r => .55 + r / 3600, f: (r, g) => (g ? 1500 : 800) + r * .15, a: 2, eco: 2, pec: 1 } }[estilo];
  const motor = MOTORES[estilo]();
  const goma = lazo(1.7, (d, n) => { const x = Math.round(SR * .15), s = new Float32Array(n + x); for (const [f, q, a] of [[760, 38, 1], [1130, 45, .8], [1620, 40, .5], [2350, 25, .28], [1300, 2, .16]]) { const r = reson(n + x, f, q); let m = 0; for (const v of r) m += v * v; m = Math.sqrt(m / r.length); for (let i = 0; i < r.length; i++) s[i] += r[i] / m * a; } cerrar(d, n, x, s); norma(d, .9); });
  const ruido = lazo(2, (d, n) => { const x = Math.round(SR * .1), s = new Float32Array(n + x); for (let i = 0; i < n + x; i++) s[i] = Math.random() * 2 - 1; cerrar(d, n, x, s); norma(d, .9); });
  const golpe = (seg, graves, parciales, crujido) => lazo(seg, (d, n) => { let lp = 0; for (let i = 0; i < n; i++) { const t = i / SR; lp += (Math.random() * 2 - 1 - lp) * .45; let v = lp * Math.exp(-t * crujido) * 1.3 + Math.sin(6.283 * (graves * t + 14 * (1 - Math.exp(-t * 30)) / 6.283)) * Math.exp(-t * 15) * 1.1; for (const [f, a, k] of parciales) v += Math.sin(6.283 * f * t) * a * Math.exp(-t * k); d[i] = Math.tanh(v * 1.4) * Math.min(1, i / 40) * Math.min(1, (n - i) / 400); } norma(d, .9); });
  const TOQUES = { choque: golpe(.45, 95, [[437, .3, 16], [718, .24, 19], [1193, .2, 24], [2310, .12, 30]], 24), muro: golpe(.4, 70, [[260, .3, 20], [540, .15, 26]], 17), golpe: golpe(.9, 58, [[331, .32, 8], [622, .24, 10], [1047, .2, 13], [1871, .16, 16]], 8) };
  const agua = lazo(.6, (d, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SR, k = .5 * Math.exp(-t * 7) + .03; a += (Math.random() * 2 - 1 - a) * k; b += (a - b) * k; d[i] = b * Math.min(1, t * 60) * Math.exp(-t * 6); } norma(d, .8); });

  const gan = (v, a) => { const g = ac.createGain(); g.gain.value = v; g.connect(a); return g; }, filtro = (tipo, f, q, a) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(a); return b; }, bucle = (b, a) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(a); s.start(0, Math.random() * b.duration); return s; }, lado = a => { if (!ac.createStereoPanner) return null; const p = ac.createStereoPanner(); p.connect(a); return p; };
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; const salida = gan(.8, destino); comp.connect(salida);
  const mundo = gan(0, comp), escape = filtro('peaking', 520, 1, mundo); escape.gain.value = E.eco; const pecho = filtro('peaking', 1500, .8, escape); pecho.gain.value = E.pec; // resonancias fijas del escape
  const V = Array.from({ length: nCoches }, (_, i) => { const p = lado(pecho), pg = lado(mundo), tono = filtro('lowpass', 900, .8, p || pecho), g = gan(0, tono), gg = gan(0, pg || mundo); return { p, pg, tono, g, gg, m: bucle(motor, g), s: bucle(goma, gg), afin: i ? .9 + (i * 37 % 23) / 100 : 1, rpm: 1100, marcha: 0, corte: 0, ult: -1, ve: 0, gi: 0, golpe: 0, obj: 1100 }; });
  const viento = gan(0, mundo), fv = filtro('bandpass', 500, .5, viento); bucle(ruido, fv); const roce = gan(0, mundo), fr = filtro('bandpass', 2300, 1.4, roce); bucle(ruido, fr); const soplo = gan(0, mundo), fs = filtro('bandpass', 900, 1.8, soplo); bucle(ruido, fs);
  // Mar: oleaje lento que se oye al correr junto al agua, y alguna gaviota
  const ola = gan(0, comp), fo = filtro('lowpass', 700, .3, ola); bucle(ruido, fo).playbackRate.value = .6; let grito = 4;
  const gaviota = t => { const p = lado(comp); if (p) p.pan.value = Math.random() * 1.6 - .8; const g = gan(0, p || comp), f = filtro('bandpass', 1900, 1.2, g), o = ac.createOscillator(); o.type = 'sawtooth'; o.connect(f); const n = 2 + Math.random() * 4 | 0; for (let k = 0; k < n; k++) { const u = t + k * .27, a = .05 * (1 - k / (n + 2)); o.frequency.setValueAtTime(980, u); o.frequency.linearRampToValueAtTime(1500, u + .06); o.frequency.exponentialRampToValueAtTime(820, u + .23); g.gain.setValueAtTime(.0001, u); g.gain.linearRampToValueAtTime(a, u + .05); g.gain.linearRampToValueAtTime(.0001, u + .24); } o.start(t); o.stop(t + n * .27 + .1); };
  let ultimo = 0;
  const va = (p, v, t, k = .05) => p.setTargetAtTime(v, t, k);

  // Celebración: el Jaleo (Oudrid, 1856) en versión batucada, grabado en dos archivos cortos
  const CINTA = {}, cinta = f => CINTA[f] ??= fetch(`./a/batucada${f}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).catch(() => { CINTA[f] = undefined; }); cinta(0); cinta(1); let banda = null, turno = 0;

  return {
    yo: 0,
    parar() { turno++; if (banda) { const b = banda; banda = null; b.gain.setTargetAtTime(0, ac.currentTime, .06); setTimeout(() => b.disconnect(), 500); } },
    victoria(propia, final) { const n = ++turno; cinta(final ? 1 : 0).then(b => { if (!b || n !== turno) return; const g = banda = gan(propia ? .95 : .7, salida), s = ac.createBufferSource(); s.buffer = b; s.connect(g); s.start(); }); },
    volumen(si) { va(salida.gain, si ? .8 : 0, ac.currentTime, .03); },
    // Se llama en cada imagen; activo = false funde los motores (menú, presentación, fin de ronda)
    paso(g, activo, danos, t = ac.currentTime, mar = 0) {
      if (t - ultimo < .03) return; const dt = Math.min(.1, t - ultimo); ultimo = t; va(ola.gain, mar * (.05 + .035 * Math.sin(t * .8)), t, .4); va(fo.frequency, 650 + 350 * Math.sin(t * .8 - .5), t, .3); if (mar > .2 && (grito -= dt) < 0) { grito = 5 + Math.random() * 9; gaviota(t + .05); } va(mundo.gain, activo ? 1 : 0, t, activo ? .12 : .25); if (!activo || !g) return;
      let rz = 0, tb = 0;
      for (let i = 0; i < V.length; i++) {
        const v = V[i], c = g.coches[i], yo = i === this.yo; if (!c || !c.vivo) { va(v.g.gain, 0, t, .2); va(v.gg.gain, 0, t, .05); v.rpm += (500 - v.rpm) * .1; va(v.m.playbackRate, Math.max(.2, E.v(v.rpm) * Math.min(1, v.rpm / 1100)), t, .1); continue; }
        const ca = Math.cos(c.a), sa = Math.sin(c.a), vf = c.vx * ca + c.vz * sa, vl = Math.abs(c.vz * ca - c.vx * sa), r = Math.abs(vf) / maxV, cuenta = g.fase === 'cuenta';
        let gas = c.ctrl.gas || c.turbo > 0 ? 1 : 0; if (cuenta && !yo) gas = Math.sin(t * (3 + i * .7) + i * 2) > .55 ? 1 : 0;
        let obj, cambio = 0; if (cuenta) { obj = gas ? 5200 : 1050; v.ve = v.marcha = 0; } // acelerones en la parrilla
        else { cambio = cambiar(v, r, c, dt); obj = v.obj; }
        v.rpm += (obj - v.rpm) * Math.min(1, dt * (obj > v.rpm ? 11 : 20));
        const x = Math.max(-1, Math.min(1, (c.x - g.cam.x) / 48)), dano = danos[i]?.r || 0, falla = dano > .6 && Math.random() < .12 ? .35 : 1, carga = v.corte ? .16 : v.golpe ? 1.1 : gas ? 1 : .55;
        if (cambio > 0) { const s = ac.createBufferSource(); s.buffer = TOQUES.muro; s.playbackRate.value = 1.9 + Math.random() * .5; s.connect(gan(yo ? .5 : .08, v.tono)); s.start(t + .05); } // chasquido del escape al subir de marcha
        va(v.m.playbackRate, E.v(v.rpm) * v.afin * (falla < 1 ? .93 : 1), t, .025); if (E.petardos && !gas && v.rpm > 2600 && Math.random() < .16) { const s = ac.createBufferSource(), pg = gan((yo ? .3 : .07) * (.5 + Math.random() * .5), v.tono); s.buffer = TOQUES.muro; s.playbackRate.value = 2.2 + Math.random() * 1.6; s.connect(pg); s.start(t + Math.random() * .03); } // petardeo al soltar gas
        va(v.tono.frequency, E.f(v.rpm, gas && !v.corte), t, .05); va(v.g.gain, E.a * (yo ? .42 : .085) * carga * falla * (.62 + .5 * v.rpm / 6500), t, v.corte ? .015 : .035); if (v.p) { va(v.p.pan, x * .7, t); va(v.pg.pan, x * .7, t); }
        const vel = Math.hypot(c.vx, c.vz), d = cuenta || vel < 4 ? 0 : Math.max(Math.min(1, Math.max(0, vl - 3.5) / 9), c.trompo > 0 ? .8 : 0, c.ctrl.freno && vf > 12 ? Math.min(.7, vf / 40) : 0); va(v.gg.gain, d * (yo ? .3 : .1), t, d ? .03 : .07); va(v.s.playbackRate, .82 + .1 * (i % 3) + Math.min(.3, vel / 130) + d * .08, t, .05);
        if (Math.abs(c.lat) > 7.3 && vel > 9) rz = Math.max(rz, (yo ? .3 : .09) * Math.min(1, vel / 28)); if (c.turbo > 0) tb = Math.max(tb, yo ? .5 : .16);
        if (yo) { va(viento.gain, cuenta ? 0 : .07 * Math.min(1.4, r) ** 2, t); va(fv.frequency, 350 + 700 * r, t); }
      }
      if (!g.coches[this.yo]?.vivo) va(viento.gain, 0, t); va(roce.gain, rz, t, rz ? .02 : .06); va(soplo.gain, tb, t, tb ? .04 : .2); va(fs.frequency, tb ? 2100 : 500, t, .35);
    },
    toque(tipo, c, g, t = ac.currentTime) {
      const b = tipo === 'resbala' || tipo === 'fruta' ? agua : TOQUES[tipo], v = V[c]; if (!b || !v || t - v.ult < .11) return; v.ult = t; const q = g.coches[c], f = Math.min(1, .45 + Math.hypot(q.vx, q.vz) / 50), p = lado(comp), s = ac.createBufferSource(); if (p) p.pan.value = Math.max(-.8, Math.min(.8, (q.x - g.cam.x) / 48)); s.buffer = b; s.playbackRate.value = .88 + Math.random() * .26; s.connect(gan((c === this.yo ? .55 : .24) * (tipo === 'golpe' ? 1.3 : f), p || comp)); s.start(t);
    }
  };
}
