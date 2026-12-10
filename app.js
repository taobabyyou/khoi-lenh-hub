'use strict';
/* Khối Lệnh Hub — lập trình kéo thả cho hub LEGO WeDo 2.0 qua Web Bluetooth.
   Giao thức hub chép từ thư viện LegoDeviceSDK của app WeDo 2.0 chính hãng (đã thử trên hub thật). */

const $ = s => document.querySelector(s);
const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* =================== Biểu tượng 25 khối (chuẩn WeDo 2.0) =================== */
const ov = (d, w = 3.5) => `<path d="${d}" fill="none" stroke="#08240e" stroke-opacity=".45" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const MOTOR = `<g transform="translate(8,-2)">
  <path d="M5 14l9-5h19l6 4v14l-6 4H14l-9-5z" fill="#e9ecef" stroke="#6c757d" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M5 14l9 3v12l-9-3z" fill="#ced4da" stroke="#6c757d" stroke-width="1.2" stroke-linejoin="round"/>
  <rect x="14" y="10" width="18" height="17" rx="2" fill="#f8f9fa" stroke="#adb5bd" stroke-width="1"/>
  <circle cx="29" cy="15.5" r="2.6" fill="#e03131" stroke="#fff" stroke-width=".7"/>
  <circle cx="23" cy="15.5" r="1.9" fill="#495057"/>
  <circle cx="23" cy="22" r="1.9" fill="#495057"/>
  <circle cx="29" cy="22" r="1.9" fill="#495057"/>
</g>`;
const SCREEN = inner => `<rect x="5" y="7" width="38" height="28" rx="4" fill="#fff" stroke="#a61e22" stroke-width="1"/><rect x="8" y="10" width="32" height="22" rx="2" fill="#3a8dde"/>${inner}`;
const T = (s, fill = '#fff', size = 13, y = 26) => `<text x="24" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" fill="${fill}" font-family="system-ui,sans-serif">${s}</text>`;
const HUB_MINI = `<g transform="translate(3,4)">
  <polygon points="8,14 23,7 38,13 23,20" fill="#fff" stroke="#6c757d" stroke-width="1.2" stroke-linejoin="round"/>
  <polygon points="8,14 23,20 23,31 8,25" fill="#dee2e6" stroke="#6c757d" stroke-width="1.2" stroke-linejoin="round"/>
  <polygon points="23,20 38,13 38,24 23,31" fill="#ced4da" stroke="#6c757d" stroke-width="1.2" stroke-linejoin="round"/>
  <circle cx="30" cy="20" r="2.4" fill="#339af0" stroke="#fff" stroke-width=".8"/>
</g>`;
const RAINBOW = ['#e03131', '#ff922b', '#ffd43b', '#40c057', '#228be6', '#7048e8'].map((c, i) => {
  const r = 14 - i * 2;
  return `<path d="M${17 - r} 45a${r} ${r} 0 0 1 ${2 * r} 0" fill="none" stroke="${c}" stroke-width="2.1"/>`;
}).join('');

const ICON = {
  motor_power: MOTOR + ov('M4 44a12 12 0 0 1 24 0', 3) + ov('M16 44l7-8', 2.8) + `<circle cx="16" cy="44" r="2.2" fill="#fff"/>`,
  motor_for:   MOTOR + `<path d="M9 28h14M9 44h14" stroke="#08240e" stroke-width="3.5" stroke-linecap="round"/><path d="M9 28h14M9 44h14" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M11 29c0 5.5 10 4.5 10 7s-10 2-10 7M21 29c0 5.5-10 4.5-10 7s10 2 10 7" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/>`,
  motor_off:   MOTOR + ov('M9 28l14 15M23 28L9 43', 4.5),
  motor_ccw:   MOTOR + ov('M10 39a8.5 8.5 0 1 0 3-8.5', 3.2) + ov('M16 26l-5 4 4 5', 3),
  motor_cw:    MOTOR + ov('M23 39a8.5 8.5 0 1 1-3-8.5', 3.2) + ov('M17 26l5 4-4 5', 3),
  light:       HUB_MINI + RAINBOW,
  sound:       ov('M18 35V12l17-4v23', 3.5) + `<circle cx="14" cy="35" r="5" fill="#fff" stroke="#7a1115" stroke-width="1"/><circle cx="31" cy="31" r="5" fill="#fff" stroke="#7a1115" stroke-width="1"/>`,
  bg:          SCREEN(`<circle cx="32" cy="15" r="3" fill="#ffe066"/><path d="M8 32l9-11 6 7 5-5 12 9z" fill="#69db7c"/>`),
  disp_num:    SCREEN(T('123')),
  disp_add:    SCREEN(T('123')) + ov('M11 35v10M6 40h10', 3.4),
  disp_size:   SCREEN('') + ov('M13 13l5 5M35 13l-5 5M13 29l5-5M35 29l-5-5', 2.8),
  start:       `<path d="M16 9l23 15-23 15z" fill="#2b9a3e" stroke="#1b6b28" stroke-width="2" stroke-linejoin="round"/>`,
  start_key:   `<path d="M8 17h32l-4 21H12z" fill="#adb5bd" stroke="#6c757d" stroke-width="1.2" stroke-linejoin="round"/><path d="M11 10h26l-3 19H14z" fill="#f8f9fa" stroke="#ced4da" stroke-width="1.2" stroke-linejoin="round"/>`,
  start_msg:   `<path d="M6 12h36l-3 24H9z" fill="#f8f9fa" stroke="#868e96" stroke-width="1.5" stroke-linejoin="round"/><path d="M11 16h26l-2 15H13z" fill="#fff" stroke="#adb5bd" stroke-width="1.2"/><path d="M11 16l13 9 13-9" fill="none" stroke="#868e96" stroke-width="1.5"/>`,
  send_msg:    `<rect x="7" y="13" width="34" height="22" rx="2" fill="#fff" stroke="#868e96" stroke-width="1.5"/><path d="M7 13l17 13 17-13" fill="none" stroke="#868e96" stroke-width="1.6" stroke-linejoin="round"/>`,
  wait:        `<path d="M13 8h22M13 40h22" stroke="#495057" stroke-width="3.5" stroke-linecap="round"/><path d="M15 9c0 9 18 8 18 15S15 31 15 39h18c0-8-18-8-18-15s18-6 18-15z" fill="#f8f9fa" stroke="#495057" stroke-width="2"/><path d="M18 37h12l-6-6z" fill="#fab005"/>`,
  loop:        `<path d="M35 19a12 12 0 0 0-21-2" fill="none" stroke="#212529" stroke-width="5.2" stroke-linecap="round"/><path d="M13 29a12 12 0 0 0 21 2" fill="none" stroke="#212529" stroke-width="5.2" stroke-linecap="round"/><path d="M35 19a12 12 0 0 0-21-2M13 29a12 12 0 0 0 21 2" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M13 9v8h8M35 39v-8h-8" fill="none" stroke="#212529" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 9v8h8M35 39v-8h-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  in_tilt:     `<g transform="rotate(-18 20 26)"><rect x="7" y="17" width="26" height="16" rx="3" fill="#f8f9fa" stroke="#6c757d" stroke-width="1.4"/><rect x="11" y="13" width="6" height="4" rx="1" fill="#e9ecef" stroke="#6c757d"/><rect x="23" y="13" width="6" height="4" rx="1" fill="#e9ecef" stroke="#6c757d"/></g>` + ov('M37 10q7 8 1 16', 2.4) + ov('M35 23l3 3 3-4', 2.4),
  in_motion:   `<rect x="6" y="17" width="24" height="16" rx="3" fill="#f8f9fa" stroke="#6c757d" stroke-width="1.4"/><circle cx="14" cy="25" r="2.5" fill="#495057"/><circle cx="22" cy="25" r="2.5" fill="#495057"/>` + ov('M34 18q4 7 0 14M40 14q6 11 0 22', 2.4),
  in_mic:      `<rect x="16" y="7" width="11" height="20" rx="5.5" fill="#dee2e6" stroke="#495057" stroke-width="1.5"/>` + ov('M12 22a10 10 0 0 0 20 0M22 32v7M16 40h12', 2.6) + ov('M36 14q4 6 0 12', 2.2),
  in_num:      `<rect x="6" y="14" width="36" height="20" rx="4" fill="#fff"/>` + T('123', '#1864ab', 13, 29),
  in_text:     `<rect x="6" y="14" width="36" height="20" rx="4" fill="#fff"/>` + T('abc', '#1864ab', 13, 29),
  in_disp:     SCREEN(T('123')),
  in_rand:     `<rect x="10" y="10" width="28" height="28" rx="6" fill="#fff" stroke="#6c757d" stroke-width="1.4"/>` + [[17, 17], [31, 17], [24, 24], [17, 31], [31, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.7" fill="#212529"/>`).join(''),
  comment:     `<path d="M6 9h36v23H20l-8 8v-8H6z" fill="#fff" stroke="#868e96" stroke-width="2" stroke-linejoin="round"/>`,
};
const svg = (k, cls = '') => `<svg viewBox="0 0 48 48" class="${cls}">${ICON[k]}</svg>`;

