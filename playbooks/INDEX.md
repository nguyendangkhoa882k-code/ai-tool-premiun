# Playbook Router — Phân Loại Cứng Theo Từng Style (`INDEX.md`)

> [!CAUTION]
> **LUẬT CÁCH LY STYLE (STYLE ISOLATION RULE):**
> Mỗi phong cách video có **thể loại, thời lượng, cách mở đầu, cấu trúc kể chuyện và cách kết HOÀN TOÀN KHÁC NHAU**. Khi tạo kịch bản mới, AI **BẮT BUỘC** chọn đúng **1 `style_id`** bên dưới và **CHỈ đọc đúng 1 file `script_<style_id>.md` tương ứng + `voice_vn.md`**. **TUYỆT ĐỐI KHÔNG trộn lẫn** công thức giữa các style!

---

## Bảng định tuyến nhanh (1 Style = 1 Playbook độc lập)

| `style_id` | Tên phong cách & Style Blueprint (`styles/`) | Nguồn đối thủ đã train | Thể loại nội dung | Thời lượng & Ngân sách tiếng VN (`vo_namminh.py` `+6%`) | File Playbook Độc Lập |
|---|---|---|---|---|---|
| **`roblox-story`** | **"In This Town" Roblox / Blocky Story** (`styles/roblox-style-story-reels/`) | `@rotoichoi` (99 Shorts, median 6,73M) | **Truyện hư cấu siêu thực** (*"Ở thị trấn này..."*), ngôi thứ nhất *"Tôi là..."*, hài mở màn + cảm xúc gia đình / lật kèo hả hê | **2m20–2m55** (`140–175s`) · **620–700 tiếng VN** · `pause_sec: 0.0` | [script_roblox_story.md](./script_roblox_story.md) |
| **`stickman-3d`** | **Rick's Clips / Stickman 3D Explainer** (`styles/stickman-3d-style/`) | `@RicksClips3000` Era 3 (35 Shorts, median 7,80M, peak 36,26M) | **Sự thật / Nghịch lý đời thực** (lịch sử, kỹ thuật, vật lý, tâm lý, kẽ hở luật) kể theo dạng tiểu phẩm 1 phút có giải mã cutaway | **58–66 giây** (`~60s`) · **230–275 tiếng VN** · `pause_sec: 0.0` | [script_stickman_3d.md](./script_stickman_3d.md) |
| **`stickman-riddle`** *(tùy biến nội bộ)* | **Stickman 3D Đố Vui / Suy Luận Tương Tác** (`shared-engine/`, như `episodes/chi-con-3-tu`) | Format gốc nội bộ workspace | **Truyện đố suy luận 3 hồi có dừng 5 giây hỏi khán giả** (`quizzes` overlay) | **2m30–3m00** (`150–180s`) · **620–700 tiếng VN** · `pause_sec: 5.0` | *(Chưa tách file riêng — chỉ dùng khi user yêu cầu rõ "dạng đố vui dừng 5 giây")* |
| *(Chưa train kịch bản VN chi tiết)* | `hoodie-guy`, `crayon-capital`, `rover-explains`, `born-in-lore`, `photoreal-3d`, `mannequin-doc`, `ink-story`, `evidence-board`, `pixel-3d`, `mascot-3d` | Đã có Style Blueprint & công thức gốc trong `styles/<slug>/*.md` (chưa tách `playbooks/script_<id>.md` tiếng VN riêng) | — | — | Dùng [_template_script_style.md](./_template_script_style.md) sau khi chạy `channel-analysis` hoặc dùng trực tiếp mục Script trong `styles/<slug>/*.md` |

---

## Đối chiếu ranh giới cứng: `roblox-story` vs. `stickman-3d`

| Tiêu chí | `roblox-story` (`@rotoichoi`) | `stickman-3d` (`@RicksClips3000` Era 3) |
|---|---|---|
| **Hư cấu hay Đời thực?** | **100% Hư cấu** (luật thị trấn kỳ lạ) | **100% Đời thực** (phát minh, vật lý, lịch sử, tâm lý, luật thật) |
| **Thời lượng / Số chữ VN** | **140–175s** · **620–700 tiếng** | **58–66s** · **230–275 tiếng** |
| **Ngôi kể** | Ngôi 1 (*"Ở thị trấn này... Còn tôi á?..."*) | Ngôi 3 (*"Anh ta cưa khe hở..."*) hoặc Ngôi 2 (*"Tưởng tượng sếp bạn..."*) |
| **Mở bài (0–5s)** | Câu nghi thức *"Ở thị trấn này..."* + luật siêu thực | Hành động dị khó tin (*"Hắn bỏ viên bi đồng vào miệng rồng..."*) hoặc nghịch lý luật (*"Cờ bạc bị cấm ở Nhật, nhưng..."*) |
| **Đoạn giữa** | 3 trò đùa đời thường (0:12–0:45) → Khuyết điểm nhân vật → Biến cố | Tiểu phẩm 35s: Nhân vật bị sếp/vua/đối thủ chế giễu → Thảm họa ập tới |
| **Cú lật (~70%)** | Dùng **khuyết điểm ở hồi 1** để cứu người / lật kèo | Chuyển đoạn **"Thật ra thì..."** + **3D cutaway giải mã cơ chế thật** bằng 1 phép so sánh đời thường |
| **Câu kết** | Câu hồi ứng ấm áp / châm biếm về hồi 1 (0 CTA) | Câu chốt nhân quả sắc lẹm hoặc khiêu khích tranh luận (0 CTA) |

---

## Quy trình bắt buộc khi viết kịch bản
1. Xác định rõ **1 `style_id`** (nếu user chưa chỉ định giữa `roblox-story` và `stickman-3d` → hỏi user chọn 1 trước khi viết).
2. Chỉ mở đúng **2 file**: `playbooks/voice_vn.md` + `playbooks/script_<style_id>.md`.
3. Khi kiểm tra bằng `tools/script_check.py`:
   - `roblox-story` (2m30–3m00): `python tools/script_check.py <file>`
   - `stickman-3d` (~60s): `python tools/script_check.py <file> --short`
