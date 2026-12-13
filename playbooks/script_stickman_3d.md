# Script Playbook: Rick's Clips / Stickman 3D Explainer (`script_stickman_3d.md`)

> [!IMPORTANT]
> **STYLE LOCK — CHỈ ÁP DỤNG CHO `stickman-3d` (Explainer Nghịch Lý Đời Thực ~60 giây):**
> - **Nguồn dữ liệu:** `Ricks Clips` (`@RicksClips3000`, Era 3: 35 Shorts, median **7,80M**, đỉnh **36,26M** — báo cáo thô: `research/ricksclips3000_2026-12-12.md`).
> - **Visual Blueprint:** `styles/stickman-3d-style/ANTIGRAVITY_PROMPT.md` + `shared-engine/README.md`.
> - **CẤM TRỘN VỚI `roblox-story`:** TUYỆT ĐỐI KHÔNG mở đầu bằng *"Ở thị trấn này..."*, KHÔNG viết truyện hư cấu siêu nhiên/bi kịch gia đình dài 2m40 (chính `@RicksClips3000` thử viết hư cấu *Every Memory Has a Price* dài 78s và tụt thảm xuống **0,08× / 653K view**!).
> - **CẤM TRỘN VỚI DẠNG ĐỐ VUI (`stickman-riddle`):** Không chèn đoạn *"Dừng lại 5 giây suy luận"* (`pause_sec: 0.0`).

- **Last updated:** 2026-12-12
- **Target format & syllable budget (`video-tool-premium`):**
  - **Vertical Short `58–66 giây`** (tuyệt đối tránh quá ngắn 30–35s hoặc quá dài >75s).
  - **230–275 tiếng Việt** cho giọng `vi-VN-NamMinhNeural` (`rate: "+6%"`, `pause_sec: 0.0`, `max_duration: 68.0`).
  - Kiểm tra bằng: `python tools/script_check.py <file> --short`.
  - **Tiêu đề chuẩn:** 5–9 từ gợi nghịch lý hoặc vật thể bí ẩn (*Chiếc bình cổ cứu cả đế chế*, *Tại sao đường ray hoàn hảo lại gãy*, *Công việc không ai muốn làm ở Nhật*).

---

## 1. Khung Kịch Bản 5 Nhịp Chuẩn (`58–66 giây` · `230–275 tiếng VN`)

