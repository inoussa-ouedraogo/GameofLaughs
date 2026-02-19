const fs = require("fs");
const path = require("path");

const outDir = path.join(__dirname, "..", "assets", "templates");
const sampleRate = 22050;

const mulberry32 = (seed) => {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

const writeWav = (filePath, pcm) => {
  const numChannels = 1;
  const bits = 16;
  const byteRate = (sampleRate * numChannels * bits) / 8;
  const blockAlign = (numChannels * bits) / 8;
  const dataSize = pcm.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  let offset = 0;
  buffer.write("RIFF", offset);
  offset += 4;
  buffer.writeUInt32LE(36 + dataSize, offset);
  offset += 4;
  buffer.write("WAVE", offset);
  offset += 4;
  buffer.write("fmt ", offset);
  offset += 4;
  buffer.writeUInt32LE(16, offset);
  offset += 4;
  buffer.writeUInt16LE(1, offset);
  offset += 2;
  buffer.writeUInt16LE(numChannels, offset);
  offset += 2;
  buffer.writeUInt32LE(sampleRate, offset);
  offset += 4;
  buffer.writeUInt32LE(byteRate, offset);
  offset += 4;
  buffer.writeUInt16LE(blockAlign, offset);
  offset += 2;
  buffer.writeUInt16LE(bits, offset);
  offset += 2;
  buffer.write("data", offset);
  offset += 4;
  buffer.writeUInt32LE(dataSize, offset);
  offset += 4;
  for (let i = 0; i < pcm.length; i += 1) {
    buffer.writeInt16LE(pcm[i], offset);
    offset += 2;
  }
  fs.writeFileSync(filePath, buffer);
};

const generateLaugh = (name, { seed, energy, burstRate, pitch }) => {
  const duration = 2.4;
  const totalSamples = Math.floor(duration * sampleRate);
  const pcm = new Int16Array(totalSamples);
  const rng = mulberry32(seed);
  const burstCount = Math.max(1, Math.round(burstRate * duration));
  const spacing = duration / (burstCount + 1);
  const sigma = 0.08;

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;
    let env = 0;
    for (let b = 0; b < burstCount; b += 1) {
      const center = (b + 1) * spacing + (rng() * 0.06 - 0.03);
      const diff = t - center;
      env += Math.exp(-(diff * diff) / (2 * sigma * sigma));
    }
    env = Math.min(1, env);
    const mod = 0.65 + 0.35 * Math.sin(2 * Math.PI * pitch * t);
    const noise = rng() * 2 - 1;
    let sample = noise * env * mod * energy;
    sample = Math.max(-1, Math.min(1, sample));
    pcm[i] = Math.round(sample * 32767);
  }

  const filePath = path.join(outDir, `${name}.wav`);
  writeWav(filePath, pcm);
};

fs.mkdirSync(outDir, { recursive: true });

generateLaugh("sunny", { seed: 11, energy: 0.6, burstRate: 3.5, pitch: 4.5 });
generateLaugh("cackle", { seed: 22, energy: 0.85, burstRate: 2.0, pitch: 2.6 });
generateLaugh("breathy", { seed: 33, energy: 0.4, burstRate: 3.0, pitch: 3.6 });

console.log("Template audio generated in assets/templates");
