# Script Playbook: "In This Town" Roblox / Blocky Story (`script_roblox_story.md`)

> [!IMPORTANT]
> **STYLE LOCK — CHỈ ÁP DỤNG CHO `roblox-story` (Truyện Hư Cấu "Ở Thị Trấn Này" ~2m30):**
> - **Nguồn dữ liệu:** `Rô Tới Chơi` (`@rotoichoi`, 99 Shorts, median **6,73M**, đỉnh **14,05M** — báo cáo thô: `research/rotoichoi_2026-12-11.md`).
> - **Visual Blueprint:** `styles/roblox-style-story-reels/BLOCKY_STORY_REELS_PROMPT.md`.
> - **CẤM TRỘN VỚI `stickman-3d`:** TUYỆT ĐỐI KHÔNG biến thành video giải thích khoa học/lịch sử 60 giây kiểu *"Thật ra thì..."* + 3D cutaway của `@RicksClips3000`. Đây là **truyện ngắn hư cấu ngôi thứ nhất dài 2m20–2m55** có mở màn hài hước 3 tình huống và kết cảm xúc/lật kèo!
> - **CẤM TRỘN VỚI DẠNG ĐỐ VUI (`stickman-riddle`):** Không chèn đoạn dừng 5 giây hỏi khán giả (`pause_sec: 0.0`).

- **Last updated:** 2026-12-12
- **Target format & syllable budget (`video-tool-premium`):**
  - Full narrative vertical episode (`2m20–2m55`, `140–175s`, 1080×1920): **620–700 tiếng Việt** cho giọng `vi-VN-NamMinhNeural` (`rate: "+6%"`, `MAX_ATEMPO = 1.08`, `pause_sec: 0.0`, `max_duration: 178.0`).
  - Kiểm tra bằng: `python tools/script_check.py <file>` *(KHÔNG dùng `--short`)*.
  - **Tiêu đề chuẩn:** Cực ngắn **3–5 từ tiếng Việt**, hình ảnh nghịch lý cụ thể (*Lời nói đóng băng*, *Bùn quý hơn vàng*, *Tờ báo ngày mai*, *Đổi tên mỗi năm*).

---

## 1. Khung Kịch Bản 6 Hồi Chuẩn (`2m20–2m55` · `620–700 tiếng VN`)

| Hồi | Mốc giây (%) | Nhiệm vụ kịch bản | Chỉ dẫn hình ảnh Roblox 3D (`[visual: ...]`) |
|---|---|---|---|
| **1. Câu nghi thức + Luật siêu thực** | `0:00–0:12` (`0–8%`) | Mở nguyên văn *"Ở thị trấn này..."* hoặc *"Ở thế giới này..."* + **1 luật vật lý–xã hội siêu thực** + **1 cái giá/cái bẫy** tức thì. | Minh họa ngay quy luật ở `0:00–0:02` + **chữ 3D tiếng Việt ngay trong bối cảnh** (chữ băng bay lơ lửng, biển gỗ quy tắc, bảng đếm). |
| **2. Montage 3 trò đùa đời thường** | `0:12–0:45` (`8–28%`) | Bắn nhanh **3 tình huống hài hước, phi lý** trên các nhân vật quen thuộc (*Ông Thị Trưởng*, *Bố/Mẹ*, *Chú đưa thư*, *Thầy giáo*). Vừa gây cười vừa dạy khéo luật & ngoại lệ cho khán giả. | 3 cảnh cắt gọn (~8–10s/cảnh), biểu cảm R6 cường điệu, biển hiệu tiếng Việt (`THÁNG TƯ`, `2 XU`, chữ chửi thề `#@%!` bị trùm khăn). |
| **3. Khuyết điểm "Tôi" = Chekhov's Gun** | `0:45–1:15` (`28–47%`) | Chuyển nhịp: *"Còn tôi á?..."*. Giới thiệu **khuyết điểm/nỗi sợ/cảnh nghèo bị chê cười** của nhân vật chính + **1 điểm neo tình cảm gia đình** (ông/bà/ba/em gái) HOẶC kẻ giàu kiêu ngạo. Cài ngầm đúng cơ chế sẽ giải cứu Hồi 5. | Cảnh đối lập: nhân vật bị trêu chọc vs. khoảnh khắc ấm áp bên người thân; đặc tả vật/khuyết điểm sẽ dùng ở cao trào. |
| **4. Khủng hoảng sinh tử + Người thường thất bại** | `1:15–1:55` (`47–72%`) | Biến cố ập tới kèm **đồng hồ đếm ngược rõ ràng** (`1 phút`, `20 phút trước hoàng hôn`, `5 giây`). Cho **1–2 người bình thường/khỏe hơn thử cứu và thất bại** để dồn cảm giác tuyệt vọng. | Đổi ánh sáng căng thẳng, cận mặt hoảng loạn, các nỗ lực thông thường đều ngắn/gãy/vỡ. |
| **5. Cú lật Chekhov's Gun** | `1:55–2:25` (`72–90%`) | Nhân vật chính dùng **chính khuyết điểm ở Hồi 3** (chấp nhận trả giá thật hoặc lách đúng kẽ hở của luật Hồi 1) để cứu người hoặc lật ngược thế cờ ngoạn mục. | Hình ảnh payoff ăn khớp vật thể đã gieo ở Hồi 1–3 (cây cầu chữ băng khổng lồ, 11.000 quả bóng tràn dốc, cục tẩy xóa bảng tên). |
| **6. Câu kết Mic-Drop hồi ứng Mở bài** | `2:25–2:45` (`90–100%`) | Chốt **1–2 câu ấm lòng hoặc châm biếm cực duyên** lặp lại đúng motif Hồi 1/3. **TUYỆT ĐỐI KHÔNG xin like/sub/comment.** | Khung hình đọng cảm xúc hoặc đóng sầm cửa hài hước — tự câu kết này sẽ thành top comment. |