/* =================== Định nghĩa khối =================== */
const B = {
  motor_power: { c: 'g', n: 'Công suất motor (0–10)', p: 'num', v: 8, min: 0, max: 10 },
  motor_for:   { c: 'g', n: 'Bật motor trong … giây', p: 'num', v: 1, min: 0, max: 60 },
  motor_off:   { c: 'g', n: 'Tắt motor' },
  motor_ccw:   { c: 'g', n: 'Motor quay ngược chiều kim đồng hồ' },
  motor_cw:    { c: 'g', n: 'Motor quay theo chiều kim đồng hồ' },
  light:       { c: 'g', n: 'Màu đèn hub', p: 'color', v: 9 },
  sound:       { c: 'r', n: 'Phát âm thanh', p: 'sound', v: 1 },
  bg:          { c: 'r', n: 'Hình nền', p: 'bg', v: 1 },
  disp_num:    { c: 'r', n: 'Hiện số', p: 'num', v: 0 },
  disp_add:    { c: 'r', n: 'Cộng vào số đang hiện', p: 'num', v: 1 },
  disp_size:   { c: 'r', n: 'Đổi cỡ màn hình' },
  start:       { c: 'y', n: 'Bắt đầu', start: 1 },
  start_key:   { c: 'y', n: 'Bắt đầu khi bấm phím', start: 1, p: 'key', v: 'A' },
  start_msg:   { c: 'y', n: 'Bắt đầu khi nhận tin', start: 1, p: 'text', v: 'A' },
  send_msg:    { c: 'y', n: 'Gửi tin', p: 'text', v: 'A' },
  wait:        { c: 'y', n: 'Chờ', p: 'num', v: 1, min: 0, max: 600 },
  loop:        { c: 'y', n: 'Lặp lại', loop: 1, p: 'loop', v: null },
  in_tilt:     { c: 'o', n: 'Cảm biến nghiêng', inp: 1, iv: 'any' },
  in_motion:   { c: 'o', n: 'Cảm biến chuyển động', inp: 1, iv: 'near' },
  in_mic:      { c: 'b', n: 'Âm lượng micro', inp: 1, iv: 5 },
  in_num:      { c: 'b', n: 'Số', inp: 1, iv: 5 },
  in_text:     { c: 'b', n: 'Chữ', inp: 1, iv: 'A' },
  in_disp:     { c: 'b', n: 'Số đang hiện trên màn hình', inp: 1 },
  in_rand:     { c: 'b', n: 'Số ngẫu nhiên', inp: 1, iv: 10 },
  comment:     { c: 'w', n: 'Ghi chú' },
};
const acceptsInput = t => B[t].p && !B[t].start;

const COLORS = [['Tắt', '#212529'], ['Hồng', '#ff6fb5'], ['Tím', '#8a3ffc'], ['Xanh dương', '#2f6fed'], ['Xanh trời', '#7cc4ff'], ['Ngọc', '#19c3c3'], ['Xanh lá', '#2fb84a'], ['Vàng', '#ffd43b'], ['Cam', '#ff922b'], ['Đỏ', '#e03131'], ['Trắng', '#ffffff']];
const BGS = {
  1: ['Bầu trời', 'linear-gradient(#7cc7ff,#e3f4ff)', '☁️'],
  2: ['Biển', 'linear-gradient(#4fc3f7,#0b5fa5)', '🐠'],
  3: ['Rừng', 'linear-gradient(#b2e0b4,#2e7d32)', '🌲'],
  4: ['Vũ trụ', 'radial-gradient(circle at 30% 30%,#3a3f7a,#0b0d24)', '🚀'],
  5: ['Sa mạc', 'linear-gradient(#ffe7b0,#e0a050)', '🌵'],
  6: ['Thành phố', 'linear-gradient(#ffd1dc,#8e9eff)', '🏙️'],
  7: ['Núi lửa', 'linear-gradient(#ffb199,#7a1f1f)', '🌋'],
  8: ['Bắc cực', 'linear-gradient(#e7f5ff,#a5d8ff)', '🐧'],
};
const TILTS = { any: ['Nghiêng bất kỳ', '↻'], up: ['Nghiêng lên', '↑'], down: ['Nghiêng xuống', '↓'], left: ['Nghiêng trái', '←'], right: ['Nghiêng phải', '→'], none: ['Nằm ngang', '•'] };
const MOTIONS = { near: ['Vật lại gần', 'gần'], far: ['Vật ra xa', 'xa'], change: ['Có chuyển động', '≈'] };

/* =================== Âm thanh (tự tổng hợp) =================== */
let AC = null;
const audio = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!AC) AC = new Ctx();
    if (AC.state === 'suspended') AC.resume().catch(() => { });
    return AC;
  } catch { return null; }
};
function tone(t0, f0, f1, dur, type = 'sine', vol = .3) {
  const ac = audio(), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + .03);
}
function noise(t0, dur, vol = .2) {
  const ac = audio(), buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start(t0);
}
const SOUNDS = {
  1: ['Bíp', .3, t => tone(t, 880, 880, .25, 'square', .12)],
  2: ['Còi xe', .75, t => { tone(t, 440, 440, .3, 'sawtooth', .1); tone(t + .38, 350, 350, .32, 'sawtooth', .1); }],
  3: ['Tia laze', .5, t => tone(t, 1600, 200, .45, 'square', .1)],
  4: ['Trống', .4, t => { tone(t, 160, 45, .35, 'sine', .7); noise(t, .08, .25); }],
  5: ['Chuông', 1.2, t => { tone(t, 1320, 1320, 1.1, 'sine', .25); tone(t, 1980, 1980, .8, 'sine', .08); }],
  6: ['Bật nhảy', .45, t => tone(t, 200, 900, .4, 'triangle', .3)],
  7: ['Báo động', 1.05, t => { for (let i = 0; i < 4; i++) tone(t + i * .26, i % 2 ? 600 : 900, i % 2 ? 600 : 900, .22, 'square', .1); }],
  8: ['Đồng xu', .45, t => { tone(t, 988, 988, .08, 'square', .1); tone(t + .08, 1319, 1319, .35, 'square', .1); }],
  9: ['Động cơ', 1, t => tone(t, 55, 95, 1, 'sawtooth', .18)],
  10: ['Ta-da', .95, t => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * .12, f, f, i === 3 ? .55 : .14, 'triangle', .25))],
};
function playSound(n) {
  const s = SOUNDS[clamp(Math.round(n) || 1, 1, 10)];
  try { const ac = audio(); if (ac) s[2](ac.currentTime + .02); } catch { }
  return s[1] * 1000;
}

/* =================== Micro =================== */
const mic = {
  an: null, buf: null, starting: null,
  start() {
    if (this.an || this.starting) return this.starting;
    if (!navigator.mediaDevices?.getUserMedia) { toast('Thiết bị / trình duyệt không mở được micro'); return Promise.resolve(); }
    this.starting = navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
      const ac = audio(); if (!ac) return;
      const src = ac.createMediaStreamSource(s); this.an = ac.createAnalyser(); this.an.fftSize = 1024; src.connect(this.an); this.buf = new Float32Array(1024);
    }).catch(() => toast('Không mở được micro'));
    return this.starting;
  },
  read() { if (!this.an) return 0; this.an.getFloatTimeDomainData(this.buf); let r = 0; for (const v of this.buf) r += v * v; return clamp(Math.round(Math.sqrt(r / this.buf.length) * 70), 0, 10); }
};

/* =================== Hub Mô phỏng (đồng bộ Hub thật) =================== */
const sim = { open: false, dismissed: false, light: 3, motorOn: false, motorDir: 1, motorPower: 8, tilt: 'none', dist: 10 };
function updateSimUI() {
  const wrap = $('#simHub'); if (!wrap) return;
  wrap.classList.toggle('show', sim.open);
  document.body.classList.toggle('sim-open', sim.open);
  $('#btnSim')?.classList.toggle('active', sim.open);
  const badge = $('#simBadge');
  badge.textContent = hub.on ? 'Hub thật' : 'Mô phỏng';
  badge.classList.toggle('real', hub.on);
  $('#simSensors').classList.toggle('hidden', hub.on);

  const ledColor = (COLORS[sim.light] || COLORS[3])[1];
  const led = $('#simLed');
  led.style.background = ledColor;
  led.style.boxShadow = sim.light === 0 ? 'none' : `0 0 10px ${ledColor}`;

  const gear = $('#simGear'), stat = $('#simMotorTxt');
  const running = sim.motorOn && sim.motorPower > 0;
  if (running) {
    const sec = Math.max(0.25, 2.2 - sim.motorPower * 0.19);
    gear.style.setProperty('--spd', sec.toFixed(2) + 's');
    gear.classList.toggle('cw', sim.motorDir >= 0);
    gear.classList.toggle('ccw', sim.motorDir < 0);
    stat.textContent = `Motor: Quay ${sim.motorDir >= 0 ? 'phải' : 'trái'} (${sim.motorPower})`;
  } else {
    gear.classList.remove('cw', 'ccw');
    stat.textContent = 'Motor: Dừng';
  }
}

