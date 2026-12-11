// Single-pass social-ready 1080x1920 @ 30fps CRF 20 MP4 exporter + compact 12-tile QA sheet generator
// Usage:
//   node shared-engine/export.mjs --episode <dir> --qa [--max-tiles 12]
//   node shared-engine/export.mjs --episode <dir> [--crf 20] [--out out/<slug>.mp4] [--max-frames N]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const SHARED_DIR = import.meta.dirname;
const WORKSPACE_DIR = path.resolve(SHARED_DIR, '..');

function getArg(flag, fallback = null) {
  const i = process.argv.indexOf(flag);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback;
}

const epArg = getArg('--episode');
if (!epArg) {
  console.error('Missing --episode <episode_dir>');
  process.exit(1);
}
const EPISODE_DIR = path.resolve(epArg);
const FILM_PATH = getArg('--film') ? path.resolve(getArg('--film')) : path.join(EPISODE_DIR, 'film.json');
const FILM_DIR = path.dirname(FILM_PATH);
const OUT_DIR = path.join(EPISODE_DIR, 'out');
fs.mkdirSync(OUT_DIR, { recursive: true });

const qaMode = process.argv.includes('--qa');
const crf = getArg('--crf', '20');
const maxTiles = Number(getArg('--max-tiles', '12'));
const maxFramesArg = getArg('--max-frames') ? Number(getArg('--max-frames')) : null;

// Prefer the workspace-root puppeteer-core; fall back to the legacy ink-story previs copy if root install is missing.
let puppeteer;
try {
  puppeteer = require('puppeteer-core');
} catch {
  puppeteer = require(path.join(WORKSPACE_DIR, 'styles', 'ink-story-shorts', 'previs', 'node_modules', 'puppeteer-core'));
}

const chromePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(p => p && fs.existsSync(p));
if (!chromePath) throw new Error('Chrome/Edge executable not found');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let filePath;
  if (urlPath.startsWith('/node_modules/')) {
    filePath = path.join(WORKSPACE_DIR, urlPath.slice(1));
  } else if (urlPath.startsWith('/shared-engine/')) {
    filePath = path.join(SHARED_DIR, urlPath.slice('/shared-engine/'.length));
  } else if (urlPath.startsWith('/episode/')) {
    filePath = path.join(EPISODE_DIR, urlPath.slice('/episode/'.length));
  } else if (urlPath.startsWith('/film/')) {
    filePath = path.join(FILM_DIR, urlPath.slice('/film/'.length));
  } else {
    filePath = path.join(SHARED_DIR, urlPath === '/' ? 'render.html' : urlPath.slice(1));
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    return res.end('Not found: ' + urlPath);
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const filmRelUrl = '/film/' + encodeURIComponent(path.basename(FILM_PATH));
const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: 'new',
  args: [
    '--no-sandbox',
    '--use-angle=d3d11',
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    '--window-size=1080,1920',
  ],
});

