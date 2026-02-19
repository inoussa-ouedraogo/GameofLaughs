const fs = require("fs");
const path = require("path");
const { PNG } = require("pngjs");

const root = path.join(__dirname, "..", "assets");
const iconsDir = path.join(root, "icons");
const charactersDir = path.join(root, "characters");
const texturesDir = path.join(root, "textures");

const ensureDir = (dir) => {
  fs.mkdirSync(dir, { recursive: true });
};

const rgba = (r, g, b, a = 255) => ({ r, g, b, a });

const setPixel = (png, x, y, color) => {
  if (x < 0 || y < 0 || x >= png.width || y >= png.height) {
    return;
  }
  const idx = (png.width * y + x) << 2;
  png.data[idx] = color.r;
  png.data[idx + 1] = color.g;
  png.data[idx + 2] = color.b;
  png.data[idx + 3] = color.a;
};

const fill = (png, color) => {
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      setPixel(png, x, y, color);
    }
  }
};

const drawCircle = (png, cx, cy, r, color) => {
  const r2 = r * r;
  const x0 = Math.floor(cx - r);
  const x1 = Math.ceil(cx + r);
  const y0 = Math.floor(cy - r);
  const y1 = Math.ceil(cy + r);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        setPixel(png, x, y, color);
      }
    }
  }
};

const drawRing = (png, cx, cy, r, thickness, color, startAngle, endAngle) => {
  const rOuter = r + thickness / 2;
  const rInner = r - thickness / 2;
  const rOuter2 = rOuter * rOuter;
  const rInner2 = rInner * rInner;
  const x0 = Math.floor(cx - rOuter);
  const x1 = Math.ceil(cx + rOuter);
  const y0 = Math.floor(cy - rOuter);
  const y1 = Math.ceil(cy + rOuter);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const dist2 = dx * dx + dy * dy;
      if (dist2 < rInner2 || dist2 > rOuter2) {
        continue;
      }
      const angle = Math.atan2(dy, dx);
      const normalized = angle < 0 ? angle + Math.PI * 2 : angle;
      if (normalized >= startAngle && normalized <= endAngle) {
        setPixel(png, x, y, color);
      }
    }
  }
};

const drawRect = (png, x, y, w, h, color) => {
  for (let py = y; py < y + h; py += 1) {
    for (let px = x; px < x + w; px += 1) {
      setPixel(png, px, py, color);
    }
  }
};

const writePng = (png, filePath) => {
  fs.writeFileSync(filePath, PNG.sync.write(png));
};

const seededRandom = (seed) => {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

const makeLogo = () => {
  const size = 512;
  const png = new PNG({ width: size, height: size });
  fill(png, rgba(0, 0, 0, 0));
  const yellow = rgba(244, 200, 74, 255);
  const dark = rgba(20, 18, 12, 255);
  drawCircle(png, 256, 256, 200, yellow);
  drawCircle(png, 190, 220, 28, dark);
  drawCircle(png, 322, 220, 28, dark);
  drawRing(png, 256, 280, 110, 18, dark, Math.PI * 0.15, Math.PI * 0.85);
  return png;
};

const makeMic = () => {
  const size = 512;
  const png = new PNG({ width: size, height: size });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 255);
  const dark = rgba(25, 22, 16, 255);
  drawRect(png, 210, 130, 92, 200, gold);
  drawCircle(png, 256, 130, 46, gold);
  drawRect(png, 240, 330, 32, 90, gold);
  drawRect(png, 200, 420, 112, 24, gold);
  drawRing(png, 256, 220, 70, 6, dark, 0, Math.PI * 2);
  return png;
};

const makeVillain = () => {
  const size = 512;
  const png = new PNG({ width: size, height: size });
  fill(png, rgba(0, 0, 0, 0));
  const face = rgba(30, 32, 40, 255);
  const eye = rgba(244, 200, 74, 255);
  const dark = rgba(12, 12, 14, 255);
  drawCircle(png, 256, 260, 200, face);
  drawRect(png, 140, 170, 90, 24, dark);
  drawRect(png, 282, 170, 90, 24, dark);
  drawCircle(png, 190, 230, 18, eye);
  drawCircle(png, 320, 230, 18, eye);
  drawRing(png, 256, 310, 120, 18, dark, Math.PI * 1.15, Math.PI * 1.85);
  return png;
};

const makeTogether = () => {
  const size = 512;
  const png = new PNG({ width: size, height: size });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 255);
  drawCircle(png, 210, 230, 80, gold);
  drawCircle(png, 320, 210, 90, gold);
  drawRect(png, 140, 310, 260, 70, gold);
  return png;
};