/* =================== Hub WeDo 2.0 =================== */
const U = x => `0000${x}-1212-efde-1523-785feabcd123`;
const SV_HUB = U('1523'), SV_IO = U('4f0e');
const CH = { name: U('1524'), button: U('1526'), port: U('1527'), lowV: U('1528'), sensor: U('1560'), format: U('1561'), input: U('1563'), output: U('1565') };
const DEV_NAME = { 1: 'motor', 0x14: 'đo điện áp', 0x15: 'đo dòng điện', 0x16: 'loa', 0x17: 'đèn', 0x22: 'cảm biến nghiêng', 0x23: 'cảm biến chuyển động' };
const hub = {
  dev: null, gatt: null, ch: {}, q: Promise.resolve(), ports: {}, fwMajor: 1, name: '', fw: '', battery: null,
  tilt: null, dist: null, lastMotor: {}, lastLight: null, lightReady: false, force: false, button: false, log: [], portMsgs: 0,
  get on() { return !!this.gatt?.connected; },
  note(s) { this.log.push(new Date().toLocaleTimeString() + '  ' + s); if (this.log.length > 40) this.log.shift(); refreshHubSheet(); },
  write(k, bytes) {
    this.q = this.q.then(async () => {
      const c = this.ch[k]; if (!c || !this.on) return;
      const data = new Uint8Array(bytes);
      for (let lan = 1; lan <= 3; lan++) {
        try { await (c.writeValueWithResponse ? c.writeValueWithResponse(data) : c.writeValue(data)); return; }
        catch (e) {
          if (lan === 3 || !this.on) { this.note(`Lỗi gửi ${bytes.map(b => b.toString(16).padStart(2, '0')).join(' ')}: ${e.message}`); this.lastMotor = {}; this.lastLight = null; return; }
          await sleep(80 * lan);
        }
      }
    });
    return this.q;
  },
  portMode: (() => { try { return localStorage.getItem('khoilenh.portMode') || 'auto'; } catch { return 'auto'; } })(),
  // Cổng motor: chọn tay, hoặc tự nhận theo tin báo cổng. Nếu hub không báo mã motor (1) thì vẫn gửi tới cổng 1/2 không cắm cảm biến.
  motorPorts() {
    if (this.portMode === '1') return [1];
    if (this.portMode === '2') return [2];
    if (this.portMode === '12') return [1, 2];
    const p = Object.keys(this.ports).filter(k => this.ports[k] === 1).map(Number);
    if (p.length) return p;
    const open = [1, 2].filter(k => this.ports[k] !== 0x22 && this.ports[k] !== 0x23);
    return open.length ? open : [1, 2];
  },
  setMotor(speed) {   // -100..100
    const a = Math.min(100, Math.abs(speed)), bu = this.fwMajor >= 1 ? 35 : 0;
    let cs = a === 0 ? 0 : Math.round((100 - bu) / 100 * a + bu); if (speed < 0) cs = -cs;
    const ports = this.motorPorts();
    if (!ports.length) { if (this.on && this.lastNoMotor !== cs) { this.lastNoMotor = cs; this.note('Bỏ qua lệnh motor: hub chưa báo motor ở cổng 1 hay 2'); } return; }
    this.lastNoMotor = null;
    for (const p of ports) { if (this.lastMotor[p] === cs) continue; this.lastMotor[p] = cs; this.note(`[gửi] motor cổng ${p}: ${cs}`); this.write('output', [p, 1, 1, cs & 0xff]); }
  },
  light(m) {
    m = clamp(Math.round(m), 0, 10);
    sim.light = m;
    updateSimUI();
    if (!this.on) return;
    if (this.lastLight === m) return;
    this.lastLight = m;
    if (!this.lightReady) { this.lightReady = true; this.write('input', [6, 0x17, 1, 1]); }
    this.note(`[gửi] đèn hub: ${m}`);
    this.write('output', [6, 4, 1, m]);
  },
  hasType(t) { return Object.values(this.ports).includes(t); },
};

async function hubConnect() {
  if (!navigator.bluetooth) { toast(window.isSecureContext ? 'Trình duyệt này không có Bluetooth web — hãy mở bằng Google Chrome' : 'Cần mở app qua https'); return; }
  try {
    const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [SV_HUB] }, { namePrefix: 'LPF2' }], optionalServices: [SV_HUB, SV_IO, 'battery_service', 'device_information'] });
    hub.dev = dev; setHubUI('busy');
    dev.addEventListener('gattserverdisconnected', onHubLost);
    hub.gatt = await dev.gatt.connect();
    Object.assign(hub, { ch: {}, ports: {}, lastMotor: {}, lastLight: null, lightReady: false, tilt: null, dist: null, portMsgs: 0 });
    hub.note('Đã nối Bluetooth, đang đăng ký nghe…');
    const sHub = await hub.gatt.getPrimaryService(SV_HUB), sIo = await hub.gatt.getPrimaryService(SV_IO);
    let sBat = null; try { sBat = await hub.gatt.getPrimaryService('battery_service'); } catch { }
    const listen = async (svc, uuid, key, fn) => {
      try { const c = await svc.getCharacteristic(uuid); hub.ch[key] = c; c.addEventListener('characteristicvaluechanged', e => fn(e.target.value)); await c.startNotifications(); }
      catch (e) { hub.note(`Không đăng ký nghe được «${key}»: ${e.message}`); }
    };
    // thứ tự như SDK LEGO: nút → cổng → pin → pin yếu → cảm biến
    await listen(sHub, CH.button, 'button', d => { hub.button = !!d.getUint8(0); hub.note('[nút hub] ' + (hub.button ? 'bấm' : 'thả')); });
    await listen(sHub, CH.port, 'port', onPort);
    if (sBat) await listen(sBat, 'battery_level', 'battery', d => { hub.battery = d.getUint8(0); refreshHubSheet(); });
    await listen(sHub, CH.lowV, 'lowV', () => toast('Pin hub yếu!'));
    await listen(sIo, CH.sensor, 'sensor', onSensor);
    await listen(sIo, CH.format, 'format', () => { });
    hub.ch.input = await sIo.getCharacteristic(CH.input);
    hub.ch.output = await sIo.getCharacteristic(CH.output);
    await sleep(500);
    try { hub.name = new TextDecoder().decode(await (await sHub.getCharacteristic(CH.name)).readValue()); } catch { hub.name = dev.name || 'Hub'; }
    try { if (hub.ch.battery) hub.battery = (await hub.ch.battery.readValue()).getUint8(0); } catch { }
    try { const si = await hub.gatt.getPrimaryService('device_information'); hub.fw = new TextDecoder().decode(await (await si.getCharacteristic('firmware_revision_string')).readValue()); hub.fwMajor = parseInt(hub.fw) || 0; } catch { hub.fw = '?'; hub.fwMajor = 1; }
    setHubUI('on'); hub.light(3); updateSimUI(); toast('Đã kết nối ' + hub.name);
    hub.note(`Sẵn sàng: ${hub.name}, pin ${hub.battery ?? '?'}%, firmware ${hub.fw}`);
    // Hub tự gửi danh sách thiết bị khi bật nghe cổng. Chưa nhận được gì thì bật lại kênh cổng để hub gửi lại.
    setTimeout(async () => {
      if (!hub.on) return;
      if (!hub.ports[1] && !hub.ports[2]) { hub.note('Chưa thấy gì ở cổng 1 và 2 → quét lại cổng'); await rescanPorts(); }
      setTimeout(() => {
        if (!hub.on) return;
        if (!hub.portMsgs) { hub.note('Hub không gửi tin báo cổng → tự gửi lệnh motor cả cổng 1 và 2'); }
        else if (!Object.values(hub.ports).includes(1)) { hub.note('Hub chưa báo mã motor → vẫn gửi lệnh motor tới cổng không cắm cảm biến'); }
      }, 1500);
    }, 1500);
    refreshHubSheet();
  } catch (e) { setHubUI(hub.on ? 'on' : ''); if (e.name !== 'NotFoundError') toast('Không kết nối được: ' + e.message); }
}
function onHubLost() { hub.ports = {}; setHubUI(''); updateSimUI(); toast('Mất kết nối hub'); hub.note('Mất kết nối'); }
async function rescanPorts() {
  const c = hub.ch.port; if (!c || !hub.on) return;
  hub.q = hub.q.then(async () => {
    try { await c.stopNotifications(); await sleep(250); await c.startNotifications(); hub.note('Đã bật lại kênh báo cổng'); }
    catch (e) { hub.note('Quét lại lỗi: ' + e.message); }
  });
  return hub.q;
}
const hexOf = d => [...new Uint8Array(d.buffer, d.byteOffset, d.byteLength)].map(b => b.toString(16).padStart(2, '0')).join(' ');
function hubDisconnect() { if (hub.on) { hub.setMotor(0); hub.q.then(() => hub.gatt.disconnect()); } }
function onPort(d) {
  const p = d.getUint8(0), attached = d.getUint8(1);
  hub.portMsgs++;
  hub.note(`[cổng] ${hexOf(d)} → cổng ${p} ${attached ? 'cắm ' + (DEV_NAME[d.getUint8(3)] || '?') : 'rút'}`);
  if (attached && d.byteLength >= 4) {
    const t = d.getUint8(3); hub.ports[p] = t;
    if (p <= 2 && (t === 0x22 || t === 0x23)) hub.write('input', [1, 2, p, t, 0, 1, 0, 0, 0, t === 0x23 ? 1 : 0, 1]);
    if (p <= 2) toast(`Cổng ${p}: ${DEV_NAME[t] || 'thiết bị ' + t}`);
    if (t === 1) { delete hub.lastMotor[p]; if (motor.on) applyMotor(); }
  } else { const t = hub.ports[p]; delete hub.ports[p]; if (p <= 2 && t) toast(`Cổng ${p}: đã rút ${DEV_NAME[t] || ''}`); }
  refreshHubSheet();
}
function onSensor(d) {
  if (d.byteLength < 3 || d.getUint8(0) === 0x04) return;
  const p = d.getUint8(1), t = hub.ports[p];
  if (t === 0x22 && d.byteLength >= 4) hub.tilt = { x: d.getInt8(2), y: d.getInt8(3) };
  else if (t === 0x23) { const raw = d.byteLength >= 6 ? d.getFloat32(2, true) : d.getUint8(2); hub.dist = raw > 10 ? raw / 10 : raw; }
}
function tiltDir() {
  if (!hub.on) return sim.tilt;
  const t = hub.tilt; if (!t) return 'none';
  const th = 15; if (Math.abs(t.x) < th && Math.abs(t.y) < th) return 'none';
  if (Math.abs(t.y) >= Math.abs(t.x)) return t.y > 0 ? 'up' : 'down';
  return t.x > 0 ? 'right' : 'left';
}
const TILT_CODE = { none: 0, down: 3, right: 5, left: 7, up: 9 };
const dist = () => hub.on ? (hub.dist == null ? 10 : hub.dist) : sim.dist;
function setHubUI(s) { const b = $('#btnHub'); b.classList.toggle('on', s === 'on'); b.classList.toggle('busy', s === 'busy'); $('#hubLed').setAttribute('fill', s === 'on' ? '#40c057' : '#adb5bd'); }

