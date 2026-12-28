// Salas online. El anfitrión lleva la partida; los demás envían sus mandos y reciben el estado.
// Los avisos van por un canal de Supabase Realtime; la partida, por conexión directa entre navegadores, y si no se puede, por el mismo canal.
const WS = 'wss://tzmkyyrzdaysyldkbfbl.supabase.co/realtime/v1/websocket', CLAVE = 'sb_publishable_FtIUrte2rK0HQWsfAQ8avQ_50AURPLc';
const HIELO = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }, VER = 1, MAX = 6;
const azar = (n, abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ') => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => abc[v % abc.length]).join('');
export const nuevoCodigo = () => azar(5), limpiarCodigo = c => String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), limpiarNombre = n => String(n ?? '').replace(/[\u0000-\u001f<>&"'`\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 12);

class Canal { // cliente mínimo del protocolo de Realtime
  constructor(sala, oir, estado) { this.tema = 'realtime:gasbaix-' + sala; this.oir = oir; this.estado = estado; this.ref = 1; this.espera = 500; this.abrir(); }
  abrir() {
    if (this.fin) return; const w = this.w = new WebSocket(`${WS}?apikey=${CLAVE}&vsn=1.0.0`);
    w.onopen = () => { this.join = String(++this.ref); this.crudo('phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, this.join); };
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.event === 'phx_reply' && m.ref === this.join) { this.ok = m.payload?.status === 'ok'; if (this.ok) { this.espera = 500; this.estado(true); } else w.close(); } else if (m.event === 'broadcast' && m.payload?.event === 'm') this.oir(m.payload.payload); else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); };
    w.onclose = () => { if (this.w !== w) return; const antes = this.ok; this.ok = false; if (antes) this.estado(false); if (!this.fin) setTimeout(() => this.abrir(), this.espera = Math.min(8000, this.espera * 1.7)); };
    clearInterval(this.lat); this.lat = setInterval(() => { if (w.readyState === 1) w.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++this.ref) })); }, 25000);
  }
  crudo(event, payload, ref = String(++this.ref)) { if (this.w.readyState === 1) this.w.send(JSON.stringify({ topic: this.tema, event, payload, ref, join_ref: this.join })); }
  enviar(m) { if (this.ok) this.crudo('broadcast', { type: 'broadcast', event: 'm', payload: m }); return this.ok; }
  cerrar() { this.fin = true; clearInterval(this.lat); this.w.close(); }
}

