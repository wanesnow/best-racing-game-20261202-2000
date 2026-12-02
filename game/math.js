export const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
export const lerp = (start, end, amount) => start + (end - start) * amount;
export const wrap = (value, maximum) => ((value % maximum) + maximum) % maximum;
export const angleDelta = (start, end) => Math.atan2(Math.sin(end - start), Math.cos(end - start));
export const distance = (first, second) => Math.hypot(first.x - second.x, first.y - second.y);
export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '—';
  const minutes = Math.floor(seconds / 60);
  const remainder = (seconds % 60).toFixed(3).padStart(6, '0');
  return `${minutes}:${remainder}`;
}
export function seededRandom(seed) {
  let state = seed;
  return () => {
    state = Math.imul(state ^ (state >>> 16), 0x45d9f3b);
    state = Math.imul(state ^ (state >>> 16), 0x45d9f3b);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
}
export function roundedRect(context, worldX, worldY, width, height, radius, fill) {
  context.fillStyle = fill;
  context.beginPath();
  context.roundRect(worldX, worldY, width, height, radius);
  context.fill();
}
