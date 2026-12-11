# Reverse Engineer Any Style (REAS) Prompt

Nguồn: Google Doc chính thức từ video [How I Make ANY Style of Viral 3D Shorts with Antigravity for Free](https://www.youtube.com/watch?v=JmR5zS42Bt8) (`Goretska AI`).

---

## 1. Bản gốc REAS Prompt (từ Google Doc của video)

```text
I want to be able to recreate this style in just 3d code, take note of the reference can create a very detailed prompt, together with the reference. Take a look at all frames of the reference video, how they script their videos, the scenes and direction of scenes. I want the prompt to be detailed and to ensure it is a one of one replica of the reference style.
In an MD file.


Paste ref here
I want to be able to replicate this video in three.js code, how the characters are in stickman 2d style, while the back ground and every object is in paintered textured 3d. How the script is structured from an idea, how the camera moves, and how the videos are directed, how actions of the stickman takes place. It must ensure it is a 1 of 1 style


you study the videos, come up with a proper prompt to ENSURE gemini gets it right, must be well dtailed, even the lightning aswell
https://youtube.com/shorts/NpRAk-5VKlo?si=9ooE0MBvwb6bEQfL
https://youtube.com/shorts/7dGWuCeZ8Ic?si=DluEO1cnpgUrlFKi
```

---

## 2. Mẫu REAS Prompt chuẩn hóa để tái sử dụng cho MỌI phong cách

Thay thế `[TÊN PHONG CÁCH]` và dán đường dẫn file/URL video mẫu vào `references/`:

```text
Study all reference videos in `references/<style-folder>/` (use the `watch` and `rea-video` skills to analyze every shot, frame cadence, lighting, textures, camera language, pacing, script structure, and sound design).

Create a comprehensive, 1:1 style blueprint in `styles/<style-name>.md` together with extracted reference contact sheets so that an agent using `threejs-skills`, `shot-director`, and `webapp-testing` can recreate this exact style in code.

Cover:
1. Visual look: geometry, materials/PBR/HDRI, textures, color palette, lighting setup, post-processing
2. Characters & animation: rigging, proportions, movement timing, expressions/gestures
3. Script & pacing structure: hook, beats, shot duration, narration/audio cues
4. Camera direction: shot sizes, angles, camera moves, start/end frames, transitions
5. Verification checklist: how to verify every rendered frame against the contact sheet using `webapp-testing`
```

---

## 3. Quy trình 4 bước từ video

1. **Thu thập 2–5 video mẫu** của phong cách bạn muốn làm (đặt vào thư mục `references/` hoặc đưa URL để `yt-dlp` / `watch` tải về).
2. **Tạo Style Blueprint (`.md`)** bằng REAS prompt ở trên + 2 skill `watch` và `rea-video`.
3. **Tạo demo ngắn 8–15 giây trước**:
   > "Read `styles/<style-name>.md` and the references in `references/<style-folder>/`. Once done, generate a 10-second demo video in this exact style and verify the rendered frames against the contact sheet."
4. **Dùng Critique pass để sửa lỗi**: Kiểm tra vật thể xuyên nhau (clipping), ánh sáng, chuyển động nhân vật/tay, độ nhất quán nhân vật nền, rồi mới render video đầy đủ.

---

## 4. 7 phong cách hướng dẫn trong video

| # | Phong cách | Công cụ chính | Ghi chú từ video |
|---|---|---|---|
| 1 | **Rick's Clips** (3D Stickman) | Three.js + 2D Stickman | Nền & vật thể 3D vẽ chất liệu (painterly), nhân vật stickman 2D |
| 2 | **Vox / Netflix Documentaries** | Three.js / HyperFrames | Tự nghiên cứu chủ đề + dựng đồ họa tài liệu 3D/2.5D |
| 3 | **Pixelated 3D Explainers** | Three.js + nhạc nhịp nhanh | Phong cách pixel/voxel 3D cắt cảnh theo nhịp nhạc |
| 4 | **"In This Town" Roblox Story** | Three.js | Khối nhân vật Roblox + ánh sáng chân thực, kịch bản hài/meme |
| 5 | **Zack D. Films Photoreal 3D** | Three.js + HDRI + PBR + rigged GLB | Tải miễn phí HDRI, PBR textures và mô hình người rigged GLB |
| 6 | **Fern 3D Documentaries** | Three.js + Critique Agent | Làm demo 20s trước rồi chạy bước critique sửa va chạm/động tác |
| 7 | **Zelva Studio Cinematic 2D/3D** | **Kie.ai API** (Seedance 2.5 + image models) + Three.js | Cần tài khoản & API key tại `https://kie.ai` (có nạp credit) |