| Nhịp | Mốc giây (%) | Nhiệm vụ kịch bản | Chỉ dẫn hình ảnh Stickman 3D (`[visual: ...]`) |
|---|---|---|---|
| **1. Hành động dị / Nghịch lý sốc** | `0:00–0:05` (`0–8%`) | **1 câu ngắn (10–18 tiếng)** ném thẳng người xem vào 1 hành động điên rồ có thật (*"Ông ta cưa khe hở trên đường ray cứ mỗi 12 mét"*) hoặc 1 nghịch lý luật/xã hội (*"Ở Nhật gần như không thể sa thải nhân viên..."*). | Cận cảnh hành động gây sốc ngay khung hình đầu tiên (`0:00–0:02`), nhân vật stickman mặt tỉnh bơ giữa bối cảnh 3D rõ nét. |
| **2. Bối cảnh & Phe chế giễu** | `0:05–0:28` (`8–43%`) | Chuyển bằng *"Chuyện là..." / "Thế này nhé..."*. Dựng **tiểu phẩm ngắn** giữa **kẻ làm điều kỳ quặc** vs **ông chủ / hoàng đế / đối thủ kiêu ngạo** làm theo cách "hoàn hảo". Chèn **1 câu thoại chế giễu gắt** (*"Hừ, gã bán đồ chơi!"*, *"Sắp bị cướp mà cậu còn nấu súp à?"*). | Đối thủ mặt đỏ/tím bốc khói, đám đông cười ầm, biển hiệu 3D ngắn (`ĐƯỜNG RAY LỌC CỌC`, `VỀ ĐÍCH TRƯỚC ĂN TRỌN`). |
| **3. Thử nghiệm sai lầm / Đỉnh điểm nguy cơ** | `0:28–0:42` (`43–66%`) | Cho thấy cách "dị" ban đầu có vẻ **thua thật** (báo chí chê cười, bi đồng rơi mà chẳng có gì xảy ra, đối thủ về đích trước), rồi **bước ngoặt thời tiết / thời gian / thảm họa** ập tới (mùa hè nóng kỷ lục, sóng thần, 8 viên bi rơi cùng lúc). | Chuyển ánh sáng sang `chamber-alert` / bão tố, camera `pushIn` + `shake`, đồng hồ/biểu hiện vật lý bất thường (ray rên rỉ, sóng cao hơn cột buồm). |
| **4. Giải mã Cutaway ở mốc ~70%** | `0:42–0:56` (`66–88%`) | **Giấu nguyên lý tới tận đây mới mở!** Chuyển bằng **"Thật ra thì..." / "Bí mật nằm ở chỗ..."** → giải thích **1 cơ chế vật lý / tâm lý / pháp lý thật duy nhất** bằng **1 phép so sánh đời thường dễ hiểu** (*"Thử thổi vào bát súp xem..."*, *"Ô tô ôm cua gắt ở tốc độ 100 km/h sẽ lật..."*). | **BẮT BUỘC có cảnh Cutaway / X-ray 3D:** mở ruột chiếc bình thấy con lắc chạm chốt hàm rồng; mặt cắt địa chấn; khe ray nở kín khít; sơ đồ lực ly tâm. |
| **5. Quả báo nhân quả / Câu chốt khiêu khích** | `0:56–1:05` (`88–100%`) | 1–2 câu kết **ngắn, gọn, cắt đột ngột** khi đối thủ ăn đòn đúng khoảnh khắc cao trào HOẶC 1 câu tuyên bố sắc lẹm kích thích tranh luận. **KHÔNG xin like/sub/comment.** | Khung hình đối thủ gánh hậu quả (ray cong như rắn ngay lúc tàu lao tới; tàu cướp bị sóng nuốt) hoặc cú dừng lạnh lùng. |

---

## 2. Bộ Hook Độc Quyền Của `stickman-3d` (Từ 8 Mega-Winners 14,3M–36,26M)

| # | Kiểu Hook `stickman-3d` | Ví dụ thật (`@RicksClips3000`, Era-3 ×) | Mẫu tiếng Việt áp dụng ngay |
|---|---|---|---|
| **S1** | **Hành động điên rồ + Mệnh lệnh sinh tử** | *The Ancient Jar* (`VS1Z_Q-Klt8`, **4.65×**, 36.26M): *"He put a bronze ball in a dragon's mouth and told the emperor: if this ever falls out, run."* | `[Nhân vật] đặt [vật lạ] trước mặt [quyền lực] rồi phán một câu: hễ thứ này nhúc nhích, hãy chạy ngay.` |
| **S2** | **Tự phá hoại công trình của mình** | *Perfect Railroads* (`7xS87iActkU`, **4.34×**, 33.88M): *"He sawed gaps into a railroad every 39 feet."* / *Roller Coasters* (`1.95×`, 15.24M): *"He bent the roller coaster's loop out of shape."* | `Kỹ sư này cố tình [làm hỏng chi tiết quan trọng] ngay trước ngày khánh thành. Cả công trường chửi anh ta điên.` |
| **S3** | **Hành động vô lý giữa lúc thập tử nhất sinh** | *Storm Oil* (`Mz72MuPgnGY`, **2.29×**, 17.87M): *"He poured cooking oil into the sea, with a pirate ship so close behind them he could hear the pirates laughing."* | `[Kẻ địch/thảm họa] chỉ còn cách vài mét, vậy mà anh ta thản nhiên [làm hành động tưởng như vô nghĩa].` |
| **S4** | **Nghịch lý Luật / Xã hội + "Cách còn tệ hơn"** | *Job Nobody Wants* (`0m6G8pDtzNs`, **2.50×**, 19.52M, 11.8K cmts): *"It's impossible to get fired in Japan, but companies found something way worse."* / *Gambling Law* (`2.15×`, 16.80M) | `Ở [quốc gia/ngành], [điều X] bị cấm tuyệt đối. Nhưng họ đã nghĩ ra một cách còn [tệ hơn / lách luật ngoạn mục hơn].` |
| **S5** | **Mẹo cơ thể / Não bộ cực kỳ quái dị** | *Secret Idea Zone* (`PL-Yro2meY4`, **2.17×**, 16.95M): *"If you fall asleep holding two steel balls, you might wake up a genius."* | `Nếu bạn đi ngủ mà tay cầm [vật kỳ quặc], bạn có thể thức dậy với [kết quả phi thường].` |
| **S6** | **Tục lệ / Thí nghiệm rùng mình có thật** | *Grave Bell* (`GM9UKnZ6JFw`, **1.84×**, 14.35M): *"They buried a man alive with a bell tied to his finger."* / *Pink Prison* (`1.54×`, 11.99M) | `Họ từng [hành động lịch sử rùng mình/khó tin] chỉ để đề phòng [nỗi sợ có thật].` |

