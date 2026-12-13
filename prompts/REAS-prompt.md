# Reverse Engineer Any Style (REAS) Prompt — v2 (Claude Code + Antigravity)

Tổng hợp từ hai video hướng dẫn của **Goretska AI**:
- **v2 (Mới nhất — 10/12/2026):** [How I Make ANY Style of Viral 3D Shorts with Claude for FREE (Like Zelva Studios, Rick Clips)](https://www.youtube.com/watch?v=8-iWyt-L20U) — Google Doc gốc (`1zScD5VOep6LI1sZtrM6ZFMhAClLcCLgwtnyzf2IAm5M`)
- **v1:** [How I Make ANY Style of Viral 3D Shorts with Antigravity for Free](https://www.youtube.com/watch?v=JmR5zS42Bt8)

---

## 1. Bản gốc REAS v2 Prompt (từ Google Doc chính thức của video v2)

### 1.1 Mẫu REAS v2 chuẩn (Frame-by-Frame + Critique Agent)
```text
I want you to fully study these references frame by frame without missing any. Study the scripting style and hooks to be able to replicate it 1 of 1. Then study [state unique things about the videos/ref (e.g. animation style, environment, textures, camera shots)]. I want you to study it and replicate it one of one. And how [more unique things about the ref]. I want to be able to give you any new topic, and using an exact replica of the reference style, you make a new video.

You must ensure the new video you produce is one of one of the replica videos style.
Using three.js and just code to replicate the style 100%
Use critique agent to ensure it is one of one with the reference

Ref link here
```

### 1.2 Ví dụ thực tế từ Google Doc v2
- **Rick's Clips (2D Stickman trong thế giới 3D ánh sáng & chất liệu thực):**
  ```text
  I want you to fully study these references frame by frame without missing any. Study the scripting style and hooks to be able to replicate it 1 of 1. Then study the environment and how the background is in 3d, well textured and how good the lighting is. I want you to study it and replicate it one of one. And how the characters are in 2d stickman. I want to be able to give you any new topic, and using an exact replica of the reference style, you make a new video.
  You must ensure the new video you produce is one of one of the replica videos style.
  Using three.js and just code
  Ref link here:
  https://youtube.com/shorts/fRiuArwaa5E
  https://youtube.com/shorts/NpRAk-5VKlo
  https://youtube.com/shorts/R-mWVMM-LAs
  ```
- **Roblox "In This Town":**
  `study the script, and the visuals, coloring, textures, animation... replicate the style 1 of 1. Use critique agent to ensure it is one of one with the reference.`
- **Crayon Capital (2D Dressed Stickman):**
  `how everything is in 2d, characters are dressed, have hair and are in 2d stickman, how their hands move at times. look at the scripting, and ensure it's a one of one copy.`
- **Hoodie Guy (Stylized cartoon faces on real footage, voiceover only):**
  `with the stylised faces placed ontop of real animals, people... stock footages etc. exclude the real human in hoodie that is talking, ours would just be a voice over, with the stylised faces on people, animals etc.`

---

## 2. Workflow Tiết Kiệm Token: Antigravity (Free) → Skill Pack → Claude Code / Antigravity

Bước tốn token nhất là đọc từng frame video mẫu để trích xuất `refs/` và viết file `SKILL.md`. Tác giả tách thành **2 pha**:

### Pha A — Dùng Antigravity (bản Free) đóng gói Skill & References
```text
Create an MD skill file and a references folder containing extracted reference frames, instructing Claude/Antigravity to replicate this style one-of-one.
Study the frames one by one (use `watch` / `rea-video` / `tools/yt.py watch`) and do not miss any detail needed to replicate this video style, lighting, pacing, and animation with code: [ref links]
(For long-form references, study the first 10 minutes thoroughly.)
Ensure Claude/Antigravity can reproduce the animation style 100% with no mistakes or weird artifacts, so that I can simply drop the MD file + references folder, give a topic and duration, and produce a video.
```

### Pha B — Kéo-thả Skill + References để tạo Demo 10–20s (Multi-Agent tăng tốc)
```text
Go through the full references folder and the MD skill file thoroughly, 100%, don't miss anything.
Use multiple agents in parallel to speed up the initial demo setup while keeping 100% quality.
Make a short 15–20 second demo on [NEW TOPIC] and run the Critique Agent (`critique-video` / `video-critic`) side by side against `refs/` before delivering.
```

> **Lưu ý tiết kiệm token:** Chỉ bật **multi-agent song song** ở giai đoạn khởi tạo skill/demo đầu tiên (hoặc build nhiều shot độc lập). Khi đã khóa phong cách và chạy sản xuất bình thường, quay về **1 agent** để tránh đốt hạn mức token.

---

## 3. Vòng lặp Demo 15s + Critique Agent (Bắt buộc với mọi style)

1. **Thu thập 1–4 video mẫu** (Most Popular của kênh; video dài lấy 1, Shorts lấy 3–4) đặt vào `references/` hoặc chạy `tools/yt.py watch`.
2. **Đóng gói Blueprint (`styles/<slug>/SKILL.md` + `refs/`)** với bảng đo thông số thực tế (aspect ratio, fps, palette, font, nhịp cắt, cấu trúc kịch bản).
3. **Xuất Demo ngắn 10–20 giây** trước khi render full video (trừ khi dùng `shared-engine/` đã ổn định và user duyệt full script).
4. **Chạy Critique Agent** (`.agents/skills/critique-video/SKILL.md` trên Antigravity hoặc `.claude/agents/video-critic.md` trên Claude Code):
   - So ảnh render trực tiếp cạnh `refs/` về ánh sáng, độ tương phản, bố cục, typography, tốc độ cắt cảnh.
   - Soi lỗi **xuyên vật thể / clipping** (tay xuyên tay, chân lơ lửng, đạo cụ xuyên người) — ghi rõ **timestamp** để sửa chính xác.
   - Kiểm tra **ảnh thật** (với documentary Magnates Media / Evidence Board) và **chất lượng model 3D** (nếu model procedural trông giả → tải model rigged chuẩn từ **Mixamo**, **itch.io** hoặc **Sketchfab CC0/CC-BY**).
   - Riêng **Zelva Studio / Ink Story Shorts**: bắt buộc kiểm tra đối chiếu với `06_APPROVED_example_M01/` và `07_FAILURES_do_not_copy/`, chạy `tools/leakcheck.py` trên bản draft 480p trước khi tốn credit render 1080p.

---

## 4. Danh mục 12 phong cách đã tích hợp trong workspace (`styles/`)

| # | Phong cách | Thư mục `styles/` | Công cụ & Asset chính | Điểm nâng cấp v2 |
|---|---|---|---|---|
| 1 | **Rick's Clips** (Stickman 2D trong 3D thực) | `stickman-3d-style/` | Three.js + `shared-engine/` | Ánh sáng & chất liệu môi trường 3D sắc nét, Critique Pass |
| 2 | **Netflix / Magnates Media / Vox** | `documentary-evidence-board/` | Code / HTML / Canvas / Three.js | Tích hợp ảnh nhân vật thật (Magnates Media) + demo 15s + Critique |
| 3 | **Hoodie Guy** *(Mới v2)* | `hoodie-guy-reels/` | HTML5 Canvas / Three.js + Stock Photos | Khuôn mặt hoạt hình cách điệu ghép ảnh/footage thật, bỏ người dẫn |
| 4 | **"In This Town" Roblox Story** | `roblox-style-story-reels/` | Three.js | Khóa chống xuyên vật thể (anti-clipping) có timestamp trên demo |
| 5 | **Crayon Capital 2D Explainer** *(Mới v2)* | `crayon-capital-2d/` | Canvas2D / SVG / Three.js 2D | Stickman 2D có quần áo, tóc, cử chỉ tay giải thích tài chính/tech |
| 6 | **Rover Explains** *(Outlier mới v2)* | `rover-explains/` | Three.js / Canvas 2.5D | Kênh outlier 3M views/video đầu — phong cách comic/lore explainer |
| 7 | **Zack D. Films Photoreal 3D** | `photoreal-3d-explainer-shorts/` | Three.js + **Mixamo** + Sketchfab/PolyHaven | Ưu tiên nhân vật & animation rig sẵn từ Mixamo, không Blender thủ công |
| 8 | **Fern 3D Documentary** | `mannequin-doc-3d/` | Three.js + PBR + **itch.io** / Sketchfab | Thay mannequin procedural lỗi bằng model chuẩn từ itch.io / Sketchfab |
| 9 | **Born in Lore** *(Outlier mới v2)* | `born-in-lore/` | Canvas2D / Three.js 2D + Character Sheets | Kênh outlier 7.5M views — hoạt hình 2D *"What if you were born as..."* |
| 10 | **Zelva Studio Ink Story Shorts** | `ink-story-shorts/` | Three.js `previs/` + **Kie.ai (Seedance 2.5)** | Kit `APPROVED` vs `FAILURES`, đổi góc máy ~3s, multi-agent demo |
| 11 | **Pixelated 3D Explainer** | `pixel-explainer-reels/` | Three.js + nhạc nhịp nhanh | Giữ nguyên từ v1 + áp dụng Critique Agent |
| 12 | **Tech Mascot Explainer** | `mascot-explainer-reels/` | Three.js / 2.5D | Giữ nguyên từ v1 + áp dụng Critique Agent |

---

## 5. Tài nguyên phụ trợ được nhắc trong video v2
- **Voiceover miễn phí (English / đa ngôn ngữ):** Google AI Studio Speech (*New Dialogue*) — lưu ý với tiếng Việt trong workspace này vẫn mặc định giữ **`vi-VN-NamMinhNeural` (`RATE = "+6%"`)** theo `AGENTS.md`.
- **Asset 3D miễn phí (không cần dựng Blender thủ công):** Mixamo (nhân vật + mocap animation), itch.io (mannequin & 3D stylized props), Sketchfab (CC0/CC-BY), Poly Haven (HDRI + PBR), ambientCG (PBR).
