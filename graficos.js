// Motor gráfico: materiales PBR con relieve y desgaste procedurales, luz precalculada con trazado de rayos,
// cielo HDRI, perspectiva atmosférica, mapeo tonal y partículas.
export const TIPOS = { cal: 0, piedra: 1, asfalto: 2, arena: 3, hierba: 4, hoja: 5, metal: 6, vidrio: 7, madera: 8, teja: 9, agua: 10, pintura: 11, goma: 12, losa: 13, casa: 14, laca: 15 };
//            rugosidad, metal, escala del relieve, fuerza del relieve
const FISICO = { cal: [.9, 0, .16, .5], piedra: [.92, 0, .2, .45], asfalto: [.86, 0, .3, .7], arena: [.98, 0, .1, .7], hierba: [.95, 0, .2, 1.1], hoja: [.8, 0, .28, 1.3], metal: [.42, .75, .3, .25], vidrio: [.07, .1, .1, 0], madera: [.72, 0, .22, .5], teja: [.82, 0, .3, .3], agua: [.09, 0, .03, .42], pintura: [.22, .25, .4, .03], goma: [.92, 0, .8, .4], losa: [.84, 0, .11, .5], casa: [.9, 0, .16, .4], laca: [.28, .02, .2, .03] };
const VIDRIO = '2c4a60 5b7f93 33424e 4a6d7a 22384c 3f5a66 8fc6d8 a9c3d0 153a56 35505e'.split(' '), METAL = '1d2a30 c9ced2 dfe5e8 8a4a2c 6d3821 66747f 1c2b38'.split(' '), MADERA = '7a5636 8b6a45 8a5634 5b3a22 8a5a33 a77b3f c98f56 c3b299 a88a62 b99b70 7a4c28 6b4022'.split(' '), LISO = '1f5a46 23463c 1f6b52 1f6a54 24443c 2b2620 2f5d8c'.split(' ');