const makeDaily = () => {
  const size = 512;
  const png = new PNG({ width: size, height: size });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 255);
  const dark = rgba(20, 18, 12, 255);
  drawRect(png, 120, 150, 272, 240, gold);
  drawRect(png, 120, 150, 272, 60, dark);
  drawRect(png, 150, 120, 40, 60, gold);
  drawRect(png, 320, 120, 40, 60, gold);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      drawRect(png, 150 + col * 70, 230 + row * 50, 30, 30, dark);
    }
  }
  return png;
};

const makeMoodHappy = () => {
  const png = new PNG({ width: 256, height: 256 });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 255);
  const dark = rgba(20, 18, 12, 255);
  drawCircle(png, 128, 128, 100, gold);
  drawCircle(png, 88, 110, 14, dark);
  drawCircle(png, 168, 110, 14, dark);
  drawRing(png, 128, 150, 60, 12, dark, Math.PI * 0.1, Math.PI * 0.9);
  return png;
};

const makeMoodCalm = () => {
  const png = new PNG({ width: 256, height: 256 });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 255);
  const dark = rgba(20, 18, 12, 255);
  drawCircle(png, 128, 128, 100, gold);
  drawRect(png, 78, 110, 30, 8, dark);
  drawRect(png, 148, 110, 30, 8, dark);
  drawRect(png, 90, 160, 76, 8, dark);
  return png;
};

const makeMoodChaos = () => {
  const png = new PNG({ width: 256, height: 256 });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 255);
  const dark = rgba(20, 18, 12, 255);
  drawCircle(png, 128, 128, 100, gold);
  drawRect(png, 68, 100, 40, 12, dark);
  drawRect(png, 148, 100, 40, 12, dark);
  drawRing(png, 128, 168, 70, 16, dark, Math.PI * 1.1, Math.PI * 1.9);
  return png;
};

const makeMoodSad = () => {
  const png = new PNG({ width: 256, height: 256 });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 255);
  const dark = rgba(20, 18, 12, 255);
  drawCircle(png, 128, 128, 100, gold);
  drawCircle(png, 90, 110, 12, dark);
  drawCircle(png, 166, 110, 12, dark);
  drawRing(png, 128, 190, 60, 10, dark, Math.PI * 1.15, Math.PI * 1.85);
  return png;
};

const makeMoodExhausted = () => {
  const png = new PNG({ width: 256, height: 256 });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 255);
  const dark = rgba(20, 18, 12, 255);
  drawCircle(png, 128, 128, 100, gold);
  drawRect(png, 74, 110, 34, 6, dark);
  drawRect(png, 148, 110, 34, 6, dark);
  drawRect(png, 96, 168, 64, 6, dark);
  drawRect(png, 88, 178, 80, 4, dark);
  return png;
};
const makeRays = () => {
  const size = 512;
  const png = new PNG({ width: size, height: size });
  fill(png, rgba(0, 0, 0, 0));
  const gold = rgba(244, 200, 74, 120);
  const center = size / 2;
  const stripes = 20;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x - center;
      const dy = y - center;
      const angle = Math.atan2(dy, dx);
      const normalized = angle < 0 ? angle + Math.PI * 2 : angle;
      const slice = Math.floor((normalized / (Math.PI * 2)) * stripes);
      if (slice % 2 === 0) {
        setPixel(png, x, y, gold);
      }
    }
  }
  return png;
};

const makeNoise = () => {
  const size = 256;
  const png = new PNG({ width: size, height: size });
  const rand = seededRandom(42);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const v = Math.floor(40 + rand() * 60);
      setPixel(png, x, y, rgba(v, v, v, 60));
    }
  }
  return png;
};

ensureDir(iconsDir);
ensureDir(charactersDir);
ensureDir(texturesDir);

writePng(makeLogo(), path.join(iconsDir, "logo.png"));
writePng(makeMic(), path.join(iconsDir, "mic.png"));
writePng(makeTogether(), path.join(iconsDir, "together.png"));
writePng(makeDaily(), path.join(iconsDir, "daily.png"));
writePng(makeMoodHappy(), path.join(iconsDir, "mood_happy.png"));
writePng(makeMoodCalm(), path.join(iconsDir, "mood_calm.png"));
writePng(makeMoodChaos(), path.join(iconsDir, "mood_chaos.png"));
writePng(makeMoodSad(), path.join(iconsDir, "mood_sad.png"));
writePng(makeMoodExhausted(), path.join(iconsDir, "mood_exhausted.png"));
writePng(makeVillain(), path.join(charactersDir, "villain.png"));
writePng(makeRays(), path.join(texturesDir, "rays.png"));
writePng(makeNoise(), path.join(texturesDir, "noise.png"));

console.log("UI assets generated.");
