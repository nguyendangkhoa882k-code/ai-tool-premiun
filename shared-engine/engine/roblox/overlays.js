import { clamp, easeOutBack, easeOutCubic } from '../prng.js';

// Authentic "In This Town" Roblox Story Reels 2D Overlay System (BLOCKY_STORY_REELS_PROMPT.md §7 & §8)
// Features:
// 1. 2-frame pure B&W Impact Frame with radial white comic speed lines
// 2. 3-frame RGB-split Glitch Cut chromatic aberration
// 3. Boxed Karaoke Captions at 69% height (white + yellow current word + red/green/orange overrides)
// 4. Red-bordered Navy Stat Card HUD sliding in at top (ref 26)
// 5. Interactive 5-Second Deduction Countdown HUD
// 6. Top CTA Comment Card on final beat (ref 20)

export class RobloxOverlay {
  constructor(canvas, width = 1080, height = 1920) {
    this.canvas = canvas;
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = canvas.getContext('2d');
  }

  // Apply Roblox post-render screen FX directly onto compositeCanvas BEFORE drawing crisp captions!
  applyScreenFx(compCtx, webglCanvas, { time, fps = 30, impactFrames = [], glitchCuts = [], gradeDim = 0.84 }) {
    const W = this.width, H = this.height;
    compCtx.clearRect(0, 0, W, H);

    // Check 2-frame pure B&W Impact Frame + 1-frame white flash (§7 transition #2)
    for (const imp of impactFrames) {
      const dt = time - imp.t0;
      if (dt >= 0 && dt < 2.2 / fps) {
        // Pure monochrome high-contrast threshold + radial white comic speed lines!
        compCtx.save();
        compCtx.filter = 'grayscale(100%) contrast(450%) brightness(115%)';
        compCtx.drawImage(webglCanvas, 0, 0, W, H);
        compCtx.restore();

        // Radial speed lines exploding from dam impact center
        const cx = W * (imp.cx ?? 0.50), cy = H * (imp.cy ?? 0.42);
        compCtx.save();
        compCtx.strokeStyle = '#ffffff';
        for (let i = 0; i < 42; i++) {
          const ang = (i / 42) * Math.PI * 2 + (dt * 20);
          const r0 = 150 + (i % 3) * 55;
          const r1 = 1200;
          compCtx.lineWidth = (i % 4 === 0) ? 14 : 6;
          compCtx.beginPath();
          compCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
          compCtx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
          compCtx.stroke();
        }
        compCtx.restore();
        return;
      }
      if (dt >= 5 / fps && dt < 6.5 / fps) {
        compCtx.drawImage(webglCanvas, 0, 0, W, H);
        compCtx.fillStyle = 'rgba(255,255,255,0.72)';
        compCtx.fillRect(0, 0, W, H);
        return;
      }
    }

    // Check 3-frame RGB-split Glitch Cut (§7 transition #1)
    for (const gl of glitchCuts) {
      const dt = time - gl.t0;
      if (dt >= 0 && dt < 3.2 / fps) {
        const shift = 12 * (1 - dt / (3.5 / fps));
        compCtx.drawImage(webglCanvas, 0, 0, W, H);
        compCtx.save();
        compCtx.globalCompositeOperation = 'screen';
        compCtx.globalAlpha = 0.42;
        compCtx.drawImage(webglCanvas, -shift, 0, W, H);
        compCtx.drawImage(webglCanvas, shift, 2, W, H);
        compCtx.restore();
        // Horizontal glitch slice bars
        compCtx.fillStyle = 'rgba(248, 243, 12, 0.16)';
        compCtx.fillRect(0, H * 0.34, W, 18);
        compCtx.fillStyle = 'rgba(69, 199, 240, 0.18)';
        compCtx.fillRect(0, H * 0.62, W, 24);
        return;
      }
    }

    // Normal Roblox dimmed 3D layer (multiply ~0.84 so boxed white/yellow captions pop!)
    compCtx.drawImage(webglCanvas, 0, 0, W, H);
    if (gradeDim < 0.99) {
      compCtx.fillStyle = `rgba(0, 0, 0, ${(1 - gradeDim).toFixed(3)})`;
      compCtx.fillRect(0, 0, W, H);
    }
  }