---

## 2. Bộ Hook Độc Quyền Của `roblox-story` (Từ 8 Top Winners 10,4M–14,05M)

| # | Kiểu Hook `roblox-story` | Ví dụ thật (`@rotoichoi`, Outlier ×) | Mẫu tiếng Việt áp dụng ngay |
|---|---|---|---|
| **R1** | **Luật thị trấn + Cái bẫy vĩnh viễn** | *Nhắm mắt đi xuyên tường* (`-O5mdpjh_K0`, **2.08×**, 13.99M): *"Ở thị trấn này, chỉ cần nhắm mắt bước đi là xuyên thẳng được qua tường. Có điều tuyệt đối đừng bao giờ hé mắt."* | `Ở thị trấn này, chỉ cần [hành động cực dễ] là [kỳ tích]. Có điều tuyệt đối đừng [sai lầm nhỏ], nếu không bạn sẽ [kẹt vĩnh viễn].` |
| **R2** | **Hành động thường → Vật thể thật + Bằng chứng 60 năm** | *Lời nói đóng băng* (`RPmvj_wCeR0`, **2.09×**, 14.05M): *"Nếu bạn nói chuyện ngoài trời vào mùa đông thì từng chữ sẽ đóng băng... Ông ngoại tôi nói một từ cách đây 60 năm, tới giờ vẫn chờ nó tan."* | `Ở thị trấn này, hễ bạn [hành động bình thường] thì [biến đổi vật lý]. [Người thân] tôi từng lỡ [làm 1 lần] cách đây [X năm], tới giờ vẫn chưa thoát.` |
| **R3** | **Đảo ngược giá trị gây sốc** | *Bùn quý hơn vàng* (`HdVuuyiIx7A`, **2.08×**, 14.02M): *"Ở thế giới này, bùn còn đắt giá hơn cả vàng... Chúng tôi dùng vàng để làm thùng rác, hàng rào và cả bồn cầu."* | `Ở thế giới này, [thứ rẻ mạt] còn đắt hơn cả [thứ xa xỉ]. Nhà tôi dùng [thứ xa xỉ] để làm [đồ tầm thường gây sốc].` |
| **R4** | **Ranh giới cấm + Con số tích lũy khủng** | *Quả bóng sau hàng rào* (`e6r3JkN8OzM`, **1.97×**, 13.25M): *"Bất cứ trái nào bay qua hàng rào nhà ông Gấu đều biến mất vĩnh viễn... 29 năm với 11.000 trái banh."* | `Ở thị trấn này, thứ gì chạm vào [ranh giới cấm] đều [biến mất]. [X năm] qua đã có [con số khủng] và chẳng ai biết mặt chủ nhân.` |
| **R5** | **Sự kiện chu kỳ + Hạn chót khép lại** | *Cái hố trên bầu trời* (`gQqsA6jUFr8`, **1.94×**, 13.07M): *"Cứ 10 năm bầu trời lại mở ra một cái hố và mọi thứ từng đánh mất rơi xuống... Hoàng hôn là hố khép lại."* | `Ở thế giới này, cứ [chu kỳ], [hiện tượng kỳ lạ xảy ra]. Đúng [hạn chót] mọi thứ khép lại — và sáng nay, [kỷ vật người mất tích] vừa rơi xuống sân tôi.` |
| **R6** | **Đồ vật quen thuộc đảo chiều thời gian** | *Tờ báo ngày mai* (`41JbqNKfDNQ`, **1.80×**, 12.10M): *"Ở thị trấn tôi, tờ báo không đưa tin hôm qua mà đưa tin của ngày mai... Chưa sai lần nào."* | `Ở thị trấn tôi, [đồ vật quen thuộc] không [chức năng bình thường] mà [đảo ngược thời gian]. Suốt [X năm], nó chưa sai lần nào.` |
| **R7** | **Lỗi xã hội → Hình phạt + Lời thú nhận sớm** | *Chuyện cười hoá đá* (`POwJ0lNxCjU`, **1.67×**, 11.25M): *"Kể chuyện cười không ai cười sẽ hóa đá... Lần duy nhất tôi hóa đá là do tôi cố tình."* | `Ở thị trấn này, ai [lỗi xã hội hài hước] sẽ bị [hình phạt siêu thực]. Và lần duy nhất tôi bị dính, lại là do tôi cố tình.` |
| **R8** | **Nghi thức hằng năm + Kẻ lạ gõ cửa** | *Đổi tên mỗi năm* (`5VN0LbQc4QI`, **1.55×**, 10.40M, 1,499 cmts): *"Ai cũng phải đổi tên ngày mùng 1... Mùng 2 tháng 1, người đàn ông vest xám gõ từng nhà..."* | `Ở thị trấn này, năm nào ai cũng phải [nghi thức kỳ quặc]. Nhưng đúng ngày [X], một kẻ lạ mặt lại gõ từng nhà hỏi đúng một câu...` |

