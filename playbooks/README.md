# Playbooks — Bộ "Giáo Trình" Train AI Viết Kịch Bản

Thư mục này chứa **tri thức đã chưng cất** từ việc nghiên cứu đối thủ (dữ liệu thô nằm trong `research/`). Các file ở đây được giữ ngắn gọn để AI đọc trực tiếp trước khi viết mọi kịch bản mới mà không tốn ngữ cảnh.

## Cấu trúc file

| File | Mục đích | Skill tạo / cập nhật |
|---|---|---|
| `INDEX.md` | **Bảng định tuyến Style Lock** — tách rạch ròi từng thể loại/thời lượng để AI chỉ nạp đúng 1 playbook, không bao giờ trộn lẫn | `channel-analysis`, `script` |
| `competitors.md` | Danh sách kênh đối thủ chia theo 8 phong cách trong `styles/` | `channel-analysis`, `outlier-pulse` |
| `voice_vn.md` | Giọng kể tiếng Việt tự nhiên, nhịp câu, danh sách từ cấm kiểu văn dịch AI | Người dùng & `script` |
| `hook_rubric.md` | Kho Hook phân vùng cứng theo `[STYLE LOCK]` kèm thang chấm 1–10 | `hook-machine` |
| `script_<style>.md` | Playbook **độc lập 100%** cho từng style (gồm Hook riêng, Khung hồi riêng, Ngân sách chữ riêng, Anti-patterns riêng) | `channel-analysis`, `breakout-detector`, `video-breakdown`, `study` |

## Quy trình 3 bước "Soi đối thủ → Train AI → Viết kịch bản"

1. **Soi đối thủ theo style:**
   - *"Phân tích kênh `@handle` cho style `stickman-3d`"* (`channel-analysis`)
   - *"Tìm video breakout của `@handle`"* (`breakout-detector`)
   - *"Giải phẫu kịch bản 2 link này: ..."* (`video-breakdown` / `study`)
2. **Đóng gói luật vào `playbooks/`:**
   - *"Tổng hợp luật từ kết quả phân tích trên vào `playbooks/script_<style>.md` và chạy `hook-machine` cập nhật `playbooks/hook_rubric.md`"*
3. **Viết kịch bản mới từ giáo trình đã train:**
   - *"Dùng playbook `stickman-3d` viết kịch bản mới về [ý tưởng] và xuất `episodes/<slug>/script_vo.json`"* (`script` + `python tools/script_check.py`)
