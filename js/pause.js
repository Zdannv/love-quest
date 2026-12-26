// Jeda global buat semua game: selama dijeda, loop animasi (requestAnimationFrame) & timer game (setInterval) ditahan,
// lalu dilepas lagi pas lanjut. Jadi tiap game otomatis bisa di-pause tanpa harus diubah satu-satu.
let paused = false, seq = 0;
const held = new Map(), resumed = new Map(); // resumed: nomor lama → nomor asli, biar yang udah dilepas tetap bisa dibatalin (keluar game dari menu jeda)
const rAF = window.requestAnimationFrame.bind(window), cAF = window.cancelAnimationFrame.bind(window);
const sI = window.setInterval.bind(window);
window.requestAnimationFrame = (cb) => { if (!paused) return rAF(cb); const id = -(++seq); held.set(id, cb); return id; };
window.cancelAnimationFrame = (id) => { if (!(id < 0)) return cAF(id); held.delete(id); if (resumed.has(id)) { cAF(resumed.get(id)); resumed.delete(id); } };
window.setInterval = (fn, ms, ...args) => sI(() => { if (!paused) (typeof fn === 'function' ? fn(...args) : null); }, ms);
export const isPaused = () => paused;
let dengar = null;
export const onPause = (fn) => { dengar = fn; };
export function setPaused(v) {
  if (paused === v) return;
  paused = v; dengar?.(v);
  if (!v) { const list = [...held]; held.clear(); list.forEach(([id, cb]) => resumed.set(id, rAF((t) => { resumed.delete(id); cb(t); }))); }
}