---

## 3. Anti-Patterns Cấm Tuyệt Đối (Từ 5 Losers: 0.19×–0.64×)

- ❌ **Bỏ qua 3 trò đùa mở màn (`0:12–0:45`):** Nhảy thẳng vào bi kịch nặng nề (`AVqWipMIJIM` 0.32×, `TBkLbGmDW7s` 0.64×) hoặc điều tra camera khô khan (`4hs1WhKr1M4` 0.58×) làm rớt giữ chân ngay phút đầu.
- ❌ **Siêu năng lực anime/chiến đấu sáo mòn:** *"Đặt tay lên tảng đá nhận sức mạnh động vật"* (`8LbElBFz4PA` **0.19×** — flop nhất kênh). Luôn tạo **luật đời thường oái oăm**, không tạo hệ chiến đấu.
- ❌ **Chính trị người lớn / bài học đạo đức nặng nề:** Tố thuốc giả, báo chí bôi nhọ (`AVqWipMIJIM` 0.32×) thiếu hình ảnh 3D mãn nhãn và mất sự hồn nhiên.
- ❌ **Tông u ám từ giây 0 + Kết buồn tuyệt vọng:** Mở đầu bằng cái chết/bệnh tật và kết mất trí nhớ (`TBkLbGmDW7s` 0.64×) luôn yếu hơn kết cứu nguy ấm áp hoặc lật kèo hả hê.
- ❌ **Cắt cụt dưới 120 giây** (`8LbElBFz4PA` 116s) hoặc **tiêu đề dài trừu tượng >6 từ**.
