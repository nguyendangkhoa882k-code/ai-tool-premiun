import { clamp, easeOutBack, easeInOutSine } from './prng.js';

// Post-postprocessing crisp Canvas2D overlay:
// 1) Interactive 5-second Deduction Countdown HUD (only during quiz beats)
// 2) Dramatic Stamp Flashes (e.g. "SAI HOÀN TOÀN!")
// 3) Final 4-Box Truth/Lie Summary Card
// 4) Bold word-synced Vietnamese Captions (70% height)
// 5) Signature end-frame ink-circle iris stamp

export class CaptionOverlay {
  constructor(canvas, width = 1080, height = 1920) {
    this.canvas = canvas;
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = canvas.getContext('2d');
  }

  render({
    time,
    fps = 30,
    captions = [],
    quizzes = [],
    stamps = [],
    truthTally = null,
    iris = null,
    showDebug = false,
    shotId = '',
    frameIndex = 0,
  }) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // ---- 1. INTERACTIVE 5-SECOND DEDUCTION COUNTDOWN HUD ----
    for (const q of quizzes) {
      if (time >= q.t0 && time < q.t1) {
        const elapsed = time - q.t0;
        const dur = q.t1 - q.t0;
        const rem = Math.max(0, dur - elapsed);
        const digit = Math.min(5, Math.max(1, Math.ceil(rem)));
        const fracInSec = 1 - (rem - Math.floor(rem));
        const popU = clamp(fracInSec / (5 / fps), 0, 1);
        const digitScale = 0.72 + 0.28 * easeOutBack(popU, 2.0);
        const ringProg = clamp(rem / dur, 0, 1);

        ctx.save();
        // Top header pill
        const hdrW = 760, hdrH = 82;
        const hx = (this.width - hdrW) / 2, hy = 135;
        ctx.fillStyle = 'rgba(14, 18, 28, 0.86)';
        ctx.strokeStyle = digit <= 2 ? '#ff463c' : '#ffd84a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(hx, hy, hdrW, hdrH, 41);
        ctx.fill();
        ctx.stroke();

        ctx.font = '800 38px "BeVietnamPro", "Poppins", sans-serif';
        ctx.fillStyle = digit <= 2 ? '#ff6a60' : '#ffd84a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(q.title || 'DỪNG LẠI & SUY LUẬN NGAY!', this.width / 2, hy + hdrH / 2 + 2);

        // Circular animated timer badge centered right below header (y = 335)
        const cx = this.width / 2, cy = 345, R = 96;
        ctx.fillStyle = 'rgba(12, 16, 24, 0.88)';
        ctx.beginPath();
        ctx.arc(cx, cy, R + 12, 0, Math.PI * 2);
        ctx.fill();

        // Background track ring
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();

        // Active depleting progress arc
        ctx.strokeStyle = digit <= 2 ? '#ff3c30' : '#ffd84a';
        ctx.lineWidth = 16;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ringProg);
        ctx.stroke();

        // Popping countdown number
        ctx.save();
        ctx.translate(cx, cy + 4);
        ctx.scale(digitScale, digitScale);
        ctx.font = '800 116px "BeVietnamPro", "Poppins", sans-serif';
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(String(digit), 0, 0);
        ctx.fillStyle = digit <= 2 ? '#ff584e' : '#ffffff';
        ctx.fillText(String(digit), 0, 0);
        ctx.restore();

        // Prompt question + choice pills in lower third (y ~ 76%-88%)
        if (q.question) {
          const qy = 1420;
          ctx.font = '800 44px "BeVietnamPro", "Poppins", sans-serif';
          ctx.lineWidth = 12;
          ctx.lineJoin = 'round';
          ctx.strokeStyle = '#000000';
          ctx.strokeText(q.question, this.width / 2, qy, 960);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(q.question, this.width / 2, qy, 960);
        }

        if (q.choices && q.choices.length) {
          const n = q.choices.length;
          const gap = 22;
          const pillW = Math.min(310, Math.floor((960 - gap * (n - 1)) / n));
          const pillH = 92;
          const totalW = pillW * n + gap * (n - 1);
          const startX = (this.width - totalW) / 2;
          const py = 1510;
          for (let i = 0; i < n; i++) {
            const ch = q.choices[i];
            const px = startX + i * (pillW + gap);
            ctx.fillStyle = ch.bg || 'rgba(20, 26, 38, 0.90)';
            ctx.strokeStyle = ch.border || '#ffd84a';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.roundRect(px, py, pillW, pillH, 20);
            ctx.fill();
            ctx.stroke();

            ctx.font = '800 34px "BeVietnamPro", "Poppins", sans-serif';
            ctx.fillStyle = ch.color || '#ffffff';
            ctx.fillText(ch.label, px + pillW / 2, py + pillH / 2 + 2, pillW - 24);
          }
        }
        ctx.restore();
        break;
      }
    }

    // ---- 2. DRAMATIC IMPACT STAMP FLASHES (e.g., "SAI HOÀN TOÀN!") ----
    for (const st of stamps) {
      if (time >= st.t0 && time < st.t1) {
        const dt = time - st.t0;
        const u = clamp(dt / (5 / fps), 0, 1);
        const s = 1.65 - 0.65 * easeOutBack(u, 1.8);
        ctx.save();
        ctx.translate(this.width * (st.cx ?? 0.5), this.height * (st.cy ?? 0.36));
        ctx.rotate((st.rotDeg ?? -8) * Math.PI / 180);
        ctx.scale(s, s);
        const bw = 680, bh = 148;
        ctx.fillStyle = 'rgba(185, 22, 20, 0.92)';
        ctx.strokeStyle = '#ffd84a';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 22);
        ctx.fill();
        ctx.stroke();
        ctx.font = '800 68px "BeVietnamPro", "Poppins", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#140808';
        ctx.strokeText(st.text, 0, 4, bw - 48);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(st.text, 0, 4, bw - 48);
        ctx.restore();
      }
    }

    // ---- 3. FINAL 4-BOX LOGIC PROOF SUMMARY CARD ----
    if (truthTally && time >= truthTally.t0 && time < truthTally.t1) {
      const dt = time - truthTally.t0;
      const alpha = clamp(dt / 0.25, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      const cw = 940, ch = 490;
      const cx = (this.width - cw) / 2, cy = 190;
      ctx.fillStyle = 'rgba(12, 16, 24, 0.90)';
      ctx.strokeStyle = '#ffd84a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 26);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 42px "BeVietnamPro", "Poppins", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd84a';
      ctx.fillText(truthTally.title || 'GIẢI MÃ (100% LOGIC)', this.width / 2, cy + 56);

      const rows = truthTally.rows || [
        { dot: '#8d96a3', name: 'HỘP XÁM', quote: '"Mọi hộp đều dối"', res: 'DỐI', ok: false },
        { dot: '#d9352b', name: 'HỘP ĐỎ', quote: '"Chìa khóa ở đây"', res: 'DỐI (Rỗng)', ok: false },
        { dot: '#f0bc2e', name: 'HỘP VÀNG', quote: '"Xanh chứa bom"', res: 'DỐI (Bẫy sợ)', ok: false },
        { dot: '#2864c8', name: 'HỘP XANH', quote: '"Không có chìa"', res: 'THẬT (10 TỶ!)', ok: true },
      ];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const ry = cy + 132 + i * 86;
        const rowDelay = i * 0.20;
        if (dt < rowDelay) continue;
        const ru = clamp((dt - rowDelay) / 0.18, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * ru;

        ctx.fillStyle = r.ok ? 'rgba(40, 168, 92, 0.25)' : 'rgba(255, 255, 255, 0.05)';
        ctx.strokeStyle = r.ok ? '#4be382' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(cx + 32, ry - 32, cw - 64, 68, 14);
        ctx.fill();
        ctx.stroke();

        // Color dot
        ctx.fillStyle = r.dot;
        ctx.beginPath();
        ctx.arc(cx + 68, ry + 2, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.font = '800 30px "BeVietnamPro", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(r.name, cx + 102, ry + 3);

        ctx.font = '700 28px "BeVietnamPro", sans-serif';
        ctx.fillStyle = '#c5d0e0';
        ctx.fillText(r.quote, cx + 286, ry + 3);

        ctx.textAlign = 'right';
        ctx.font = '800 32px "BeVietnamPro", sans-serif';
        ctx.fillStyle = r.ok ? '#5cff96' : '#ff665c';
        ctx.fillText((r.ok ? '✓ ' : '✗ ') + r.res, cx + cw - 52, ry + 3);
        ctx.restore();
      }
      ctx.restore();
    }

    // ---- 4. END-FRAME INK-CIRCLE IRIS STAMP (Section 12) ----
    if (iris && time >= iris.start) {
      const u = clamp((time - iris.start) / Math.max(iris.end - iris.start, 0.001), 0, 1);
      const easeU = easeInOutSine(u);
      const maxR = Math.hypot(this.width, this.height) * 0.72;
      const r = maxR * (1 - easeU);
      const cx = (iris.cx ?? 0.5) * this.width;
      const cy = (iris.cy ?? 0.45) * this.height;

      ctx.save();
      ctx.fillStyle = '#0e0b0a';
      ctx.beginPath();
      ctx.rect(0, 0, this.width, this.height);
      if (r > 2) {
        ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
      }
      ctx.fill('evenodd');

      if (r > 3 && r < maxR * 0.95) {
        ctx.strokeStyle = '#231a17';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ---- 5. ONE-WORD / SHORT-PHRASE CAPTIONS (Section 8) ----
    let active = null;
    for (let i = 0; i < captions.length; i++) {
      const c = captions[i];
      if (time >= c.t0 && time < c.t1) {
        active = c;
        break;
      }
    }

    if (active && (!iris || time < iris.start + 0.12)) {
      const dt = time - active.t0;
      const popDur = 4 / fps;
      const popU = clamp(dt / popDur, 0, 1);
      const scalePop = 0.6 + 0.4 * easeOutBack(popU, 2.2);
      const emphScale = active.emphasis ? 1.14 : 1.0;
      const totalScale = scalePop * emphScale;

      const cx = this.width * 0.5;
      const cy = this.height * 0.70;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(totalScale, totalScale);
      ctx.font = '800 74px "BeVietnamPro", "Poppins", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;

      ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 6;
      ctx.shadowBlur = 10;

      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 18;
      ctx.strokeText(active.w, 0, 0, 960);

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = active.emphasis ? '#ffd84a' : '#ffffff';
      ctx.fillText(active.w, 0, 0, 960);
      ctx.restore();
    }

    if (showDebug) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 16, 22, 0.76)';
      ctx.fillRect(24, 24, 380, 62);
      ctx.fillStyle = '#ffd84a';
      ctx.font = '700 24px monospace';
      ctx.fillText(`${shotId} | f${String(frameIndex).padStart(4, '0')} | ${time.toFixed(2)}s`, 42, 62);
      ctx.restore();
    }
  }
}
