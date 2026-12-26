// Minimalist MUJI-style timecard & ledger mark for US Overtime Audit.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(x, y, rx, ry, rw, rh, r) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = x < rx + r ? rx + r : x > rx + rw - r ? rx + rw - r : x;
  const cy = y < ry + r ? ry + r : y > ry + rh - r ? ry + rh - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  const nx = x1 + t * dx;
  const ny = y1 + t * dy;
  return Math.hypot(px - nx, py - ny);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      // Outer paper card frame in warm ivory (#f5f3ec) on deep sage (#345747)
      const inOuterCard = inRoundedRect(u, v, 0.22, 0.16, 0.56, 0.68, 0.06);
      const inInnerCard = inRoundedRect(u, v, 0.27, 0.21, 0.46, 0.58, 0.03);
      const isCardBorder = inOuterCard && !inInnerCard;
      // Three crisp ledger lines inside card
      const onLine1 = u >= 0.34 && u <= 0.66 && Math.abs(v - 0.34) <= 0.022;
      const onLine2 = u >= 0.34 && u <= 0.56 && Math.abs(v - 0.46) <= 0.022;
      // Crisp audit check mark in lower half
      const d1 = distToSegment(u, v, 0.36, 0.61, 0.45, 0.70);
      const d2 = distToSegment(u, v, 0.45, 0.70, 0.65, 0.50);
      const onCheck = Math.min(d1, d2) <= 0.028;

      const ink = isCardBorder || onLine1 || onLine2 || onCheck;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
