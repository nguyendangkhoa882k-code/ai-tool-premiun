# Video Tool Premium — Antigravity 3D Video Studio

Workspace này đã được cấu hình đầy đủ theo video hướng dẫn **"How I Make ANY Style of Viral 3D Shorts with Antigravity for Free"** (`https://www.youtube.com/watch?v=JmR5zS42Bt8`) và đã tích hợp sẵn trọn bộ **8 phong cách video** từ `3D-Styles-Pack`.

## 1. Bộ 8 phong cách đã tích hợp sẵn (`styles/`)

Antigravity tự động nhận diện cả 8 phong cách thông qua file cấu hình [`AGENTS.md`](./AGENTS.md). Bạn chỉ cần gõ yêu cầu (ví dụ: *"Làm video demo 12 giây phong cách Rick's Clips về..."*):

| # | Phong cách | Thư mục & Prompt chính | Ảnh mẫu | Chi phí API |
|---|---|---|---|---|
| 1 | **Rick's Clips** (Stickman 2D + nền 3D vẽ tay) | [`styles/stickman-3d-style/ANTIGRAVITY_PROMPT.md`](./styles/stickman-3d-style/ANTIGRAVITY_PROMPT.md) | 21 ảnh | Miễn phí |
| 2 | **Netflix / Vox Evidence Board** | [`styles/documentary-evidence-board/GEMINI_NEON_SKILL.md`](./styles/documentary-evidence-board/GEMINI_NEON_SKILL.md) | 25 ảnh | Miễn phí |
| 3 | **Pixelated 3D Explainer** | [`styles/pixel-explainer-reels/PIXEL_EXPLAINER_PROMPT.md`](./styles/pixel-explainer-reels/PIXEL_EXPLAINER_PROMPT.md) | 28 ảnh | Miễn phí |
| 4 | **"In This Town" Roblox Story** | [`styles/roblox-style-story-reels/BLOCKY_STORY_REELS_PROMPT.md`](./styles/roblox-style-story-reels/BLOCKY_STORY_REELS_PROMPT.md) | 36 ảnh | Miễn phí |
| 5 | **Zack D. Films Photoreal 3D** | [`styles/photoreal-3d-explainer-shorts/PHOTOREAL_3D_SHORTS_PROMPT.md`](./styles/photoreal-3d-explainer-shorts/PHOTOREAL_3D_SHORTS_PROMPT.md) | 45 ảnh | Miễn phí |
| 6 | **Fern 3D Documentary** (Ma-nơ-canh 3D) | [`styles/mannequin-doc-3d/MANNEQUIN_DOC_PROMPT.md`](./styles/mannequin-doc-3d/MANNEQUIN_DOC_PROMPT.md) | 61 ảnh | Miễn phí |
| 7 | **Tech Mascot Explainer** | [`styles/mascot-explainer-reels/MASCOT_EXPLAINER_PROMPT.md`](./styles/mascot-explainer-reels/MASCOT_EXPLAINER_PROMPT.md) | 57 ảnh | Miễn phí |
| 8 | **Zelva Studio** (Ink Story Shorts) | [`styles/ink-story-shorts/ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md`](./styles/ink-story-shorts/ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md) | 322 ảnh + `previs/` + `tools/` | **Kie.ai** (+ tùy chọn **ElevenLabs**) |

> Các script `styles/ink-story-shorts/tools/kie.mjs` và `el.mjs` đã được chỉnh sửa để tự động đọc API key từ file [`.env`](./.env) gốc của workspace, và `previs/capture.mjs` đã được cấu hình tự động dò Chrome/Edge.

## 2. 5 bộ Antigravity Skills đã cài toàn cục (`C:\Users\Admin\.gemini\config\skills\`)
1. **Three.js Skills** (`CloudAI-X/threejs-skills` — 13 skills)
2. **Watch** (`bradautomates/claude-video`, kèm `yt-dlp` + `yt-dlp-ejs` + `curl-cffi` + `Deno` + `FFmpeg`)
3. **REA Video** (`JuneYaooo/rea-video`, kèm CLI `rea-video[ocr,asr]`)
4. **Shot Director & Still-to-Film** (`AustinZ21/cinematic-skills`)
5. **Webapp Testing** (`anthropics/skills/webapp-testing`, kèm Python `Playwright` + Chromium)

## 3. Tự tạo thêm phong cách mới (REAS)
- Prompt REAS gốc từ Google Doc của video: [`prompts/REAS-prompt.md`](./prompts/REAS-prompt.md)
- Thư mục đặt video tham chiếu cho phong cách mới: [`references/`](./references/README.md)

## 4. Cấu hình API Keys (trong `.env`)
Mở file [`.env`](./.env) (mẫu tại [`.env.example`](./.env.example)):
- `KIE_API_KEY=` — Bắt buộc nếu dùng phong cách số 8 (**Zelva Studio / Ink Story Shorts**). Lấy tại https://kie.ai.
- `GEMINI_API_KEY=` — Tùy chọn (miễn phí) từ https://aistudio.google.com/apikey cho `watch` và `rea-video --vlm`.
- `ELEVENLABS_API_KEY=` — Tùy chọn (trả phí) từ https://elevenlabs.io để lồng tiếng AI.