---

## 3. Anti-Patterns Cấm Tuyệt Đối (Từ 6 Era-3 Flops: 0.02×–0.15×)

- ❌ **Viết truyện hư cấu / bi kịch giả tưởng:** *Every Memory Has a Price* (`0.08×`, 653K) chứng minh khán giả của format này chỉ muốn **cơ chế có thật** (lịch sử, khoa học, luật, tâm lý). Nếu muốn viết hư cấu, chuyển sang `playbooks/script_roblox_story.md`!
- ❌ **Mở bài kiểu câu hỏi sách giáo khoa:** *"Thuốc giảm đau biết chỗ nào đau bằng cách nào?"* (`_sUAXTvJquk`, `0.04×`, 343K) — khô khan, không có xung đột con người. Phải biến thành tiểu phẩm có nhân vật làm điều ngược đời + bị chế giễu.
- ❌ **Liệt kê 4–5 sự thật rời rạc kiểu listicle:** *This Tree Hates You* (`0.14×`, 1.09M: mưa độc → táo độc → lá độc → khói độc) không có 1 cú giải mã cơ chế bất ngờ ở mốc 70%.
- ❌ **Quá ngắn dưới 45 giây:** `31–35s` (`CJwgTrfrHL0` `0.02×`, `_sUAXTvJquk` `0.04×`) không đủ thời gian xây dựng phe chế giễu và cú lật.
- ❌ **Tiết lộ lời giải trước giây thứ 38:** Luôn giữ kín nguyên lý vật lý/kẽ hở luật cho tới mốc `0:40–0:48` mới bung 3D cutaway.
- ❌ **Viết CTA sáo rỗng ở cuối:** Thay bằng 1 câu chốt nhân quả lạnh lùng hoặc câu nhận định hơi khiêu khích (kiểu *"bởi chẳng ai chịu nổi việc không làm gì mãi mãi"* → kích nổ hàng nghìn comment tranh luận).

---

## 4. Nguyên Tắc Bắt Buộc Về Sự Thật (Fact Guardrail)
- **Mọi nguyên lý khoa học, sự kiện lịch sử, điều luật đều phải có thật** (được phép **kịch hóa nhẹ nhân vật/lời thoại** cho sinh động kiểu tiểu phẩm ngụ ngôn, nhưng không bịa sai bản chất cơ chế vật lý/pháp lý).
- Ghi nguồn ngắn gọn trong bản nháp `.md` (ví dụ `[fact: Trương Hành — Địa động nghi năm 132 SCN]`) trước khi xuất `script_vo.json`.