export class Sala {
  // al: { lista(l), estado(e), mandos(id, m), entra(j), sale(j), mensaje(texto), cerrada(motivo) }
  constructor(codigo, nombre, anfitrion, al) {
    Object.assign(this, { codigo, nombre, anfitrion, al, id: azar(10), jug: new Map(), config: null, dentro: anfitrion, t: 0, tEnv: 0, visto: performance.now(), jefe: null });
    if (anfitrion) this.jug.set(this.id, { id: this.id, nombre, slot: 0, yo: true });
    this.canal = new Canal(codigo, m => this.recibir(m), ok => { if (ok) this.saludar(); });
    this.reloj = setInterval(() => this.pulso(), 1000);
  }
  saludar(pide) { if (this.anfitrion) this.anunciar(); else this.canal.enviar({ t: 'hola', de: this.id, nombre: this.nombre, v: VER, pide }); }
  anunciar() { this.tAnun = performance.now(); this.canal.enviar({ t: 'sala', de: this.id, v: VER, l: this.lista(), c: this.config }); }
  lista() { return [...this.jug.values()].sort((a, b) => a.slot - b.slot).map(j => ({ id: j.id, nombre: j.nombre, slot: j.slot })); }
  pulso() {
    const h = performance.now();
    if (this.anfitrion) { for (const j of [...this.jug.values()]) if (!j.yo && h - j.visto > 12000) this.quitar(j); if (h - (this.tAnun || 0) > 2800) this.anunciar(); }
    else { if (!this.dentro || h - (this.tHola || 0) > 3500) { this.tHola = h; this.saludar(); } if (this.dentro && h - this.visto > 25000) { this.cerrar(); this.al.cerrada('Se ha perdido la conexión con quien creó la sala.'); } if (this.dentro && this.jefe && !this.directa && (this.tRtc === undefined || h - this.tRtc > 9000) && (this.nRtc || 0) < 4) this.llamar(); }
  }
  get directa() { return this.dc?.readyState === 'open'; }
  recibir(m) {
    if (!m || typeof m !== 'object' || m.para && m.para !== this.id) return;
    if (this.anfitrion) {
      const j = this.jug.get(m.de); if (j) j.visto = performance.now();
      if (m.t === 'hola') { if (m.v !== VER) return this.canal.enviar({ t: 'no', de: this.id, para: m.de, por: 'version' }); if (!j) this.admitir(m); else if (m.pide) this.anunciar(); }
      else if (m.t === 'sala' && m.de !== this.id && !this.avisado) { this.avisado = true; }
      else if (j && m.t === 'adios') this.quitar(j); else if (j && m.t === 'rtc') this.contestar(j, m); else if (j && m.t === 'i') this.al.mandos(j, m);
    } else {
      if (m.t === 'sala') { if (this.jefe && this.jefe !== m.de) return; this.visto = performance.now(); const estoy = Array.isArray(m.l) && m.l.some(j => j.id === this.id); if (estoy) { this.jefe = m.de; this.dentro = true; this.nJug = m.l.length - 2; this.al.lista(m.l.slice(0, MAX).map(j => ({ id: String(j.id), nombre: limpiarNombre(j.nombre), slot: j.slot | 0 })), m.c); } else if (this.dentro) { this.dentro = false; this.saludar(); } }
      else if (m.de !== this.jefe && m.t !== 'no') return;
      else if (m.t === 'no') { this.cerrar(); this.al.cerrada(m.por === 'llena' ? 'La sala está llena.' : 'Hay una versión nueva del juego. Recarga la página.'); }
      else if (m.t === 'e') { this.visto = performance.now(); if (!this.directa) this.al.estado(m); } else if (m.t === 'rtc') this.respuesta(m); else if (m.t === 'fin') { this.cerrar(); this.al.cerrada('Quien creó la sala la ha cerrado.'); }
    }
  }
  // ---- anfitrión
  admitir(m) {
    const usados = new Set([...this.jug.values()].map(j => j.slot)); let slot = 1; while (usados.has(slot)) slot++;
    if (slot >= MAX || this.al.cabe && !this.al.cabe(slot)) return this.canal.enviar({ t: 'no', de: this.id, para: m.de, por: 'llena' });
    const j = { id: String(m.de).slice(0, 12), nombre: limpiarNombre(m.nombre) || 'Jugador', slot, visto: performance.now() }; this.jug.set(j.id, j); this.al.entra(j); this.anunciar(); this.al.lista(this.lista(), this.config);
  }
  quitar(j) { this.jug.delete(j.id); j.pc?.close(); this.al.sale(j); this.anunciar(); this.al.lista(this.lista(), this.config); }
  async contestar(j, m) {
    try {
      if (m.sdp) { j.pc?.close(); const pc = j.pc = new RTCPeerConnection(HIELO); j.cola = []; pc.onicecandidate = e => e.candidate && this.canal.enviar({ t: 'rtc', de: this.id, para: j.id, ice: e.candidate.toJSON(), n: m.n });
        pc.ondatachannel = e => { j.dc = e.channel; j.dc.onmessage = q => { j.visto = performance.now(); try { const d = JSON.parse(q.data); if (d.t === 'i') this.al.mandos(j, d); } catch {} }; };
        await pc.setRemoteDescription(m.sdp); for (const c of j.cola.splice(0)) await pc.addIceCandidate(c); j.listo = true; await pc.setLocalDescription(await pc.createAnswer()); this.canal.enviar({ t: 'rtc', de: this.id, para: j.id, sdp: pc.localDescription.toJSON(), n: m.n }); }
      else if (m.ice && j.pc) { if (j.pc.remoteDescription) await j.pc.addIceCandidate(m.ice); else j.cola.push(m.ice); }
    } catch {}
  }
  // Se llama en cada imagen: reparte el estado 20 veces por segundo en directo y 12 por el canal
  repartir(hacer) {
    const h = performance.now(), otros = [...this.jug.values()].filter(j => !j.yo); if (!otros.length) return; const dir = otros.filter(j => j.dc?.readyState === 'open'), lento = dir.length < otros.length; let txt;
    if (h - this.t > 46) { this.t = h; for (const j of dir) if (j.dc.bufferedAmount < 20000) { txt ??= JSON.stringify({ ...hacer(), t: 'e', de: this.id }); try { j.dc.send(txt); } catch {} } }
    if (lento && h - this.tEnv > 84 + 45 * (otros.length - dir.length - 1)) { this.tEnv = h; this.canal.enviar({ ...hacer(), t: 'e', de: this.id }); }
  }
  // ---- invitado
  async llamar() {
    this.tRtc = performance.now(); this.nRtc = (this.nRtc || 0) + 1; const n = this.nLlam = (this.nLlam || 0) + 1; try {
      this.pc?.close(); const pc = this.pc = new RTCPeerConnection(HIELO); this.cola = []; pc.onicecandidate = e => e.candidate && this.canal.enviar({ t: 'rtc', de: this.id, para: this.jefe, ice: e.candidate.toJSON(), n });
      const dc = this.dc = pc.createDataChannel('gas', { ordered: false, maxRetransmits: 0 }); dc.onopen = () => { this.nRtc = 0; }; dc.onmessage = e => { this.visto = performance.now(); try { const d = JSON.parse(e.data); if (d.t === 'e') this.al.estado(d); } catch {} };
      await pc.setLocalDescription(await pc.createOffer()); this.canal.enviar({ t: 'rtc', de: this.id, para: this.jefe, sdp: pc.localDescription.toJSON(), n });
    } catch {}
  }
  async respuesta(m) { try { if (m.n === this.nLlam && this.pc) { if (m.sdp && this.pc.signalingState === 'have-local-offer') { await this.pc.setRemoteDescription(m.sdp); for (const c of this.cola.splice(0)) await this.pc.addIceCandidate(c); } else if (m.ice) { if (this.pc.remoteDescription) await this.pc.addIceCandidate(m.ice); else this.cola.push(m.ice); } } } catch {} }
  mandar(m) { const h = performance.now(), cambia = m.clave !== this.ult; if (!cambia && h - this.t < (this.directa ? 33 : 160 + 70 * (this.nJug || 0)) || h - this.t < (this.directa ? 12 : 70)) return; this.t = h; this.ult = m.clave; const { clave, ...d } = m; if (this.directa) { try { this.dc.send(JSON.stringify({ ...d, t: 'i' })); } catch {} } else this.canal.enviar({ ...d, t: 'i', de: this.id, para: this.jefe }); }
  cerrar() { if (this.fuera) return; this.fuera = true; clearInterval(this.reloj); this.canal.enviar({ t: this.anfitrion ? 'fin' : 'adios', de: this.id }); setTimeout(() => this.canal.cerrar(), 250); this.pc?.close(); for (const j of this.jug.values()) j.pc?.close(); }
}
