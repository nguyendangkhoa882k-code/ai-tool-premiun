# Vietnamese Storytelling Voice (`voice_vn.md`)

*Updated: 2026-12-11*

Base voice rules for translating foreign competitor script formulas into natural Vietnamese narration (`vi-VN-NamMinhNeural`, `rate: "+6%"`). Update anytime with dated notes.

## Tone & Rhythm
- **Văn nói trực tiếp, giàu hình ảnh:** Đọc lên phải nghe như người thật kể chuyện gay cấn, không nghe như bài báo dịch hay giáo trình.
- **Nhịp câu biến thiên:** Xen kẽ câu ngắn dồn dập (5–12 từ) ở cao trào với câu trung bình (15–25 từ) ở đoạn dẫn. Tránh câu dài lê thê >34 từ gây hụt hơi.
- **Nối beat bằng quan hệ nhân–quả / nghịch lý:** Dùng *"Nhưng..."*, *"Ngờ đâu..."*, *"Kết quả là..."*, *"Chính vì vậy..."* — hạn chế chuỗi *"Và rồi... Sau đó..."*.
- **Ngân sách độ dài chuẩn cho `vo_namminh.py` (`MAX_ATEMPO = 1.08`):**
  - Tập kể chuyện 2m30–3m00: **620–700 tiếng/từ**.
  - Short dọc 55–70 giây: **220–290 tiếng/từ**.

## Cấm tuyệt đối (Anti-AI Translationese)
- Không mở đầu chào hỏi / meta: *"Xin chào các bạn"*, *"Trong video hôm nay"*, *"Bạn có bao giờ tự hỏi"*.
- Không dùng mẫu văn dịch AI: *"Không chỉ là X, mà còn là Y"*, *"Trong thế giới ngày nay"*, *"Thay đổi cuộc chơi"*, *"Hãy cùng khám phá"*, *"Một minh chứng cho thấy"*, *"Nâng tầm trải nghiệm"*.
- Không rao giảng đạo lý sáo rỗng ở cuối mỗi đoạn — để **hệ quả câu chuyện** tự nói lên thông điệp.

## Change Log
- `2026-12-11`: Initial baseline created for `video-tool-premium`.
