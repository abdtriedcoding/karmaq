// Generates PWA PNG icons (no image deps): minimal PNG encoder over raw RGBA.
// Design: indigo tile with a white pixel "K" (5x7 bitmap scaled up).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "icons");
mkdirSync(outDir, { recursive: true });

const BG = [75, 60, 201, 255]; // indigo matching --primary
const FG = [255, 255, 255, 255];

const K = [
  "█░░░█",
  "█░░█░",
  "█░█░░",
  "██░░░",
  "█░█░░",
  "█░░█░",
  "█░░░█",
];

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(size, { pad = 0.18 } = {}) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const scale = Math.floor((size * (1 - pad * 2)) / 7);
  const glyphW = 5 * scale;
  const glyphH = 7 * scale;
  const x0 = Math.floor((size - glyphW) / 2);
  const y0 = Math.floor((size - glyphH) / 2);
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter: none
    for (let x = 0; x < size; x += 1) {
      const gx = Math.floor((x - x0) / scale);
      const gy = Math.floor((y - y0) / scale);
      const on =
        x >= x0 && y >= y0 && gx >= 0 && gx < 5 && gy >= 0 && gy < 7 && K[gy][gx] === "█";
      const px = on ? FG : BG;
      const off = rowStart + 1 + x * 4;
      raw[off] = px[0];
      raw[off + 1] = px[1];
      raw[off + 2] = px[2];
      raw[off + 3] = px[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const files = [
  ["icon-192.png", 192, {}],
  ["icon-512.png", 512, {}],
  ["icon-maskable-512.png", 512, { pad: 0.28 }],
  ["apple-touch-icon.png", 180, { pad: 0.12 }],
];
for (const [name, size, opts] of files) {
  writeFileSync(join(outDir, name), png(size, opts));
  console.log("wrote", name, size);
}
