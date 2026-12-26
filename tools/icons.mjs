// Custom minimalist route-and-odometer icon for Zero-GPS IRS Mileage Log.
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

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.042;
  const dotR = n * 0.072;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      // Clean Muji-style route mark: S-curve path connecting start pin (0.28, 0.72) to end pin (0.72, 0.28)
      // plus subtle horizontal baseline at bottom representing an odometer ledger line.
      const dStart = Math.hypot((u - 0.29) * n, (v - 0.70) * n);
      const dEnd = Math.hypot((u - 0.71) * n, (v - 0.30) * n);
      const dSeg1 = distToSegment(u * n, v * n, 0.29 * n, 0.70 * n, 0.44 * n, 0.50 * n);
      const dSeg2 = distToSegment(u * n, v * n, 0.44 * n, 0.50 * n, 0.56 * n, 0.50 * n);
      const dSeg3 = distToSegment(u * n, v * n, 0.56 * n, 0.50 * n, 0.71 * n, 0.30 * n);
      const dBase = distToSegment(u * n, v * n, 0.24 * n, 0.82 * n, 0.76 * n, 0.82 * n);

      const onRoute = dSeg1 < stroke || dSeg2 < stroke || dSeg3 < stroke || dBase < stroke * 0.82;
      const onStartPin = dStart < dotR && dStart > dotR * 0.42;
      const onEndPin = dEnd < dotR;
      const ink = onRoute || onStartPin || onEndPin;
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
