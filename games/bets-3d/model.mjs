export const BASES = [-9, 9];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const approach = (p, to, speed, dt) => {
  const d = distance(p, to), k = Math.min(1, speed * dt / (d || 1));
  p.x += (to.x - p.x) * k; p.z += (to.z - p.z) * k;
  return d < speed * dt + 0.05;
};
export class BetsMatch {
  constructor({ target = 5, seed = 42 } = {}) { this.reset(target, seed); }
  random() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  reset(target = this.target, seed = 42) {
    this.target = [3, 5, 10].includes(+target) ? +target : 5;
    this.seed = seed; this.time = 0; this.score = [0, 0]; this.battingTeam = 0;
    this.fouls = 0; this.mode = 'menu'; this.phase = 'ready'; this.phaseTime = 0;
    this.round = 0; this.lastHit = null; this.winner = null; this.run = null; this.aim = 0;
    this.message = 'Duas latas. Quatro amigos. A rua é nossa.'; this.eventId = 0;
    this.players = Array.from({ length: 4 }, (_, id) => ({ id, team: id < 2 ? 0 : 1, x: 0, z: 0, home: id % 2, swing: 0, lifted: false, moving: false }));
    this.active = 0; this.canDown = null; this.setup();
  }
  say(text) { this.message = text; this.eventId++; }
  get batters() { return this.players.filter(p => p.team === this.battingTeam); }
  get fielders() { return this.players.filter(p => p.team !== this.battingTeam); }
  get controlled() { return this.players[this.active]; }
  safe(base) { return this.batters.some(p => p.home === base && Math.hypot(p.x - BASES[base], p.z - 0.9) < 0.65 && !p.lifted && p.swing <= 0 && !this.run); }
  setup() {
    this.phase = 'ready'; this.phaseTime = 0; this.run = null; this.lastHit = null; this.canDown = null;
    this.batters.forEach(p => { p.x = BASES[p.home]; p.z = 0.9; p.lifted = false; p.swing = 0; });
    this.fielders.forEach((p, i) => { p.home = i; p.x = BASES[i] + (i ? 3 : -3); p.z = 0; p.swing = 0; });
    this.receive = this.round % 2; this.round++;
    const holder = this.fielders[1 - this.receive];
    this.ball = { x: holder.x, y: 1.1, z: holder.z, vx: 0, vy: 0, vz: 0, holder: holder.id, kind: 'held', target: null };
    this.active = this.battingTeam === 0 ? this.batters.find(p => p.home === this.receive).id : holder.id;
  }
  start() { this.mode = 'playing'; this.say(this.battingTeam === 0 ? 'Taco no círculo. Espere a bola e rebata com Espaço.' : 'Você está na bola. Espaço para arremessar.'); }
  action(type) {
    if (type === 'pause') { if (this.mode === 'playing') this.mode = 'paused'; else if (this.mode === 'paused') this.mode = 'playing'; return; }
    if (this.mode !== 'playing' || this.phase === 'turnover') return;
    const p = this.controlled;
    if (type === 'switch') {
      const mates = this.players.filter(q => q.team === 0);
      this.active = mates.find(q => q.id !== this.active).id;
      this.say(`Você controla ${this.active === 0 ? 'Bia' : 'Davi'}.`); return;
    }
    if (type === 'lift' && p.team === this.battingTeam && !this.run) {
      p.lifted = !p.lifted; this.say(p.lifted ? 'Taco levantado: sua lata está exposta!' : 'Taco no círculo: base protegida.'); return;
    }
    if (type === 'run' && p.team === this.battingTeam) { this.startRun(); return; }
    if (type === 'return' && p.team === this.battingTeam && this.run) {
      if (!this.run.scored) { this.run.returning = true; this.say('Voltando! Proteja as duas latas.'); }
      else this.say('Vocês já cruzaram. Termine a corrida até o círculo.');
      return;
    }
    if (type === 'primary') {
      if (p.team === this.battingTeam) this.swing(p);
      else if (this.ball.holder !== null && this.players[this.ball.holder].team === 0) {
        this.active = this.ball.holder; this.throwBall();
      } else this.say('Busque a bola com WASD. Seu parceiro também ajuda.');
    }
  }
  swing(p) {
    if (p.swing > 0 || this.run) return;
    p.swing = 0.58; p.lifted = false;
    const b = this.ball, incoming = b.kind === 'pitch';
    const ahead = (b.x - BASES[p.home]) * (p.home ? -1 : 1);
    if (incoming && this.receive === p.home && ahead < 2.65 && ahead > -0.55 && Math.abs(b.z) < 0.95 && b.y < 1.4) {
      this.hit(p, ahead < 0.25); return;
    }
    this.say(incoming ? 'Passou longe do taco. Ele volta ao círculo ao fim do golpe.' : 'Espere a bola chegar à faixa amarela.');
  }
  hit(p, backward = false) {
    const dir = p.home ? -1 : 1, b = this.ball;
    this.lastHit = backward ? 'backward' : 'forward';
    if (backward) {
      this.fouls++; this.say(`Para trás! ${this.fouls}/3 — na terceira, passam os tacos.`);
      if (this.fouls >= 3) { this.turnover('Três rebatidas para trás. Os tacos trocaram de dupla!'); return; }
    } else this.say('Bola para frente! R para correr e cruzar os tacos.');
    b.vx = dir * (backward ? -7 : 12 + Math.cos(this.aim) * 2);
    b.vz = backward ? 7 : 11 + this.aim * 5; b.vy = backward ? 4 : 9;
    b.y = 0.65; b.kind = 'loose'; b.holder = null; b.target = null;
    this.phase = 'live'; this.phaseTime = 0; this.aiRunAt = backward ? Infinity : this.time + 0.6;
  }
  startRun() {
    if (this.run || this.lastHit !== 'forward' || !['live', 'held', 'throw'].includes(this.phase)) return;
    this.run = { progress: 0, scored: false, returning: false, from: this.batters.map(p => p.home) };
    this.batters.forEach(p => { p.lifted = false; p.swing = 0; });
    this.say('Vai, vai! As duas latas estão expostas.');
  }
  throwBall() {
    const b = this.ball;
    if (b.holder === null) return;
    const holder = this.players[b.holder];
    const vulnerable = [0, 1].filter(i => !this.safe(i));
    const target = vulnerable.length ? vulnerable.reduce((a, i) => Math.abs(BASES[i] - holder.x) < Math.abs(BASES[a] - holder.x) ? i : a) : (holder.x < 0 ? 1 : 0);
    this.receive = target;
    const tx = BASES[target] + (target ? 0.75 : -0.75), tz = 0;
    const d = Math.hypot(tx - holder.x, tz - holder.z), speed = this.lastHit === 'forward' ? 22 : 14;
    b.x = holder.x; b.z = holder.z; b.y = 0.32; b.vx = (tx - b.x) / d * speed; b.vz = (tz - b.z) / d * speed; b.vy = 0;
    b.holder = null; b.target = target; b.kind = vulnerable.length || this.lastHit ? 'return' : 'pitch';
    b.targetX = tx; this.phase = b.kind === 'pitch' ? 'pitch' : 'throw'; this.phaseTime = 0;
    this.aiSwingAt = this.random() < 0.78 ? 0.9 + this.random() * 0.8 : -99;
    this.say(b.kind === 'pitch' ? 'Lá vem a bola. Rebata na faixa amarela!' : 'Bola na lata! Chegue ao círculo antes dela.');
  }
  turnover(reason, can = null) {
    this.phase = 'turnover'; this.phaseTime = 0; this.canDown = can; this.run = null;
    this.ball.kind = 'dead'; this.ball.holder = null; this.say(reason);
  }
  finishBall() { this.phase = 'settle'; this.phaseTime = 0; this.ball.kind = 'dead'; this.ball.holder = null; }
  update(dt, keys = {}) {
    if (this.mode !== 'playing') return;
    dt = Math.min(dt, 1 / 30); this.time += dt; this.phaseTime += dt;
    this.players.forEach(p => { p.swing = Math.max(0, p.swing - dt); p.moving = false; });
    if (this.phase === 'turnover') {
      if (this.phaseTime > 2.6) {
        this.battingTeam = 1 - this.battingTeam; this.fouls = 0; this.setup();
        this.say(this.battingTeam === 0 ? 'Tacos com o Sol! Espere o arremesso.' : 'Tacos com a Rua. Você busca e arremessa com Espaço.');
      } return;
    }
    if (this.phase === 'settle') { if (this.phaseTime > 1.35 && !this.run) this.setup(); return; }
    const b = this.ball, user = this.controlled;
    if (user.team !== this.battingTeam) {
      let dx = Number.isFinite(keys.moveX) ? keys.moveX : (+!!keys.right - +!!keys.left), dz = Number.isFinite(keys.moveZ) ? keys.moveZ : (+!!keys.down - +!!keys.up), norm = Math.max(1, Math.hypot(dx, dz));
      user.x = clamp(user.x + dx / norm * 7 * dt, -23, 23); user.z = clamp(user.z + dz / norm * 7 * dt, -15, 15);
      user.moving = !!(dx || dz);
    } else this.aim = clamp(this.aim + ((+!!keys.right) - (+!!keys.left)) * dt, -1, 1);
    if (this.run) {
      const r = this.run; r.progress = clamp(r.progress + (r.returning ? -1 : 1) * 6.4 / 18 * dt, 0, 1);
      this.batters.forEach((p, i) => { const from = BASES[r.from[i]], to = -from; p.x = from + (to - from) * r.progress; p.z = 0.9; p.moving = true; });
      if (r.progress >= 0.5 && !r.scored) {
        r.scored = true; this.score[this.battingTeam]++; this.say('TOCOU OS TACOS! +1 ponto. Continue até o círculo.');
        if (this.score[this.battingTeam] >= this.target) { this.winner = this.battingTeam; this.mode = 'over'; this.say(this.winner === 0 ? 'A rua é de vocês! Vitória do Sol.' : 'A Rua venceu. Bora uma revanche?'); return; }
      }
      if (r.progress >= 1 || r.returning && r.progress <= 0) {
        this.batters.forEach((p, i) => { p.home = r.returning ? r.from[i] : 1 - r.from[i]; p.x = BASES[p.home]; p.z = 0.9; });
        this.run = null; this.aiRunAt = this.time + 1.0;
      }
    }
    if (this.battingTeam === 1 && !this.run && this.lastHit === 'forward' && this.time > this.aiRunAt && b.kind === 'loose' && b.holder === null) this.startRun();
    if (b.holder !== null) {
      const h = this.players[b.holder]; b.x = h.x; b.z = h.z; b.y = 1.15;
      if (h.team === 1 && this.phaseTime > (this.phase === 'ready' ? 2.3 : 0.7)) {
        if (this.phase !== 'ready' && this.safe(0) && this.safe(1)) { if (this.phaseTime > 2.0) this.setup(); }
        else this.throwBall();
      }
      return;
    }
    if (b.kind === 'pitch' || b.kind === 'return') {
      const prevX = b.x; b.x += b.vx * dt; b.z += b.vz * dt;
      if (b.kind === 'pitch') {
        const p = this.batters.find(p => p.home === this.receive), ahead = (b.x - BASES[p.home]) * (p.home ? -1 : 1);
        if (p.id !== this.active && ahead < this.aiSwingAt && ahead > -0.5 && Math.abs(b.z) < 0.95 && b.y < 1.4 && !p.swing) this.swing(p);
      }
      if (this.phase === 'turnover' || b.kind === 'loose') return;
      const crossed = (prevX - b.targetX) * (b.x - b.targetX) <= 0 || Math.hypot(b.x - b.targetX, b.z) < 0.45;
      if (crossed) {
        if (!this.safe(b.target)) this.turnover('LATA NO CHÃO! Os tacos agora são da outra dupla.', b.target);
        else { this.say('Taco no círculo. Lata protegida!'); b.kind = 'loose'; b.vx *= 0.17; b.vz = 3; b.vy = 2; this.phase = 'live'; this.phaseTime = 0; }
      }
    } else if (b.kind === 'loose') {
      b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.vy -= 14 * dt;
      if (b.y <= 0.22) { b.y = 0.22; b.vy = Math.abs(b.vy) > 1.2 ? Math.abs(b.vy) * 0.36 : 0; b.vx *= Math.exp(-2.3 * dt); b.vz *= Math.exp(-2.3 * dt); }
      if (Math.abs(b.x) > 23) { b.x = clamp(b.x, -23, 23); b.vx *= -0.5; }
      if (Math.abs(b.z) > 15) { b.z = clamp(b.z, -15, 15); b.vz *= -0.5; }
      const candidates = this.fielders.slice().sort((a, c) => distance(a, b) - distance(c, b));
      for (const p of this.fielders) {
        if (p.id !== this.active && (p.id === candidates[0].id || candidates[0].id === this.active && distance(this.controlled, b) > 3)) { approach(p, b, 5.4, dt); p.moving = true; }
        if (distance(p, b) < 0.95 && b.y < 1.7) {
          b.holder = p.id; b.kind = 'held'; this.phase = 'held'; this.phaseTime = 0;
          if (p.team === 0) { this.active = p.id; this.say('Bola na mão! Espaço para mirar na lata exposta.'); }
          else this.say('A Rua pegou a bola! Volte ao círculo.');
          break;
        }
      }
    }
  }
  snapshot() {
    const round = n => Math.round(n * 100) / 100;
    const b = this.ball;
    return { coordinates: 'x: entre bases (-9 e +9), y: altura, z: lateral da rua', mode: this.mode, phase: this.phase, time: round(this.time), battingTeam: this.battingTeam, controlled: this.active, target: this.target, score: this.score.slice(), fouls: this.fouls, lastHit: this.lastHit, receive: this.receive, aim: round(this.aim), bases: BASES.map((x, i) => ({ x, protected: this.safe(i), down: this.canDown === i })), players: this.players.map(p => ({ id: p.id, team: p.team, x: round(p.x), z: round(p.z), home: p.home, swing: round(p.swing), lifted: p.lifted })), ball: { x: round(b.x), y: round(b.y), z: round(b.z), vx: round(b.vx), vz: round(b.vz), holder: b.holder, kind: b.kind, target: b.target }, run: this.run ? { progress: round(this.run.progress), returning: this.run.returning, scored: this.run.scored } : null, winner: this.winner, message: this.message };
  }
}
