# Video Tool Premium — Antigravity + Claude Code 3D/2D Video Studio

Workspace này đã được nâng cấp trọn bộ theo cả 2 khóa hướng dẫn của **Goretska AI**:
- **v2 (10/12/2026):** *"How I Make ANY Style of Viral 3D Shorts with Claude for FREE (Like Zelva Studios, Rick Clips)"* (`https://www.youtube.com/watch?v=8-iWyt-L20U`)
- **v1:** *"How I Make ANY Style of Viral 3D Shorts with Antigravity for Free"* (`https://www.youtube.com/watch?v=JmR5zS42Bt8`)

Hỗ trợ chạy đồng bộ trên cả **Antigravity** ([`AGENTS.md`](./AGENTS.md) + `.agents/skills/`) và **Claude Code** ([`CLAUDE.md`](./CLAUDE.md) + `.claude/agents/`).

---

## 1. Bộ 12 phong cách đã tích hợp sẵn (`styles/`)

| # | Phong cách | Thư mục & Prompt chính | Ảnh mẫu | Công cụ & Chi phí |
|---|---|---|---|---|
| 1 | **Rick's Clips** (Stickman 2D + nền 3D ánh sáng thực) | [`styles/stickman-3d-style/ANTIGRAVITY_PROMPT.md`](./styles/stickman-3d-style/ANTIGRAVITY_PROMPT.md) | 21 ảnh | Three.js (`shared-engine/`), Miễn phí |
| 2 | **Netflix / Magnates Media / Vox Evidence Board** | [`styles/documentary-evidence-board/GEMINI_NEON_SKILL.md`](./styles/documentary-evidence-board/GEMINI_NEON_SKILL.md) | 25 ảnh | Code / Canvas / Three.js + ảnh tư liệu thật, Miễn phí |
| 3 | **Hoodie Guy Style** *(Mới v2)* | [`styles/hoodie-guy-reels/HOODIE_GUY_SKILL.md`](./styles/hoodie-guy-reels/HOODIE_GUY_SKILL.md) | 22 ảnh | Canvas2D / Three.js + ảnh stock + mặt hoạt hình 2D, Miễn phí |
| 4 | **"In This Town" Roblox Story** | [`styles/roblox-style-story-reels/BLOCKY_STORY_REELS_PROMPT.md`](./styles/roblox-style-story-reels/BLOCKY_STORY_REELS_PROMPT.md) | 36 ảnh | Three.js (khóa chống clipping v2), Miễn phí |
| 5 | **Crayon Capital 2D Explainer** *(Mới v2)* | [`styles/crayon-capital-2d/CRAYON_CAPITAL_SKILL.md`](./styles/crayon-capital-2d/CRAYON_CAPITAL_SKILL.md) | 23 ảnh | Canvas2D / SVG / Three.js 2D stickman mặc đồ, Miễn phí |
| 6 | **Rover Explains** *(Outlier mới v2 — 3M views)* | [`styles/rover-explains/ROVER_EXPLAINS_SKILL.md`](./styles/rover-explains/ROVER_EXPLAINS_SKILL.md) | 18 ảnh | Three.js 2.5D paper diorama không viền đen, Miễn phí |
| 7 | **Zack D. Films Photoreal 3D** | [`styles/photoreal-3d-explainer-shorts/PHOTOREAL_3D_SHORTS_PROMPT.md`](./styles/photoreal-3d-explainer-shorts/PHOTOREAL_3D_SHORTS_PROMPT.md) | 45 ảnh | Three.js + **Mixamo** rigged humans + PBR/HDRI, Miễn phí |
| 8 | **Fern 3D Documentary** (Ma-nơ-canh 3D) | [`styles/mannequin-doc-3d/MANNEQUIN_DOC_PROMPT.md`](./styles/mannequin-doc-3d/MANNEQUIN_DOC_PROMPT.md) | 61 ảnh | Three.js + PBR + **itch.io / Sketchfab** mannequin, Miễn phí |
| 9 | **Born in Lore** *(Outlier mới v2 — 7.5M views)* | [`styles/born-in-lore/BORN_IN_LORE_SKILL.md`](./styles/born-in-lore/BORN_IN_LORE_SKILL.md) | 22 ảnh | Canvas2D / Three.js 2D chibi → graphic novel, Miễn phí |
| 10 | **Zelva Studio** (Ink Story Shorts) | [`styles/ink-story-shorts/ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md`](./styles/ink-story-shorts/ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md) | 322 ảnh + `antigravity_kit/` + `previs/` + `tools/` | **Kie.ai (Seedance 2.5 + GPT Flare)** (+ tùy chọn ElevenLabs) |
| 11 | **Pixelated 3D Explainer** | [`styles/pixel-explainer-reels/PIXEL_EXPLAINER_PROMPT.md`](./styles/pixel-explainer-reels/PIXEL_EXPLAINER_PROMPT.md) | 28 ảnh | Three.js cel/pixel (nhạc nhịp nhanh), Miễn phí |
| 12 | **Tech Mascot Explainer** | [`styles/mascot-explainer-reels/MASCOT_EXPLAINER_PROMPT.md`](./styles/mascot-explainer-reels/MASCOT_EXPLAINER_PROMPT.md) | 57 ảnh | Three.js / 2.5D + mascot 2D, Miễn phí |

---

## 2. Nâng cấp quy trình v2 (Critique Agent + Dual-Tool)
- **Critique Agent 1:1:**
  - Trên Antigravity: [`.agents/skills/critique-video/SKILL.md`](./.agents/skills/critique-video/SKILL.md)
  - Trên Claude Code: [`.claude/agents/video-critic.md`](./.claude/agents/video-critic.md)
  - Luôn kiểm tra bản demo 10–20 giây cạnh `refs/` về lỗi xuyên vật thể (clipping), ảnh thật, chất lượng model 3D (Mixamo / itch.io), và kiểm tra rò rỉ previs (`tools/leakcheck.py`) trước khi xuất 1080p.
- **REAS Prompt v2 & Workflow tiết kiệm token:** [`prompts/REAS-prompt.md`](./prompts/REAS-prompt.md) (dùng Antigravity phân tích frame & đóng gói `SKILL.md` + `refs/`, sau đó dùng Claude Code hoặc Antigravity để code/render).
- **Multi-Agent Bootstrap:** Chỉ chạy nhiều agent song song khi khởi tạo style/demo mới; quay về 1 agent cho các tập sản xuất thường kỳ để tiết kiệm token.

---

## 3. Kỹ năng toàn cục & Cấu hình API Keys
- **Antigravity Skills toàn cục (`C:\Users\Admin\.gemini\config\skills\`):** `threejs-*` (13 skills), `watch`, `rea-video`, `shot-director`, `still-to-film`, `webapp-testing`, `hyperframes`.
- **Workspace Skills (`.agents/skills/`):** `channel-analysis`, `breakout-detector`, `video-breakdown`, `study`, `outlier-pulse`, `hook-machine`, `script`, **`critique-video`**.
- **API Keys trong [`.env`](./.env)** (mẫu tại [`.env.example`](./.env.example)): `KIE_API_KEY`, `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, `YOUTUBE_API_KEY`.