  render({
    time,
    fps = 30,
    karaokeChunks = [], // [{ words: [{w, t0, t1, color?}], t0, t1, chantColor? }]
    statCards = [],     // [{ t0, t1, pill, subtitle, rows: [{k, v, color}] }]
    quizzes = [],
    ctaCard = null,     // { t0, t1, top, big, bottom }
    showDebug = false,
    shotId = '',
    frameIndex = 0,
  }) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // ---- 1. RED-BORDERED NAVY STAT CARD HUD (ref 26) ----
    for (const sc of statCards) {
      if (time >= sc.t0 && time < sc.t1) {
        const dt = time - sc.t0;
        const slideU = easeOutCubic(clamp(dt / (8 / fps), 0, 1));
        const cw = 960, ch = 225;
        const cx = (this.width - cw) / 2;
        const cy = -240 + slideU * 380; // slides down cleanly to y = 140!

        ctx.save();
        ctx.fillStyle = 'rgba(20, 26, 40, 0.88)';
        ctx.strokeStyle = '#E1335D';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cw, ch, 18);
        ctx.fill(); ctx.stroke();

        // Top-left red pill badge
        ctx.fillStyle = '#E1335D';
        ctx.beginPath();
        ctx.roundRect(cx + 26, cy + 22, 260, 44, 10);
        ctx.fill();
        ctx.font = '800 28px "BeVietnamPro", "Poppins", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(sc.pill || 'CƯ DÂN #409', cx + 156, cy + 45);

        // Grey uppercase world subtitle
        ctx.textAlign = 'left';
        ctx.fillStyle = '#a8b6cc';
        ctx.font = '800 26px "BeVietnamPro", sans-serif';
        ctx.fillText(sc.subtitle || 'THUNG LŨNG 100 TỪ', cx + 310, cy + 45);

        // Key-value stat rows (2 rows)
        const rows = sc.rows || [];
        for (let r = 0; r < rows.length; r++) {
          const ry = cy + 114 + r * 62;
          const pair = rows[r]; // [{k, v, color}, ...]
          for (let c = 0; c < pair.length; c++) {
            const cell = pair[c];
            const bx = cx + 30 + c * 465;
            ctx.font = '800 32px "BeVietnamPro", sans-serif';
            ctx.fillStyle = '#9aa8bf';
            ctx.fillText(cell.k, bx, ry);
            const kw = ctx.measureText(cell.k + ' ').width;
            ctx.fillStyle = cell.color || '#ffffff';
            ctx.fillText(cell.v, bx + kw, ry);
          }
        }
        ctx.restore();
      }
    }

    // ---- 2. INTERACTIVE 5-SECOND DEDUCTION COUNTDOWN HUD ----
    for (const q of quizzes) {
      if (time >= q.t0 && time < q.t1) {
        const rem = Math.max(0, (q.t1 - q.t0) - (time - q.t0));
        const digit = Math.min(5, Math.max(1, Math.ceil(rem)));
        const frac = 1 - (rem - Math.floor(rem));
        const digitScale = 0.72 + 0.28 * easeOutBack(clamp(frac / (5 / fps), 0, 1), 2.0);
        const ringProg = clamp(rem / (q.t1 - q.t0), 0, 1);

        ctx.save();
        const hdrW = 820, hdrH = 82;
        const hx = (this.width - hdrW) / 2, hy = 132;
        ctx.fillStyle = 'rgba(20, 26, 40, 0.90)';
        ctx.strokeStyle = digit <= 2 ? '#E1335D' : '#F8F30C';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.roundRect(hx, hy, hdrW, hdrH, 41); ctx.fill(); ctx.stroke();

        ctx.font = '800 36px "BeVietnamPro", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = digit <= 2 ? '#ff6485' : '#F8F30C';
        ctx.fillText(q.title || 'SUY LUẬN TRONG 5 GIÂY!', this.width / 2, hy + hdrH / 2 + 2);

        const cx = this.width / 2, cy = 340, R = 94;
        ctx.fillStyle = 'rgba(18, 22, 34, 0.90)';
        ctx.beginPath(); ctx.arc(cx, cy, R + 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 16;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = digit <= 2 ? '#E1335D' : '#F8F30C'; ctx.lineWidth = 16; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ringProg); ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy + 4); ctx.scale(digitScale, digitScale);
        ctx.font = '800 114px "BeVietnamPro", sans-serif';
        ctx.lineWidth = 12; ctx.strokeStyle = '#000000'; ctx.strokeText(String(digit), 0, 0);
        ctx.fillStyle = digit <= 2 ? '#ff6485' : '#ffffff'; ctx.fillText(String(digit), 0, 0);
        ctx.restore();

        if (q.question) {
          ctx.font = '800 42px "BeVietnamPro", sans-serif';
          ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000000';
          ctx.strokeText(q.question, this.width / 2, 1410, 980);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(q.question, this.width / 2, 1410, 980);
        }

        if (q.choices && q.choices.length) {
          const n = q.choices.length, gap = 20;
          const pillW = Math.min(315, Math.floor((980 - gap * (n - 1)) / n));
          const pillH = 92;
          const startX = (this.width - (pillW * n + gap * (n - 1))) / 2;
          const py = 1500;
          for (let i = 0; i < n; i++) {
            const ch = q.choices[i], px = startX + i * (pillW + gap);
            ctx.fillStyle = ch.bg || 'rgba(20, 26, 40, 0.92)';
            ctx.strokeStyle = ch.border || '#F8F30C';
            ctx.lineWidth = 6;
            ctx.beginPath(); ctx.roundRect(px, py, pillW, pillH, 18); ctx.fill(); ctx.stroke();
            ctx.font = '800 32px "BeVietnamPro", sans-serif';
            ctx.fillStyle = ch.color || '#ffffff';
            ctx.fillText(ch.label, px + pillW / 2, py + pillH / 2 + 2, pillW - 20);
          }
        }
        ctx.restore();
      }
    }

    // ---- 3. TOP CTA COMMENT CARD (ref 20) ----
    if (ctaCard && time >= ctaCard.t0 && time <= ctaCard.t1) {
      ctx.save();
      const cw = 900, ch = 220, cx = (this.width - cw) / 2, cy = 125;
      ctx.fillStyle = 'rgba(20, 24, 34, 0.88)';
      ctx.strokeStyle = '#F8F30C';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 22); ctx.fill(); ctx.stroke();

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 32px "BeVietnamPro", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ctaCard.top || 'COMMENT BÊN DƯỚI', this.width / 2, cy + 48);

      ctx.font = '800 62px "BeVietnamPro", sans-serif';
      ctx.lineWidth = 10; ctx.strokeStyle = '#0e1014';
      ctx.strokeText(ctaCard.big || '3 TỪ CỦA BẠN?', this.width / 2, cy + 116, cw - 40);
      ctx.fillStyle = '#F8F30C';
      ctx.fillText(ctaCard.big || '3 TỪ CỦA BẠN?', this.width / 2, cy + 116, cw - 40);

      ctx.font = '800 28px "BeVietnamPro", sans-serif';
      ctx.fillStyle = '#EE8E41';
      ctx.fillText(ctaCard.bottom || 'CÂU NÀO ĐỈNH HƠN "VÀNG TRÊN ĐỒI"?', this.width / 2, cy + 178);
      ctx.restore();
    }

    // ---- 4. ROBLOX BOXED KARAOKE CAPTIONS AT 69% HEIGHT (§8.1 & §8.2) ----
    let activeChunk = null;
    for (let i = 0; i < karaokeChunks.length; i++) {
      const ch = karaokeChunks[i];
      if (time >= ch.t0 && time < ch.t1) {
        activeChunk = ch;
        break;
      }
    }

    if (activeChunk) {
      ctx.save();
      const fontSize = activeChunk.chantColor ? 62 : 54;
      ctx.font = `800 ${fontSize}px "BeVietnamPro", "Segoe UI", sans-serif`;
      ctx.textBaseline = 'middle';
      const spaceW = ctx.measureText(' ').width;
      const wordList = activeChunk.words;
      const widths = wordList.map(w => ctx.measureText(activeChunk.chantColor ? w.w.toUpperCase() : w.w).width);
      const totalTextW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, wordList.length - 1);

      const padX = 28, padY = 18;
      const boxW = Math.min(980, totalTextW + padX * 2);
      const boxH = fontSize + padY * 2;
      const cy = this.height * 0.69; // Exact 69% height (y = 1325 px, §8.1!)
      const bx = (this.width - boxW) / 2;
      const by = cy - boxH / 2;

      // Near-black #141619 at 92% opacity rounded box
      ctx.fillStyle = 'rgba(20, 22, 25, 0.92)';
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 14);
      ctx.fill();

      // Render each word with instant karaoke highlight (NO bounce/pop animation, §14!)
      let drawX = this.width / 2 - totalTextW / 2;
      ctx.textAlign = 'left';
      for (let i = 0; i < wordList.length; i++) {
        const wd = wordList[i];
        const txt = activeChunk.chantColor ? wd.w.toUpperCase() : wd.w;
        const isCurrent = time >= wd.t0 && time < wd.t1 + 0.04;
        if (activeChunk.chantColor) {
          ctx.fillStyle = activeChunk.chantColor;
        } else if (wd.color) {
          ctx.fillStyle = isCurrent ? wd.color : '#FCFFFF';
        } else {
          ctx.fillStyle = isCurrent ? '#F8F30C' : '#FCFFFF';
        }
        ctx.fillText(txt, drawX, cy + 2);
        drawX += widths[i] + spaceW;
      }
      ctx.restore();
    }

    if (showDebug) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 16, 22, 0.78)';
      ctx.fillRect(24, 24, 380, 62);
      ctx.fillStyle = '#F8F30C';
      ctx.font = '700 24px monospace';
      ctx.fillText(`${shotId} | f${String(frameIndex).padStart(4, '0')} | ${time.toFixed(2)}s`, 42, 62);
      ctx.restore();
    }
  }
}