const page = await browser.newPage();
page.on('console', msg => { if (msg.type() === 'error') console.error('[browser error]', msg.text()); });
page.on('pageerror', err => console.error('[pageerror]', err.message));
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/shared-engine/render.html?film=${filmRelUrl}`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.STICKMAN_READY === true', { timeout: 60000 });

const meta = await page.evaluate(() => ({
  slug: window.STICKMAN_ENGINE.film.slug || 'episode',
  totalFrames: window.STICKMAN_ENGINE.totalFrames,
  fps: window.STICKMAN_ENGINE.fps,
  vo: window.STICKMAN_ENGINE.film.vo || '',
  qaTimes: window.STICKMAN_ENGINE.film.qaTimes || null,
  shots: window.STICKMAN_ENGINE.film.shots.map(s => ({ id: s.id, t0: s.t0, t1: s.t1 })),
}));

const t0 = Date.now();
if (qaMode) {
  // Prefer explicit film.qaTimes (exact moments across all sets/quizzes/twists), else evenly sample up to maxTiles
  const picks = [];
  if (Array.isArray(meta.qaTimes) && meta.qaTimes.length > 0) {
    for (const qt of meta.qaTimes.slice(0, maxTiles)) {
      const f = Math.max(0, Math.min(meta.totalFrames - 1, Math.round(qt * meta.fps)));
      if (!picks.includes(f)) picks.push(f);
    }
  } else {
    const totalShots = meta.shots.length;
    const count = Math.min(maxTiles, Math.max(4, totalShots));
    for (let i = 0; i < count; i++) {
      const sIdx = Math.min(totalShots - 1, Math.round((i / Math.max(1, count - 1)) * (totalShots - 1)));
      const s = meta.shots[sIdx];
      const f = i === count - 1
        ? Math.max(0, meta.totalFrames - Math.round(meta.fps * 0.28))
        : Math.min(meta.totalFrames - 1, Math.round(((s.t0 + s.t1) * 0.5) * meta.fps));
      if (!picks.includes(f)) picks.push(f);
    }
  }
  const cols = picks.length <= 9 ? 3 : 4;
  const dataUrl = await page.evaluate((frames, c) => window.STICKMAN_ENGINE.buildQaSheetDataUrl(frames, c, 300, 533), picks, cols);
  const qaOut = path.join(OUT_DIR, 'qa.jpg');
  fs.writeFileSync(qaOut, Buffer.from(dataUrl.split(',')[1], 'base64'));
  console.log(`QA sheet (${picks.length} tiles): ${qaOut} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
} else {
  // Locate audio file cleanly (prefer .wav alongside film.vo for lossless input to AAC 192k)
  let audioPath = getArg('--audio') ? path.resolve(getArg('--audio')) : null;
  if (!audioPath && meta.vo) {
    const candidates = [
      path.resolve(EPISODE_DIR, meta.vo).replace(/\.mp3$/i, '.wav'),
      path.resolve(EPISODE_DIR, meta.vo),
      path.resolve(FILM_DIR, meta.vo).replace(/\.mp3$/i, '.wav'),
      path.resolve(FILM_DIR, meta.vo),
      path.join(EPISODE_DIR, 'audio', 'mix.wav'),
    ];
    audioPath = candidates.find(p => fs.existsSync(p));
  }
  if (!audioPath) throw new Error(`Audio mix not found for film.vo="${meta.vo}"`);

  const outMp4 = getArg('--out') ? path.resolve(getArg('--out')) : path.join(OUT_DIR, `${meta.slug}.mp4`);
  const frameLimit = maxFramesArg ? Math.min(maxFramesArg, meta.totalFrames) : meta.totalFrames;

  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(meta.fps), '-i', '-',
    '-i', audioPath,
    '-c:v', 'libx264', '-profile:v', 'high', '-crf', String(crf), '-preset', 'medium', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart', '-shortest',
    outMp4,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const ffDone = new Promise((resolve, reject) => {
    ff.on('exit', code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`)));
  });

  for (let f = 0; f < frameLimit; f++) {
    const dataUrl = await page.evaluate((idx) => {
      window.STICKMAN_ENGINE.renderFrame(idx);
      return window.STICKMAN_ENGINE.grabDataUrl('image/jpeg', 0.95);
    }, f);
    const jpgBuf = Buffer.from(dataUrl.split(',')[1], 'base64');
    if (!ff.stdin.write(jpgBuf)) {
      await new Promise(r => ff.stdin.once('drain', r));
    }
    if (f % 300 === 0 || f === frameLimit - 1) {
      const el = (Date.now() - t0) / 1000;
      console.log(`Frame ${f + 1}/${frameLimit} (${el.toFixed(1)}s, ${((f + 1) / Math.max(el, 0.1)).toFixed(1)} fps)`);
    }
  }
  ff.stdin.end();
  await ffDone;
  const mb = (fs.statSync(outMp4).size / (1024 * 1024)).toFixed(1);
  console.log(`Exported social MP4 (CRF ${crf}, ${mb} MB): ${outMp4} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

await browser.close();
server.close();