export function crearGraficos(tres, opciones) {
  const U = { uLuz: { value: null }, uSuelo: { value: null }, uMapa: { value: new tres.Vector4() }, uRuido: { value: null }, uT: { value: 0 }, uBruma: { value: new tres.Vector4(.55, .74, .95, .0016) } };
  let nivel = opciones.nivel; const vivos = new Set();

  // ---------- Ruido y mapas de relieve, todos repetibles sin costuras ----------
  const N = 256, azar = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  function valor(p, semilla) { const a = azar(semilla), t = Float32Array.from({ length: p * p }, a), S = f => f * f * (3 - 2 * f); return (x, y) => { x *= p; y *= p; const i = Math.floor(x), j = Math.floor(y), f = S(x - i), g = S(y - j), q = (i, j) => t[((j % p) + p) % p * p + ((i % p) + p) % p]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; }; }
  const fbm = (p, o, s) => { const c = []; for (let k = 0; k < o; k++) c.push(valor(p << k, s + k * 7)); return (x, y) => { let v = 0, a = .5, t = 0; for (const f of c) { v += f(x, y) * a; t += a; a *= .5; } return v / t; }; };
  function textura(datos, srgb) { const t = new tres.DataTexture(datos, N, N, tres.RGBAFormat); t.wrapS = t.wrapT = tres.RepeatWrapping; t.magFilter = tres.LinearFilter; t.minFilter = tres.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
  function relieve(f, fuerza) { // altura → normal en RG B y altura en A
    const h = new Float32Array(N * N); let a = 1e9, b = -1e9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = f(x / N, y / N); h[y * N + x] = v; a = Math.min(a, v); b = Math.max(b, v); }
    return deAltura(h, N, N, fuerza, a, b - a || 1);
  }
  function deAltura(h, W, H, k, a, r) { const d = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (i, j) => (h[((y + j + H) % H) * W + (x + i + W) % W] - a) / r, dx = (q(-1, 0) - q(1, 0)) * k, dy = (q(0, -1) - q(0, 1)) * k, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4; d[o] = (dx / l * .5 + .5) * 255; d[o + 1] = (dy / l * .5 + .5) * 255; d[o + 2] = (1 / l * .5 + .5) * 255; d[o + 3] = q(0, 0) * 255; } if (W !== N) return d; return textura(d); }
  const f1 = fbm(4, 6, 3), f2 = fbm(8, 5, 17), f3 = fbm(32, 3, 29), f4 = fbm(16, 4, 41), cresta = (f, x, y) => 1 - Math.abs(f(x, y) * 2 - 1);
  { const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, o = (y * N + x) * 4, c = q => Math.max(0, Math.min(255, ((q - .5) * 1.7 + .5) * 255)); d[o] = c(f1(u, v)); d[o + 1] = c(f2(u, v)); d[o + 2] = c(f4(u, v)); d[o + 3] = c(f3(u, v)); } U.uRuido.value = textura(d); }
  const REL = {};
  const hacer = { cal: () => relieve((x, y) => f2(x, y) * .7 + f3(x, y) * .5, 7), piedra: () => relieve((x, y) => cresta(f2, x, y) * .6 + f3(x, y) * .6, 7), asfalto: () => { const v = valor(128, 5), w = valor(64, 9); return relieve((x, y) => v(x, y) * .7 + w(x, y) * .5 + f1(x, y) * .3, 4); }, arena: () => relieve((x, y) => Math.sin((y * 14 + f1(x, y) * 3.2) * 6.283) * .035 + f2(x, y) * .7 + f3(x, y) * .35, 5), hierba: () => { const v = valor(128, 13), w = valor(32, 19); return relieve((x, y) => v(x, y) * .6 + w(x, y) * .5 + f2(x, y) * .4, 5); }, hoja: () => { const w = valor(24, 23), z = valor(48, 31); return relieve((x, y) => cresta(w, x, y) * .7 + z(x, y) * .6, 7); }, madera: () => relieve((x, y) => Math.pow(Math.abs(Math.sin(y * 8 * 3.1416)), .18) + f4(x * 1, y * 1) * .15 + valorV(x, y) * .3, 6), losa: () => relieve((x, y) => { const a = Math.min(Math.abs((x * 4 % 1) - .5), Math.abs((((y * 4 + (Math.floor(x * 4) % 2) * .5) % 1)) - .5)); return (a > .47 ? .2 : 1) + f3(x, y) * .25 + f2(x, y) * .25; }, 5), agua: () => relieve((x, y) => cresta(f1, x, y) * .8 + f2(x, y) * .7, 10) };
  const vV = valor(64, 37), valorV = (x, y) => vV(x * .0625 * 1, y);
  const relDe = t => { const k = { casa: 'cal', teja: 'cal', metal: 'cal', vidrio: 'cal', pintura: 'asfalto', goma: 'losa', laca: 'cal' }[t] || t; return REL[k] ??= hacer[k](); };
  // Relieve deducido de una textura dibujada: lo oscuro se hunde
  const normales = new Map();
  function deLienzo(map) {
    if (normales.has(map)) return normales.get(map); const c = map.image, W = c.width, H = c.height, p = c.getContext('2d').getImageData(0, 0, W, H).data, h = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = ((H - 1 - y) * W + x) * 4; h[y * W + x] = (p[o] * .3 + p[o + 1] * .59 + p[o + 2] * .11) / 255; }
    const d = deAltura(h, W === N ? N + 0 : W, H, W >= 256 ? 5 : 2.2, 0, 1), t = d.isTexture ? d : (() => { const t = new tres.DataTexture(d, W, H, tres.RGBAFormat); t.needsUpdate = true; return t; })();
    t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.repeat.copy(map.repeat); t.magFilter = tres.LinearFilter; t.minFilter = tres.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; normales.set(map, t); return t;
  }

  const CAB = `
varying vec3 vWp; varying vec3 vWn; varying vec3 vLp;
uniform sampler2D uLuz, uSuelo, uRuido, uRel; uniform vec4 uMapa, uBruma, uFis; uniform float uT, uSucio, uRaya;
float ocl = 1.; vec4 rel4 = vec4(.5,.5,1.,.5); vec3 nW; vec2 uvP; float dRug = 0., dMet = 0.;
`;
  const COLOR = `
nW = normalize(vWn);
#ifdef FLAT_SHADED
 nW = normalize(cross(dFdx(vWp), dFdy(vWp)));
#endif
#ifdef DOUBLE_SIDED
 if (dot(nW, cameraPosition - vWp) < 0.) nW = -nW;
#endif
bool plano = abs(nW.y) > .6;
vec2 tg = normalize(vec2(-nW.z, nW.x) + 1e-4);
uvP = plano ? vWp.xz : vec2(dot(vWp.xz, tg), vWp.y);
vec4 su = texture2D(uSuelo, (vWp.xz - uMapa.xy) / uMapa.zw);
float alto = vWp.y - (su.r * 32. - 2.);
{ float l = texture2D(uLuz, (vWp.xz + nW.xz * 1.5 - uMapa.xy) / uMapa.zw * vec2(1., -1.) + vec2(0., 1.)).r;
  if (nW.y < .6) l = mix(l, 1., smoothstep(0., 11., alto)); if (nW.y < -.3) l *= .75; ocl = l * l; }
#if NIVEL >= 2
 #if TIPO == 10
  rel4 = texture2D(uRel, vWp.xz * uFis.z + vec2(uT * .011, uT * .007)); vec4 rb = texture2D(uRel, vWp.zx * uFis.z * 2.7 - vec2(uT * .019, uT * .013)); rel4 = (rel4 + rb) * .5;
 #else
  rel4 = texture2D(uRel, uvP * uFis.z);
 #endif
 vec4 n1 = texture2D(uRuido, uvP * .017), n2 = texture2D(uRuido, uvP * .11);
 #if TIPO != 10 && TIPO != 7 && TIPO != 11 && TIPO != 15
  diffuseColor.rgb *= mix(1., .72 + rel4.a * .56, min(1., uFis.w * .7)); // cavidades
 #endif
 #if TIPO == 0 || TIPO == 14 || TIPO == 1
  float chorro = plano ? 0. : smoothstep(.52, .86, texture2D(uRuido, vec2(uvP.x * .13, uvP.y * .009)).b);
  float zocalo = smoothstep(3.4, .1, alto + (n2.r - .5) * 4.) * step(-.5, alto);
  diffuseColor.rgb *= .93 + n1.r * .15; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.66, .6, .5), clamp(zocalo * .62 + chorro * .26, 0., .75));
  #if TIPO != 1
   float pela = plano ? 0. : smoothstep(.69, .72, n1.r * .55 + n2.r * .45) * smoothstep(12., 1., alto); // desconchones: asoma el marés
   diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .43, .235) * (.75 + rel4.a * .5), pela * .85); dRug += pela * .08;
  #endif
 #elif TIPO == 2
  float parche = smoothstep(.6, .63, n1.r), grieta = smoothstep(.022, .0, abs(n1.g - .5)) * smoothstep(.5, .7, n1.b) , aceite = smoothstep(.72, .8, n2.g) * .5;
  diffuseColor.rgb *= (.9 + n2.r * .2) * (1. - parche * .17) * (1. - grieta * .3) * (1. - aceite * .4); dRug += parche * .04 - aceite * .45;
 #elif TIPO == 3 || TIPO == 4 || TIPO == 13
  diffuseColor.rgb *= .84 + n1.r * .2 + n2.r * .12;
  #if TIPO == 4
   diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.05, .55), smoothstep(.55, .8, n1.g) * .5);
  #endif
  #if TIPO == 3
   if (nW.y < .7) diffuseColor.rgb *= .72 + .5 * texture2D(uRuido, vec2(uvP.x * .02, uvP.y * .13)).g; // estratos del acantilado
   else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .36, .13), smoothstep(.6, .85, n1.b) * .35);
  #endif
 #elif TIPO == 5
  diffuseColor.rgb *= .62 + rel4.a * .75; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.12, .6), n1.r * .4);
 #elif TIPO == 6
  float oxido = smoothstep(.56, .76, n2.r * .6 + n1.g * .4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .13, .05), oxido * .7); dRug += oxido * .45; dMet -= oxido * .7;
 #elif TIPO == 8
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.34))) * vec3(1.1, 1.05, .98), n1.r * .5) * (.85 + n2.b * .3);
 #elif TIPO == 9
  diffuseColor.rgb *= .8 + n2.r * .4; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .27, .13), smoothstep(.58, .82, n1.b * .6 + n2.g * .4) * .55);
 #elif TIPO == 11
  { vec4 nl = texture2D(uRuido, vLp.xz * .12 + vLp.y * .07); float pol = clamp(uSucio * (smoothstep(1.9, .3, vLp.y + (nl.r - .5) * 1.6) + smoothstep(.45, .75, nl.g) * .45), 0., .9);
float zona = smoothstep(.80 - uRaya * .30, .86 - uRaya * .30, texture2D(uRuido, vec2(vLp.x * .055 + .3, vLp.z * .07 + vLp.y * .05)).g); // solo rozaduras sueltas, en los costados
    float ray = zona * smoothstep(.60, .68, texture2D(uRuido, vec2(vLp.x * .035, (vLp.y + vLp.z * .3) * .22)).b) * step(.03, uRaya) * smoothstep(3.3, 2.2, vLp.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .28, .19), pol * .8); dRug += pol * .6; dMet -= pol * .2; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42), ray * .6); dRug += ray * .2; }
 #endif
 #if TIPO == 14
  if (plano || nW.y > .5) { diffuseColor.rgb *= .82 + n2.r * .36; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .27, .15), smoothstep(.6, .85, n1.b * .6 + n2.g * .4) * .45); }
 #endif
#endif
#if TIPO == 10
 { float o = su.g * 60.; vec3 hondo = vec3(.010, .125, .245), claro = vec3(.05, .47, .50); vec3 cAgua = mix(claro, hondo, 1. - exp(-o * .075));
 #if NIVEL >= 2
  // Transparencia: el rayo de vista se refracta en la ola y se busca dónde toca el fondo
  vec3 vista = normalize(vWp - cameraPosition), nO = normalize(vec3(rel4.x * 2. - 1., 3.2, rel4.y * 2. - 1.)), rf = refract(vista, nO, .752);
  vec4 g1 = texture2D(uRuido, vWp.xz * .0045); float hondura = 1.1 + o * .16 + (g1.r - .4) * 5. * smoothstep(3., 30., o); hondura = max(hondura, .7);
  vec2 fo = vWp.xz + rf.xz / max(.25, -rf.y) * hondura; vec4 a1 = texture2D(uRuido, fo * .014), a2 = texture2D(uRuido, fo * .075), a3 = texture2D(uRuido, fo * .31);
  vec3 lecho = vec3(.86, .76, .54) * (.8 + a2.r * .3) * (.94 + .1 * sin((fo.x * .5 + fo.y * .9) * 2.4 + a2.g * 9.)); // arena rizada
  float pos = smoothstep(.50, .56, a1.r * .75 + a2.g * .25) * smoothstep(3., 9., o); lecho = mix(lecho, vec3(.045, .105, .05) * (.55 + a3.r * 1.3), pos * .93); // praderas de posidonia
  float roca = smoothstep(.60, .66, a1.g * .6 + a2.r * .4) * (1. - pos); lecho = mix(lecho, vec3(.30, .26, .19) * (.5 + a3.g), roca * .8);
  float k1 = texture2D(uRuido, fo * .05 + vec2(uT * .013, uT * .009)).r, k2 = texture2D(uRuido, fo * .062 - vec2(uT * .011, -uT * .014)).g, caus = pow(1. - abs(k1 + k2 - 1.) * 1.0, 14.); // redes de luz del sol en el fondo
  lecho *= .78 + caus * 1.5 * exp(-hondura * .13);
  vec3 pasa = exp(-hondura * (1. + 1. / max(.35, -rf.y)) * vec3(.185, .034, .030)); float turb = 1. - exp(-hondura * .105);
  cAgua = mix(lecho * pasa, mix(vec3(.02, .36, .42), hondo, smoothstep(4., 34., o + (g1.g - .5) * 22.)), turb);
  float racha = texture2D(uRuido, vWp.xz * .0021 + vec2(uT * .0035, uT * .0012)).g; cAgua *= .86 + racha * .3; dRug += smoothstep(.45, .75, racha) * .10; // rachas de viento que oscurecen y rizan
  // Espuma: vaivén en la orilla, línea que llega y borreguitos mar adentro
  vec4 e1 = texture2D(uRuido, vWp.xz * .085 + vec2(uT * .010, -uT * .007)), e2 = texture2D(uRuido, vWp.xz * .27 - uT * .012); float bur = e1.r * .5 + e2.b * .5, vai = sin(uT * .8 + g1.b * 14.) * .9;
  float esp = smoothstep(3.4 + vai, 1.2 + vai, o + (bur - .5) * 5.) * smoothstep(.36, .60, bur + .12), lin = fract(o * .085 + uT * .06 + e1.g * .22); esp += smoothstep(.90, .97, lin) * smoothstep(1., .985, lin) * smoothstep(12., 3., o) * smoothstep(.40, .62, bur) * .75;
  float cres = texture2D(uRuido, vec2(vWp.x * .8 + vWp.z * .5, vWp.z * .8 - vWp.x * .5) * vec2(.012, .045) + vec2(uT * .004, uT * .021)).r; esp += smoothstep(.70, .80, cres * .8 + racha * .25) * smoothstep(.45, .65, e2.r) * smoothstep(14., 30., o) * .7;
  esp = clamp(esp, 0., 1.); cAgua = mix(cAgua, vec3(.93, .96, .97), esp * .88); dRug += esp * .7;
 #else
  cAgua = mix(cAgua, vec3(.9), smoothstep(2.6, .4, o + (texture2D(uRuido, vWp.xz * .09 + uT * .012).r - .5) * 5.) * .75);
 #endif
  diffuseColor.rgb = cAgua; ocl = mix(ocl, 1., .5); }
#endif
`;
  const NORMAL = `
#if NIVEL >= 2
 { vec2 r = (rel4.xy * 2. - 1.) * uFis.w; vec3 dW = plano ? vec3(r.x, 0., r.y) : vec3(tg.x * r.x, r.y, tg.y * r.x); normal = normalize(normal + (viewMatrix * vec4(dW, 0.)).xyz); }
#endif
`;
  const LUZ = `
 reflectedLight.indirectDiffuse *= ocl * mix(vec3(1.22, 1.0, .78), vec3(1.), ocl); // luz de cielo trazada; el rebote de las fachadas la calienta
 reflectedLight.indirectSpecular *= mix(.25, 1., ocl); reflectedLight.directDiffuse *= mix(.8, 1., ocl);
`;
  const BRUMA = `
 { float d = length(vWp - cameraPosition), f = 1. - exp(-pow(d * uBruma.w, 1.35)); f *= exp(-max(vWp.y, 0.) * .012);
   vec3 c = gl_FragColor.rgb; c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), f * .35); gl_FragColor.rgb = mix(c, uBruma.rgb, f); }
`;
  class MatPBR extends tres.MeshStandardMaterial {
    constructor(o = {}) {
      const { tipo, flota, ...r } = o; super(r); this.flota = !!flota; this.fog = false; const hex = !r.map && !r.vertexColors ? this.color.getHexString() : '', hsl = this.color.getHSL({});
      const t = tipo || (VIDRIO.includes(hex) ? 'vidrio' : METAL.includes(hex) ? 'metal' : MADERA.includes(hex) ? 'madera' : LISO.includes(hex) ? 'laca' : hex && hsl.h > .19 && hsl.h < .45 && hsl.s > .2 ? 'hoja' : 'cal');
      this.poner(t); if (r.roughness === undefined) this.roughness = FISICO[t][0]; if (r.metalness === undefined) this.metalness = FISICO[t][1];
      if (r.map?.image?.getContext) { this.rel = deLienzo(r.map); this.normalMap = nivel >= 2 ? this.rel : null; }
      vivos.add(this); this.addEventListener('dispose', () => vivos.delete(this));
    }
    poner(t) { this.tipo = t; this.defines.TIPO = TIPOS[t]; this.defines.NIVEL = nivel; if (this.flota) this.defines.FLOTA = 1; this.propios ??= { uSucio: { value: 0 }, uRaya: { value: 0 } }; this.propios.uFis = { value: new tres.Vector4(...FISICO[t]) }; this.propios.uRel = { value: relDe(t) }; }
    copy(s) { super.copy(s); this.fog = false; if (s.tipo) { this.flota = s.flota; this.poner(s.tipo); this.rel = s.rel; } return this; }
    onBeforeCompile(s) {
      Object.assign(s.uniforms, U, this.propios);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn; varying vec3 vLp;\n#ifdef FLOTA\nuniform float uT;\n#endif').replace('#include <begin_vertex>', `#include <begin_vertex>
 #if defined(FLOTA) && defined(USE_INSTANCING)
 { float f = instanceMatrix[3].x * .31 + instanceMatrix[3].z * .23, a = sin(uT * 1.25 + f) * .055, b = sin(uT * .9 + f * 1.7) * .03; transformed += vec3(-transformed.y * b, transformed.x * b + transformed.z * a + sin(uT * 1.05 + f) * .2, -transformed.y * a); }
 #endif
 { vec4 q = vec4(transformed, 1.); vec3 m = objectNormal; vLp = transformed;
 #ifdef USE_INSTANCING
  q = instanceMatrix * q; m = mat3(instanceMatrix) * m;
 #endif
  vWp = (modelMatrix * q).xyz; vWn = mat3(modelMatrix) * m; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CAB).replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + dRug, .05, 1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp(metalnessFactor + dMet, 0., 1.);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NORMAL).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + LUZ).replace('#include <tonemapping_fragment>', BRUMA + '#include <tonemapping_fragment>');
    }
    customProgramCacheKey() { return 'pbr'; }
  }
  const T = { ...tres, MeshLambertMaterial: MatPBR };

  // ---------- Mapa de luz, alturas del suelo y distancia a la orilla ----------
  function mapas(r, luz) {
    const { nx, nz, c } = r, d = new Uint8Array(nx * nz * 4), H = new Float32Array(nx * nz); for (let i = 0, k = 0; i < r.rle.length; i += 2) for (let n = r.rle[i + 1], h = r.rle[i] / 20 - 1; n--;) H[k++] = h;
    U.uMapa.value.set(r.x, r.z, (nx - 1) * c, (nz - 1) * c); luz.wrapS = luz.wrapT = tres.ClampToEdgeWrapping; luz.colorSpace = tres.NoColorSpace; luz.flipY = true; luz.minFilter = tres.LinearMipmapLinearFilter; luz.generateMipmaps = true; U.uLuz.value = luz;
    return tierra => { // distancia a tierra por dos pasadas
      const D = new Float32Array(nx * nz).fill(99), C = document.createElement('canvas'); C.width = nx; C.height = nz; const x = C.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.beginPath(); for (const z of tierra) for (const q of z) { for (let i = 0; i < q.length; i += 2) x[i ? 'lineTo' : 'moveTo']((q[i] - r.x) / c + .5, (q[i + 1] - r.z) / c + .5); x.closePath(); } x.fill('evenodd'); const p = x.getImageData(0, 0, nx, nz).data;
      for (let i = 0; i < D.length; i++) if (p[i * 4 + 3] > 127) D[i] = 0; else D[i] = Math.min(99, 99);
      const paso = (i, j, v) => { if (D[j] + v < D[i]) D[i] = D[j] + v; }; for (let y = 1; y < nz; y++) for (let a = 1; a < nx - 1; a++) { const i = y * nx + a; paso(i, i - 1, 1); paso(i, i - nx, 1); paso(i, i - nx - 1, 1.41); paso(i, i - nx + 1, 1.41); } for (let y = nz - 2; y >= 0; y--) for (let a = nx - 2; a > 0; a--) { const i = y * nx + a; paso(i, i + 1, 1); paso(i, i + nx, 1); paso(i, i + nx + 1, 1.41); paso(i, i + nx - 1, 1.41); }
      agua = [D, nx, nz, r.x, r.z, c];
      for (let i = 0; i < D.length; i++) { d[i * 4] = Math.max(0, Math.min(255, (H[i] + 2) / 32 * 255)); d[i * 4 + 1] = Math.min(255, D[i] * c / 60 * 255); d[i * 4 + 3] = 255; }
      const t = new tres.DataTexture(d, nx, nz, tres.RGBAFormat); t.magFilter = t.minFilter = tres.LinearFilter; t.needsUpdate = true; U.uSuelo.value = t;
    };
  }
  // ---------- Cielo HDRI ----------
  function cielo(ren, esc, mod) {
    const b = atob(mod.default), W = mod.ANCHO, H = mod.ALTO, d = new Uint16Array(W * H * 4), h = tres.DataUtils.toHalfFloat; for (let i = 0; i < W * H; i++) { const e = Math.pow(2, b.charCodeAt(i * 4 + 3) - 136); for (let k = 0; k < 3; k++) d[i * 4 + k] = h(Math.min(60, b.charCodeAt(i * 4 + k) * e)); d[i * 4 + 3] = 15360; }
    const t = new tres.DataTexture(d, W, H, tres.RGBAFormat, tres.HalfFloatType); t.mapping = tres.EquirectangularReflectionMapping; t.magFilter = t.minFilter = tres.LinearFilter; t.wrapS = tres.RepeatWrapping; t.needsUpdate = true;
    const p = new tres.PMREMGenerator(ren); esc.environment = p.fromEquirectangular(t).texture; p.dispose(); return t;
  }

  // ---------- Partículas: humo con volumen, chispas, polvo y llamas ----------
  function particulas(max) {
    const g = new tres.BufferGeometry(), a = { position: 3, vel: 3, tono: 3, dato: 4 }, B = {}; for (const [k, n] of Object.entries(a)) { B[k] = new Float32Array(max * n); g.setAttribute(k, new tres.BufferAttribute(B[k], n).setUsage(tres.DynamicDrawUsage)); }
    const L = [], u = { uRuido: U.uRuido, uEsc: { value: 400 }, uSol: { value: new tres.Vector3() }, uT: U.uT };
    const m = new tres.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: tres.CustomBlending, blendSrc: tres.OneFactor, blendDst: tres.OneMinusSrcAlphaFactor, blendEquation: tres.AddEquation,
      vertexShader: `attribute vec3 vel; attribute vec3 tono; attribute vec4 dato; varying vec3 vC; varying vec4 vD; varying vec2 vV; uniform float uEsc;
void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = dato.x * uEsc / max(1., -p.z); vC = tono; vD = dato; vec3 w = (viewMatrix * vec4(vel, 0.)).xyz; float l = length(w.xy); vV = l > .01 ? w.xy / l : vec2(1., 0.); }`,
      fragmentShader: `varying vec3 vC; varying vec4 vD; varying vec2 vV; uniform sampler2D uRuido; uniform vec3 uSol; uniform float uT;
void main(){ vec2 q = gl_PointCoord * 2. - 1.; q.y = -q.y; float a; vec3 c = vC;
 if (vD.w > 2.5) { float d = dot(q, q); if (d > 1. || vD.y < .15) discard; vec3 no = vec3(q, sqrt(1. - d)); gl_FragColor = vec4(c * (.35 + .75 * max(0., dot(no, uSol))) + pow(max(0., no.z * .6 + no.y * .5 - .1), 18.) * .5, 1.); }
 else if (vD.w > .5) { vec2 r = vec2(dot(q, vV), dot(q, vec2(-vV.y, vV.x))); a = smoothstep(1., 0., length(r * vec2(1., vD.w > 1.5 ? 1. : 7.))); a *= a; c *= 1. + 2. * a; a *= vD.y; gl_FragColor = vec4(c * a, a * .15); }
 else { float d2 = dot(q, q); if (d2 > 1.) discard; float z = sqrt(1. - d2); // cada bocanada se ilumina como una esfera de humo deshilachada
  vec2 w = q * .16 + vD.z; float n = texture2D(uRuido, w + z * .05 + uT * .01).r * .65 + texture2D(uRuido, w * 2.7 - uT * .02).g * .35; float den = z * z * smoothstep(.12, .72, n + z * .35 - .12);
  vec3 no = normalize(vec3(q + (n - .5) * .9, z)); float l = .5 + .5 * dot(no, uSol); a = clamp(den * 1.5, 0., 1.) * vD.y; c *= mix(vec3(.36, .42, .54), vec3(1.12, 1.06, .96), l * l) * (.62 + n * .55); gl_FragColor = vec4(c * a, a); }
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
    const o = new tres.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; const s = new tres.Vector3();
    return { obj: o, limpiar() { L.length = 0; },
      // tipo 0 humo, 1 chispa, 2 brillo o llama
      echar(tipo, x, y, z, vx, vy, vz, vida, t0, t1, color, alfa = 1, grav = 0, roce = 1.5) { if (L.length >= max) L.shift(); L.push({ tipo, x, y, z, vx, vy, vz, v: vida, V: vida, t0, t1, c: color, a: alfa, g: grav, r: roce, s: Math.random(), suelo: y - 1.2 }); },
      paso(dt, cam, alto, sol) {
        let n = 0; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; if ((p.v -= dt) <= 0) L.splice(i, 1); }
        for (const p of L) { const k = Math.exp(-p.r * dt); p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if ((p.tipo === 1 || p.tipo === 3) && p.y < p.suelo) { p.y = p.suelo; p.vy = Math.abs(p.vy) * .45; }
          const f = 1 - p.v / p.V, i3 = n * 3, i4 = n * 4; B.position[i3] = p.x; B.position[i3 + 1] = p.y; B.position[i3 + 2] = p.z; B.vel[i3] = p.vx; B.vel[i3 + 1] = p.vy; B.vel[i3 + 2] = p.vz; B.tono.set(p.c, i3); B.dato[i4] = p.t0 + (p.t1 - p.t0) * Math.sqrt(f); B.dato[i4 + 1] = p.a * (p.tipo ? 1 - f * f : Math.min(1, f * 9) * (1 - f) ** 1.3); B.dato[i4 + 2] = p.s; B.dato[i4 + 3] = p.tipo; n++; }
        g.setDrawRange(0, n); for (const k in B) g.attributes[k].needsUpdate = true; u.uEsc.value = alto / (2 * Math.tan(cam.fov * Math.PI / 360)); u.uSol.value.copy(s.copy(sol).normalize().transformDirection(cam.matrixWorldInverse)); o.visible = n > 0;
      } };
  }
  // Exposición automática: mide cuánta luz de cielo trazada llega a la zona de carrera
  let claro = null;
  function luzEn(x, z) {
    const m = U.uMapa.value; if (!claro) { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(U.uLuz.value.image, 0, 0, 128, 128); claro = k.getImageData(0, 0, 128, 128).data; }
    const i = Math.max(0, Math.min(127, (x - m.x) / m.z * 128 | 0)), j = Math.max(0, Math.min(127, (z - m.y) / m.w * 128 | 0)); return claro[(j * 128 + i) * 4] / 255;
  }
  // Cuánto mar hay alrededor de un punto (0 a 1), para el sonido
  let agua = null; const marEn = (x, z) => { if (!agua) return 0; const [D, nx, nz, x0, z0, c] = agua; let n = 0; for (const [a, b] of [[0, 0], [0, -30], [30, 0], [-30, 0], [0, 30], [25, -55], [-25, -55], [55, -20]]) { const i = Math.round((x + a - x0) / c), j = Math.round((z + b - z0) / c); if (i >= 0 && j >= 0 && i < nx && j < nz && D[j * nx + i] > 0) n++; } return Math.min(1, n / 3); };
  return { T, U, luzEn, marEn, mapas, cielo, particulas, get nivel() { return nivel; }, fijarNivel(n) { nivel = n; for (const m of vivos) { m.defines.NIVEL = n; if (m.rel) m.normalMap = n >= 2 ? m.rel : null; m.needsUpdate = true; } } };
}