/* =================== Màn hình hiển thị =================== */
const disp = { vis: false, size: 0, bg: 0, num: '' };
function drawDisp() {
  const d = $('#display'); d.style.display = disp.vis ? 'block' : 'none'; d.className = 's' + disp.size;
  const bg = BGS[disp.bg]; d.style.background = bg ? bg[1] : '#4a90d9'; $('#dispBg').textContent = bg ? bg[2] : '';
  $('#dispNum').textContent = disp.num === '' ? '' : String(disp.num);
}

/* =================== Chương trình =================== */
let prog = { chains: [], notes: [] };
let activeChainId = null;
const newBlock = t => { const b = { id: uid(), t }; if (B[t].p) b.v = B[t].v; if (B[t].loop) b.body = []; return b; };
function findLoc(id) {
  for (const chain of prog.chains) {
    const r = (function search(row) {
      for (let i = 0; i < row.length; i++) { const b = row[i]; if (b.id === id) return { row, i, b }; if (b.body) { const s = search(b.body); if (s) return s; } }
      return null;
    })(chain.blocks);
    if (r) return { ...r, chain };
  }
  return null;
}
const cleanProg = p => { if (p?.chains) for (const c of p.chains) delete c.tok; return p; };
function save() { try { localStorage.setItem('khoilenh.cur', JSON.stringify(prog, (k, v) => k === 'tok' ? undefined : v)); } catch { } }
function load() {
  try { const s = JSON.parse(localStorage.getItem('khoilenh.cur')); if (s && s.chains) { prog = cleanProg(s); activeChainId = prog.chains[0]?.id || null; return; } } catch { }
  prog = example(0);
  activeChainId = prog.chains[0]?.id || null;
}
const chainOf = (x, y, ...ts) => ({ id: uid(), x, y, blocks: ts.map(t => typeof t === 'string' ? newBlock(t) : t) });
const withV = (t, v, inp) => { const b = newBlock(t); if (v !== undefined) b.v = v; if (inp) b.inp = inp; return b; };
const loopOf = (...ts) => { const b = newBlock('loop'); b.body = ts.map(t => typeof t === 'string' ? newBlock(t) : t); return b; };
const EXAMPLES = [
  ['Mẫu cơ bản (Quay 1 giây lặp)', () => ({ chains: [chainOf(60, 80, 'start', loopOf('motor_ccw', withV('motor_power', 8), withV('motor_for', 1)))], notes: [] })],
  ['Đèn nhấp nháy', () => ({ chains: [chainOf(60, 80, 'start', loopOf(withV('light', 9), withV('wait', .5), withV('light', 3), withV('wait', .5)))], notes: [] })],
  ['Tiến 2 giây rồi lùi', () => ({ chains: [chainOf(60, 80, 'start', withV('motor_power', 6), 'motor_cw', withV('wait', 2), 'motor_ccw', withV('wait', 2), 'motor_off', withV('sound', 10))], notes: [] })],
  ['Vật lại gần thì dừng', () => ({ chains: [chainOf(60, 80, 'start', 'motor_cw', withV('wait', 1, { t: 'in_motion', v: 'near' }), 'motor_off', withV('light', 9), withV('sound', 7))], notes: [] })],
  ['Cảm biến nghiêng đổi hướng', () => ({ chains: [chainOf(60, 80, 'start', loopOf(withV('wait', 1, { t: 'in_tilt', v: 'left' }), 'motor_ccw', withV('light', 7), withV('wait', 1, { t: 'in_tilt', v: 'right' }), 'motor_cw', withV('light', 6)))], notes: [] })],
  ['Điều khiển bằng phím', () => ({ chains: [
    chainOf(60, 60, withV('start_key', 'A'), 'motor_ccw'), chainOf(60, 170, withV('start_key', 'S'), 'motor_off'), chainOf(60, 280, withV('start_key', 'D'), 'motor_cw')], notes: [{ id: uid(), x: 330, y: 70, text: 'Bấm nút A / S / D góc dưới màn hình' }] })],
  ['Vỗ tay đếm số', () => ({ chains: [chainOf(60, 80, 'start', withV('bg', 1), withV('disp_num', 0), loopOf(withV('wait', 1, { t: 'in_mic', v: 6 }), withV('disp_add', 1), withV('sound', 8), withV('wait', .3)))], notes: [] })],
];
const example = i => EXAMPLES[i][1]();

