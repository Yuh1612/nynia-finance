const VN_OFFSET_MS = 7 * 3600_000;
const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

/** 1234567 → "1.234.567" */
export function vnd(n: number): string {
  return Math.abs(n).toLocaleString('vi-VN');
}

/** 1234567 → "1.234.567 ₫", keeping a minus sign for negative balances */
export function money(n: number): string {
  return (n < 0 ? '−' : '') + vnd(n) + ' ₫';
}

/** Always shows the sign: "+1.000 ₫" / "−1.000 ₫" */
export function signedMoney(n: number): string {
  return (n >= 0 ? '+' : '−') + vnd(n) + ' ₫';
}

/** 38500000 → "38,5 tr"; for small phone tiles */
export function shortMoney(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1e9) return sign + trim(a / 1e9) + ' tỷ';
  if (a >= 1e6) return sign + trim(a / 1e6) + ' tr';
  if (a >= 1e3) return sign + trim(a / 1e3) + 'k';
  return sign + a;
}

function trim(x: number): string {
  return (Math.round(x * 10) / 10).toLocaleString('vi-VN');
}

/** Wall-clock parts in Vietnam for a UTC ISO string, independent of the device's time zone. */
function vnParts(iso: string | Date) {
  const d = new Date((typeof iso === 'string' ? Date.parse(iso) : iso.getTime()) + VN_OFFSET_MS);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes(), wd: d.getUTCDay() };
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** "2026-12-04" in Vietnam time; used to group transactions by day */
export function dayKey(iso: string | Date): string {
  const p = vnParts(iso);
  return `${p.y}-${p2(p.m)}-${p2(p.d)}`;
}

export function time(iso: string): string {
  const p = vnParts(iso);
  return `${p2(p.h)}:${p2(p.min)}`;
}

export function date(iso: string): string {
  const p = vnParts(iso);
  return `${p2(p.d)}/${p2(p.m)}/${p.y}`;
}

/** "Hôm nay, 04/12" · "Hôm qua, 03/12" · "Thứ hai, 01/12" · "Thứ hai, 01/12/2025" */
export function dayLabel(key: string, now = new Date()): string {
  const [y, m, d] = key.split('-').map(Number);
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 86_400_000));
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const dm = `${p2(d)}/${p2(m)}` + (y !== vnParts(now).y ? `/${y}` : '');
  if (key === today) return `Hôm nay, ${dm}`;
  if (key === yesterday) return `Hôm qua, ${dm}`;
  return `${WEEKDAYS[wd]}, ${dm}`;
}

/** Short stamp for lists: "09:41" today, "03/12" this year, "03/12/2025" otherwise */
export function shortStamp(iso: string, now = new Date()): string {
  if (dayKey(iso) === dayKey(now)) return time(iso);
  const p = vnParts(iso);
  return p.y === vnParts(now).y ? `${p2(p.d)}/${p2(p.m)}` : date(iso);
}

/** Value for <input type="datetime-local"> showing Vietnam time */
export function toLocalInput(iso: string | Date): string {
  const p = vnParts(iso);
  return `${p.y}-${p2(p.m)}-${p2(p.d)}T${p2(p.h)}:${p2(p.min)}`;
}

/** "2026-12-04T08:05" typed as Vietnam time → ISO with offset for the API */
export function fromLocalInput(value: string): string {
  return `${value.length === 16 ? value + ':00' : value}+07:00`;
}

export function monthKey(now = new Date()): string {
  return dayKey(now).slice(0, 7);
}

export function addMonths(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}`;
}

/** "2026-12" → "12/2026"; short form "T12" */
export function monthLabel(key: string, short = false): string {
  const [y, m] = key.split('-').map(Number);
  return short ? `T${m}` : `${p2(m)}/${y}`;
}

const AVATAR_COLORS: [string, string][] = [
  ['#e7f6ef', '#0b5e48'],
  ['#e0ecff', '#1e3a8a'],
  ['#fce7f3', '#9d174d'],
  ['#e0f2fe', '#075985'],
  ['#fef3c7', '#92400e'],
  ['#ede9fe', '#5b21b6'],
];

/** Two-letter badge from an account name: "VPBank" → "VP", "MoMo" → "MM", "Tiền mặt" → "TM" */
export function initials(name: string): string {
  const caps = name.replace(/[^A-ZĐ]/g, '');
  if (caps.length >= 2) return caps.slice(0, 2);
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.trim().slice(0, 2).toUpperCase();
}

export function avatarColors(id: number): { bg: string; fg: string } {
  const [bg, fg] = AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
  return { bg, fg };
}