/* =================== Vẽ =================== */
const ws = $('#ws'), stage = $('#stage');
const view = { x: 40, y: 70, z: 1 };
function applyView() { stage.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`; }

function bumpHTML(b) {
  const d = B[b.t];
  if (b.inp) {
    const i = b.inp, id = B[i.t];
    let s = '';
    if (i.t === 'in_tilt') s = TILTS[i.v][1]; else if (i.t === 'in_motion') s = MOTIONS[i.v][1];
    else if (i.t === 'in_mic') s = '≥' + i.v; else if (i.t === 'in_num' || i.t === 'in_text') s = esc(String(i.v)); else if (i.t === 'in_rand') s = '1–' + i.v;
    return `<div class="bump inp ${id.c}">${svg(i.t)}${s}</div>`;
  }
  switch (d.p) {
    case 'num': return `<div class="bump">${fmt(b.v)}</div>`;
    case 'color': return `<div class="bump"><span class="dot" style="background:${COLORS[b.v][1]}"></span></div>`;
    case 'sound': return `<div class="bump">♪${b.v}</div>`;
    case 'bg': return `<div class="bump">${BGS[b.v]?.[2] || b.v}</div>`;
    case 'key': case 'text': return `<div class="bump">${esc(String(b.v))}</div>`;
    case 'loop': return `<div class="bump">${b.v == null ? '∞' : b.v}</div>`;
  }
  return '';
}
const fmt = v => typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : esc(String(v));
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderBlock(b) {
  const d = B[b.t], e = mk('div', `blk ${d.c}${d.start ? ' start' : ''}${d.loop ? ' loop' : ''}`);
  e.dataset.id = b.id; e.title = d.n;
  if (d.loop) { const body = mk('div', 'body'); body.appendChild(renderRow(b.body)); e.appendChild(body); }
  e.insertAdjacentHTML('beforeend', svg(b.t) + bumpHTML(b));
  return e;
}
function renderRow(row) { const r = mk('div', 'row'); row.forEach(b => r.appendChild(renderBlock(b))); return r; }
function render() {
  stage.innerHTML = '';
  for (const c of prog.chains) { const e = mk('div', 'chain'); e.dataset.chain = c.id; e.style.left = c.x + 'px'; e.style.top = c.y + 'px'; e.appendChild(renderRow(c.blocks)); stage.appendChild(e); }
  for (const n of prog.notes) { const e = mk('div', 'note'); e.dataset.note = n.id; e.textContent = n.text || '…'; e.style.left = n.x + 'px'; e.style.top = n.y + 'px'; stage.appendChild(e); }
  for (const c of prog.chains) if (c.tok) stage.querySelector(`[data-chain="${c.id}"] .blk`)?.classList.add('run');
  renderKeys();
}
function renderKeys() {
  const keys = [...new Set(prog.chains.filter(c => c.blocks[0]?.t === 'start_key').map(c => String(c.blocks[0].v).toUpperCase()))];
  const k = $('#keys'); k.innerHTML = '';
  keys.forEach(x => { const b = mk('button', '', esc(x)); b.onpointerdown = e => { e.preventDefault(); triggerKey(x); }; k.appendChild(b); });
}
function buildPalette() {
  const p = $('#palette'); let last = null;
  for (const t of Object.keys(B)) {
    const d = B[t]; if (last && last !== d.c && !(last === 'o' && d.c === 'b')) p.appendChild(mk('div', 'sep')); last = d.c;
    const e = mk('div', `blk ${d.c}${d.start ? ' start' : ''}`, svg(t)); e.dataset.pal = t; e.title = d.n;
    if (d.loop) { e.style.width = '92px'; e.style.borderRadius = '12px 40px 40px 12px'; }
    p.appendChild(e);
  }
}

/* =================== Chạm vào logo trên thanh công cụ =================== */
function activeChain() {
  return prog.chains.find(c => c.id === activeChainId) || prog.chains[prog.chains.length - 1] || null;
}
function nextFreePos() {
  if (!prog.chains.length) return { x: 60, y: 80 };
  const maxY = Math.max(...prog.chains.map(c => c.y));
  return { x: 60, y: maxY + 125 };
}
function findLastAcceptsWithoutInp(row) {
  for (let i = row.length - 1; i >= 0; i--) {
    const b = row[i];
    if (b.body) {
      const inner = findLastAcceptsWithoutInp(b.body);
      if (inner) return inner;
    }
    if (acceptsInput(b.t) && !b.inp) return b;
  }
  return null;
}
function tapPaletteBlock(t) {
  const d = B[t];
  if (t === 'comment') {
    const p = nextFreePos();
    const n = { id: uid(), x: p.x + 120, y: p.y - 30, text: 'Ghi chú' };
    prog.notes.push(n);
    render(); save();
    editNote(n);
    return;
  }
  if (d.inp) {
    const ch = activeChain();
    const target = ch ? findLastAcceptsWithoutInp(ch.blocks) : null;
    if (!target) {
      toast('Kéo thả khối này vào ô số dưới một khối lệnh');
      return;
    }
    target.inp = { t };
    if (d.iv !== undefined) target.inp.v = d.iv;
    render(); save();
    toast(`Đã gắn «${d.n}» vào «${B[target.t].n}»`);
    return;
  }
  if (d.start) {
    const p = nextFreePos();
    const ch = chainOf(p.x, p.y, t);
    prog.chains.push(ch);
    activeChainId = ch.id;
    render(); save();
    toast('Đã thêm «' + d.n + '»');
    return;
  }
  let ch = activeChain();
  if (!ch) {
    const p = nextFreePos();
    ch = chainOf(p.x, p.y, 'start', t);
    prog.chains.push(ch);
    activeChainId = ch.id;
  } else {
    const tail = ch.blocks[ch.blocks.length - 1];
    if (tail && tail.body && !tail.body.length && t !== 'loop') {
      tail.body.push(newBlock(t));
    } else {
      ch.blocks.push(newBlock(t));
    }
  }
  render(); save();
  toast('Đã thêm «' + d.n + '»');
}

/* =================== Kéo thả =================== */
let drag = null;   // {kind:'seq'|'inp'|'note'|'pan'|'pal?'|'blk?', ...}
const pointers = new Map();

function toStage(cx, cy) { const r = ws.getBoundingClientRect(); return { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z }; }
function overPalette(y) { return y > $('#palette').getBoundingClientRect().top; }

function makeGhost(content, z) {
  const g = mk('div', 'ghost'); g.appendChild(content); g.style.transform = `scale(${z})`; document.body.appendChild(g);
  return g;
}
function moveGhost(e) { drag.ghost.style.left = (e.clientX - drag.ox) + 'px'; drag.ghost.style.top = (e.clientY - drag.oy) + 'px'; }

function startSeqDrag(seq, e, ox, oy, z) {
  const row = renderRow(seq);
  drag = { kind: 'seq', seq, ox, oy, ghost: makeGhost(row, z) };
  render(); drag.slots = computeSlots(seq); moveGhost(e); dragMove(e);
}
function startInpDrag(t, e, ox, oy) {
  const g = renderBlock({ id: 'g', t }); drag = { kind: 'inp', t, ox, oy, ghost: makeGhost(g, 1) }; moveGhost(e); dragMove(e);
}

function computeSlots(seq) {
  const isStart = !!B[seq[0].t].start, out = [], z = view.z;
  stage.querySelectorAll('.blk[data-id]').forEach(el => {
    const loc = findLoc(el.dataset.id); if (!loc) return;
    const r = el.getBoundingClientRect(), top = loc.row === loc.chain.blocks;
    const midY = r.top + 32 * z;
    if (!isStart) out.push({ row: loc.row, index: loc.i + 1, x: r.right, y: midY, h: 64 * z, side: 'after', chainId: loc.chain.id });
    if (loc.i === 0 && !B[loc.b.t].start && (!isStart || top)) out.push({ row: loc.row, index: 0, x: r.left, y: midY, h: 64 * z, side: 'before', chainId: loc.chain.id });
    if (loc.b.body && !loc.b.body.length && !isStart) { const br = el.querySelector(':scope > .body').getBoundingClientRect(); out.push({ row: loc.b.body, index: 0, x: br.left + 4, y: br.top + 32 * z, h: 64 * z, side: 'after', chainId: loc.chain.id }); }
  });
  return out;
}
function dragMove(e) {
  moveGhost(e);
  const m = $('#marker');
  if (drag.kind === 'seq') {
    const gr = drag.ghost.getBoundingClientRect(), z = view.z, gy = gr.top + 32 * z;
    let best = null, bd = 48;
    for (const s of drag.slots) {
      const gx = s.side === 'after' ? gr.left : gr.right;
      const d = Math.hypot(gx - s.x, gy - s.y); if (d < bd) { bd = d; best = s; }
    }
    drag.slot = overPalette(e.clientY) ? null : best;
    if (drag.slot) { m.style.display = 'block'; m.style.left = (best.x - 4) + 'px'; m.style.top = (best.y - best.h / 2) + 'px'; m.style.height = best.h + 'px'; } else m.style.display = 'none';
  } else if (drag.kind === 'inp') {
    stage.querySelectorAll('.target').forEach(x => x.classList.remove('target'));
    const gr = drag.ghost.getBoundingClientRect(), cx = gr.left + gr.width / 2, cy = gr.top + 10;
    let best = null, ba = Infinity;
    stage.querySelectorAll('.blk[data-id]').forEach(el => {
      const loc = findLoc(el.dataset.id); if (!loc || !acceptsInput(loc.b.t)) return;
      const r = el.getBoundingClientRect(), pad = 18;
      if (cx > r.left - pad && cx < r.right + pad && cy > r.top - pad && cy < r.bottom + pad + 24) { const a = r.width * r.height; if (a < ba) { ba = a; best = el; } }
    });
    drag.target = best; if (best) best.classList.add('target');
  }
}
function dragEnd(e) {
  $('#marker').style.display = 'none';
  const d = drag; drag = null;
  const gRect = d.ghost?.getBoundingClientRect();
  if (d.ghost) d.ghost.remove();
  if (gRect) d.ghost = { getBoundingClientRect: () => gRect };
  if (d.kind === 'seq') {
    if (overPalette(e.clientY)) { /* xoá */ }
    else if (d.slot) { d.slot.row.splice(d.slot.index, 0, ...d.seq); activeChainId = d.slot.chainId; }
    else {
      const gr = d.ghost.getBoundingClientRect(), p = toStage(gr.left, gr.top);
      const ch = { id: uid(), x: Math.round(p.x), y: Math.round(p.y), blocks: d.seq };
      prog.chains.push(ch); activeChainId = ch.id;
    }
    render(); save();
  } else if (d.kind === 'inp') {
    if (d.target) {
      const loc = findLoc(d.target.dataset.id);
      if (loc) {
        loc.b.inp = { t: d.t };
        if (B[d.t].iv !== undefined) loc.b.inp.v = B[d.t].iv;
        activeChainId = loc.chain.id;
        render(); save();
      }
    }
    else if (!overPalette(e.clientY)) toast('Thả khối này vào ô số dưới một khối lệnh');
  } else if (d.kind === 'note') {
    if (overPalette(e.clientY)) { prog.notes = prog.notes.filter(n => n !== d.note); render(); }
    save();
  }
}

function removeSeqFrom(id) {
  const loc = findLoc(id); const seq = loc.row.splice(loc.i);
  if (!loc.chain.blocks.length) prog.chains = prog.chains.filter(c => c !== loc.chain);
  if (loc.chain.tok && loc.row === loc.chain.blocks && loc.i === 0) loc.chain.tok.stopped = true;
  return seq;
}

// --- bảng khối
$('#palette').addEventListener('pointerdown', e => {
  const it = e.target.closest('[data-pal]'); if (!it) return;
  const t = it.dataset.pal, r = it.getBoundingClientRect();
  drag = { kind: 'pal?', t, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, touch: e.pointerType !== 'mouse', time: performance.now() };
});
// --- vùng làm việc
ws.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) { // chụm hai ngón để phóng to
    if (drag?.kind === 'pan' || drag?.kind === 'blk?' || !drag) { const [a, b] = [...pointers.values()]; drag = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), z0: view.z, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; }
    return;
  }
  const blk = e.target.closest('.blk[data-id]'), note = e.target.closest('[data-note]');
  if (blk) { const r = blk.getBoundingClientRect(); drag = { kind: 'blk?', id: blk.dataset.id, bump: !!e.target.closest('.bump'), sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top }; }
  else if (note) { const n = prog.notes.find(x => x.id === note.dataset.note); drag = { kind: 'note?', note: n, el: note, sx: e.clientX, sy: e.clientY, nx: n.x, ny: n.y }; }
  else drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
});
window.addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!drag) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  switch (drag.kind) {
    case 'pal?': {
      const distMoved = Math.hypot(dx, dy);
      if (drag.touch) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4 && dy > -8) { drag = null; return; } // đang cuộn ngang bảng khối
        if (!(dy < -8 && Math.abs(dy) >= Math.abs(dx) * 0.7)) return;
      } else if (distMoved <= 6) {
        return;
      }
      const t = drag.t, { ox, oy } = drag;
      if (B[t].inp) startInpDrag(t, e, ox, oy);
      else if (t === 'comment') {
        const p = toStage(e.clientX - ox, e.clientY - oy);
        const n = { id: uid(), x: p.x, y: p.y, text: 'Ghi chú' };
        prog.notes.push(n); render();
        const el = stage.querySelector(`[data-note="${n.id}"]`);
        drag = { kind: 'note', note: n, el, sx: e.clientX, sy: e.clientY, nx: n.x, ny: n.y };
      }
      else startSeqDrag([newBlock(t)], e, ox * view.z, oy * view.z, view.z);
      return;
    }
    case 'blk?':
      if (Math.hypot(dx, dy) > 7) { const { id, ox, oy } = drag; if (!findLoc(id)) { drag = null; render(); return; } const seq = removeSeqFrom(id); startSeqDrag(seq, e, ox, oy, view.z); }
      return;
    case 'note?': if (Math.hypot(dx, dy) > 7) drag.kind = 'note'; return;
    case 'note': drag.note.x = drag.nx + dx / view.z; drag.note.y = drag.ny + dy / view.z; drag.el.style.left = drag.note.x + 'px'; drag.el.style.top = drag.note.y + 'px'; return;
    case 'pan': view.x = drag.vx + dx; view.y = drag.vy + dy; applyView(); return;
    case 'pinch': {
      if (pointers.size < 2) return; const [a, b] = [...pointers.values()];
      zoomAt(drag.z0 * Math.hypot(a.x - b.x, a.y - b.y) / drag.d0, drag.cx, drag.cy); return;
    }
    case 'seq': case 'inp': dragMove(e); return;
  }
});
function endPointer(e) {
  pointers.delete(e.pointerId);
  if (!drag) return;
  switch (drag.kind) {
    case 'pal?': { const t = drag.t; drag = null; tapPaletteBlock(t); return; }
    case 'seq': case 'inp': dragEnd(e); return;
    case 'note': dragEnd(e); return;
    case 'blk?': {
      const { id, bump } = drag; drag = null;
      const loc = findLoc(id); if (!loc) return;
      activeChainId = loc.chain.id;
      if (bump || (B[loc.b.t].p && !B[loc.b.t].start && e.target.closest('.bump'))) openEditor(loc.b);
      else if (loc.chain.tok) stopChain(loc.chain);
      else runChain(loc.chain);
      return;
    }
    case 'note?': { const n = drag.note; drag = null; editNote(n); return; }
    case 'pinch': if (pointers.size === 0) drag = null; return;
    default: drag = null;
  }
}
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', e => {
  if (drag && (drag.kind === 'seq' || drag.kind === 'inp' || drag.kind === 'note')) dragEnd(e);
  else { pointers.delete(e.pointerId); drag = null; }
});

function zoomAt(z, cx, cy) {
  z = clamp(z, .4, 2); const r = ws.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
  view.x = px - (px - view.x) * z / view.z; view.y = py - (py - view.y) * z / view.z; view.z = z; applyView();
}
ws.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) zoomAt(view.z * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); else { view.x -= e.deltaX; view.y -= e.deltaY; applyView(); } }, { passive: false });
const zoomCenter = f => { const r = ws.getBoundingClientRect(); zoomAt(view.z * f, r.left + r.width / 2, r.top + r.height / 2); };
$('#zIn').onclick = () => zoomCenter(1.2);
$('#zOut').onclick = () => zoomCenter(1 / 1.2);
$('#zFit').onclick = fit;
function fit() {
  const kids = [...stage.children]; if (!kids.length) { view.x = 40; view.y = 70; view.z = 1; applyView(); return; }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  kids.forEach(k => { x0 = Math.min(x0, k.offsetLeft); y0 = Math.min(y0, k.offsetTop); x1 = Math.max(x1, k.offsetLeft + k.offsetWidth); y1 = Math.max(y1, k.offsetTop + k.offsetHeight); });
  const r = ws.getBoundingClientRect(), m = 70, z = clamp(Math.min((r.width - 2 * m) / (x1 - x0), (r.height - 2 * m) / (y1 - y0)), .4, 1.4);
  view.z = z; view.x = (r.width - (x1 - x0) * z) / 2 - x0 * z; view.y = (r.height - (y1 - y0) * z) / 2 - y0 * z; applyView();
}

/* =================== Chạy chương trình =================== */
const STOP = Symbol('stop');
const runs = new Set();
const motor = { on: false, dir: 1, power: 8 };
function applyMotor() {
  sim.motorOn = motor.on;
  sim.motorDir = motor.dir;
  sim.motorPower = motor.power;
  updateSimUI();
  hub.setMotor(motor.on ? motor.dir * motor.power * 10 : 0);
}
const chk = t => { if (t.stopped) throw STOP; };
async function waitMs(ms, t) { const end = performance.now() + ms; while (performance.now() < end) { chk(t); await sleep(Math.min(25, end - performance.now())); } chk(t); }
async function until(fn, t) { while (!fn()) { chk(t); await sleep(25); } }
function hl(id, on) { stage.querySelector(`[data-id="${id}"]`)?.classList.toggle('run', on); }

function inVal(i) {
  switch (i.t) {
    case 'in_tilt': return TILT_CODE[tiltDir()];
    case 'in_motion': return Math.round(dist());
    case 'in_mic': return mic.read();
    case 'in_num': return +i.v;
    case 'in_text': return i.v;
    case 'in_disp': return disp.num === '' ? 0 : disp.num;
    case 'in_rand': return 1 + Math.floor(Math.random() * Math.max(1, +i.v || 10));
  }
}
const val = b => b.inp ? inVal(b.inp) : b.v;
const numVal = b => { const v = +val(b); return isNaN(v) ? 0 : v; };
const isCond = i => i && ['in_tilt', 'in_motion', 'in_mic'].includes(i.t);
function condFn(i) {
  if (i.t === 'in_tilt') {
    if (hub.on && !hub.hasType(0x22)) toast('Chưa cắm cảm biến nghiêng');
    if (!hub.on && !sim.dismissed) { sim.open = true; updateSimUI(); }
    return () => i.v === 'any' ? tiltDir() !== 'none' : tiltDir() === i.v;
  }
  if (i.t === 'in_motion') {
    if (hub.on && !hub.hasType(0x23)) toast('Chưa cắm cảm biến chuyển động');
    if (!hub.on && !sim.dismissed) { sim.open = true; updateSimUI(); }
    const base = dist();
    return () => { const d = dist(); return i.v === 'near' ? d <= 3 : i.v === 'far' ? d >= 7 : Math.abs(d - base) >= 1; };
  }
  if (i.t === 'in_mic') return () => mic.read() >= +i.v;
}

async function exec(b, t) {
  switch (b.t) {
    case 'motor_power': motor.power = clamp(numVal(b), 0, 10); motor.on = motor.power > 0; applyMotor(); break;
    case 'motor_for': if (motor.power <= 0) motor.power = 8; motor.on = true; applyMotor(); await waitMs(numVal(b) * 1000, t); motor.on = false; applyMotor(); break;
    case 'motor_off': motor.on = false; applyMotor(); break;
    case 'motor_cw': if (motor.power <= 0) motor.power = 8; motor.dir = 1; motor.on = true; applyMotor(); break;
    case 'motor_ccw': if (motor.power <= 0) motor.power = 8; motor.dir = -1; motor.on = true; applyMotor(); break;
    case 'light': hub.light(numVal(b)); break;
    case 'sound': await waitMs(playSound(numVal(b)), t); break;
    case 'bg': disp.vis = true; disp.bg = clamp(Math.round(numVal(b)), 1, 8); drawDisp(); break;
    case 'disp_num': disp.vis = true; disp.num = val(b); drawDisp(); break;
    case 'disp_add': { disp.vis = true; const cur = +disp.num || 0; disp.num = Math.round((cur + numVal(b)) * 100) / 100; drawDisp(); break; }
    case 'disp_size': disp.vis = true; disp.size = (disp.size + 1) % 3; drawDisp(); break;
    case 'send_msg': sendMsg(String(val(b))); break;
    case 'wait':
      if (isCond(b.inp)) await until(condFn(b.inp), t); else await waitMs(numVal(b) * 1000, t);
      break;
    case 'loop':
      if (isCond(b.inp)) { const f = condFn(b.inp); do { await execRow(b.body, t); await waitMs(10, t); } while (!f()); }
      else if (b.inp || b.v != null) { const n = Math.round(numVal(b)); for (let k = 0; k < n; k++) { await execRow(b.body, t); await waitMs(5, t); } }
      else for (;;) { await execRow(b.body, t); await waitMs(10, t); }
      break;
  }
}
async function execRow(row, t) { for (const b of row) { chk(t); hl(b.id, true); try { await exec(b, t); } finally { hl(b.id, false); } } }

function chainUses(chain, type) { let f = false; (function s(row) { for (const b of row) { if (b.inp?.t === type || b.t === type) f = true; if (b.body) s(b.body); } })(chain.blocks); return f; }
function chainUsesHub(chain) {
  return chain.blocks.some(function s(b) {
    return b.t.startsWith('motor') || b.t === 'light' || b.inp?.t === 'in_tilt' || b.inp?.t === 'in_motion' || (b.body || []).some(s);
  });
}
let wake = null;
function runChain(chain) {
  if (chain.tok) return;
  audio();
  if (chainUses(chain, 'in_mic')) mic.start();
  if (chainUsesHub(chain) && !hub.on && !sim.dismissed) {
    if (!sim.open) { sim.open = true; updateSimUI(); toast('Đang chạy trên Hub mô phỏng (bấm biểu tượng hub góc phải để nối hub thật)'); }
  }
  const tok = { stopped: false }; chain.tok = tok; runs.add(tok);
  try { if (!wake && navigator.wakeLock) navigator.wakeLock.request('screen').then(w => wake = w).catch(() => { }); } catch { }
  const head = () => stage.querySelector(`[data-chain="${chain.id}"] .blk`);
  head()?.classList.add('run');
  (async () => {
    try { const rows = chain.blocks; await execRow(B[rows[0]?.t]?.start ? rows.slice(1) : rows, tok); }
    catch (e) { if (e !== STOP) { console.error(e); toast('Lỗi: ' + e.message); } }
    finally {
      runs.delete(tok);
      if (chain.tok === tok) chain.tok = null;
      head()?.classList.remove('run');
      stage.querySelectorAll(`[data-chain="${chain.id}"] .run`).forEach(el => el.classList.remove('run'));
      if (!runs.size && wake) { wake.release().catch(() => { }); wake = null; }
    }
  })();
}
function stopChain(chain) {
  if (!chain?.tok) return;
  const tok = chain.tok;
  tok.stopped = true;
  runs.delete(tok);
  chain.tok = null;
  stage.querySelectorAll(`[data-chain="${chain.id}"] .run`).forEach(el => el.classList.remove('run'));
  if (!runs.size) { motor.on = false; applyMotor(); }
}
function runStarts() {
  if (runs.size || prog.chains.some(c => c.tok)) stopAll();
  hub.lastMotor = {};
  const s = prog.chains.filter(c => c.blocks[0]?.t === 'start');
  if (s.length) { s.forEach(runChain); return; }
  const loose = prog.chains.filter(c => !B[c.blocks[0]?.t]?.start && c.blocks.length);
  if (loose.length) loose.forEach(runChain);
  else toast('Chưa có khối ▶ Bắt đầu');
}
function stopAll() {
  for (const c of prog.chains) { if (c.tok) c.tok.stopped = true; c.tok = null; }
  runs.forEach(t => t.stopped = true);
  runs.clear();
  motor.on = false; applyMotor();
  stage.querySelectorAll('.run').forEach(e => e.classList.remove('run'));
}
function sendMsg(m) { prog.chains.filter(c => c.blocks[0]?.t === 'start_msg' && String(c.blocks[0].v).toUpperCase() === m.toUpperCase()).forEach(runChain); }
function triggerKey(k) { prog.chains.filter(c => c.blocks[0]?.t === 'start_key' && String(c.blocks[0].v).toUpperCase() === k).forEach(runChain); }
window.addEventListener('keydown', e => { if ($('#sheetWrap').classList.contains('show')) return; if (e.key.length === 1) triggerKey(e.key.toUpperCase()); });
$('#display').onclick = () => { disp.vis = false; drawDisp(); };
$('#btnPlay').onclick = runStarts;
$('#btnStop').onclick = stopAll;

/* =================== Bảng chọn =================== */
let onSheetClose = null;
function sheet(title, body, onClose) {
  $('#sheetTitle').textContent = title; const sb = $('#sheetBody'); sb.innerHTML = ''; sb.appendChild(body);
  $('#sheetWrap').classList.add('show'); onSheetClose = onClose || null;
}
function closeSheet() { $('#sheetWrap').classList.remove('show'); const f = onSheetClose; onSheetClose = null; if (f) f(); render(); save(); }
$('#sheetClose').onclick = closeSheet;
$('#sheetWrap').addEventListener('pointerdown', e => { if (e.target.id === 'sheetWrap') closeSheet(); });

function numPicker(value, set, opts = {}) {
  const box = mk('div');
  const top = mk('div', 'bigNum'), minus = mk('button', '', '−'), plus = mk('button', '', '+'), inp = mk('input');
  inp.type = 'number'; inp.inputMode = 'decimal'; inp.step = opts.step || 'any'; inp.value = value;
  const upd = v => { if (opts.min != null) v = Math.max(opts.min, v); if (opts.max != null) v = Math.min(opts.max, v); v = Math.round(v * 100) / 100; inp.value = v; set(v); grid.querySelectorAll('button').forEach(b => b.classList.toggle('sel', +b.textContent === v)); };
  minus.onclick = () => upd((+inp.value || 0) - (opts.step || 1)); plus.onclick = () => upd((+inp.value || 0) + (opts.step || 1));
  inp.oninput = () => { if (inp.value !== '') set(+inp.value); };
  top.append(minus, inp, plus);
  const grid = mk('div', 'grid');
  (opts.quick || [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).forEach(n => { const b = mk('button', +value === n ? 'sel' : '', String(n)); b.onclick = () => upd(n); grid.appendChild(b); });
  box.append(top, grid); return box;
}
function choiceGrid(items, cur, set, cls = 'grid') {
  const g = mk('div', cls);
  items.forEach(([v, html]) => { const b = mk('button', (cls === 'list' ? 'opt ' : '') + (v === cur ? 'sel' : ''), html); b.onclick = () => { g.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); set(v); }; g.appendChild(b); });
  return g;
}
function textPicker(value, set, placeholder) {
  const i = mk('input', 'txt'); i.value = value; i.maxLength = 12; i.placeholder = placeholder || ''; i.oninput = () => set(i.value.trim() || 'A'); setTimeout(() => i.focus(), 50); return i;
}

function openEditor(b) {
  const d = B[b.t], box = mk('div');
  if (b.inp) {
    const i = b.inp, id = B[i.t];
    box.appendChild(mk('p', 'hint', `Khối «${d.n}» đang dùng giá trị từ «${id.n}».`));
    if (i.t === 'in_tilt') box.appendChild(choiceGrid(Object.entries(TILTS).map(([k, [n, s]]) => [k, `<span style="font-size:22px;width:28px;text-align:center">${s}</span>${n}`]), i.v, v => i.v = v, 'list'));
    else if (i.t === 'in_motion') box.appendChild(choiceGrid(Object.entries(MOTIONS).map(([k, [n]]) => [k, n]), i.v, v => i.v = v, 'list'));
    else if (i.t === 'in_mic') { box.appendChild(mk('p', 'hint', 'Âm lượng từ 0 (im lặng) đến 10 (rất to). Khối chờ / lặp sẽ đợi đến khi tiếng to hơn hoặc bằng số này.')); box.appendChild(numPicker(i.v, v => i.v = v, { min: 0, max: 10 })); }
    else if (i.t === 'in_num') box.appendChild(numPicker(i.v, v => i.v = v));
    else if (i.t === 'in_text') box.appendChild(textPicker(i.v, v => i.v = v));
    else if (i.t === 'in_rand') { box.appendChild(mk('p', 'hint', 'Lấy số ngẫu nhiên từ 1 đến:')); box.appendChild(numPicker(i.v, v => i.v = v, { min: 1, max: 100, quick: [2, 3, 4, 5, 6, 8, 10, 20, 50, 100] })); }
    else box.appendChild(mk('p', 'hint', 'Lấy số đang hiện trên màn hình hiển thị.'));
    const rm = mk('button', 'act red', 'Gỡ khối gắn'); rm.onclick = () => { delete b.inp; closeSheet(); }; box.appendChild(rm);
    return sheet(id.n, box);
  }
  switch (d.p) {
    case 'num': box.appendChild(numPicker(b.v, v => b.v = v, { min: d.min, max: d.max, step: b.t === 'wait' || b.t === 'motor_for' ? .5 : 1 })); break;
    case 'color': box.appendChild(choiceGrid(COLORS.map(([n, c], k) => [k, `<span style="display:inline-block;width:30px;height:30px;border-radius:50%;background:${c};border:2px solid #0002;vertical-align:middle"></span>`]), b.v, v => { b.v = v; hub.light(v); })); break;
    case 'sound': box.appendChild(choiceGrid(Object.entries(SOUNDS).map(([k, [n]]) => [+k, `<b style="width:34px">♪${k}</b>${n}`]), b.v, v => { b.v = v; playSound(v); }, 'list')); break;
    case 'bg': box.appendChild(choiceGrid(Object.entries(BGS).map(([k, [n, css, e]]) => [+k, `<span style="width:56px;height:36px;border-radius:8px;background:${css};display:flex;align-items:center;justify-content:center;font-size:20px">${e}</span>${n}`]), b.v, v => b.v = v, 'list')); break;
    case 'key': box.appendChild(choiceGrid([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].map(k => [k, k]), String(b.v), v => b.v = v)); break;
    case 'text': box.appendChild(mk('p', 'hint', 'Khối «Gửi tin» sẽ chạy mọi chuỗi bắt đầu bằng khối «Nhận tin» có cùng chữ.')); box.appendChild(textPicker(b.v, v => b.v = v)); break;
    case 'loop': {
      box.appendChild(mk('p', 'hint', 'Lặp mãi mãi, hoặc lặp số lần. Gắn cảm biến vào ô tròn để lặp cho đến khi cảm biến thấy điều kiện.'));
      const inf = mk('button', 'opt' + (b.v == null ? ' sel' : ''), '∞ Lặp mãi mãi'); inf.style.width = '100%'; inf.style.marginBottom = '12px';
      inf.onclick = () => { b.v = null; closeSheet(); }; box.appendChild(inf);
      box.appendChild(numPicker(b.v ?? 3, v => b.v = Math.max(1, Math.round(v)), { min: 1, max: 999, quick: [2, 3, 4, 5, 6, 8, 10, 20, 50, 100] }));
      break;
    }
  }
  sheet(d.n, box);
}
function editNote(n) {
  const box = mk('div'), t = mk('textarea', 'txt'); t.rows = 4; t.value = n.text; t.oninput = () => n.text = t.value; box.appendChild(t);
  const rm = mk('button', 'act red', 'Xoá ghi chú'); rm.onclick = () => { prog.notes = prog.notes.filter(x => x !== n); closeSheet(); }; box.appendChild(rm);
  sheet('Ghi chú', box); setTimeout(() => t.focus(), 50);
}

/* ---- hub */
let hubSheetOpen = false, hubTimer = null;
function hubSheet() {
  const box = mk('div'); box.id = 'hubBox';
  sheet('Hub', box, () => { hubSheetOpen = false; clearInterval(hubTimer); });
  hubSheetOpen = true; refreshHubSheet(); hubTimer = setInterval(refreshHubSheet, 400);
}
function refreshHubSheet() {
  const box = $('#hubBox'); if (!hubSheetOpen || !box) return;
  const parts = [];
  if (!navigator.bluetooth) parts.push(`<p class="hint">${window.isSecureContext ? 'Trình duyệt này không hỗ trợ Bluetooth web. Hãy mở app bằng Google Chrome trên Android hoặc máy tính.' : 'App phải được mở qua địa chỉ https:// mới dùng được Bluetooth.'}</p>`);
  if (hub.on) {
    const portTxt = p => hub.ports[p] ? `<span style="color:${hub.ports[p] === 1 ? '#2b8a3e' : '#1c7ed6'}">${DEV_NAME[hub.ports[p]] || hub.ports[p]}</span>` : '<span style="color:#e67700">trống</span>';
    let sensor = '';
    if (hub.hasType(0x22)) sensor += `<b>Nghiêng</b><span>${TILTS[tiltDir()][0]} ${hub.tilt ? `(${hub.tilt.x}, ${hub.tilt.y})` : ''}</span>`;
    if (hub.hasType(0x23)) sensor += `<b>Khoảng cách</b><span>${hub.dist == null ? '–' : Math.round(hub.dist * 10) / 10} / 10</span>`;
    parts.push(`<div class="info"><b>Tên</b><span>${esc(hub.name)}</span><b>Pin</b><span>${hub.battery ?? '–'}%</span><b>Firmware</b><span>${esc(hub.fw)}</span>
      <b>Cổng 1</b>${portTxt(1)}<b>Cổng 2</b>${portTxt(2)}<b>Bên trong</b><span>${Object.keys(hub.ports).filter(p => p > 2).map(p => DEV_NAME[hub.ports[p]] || hub.ports[p]).join(', ') || '–'}</span><b>Nút hub</b><span>${hub.button ? 'đang bấm' : '–'}</span>${sensor}</div>`);
  } else parts.push(`<p class="hint">Bấm nút trên hub cho đèn nhấp nháy, rồi bấm «Kết nối». Tắt app WeDo/LEGO trên các máy khác trước — mỗi lúc hub chỉ nối được một máy.</p>`);
  const key = parts.join('') + hub.on + hub.log.length + hub.log[hub.log.length - 1];
  if (box.dataset.k === key) return; box.dataset.k = key;
  box.innerHTML = parts.join('');
  if (hub.on) {
    const scan = mk('button', 'act sub', '↻ Quét lại cổng'); scan.onclick = rescanPorts; box.appendChild(scan);
    const r = mk('div', 'row3');
    [['◀', -1], ['■', 0], ['▶', 1]].forEach(([s, dir]) => { const b = mk('button', 'opt', s); b.onclick = () => { if (dir === 0) { motor.on = false; } else { motor.dir = dir; motor.on = true; } applyMotor(); }; r.appendChild(b); });
    box.appendChild(mk('p', 'hint', 'Thử motor nhanh:')); box.appendChild(r);
    box.appendChild(mk('p', 'hint', 'Motor ở cổng (chọn «Tự nhận» sẽ tự gửi cả cổng 1 & 2 nếu hub chưa báo mã motor):'));
    box.appendChild(choiceGrid([['auto', 'Tự nhận'], ['1', 'Cổng 1'], ['2', 'Cổng 2'], ['12', 'Cả hai']], hub.portMode, v => {
      hub.portMode = v; try { localStorage.setItem('khoilenh.portMode', v); } catch { }
      if (hub.on) for (const p of [1, 2]) hub.write('output', [p, 1, 1, 0]);   // dừng cả hai cổng trước khi đổi
      hub.lastMotor = {}; if (motor.on) applyMotor();
    }));
    if (hub.portMode === 'auto' && !Object.values(hub.ports).includes(1)) box.appendChild(mk('p', 'hint', 'Hub chưa báo mã motor — app vẫn gửi lệnh motor tới cổng 1/2 (không chặn).'));
    const off = mk('button', 'act sub', 'Ngắt kết nối'); off.onclick = hubDisconnect; box.appendChild(off);
  } else { const on = mk('button', 'act', 'Kết nối hub'); on.onclick = hubConnect; box.appendChild(on); }
  if (hub.log.length) {
    box.appendChild(mk('p', 'hint', `Nhật ký hub (đã nhận ${hub.portMsgs} tin báo cổng):`));
    const lg = mk('pre', 'hublog'); lg.textContent = hub.log.join('\n'); box.appendChild(lg); lg.scrollTop = lg.scrollHeight;
  }
}
$('#btnHub').onclick = () => { if (!hub.on && navigator.bluetooth && !hubSheetOpen) hubConnect(); hubSheet(); };

/* ---- chương trình & mẫu */
function examplesSheet() {
  const box = mk('div', 'list');
  box.appendChild(mk('p', 'hint', 'Chọn một chương trình mẫu chuẩn WeDo 2.0 để chạy thử ngay:'));
  EXAMPLES.forEach(([n], i) => {
    const b = mk('button', 'opt', '⭐ ' + n);
    b.onclick = () => { stopAll(); prog = example(i); activeChainId = prog.chains[0]?.id || null; closeSheet(); fit(); };
    box.appendChild(b);
  });
  sheet('Chương trình mẫu', box);
}
function menuSheet() {
  const box = mk('div', 'list');
  const projects = (() => { try { return JSON.parse(localStorage.getItem('khoilenh.projects')) || {}; } catch { return {}; } })();
  const saveProjects = () => { try { localStorage.setItem('khoilenh.projects', JSON.stringify(projects)); } catch { } };
  const btn = (html, f, cls = 'opt') => { const b = mk('button', cls, html); b.onclick = f; box.appendChild(b); return b; };
  btn('＋ Chương trình mới (trống)', () => { stopAll(); prog = { chains: [chainOf(60, 80, 'start')], notes: [] }; activeChainId = prog.chains[0].id; closeSheet(); fit(); });
  btn('💾 Lưu chương trình này…', () => {
    const name = prompt('Tên chương trình:', 'Chương trình ' + (Object.keys(projects).length + 1)); if (!name) return;
    projects[name] = JSON.parse(JSON.stringify(prog, (k, v) => k === 'tok' ? undefined : v)); saveProjects(); toast('Đã lưu «' + name + '»'); closeSheet();
  });
  const names = Object.keys(projects);
  if (names.length) box.appendChild(mk('p', 'hint', 'Đã lưu:'));
  names.forEach(n => {
    const b = btn(`📄 ${esc(n)}`, () => { stopAll(); prog = cleanProg(JSON.parse(JSON.stringify(projects[n]))); activeChainId = prog.chains[0]?.id || null; closeSheet(); fit(); });
    const del = mk('span', '', '🗑'); del.style.marginLeft = 'auto'; del.style.padding = '6px';
    del.onclick = e => { e.stopPropagation(); if (confirm('Xoá «' + n + '»?')) { delete projects[n]; saveProjects(); menuSheet(); } };
    b.appendChild(del);
  });
  btn('📖 Xem thư viện chương trình mẫu…', examplesSheet, 'act sub');
  sheet('Chương trình', box);
}
$('#btnMenu').onclick = menuSheet;
$('#btnExamples').onclick = examplesSheet;

$('#btnSim').onclick = () => {
  sim.open = !sim.open;
  sim.dismissed = !sim.open;
  updateSimUI();
};
$('#simClose').onclick = () => { sim.open = false; sim.dismissed = true; updateSimUI(); };
$('#simTilts').addEventListener('click', e => {
  const b = e.target.closest('button[data-t]'); if (!b) return;
  sim.tilt = b.dataset.t;
  $('#simTilts').querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b));
});
$('#simDist').oninput = e => {
  sim.dist = +e.target.value;
  $('#simDistVal').textContent = e.target.value;
};

$('#btnHelp').onclick = () => {
  const box = mk('div', 'help', `
    <p><b>1. Kết nối hub thật:</b> bấm nút trên hub WeDo 2.0 cho đèn nhấp nháy, rồi chạm biểu tượng hub xanh ở góc phải và chọn hub. Nếu chưa có hub thật, bấm nút <b>💡</b> góc trên trái để mở <b>Hub mô phỏng</b>.</p>
    <p><b>2. Ghép khối nhanh:</b> <b>chạm</b> vào bất kỳ logo nào ở hàng dưới để thêm ngay vào chuỗi hiện tại, hoặc <b>kéo lên</b> để đặt vào vị trí tuỳ ý.</p>
    <p><b>3. Chỉnh số &amp; thông số:</b> chạm vào ô số viền xanh dương bên dưới khối để đổi tốc độ, số giây, màu đèn, âm thanh…</p>
    <p><b>4. Khối cam / xanh dương</b> (cảm biến, micro, số ngẫu nhiên…): chạm để tự gắn vào khối gần nhất, hoặc kéo thả đè lên ô số bên dưới khối lệnh.</p>
    <p><b>5. Chạy &amp; Dừng:</b> chạm khối ▶ đầu chuỗi (chạm lại để dừng chuỗi đó), hoặc dùng thanh ▶ / ■ vàng ở góc dưới phải.</p>
    <p><b>6. Xoá &amp; Di chuyển:</b> kéo khối thả xuống thanh khối bên dưới để xoá. Kéo nền để di chuyển, chụm hai ngón để phóng to / thu nhỏ.</p>
    <p><b>Bảng 25 khối lệnh WeDo 2.0:</b></p>`);
  const grid = mk('div', 'legend-grid');
  for (const t of Object.keys(B)) {
    const d = B[t], item = mk('div', 'legend-item');
    const icon = mk('div', `blk ${d.c}${d.start ? ' start' : ''}${d.loop ? ' loop' : ''}`, d.loop ? `<div class="body"></div>${svg(t)}` : svg(t));
    item.append(icon, mk('span', '', esc(d.n)));
    grid.appendChild(item);
  }
  box.appendChild(grid);
  sheet('Hướng dẫn & 25 khối lệnh', box);
};

/* =================== Thông báo =================== */
let toastT = null;
function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

/* =================== Khởi động =================== */
buildPalette(); load(); render(); applyView(); drawDisp(); updateSimUI();
requestAnimationFrame(fit);
window.addEventListener('resize', () => applyView());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && runs.size && navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(w => wake = w).catch(() => { }); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
