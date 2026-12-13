# Làng Đáy Chén: Hơi Thở Của Rồng Hồ

> **Style:** Rick's Clips / Stickman 3D (stickman mực phẳng trong thế giới 3D vẽ tay)
> **Thể loại:** Sinh tồn · Kịch tính · Siêu thực · Bí ẩn có lời giải logic
> **Định dạng:** 1080×1920 · 30fps · VO `vi-VN-NamMinhNeural` `+6%` · 2 khoảng dừng quiz 5s
> **Độ dài:** {{DURATION}}
> **Trạng thái:** BẢN NHÁP v2 (đã rà logic + cân thời lượng), cần người phụ trách duyệt trước khi sản xuất

---

## 1. Logline

Năm mươi năm trước, "Rồng Hồ" thở ra một hơi và cả xóm dưới thung lũng ngủ mãi không dậy. Người duy nhất sống sót là ông gác chuông trên tháp. Đêm nay rồng lại thở. Cả làng chui xuống căn hầm sắt kiên cố nhất vùng, kể cả ông gác chuông. Chỉ có cậu bé Nhím leo ngược lên tháp chuông, và cậu cứu cả làng bằng **một lời nói dối**.

**4 lớp bất ngờ (mỗi lớp đều có manh mối cài trước):**

| # | Bất ngờ | Manh mối cài trước |
|---|---|---|
| 1 | "Con rồng" là **khí cacbonic nặng hơn không khí**, tràn xuống chỗ trũng như lũ vô hình | Chó ngã nhưng người đứng thì không. Nến thấp tắt, nến cao vẫn cháy. Đuốc tắt từ dưới lên. Ông gác chuông trên tháp sống sót |
| 2 | Cửa sắt vô dụng: con rồng **chảy vào qua lỗ thông hơi** | Câu "chỉ chừa lỗ thông hơi" (giây 20) + lời thách "Rồng nào chui lọt cửa sắt?" |
| 3 | Lời giải: Nhím **rung 7 tiếng chuông "bình an" giả**. Cả làng tự mở cửa và tự đi lên đồi theo đúng luật | Luật chuông 7 tiếng được nêu ở giây 25. Ông gác chuông bỏ tháp nên không còn ai rung |
| 4 | Mẹo sinh tồn ngược đời: **gặp khói thì cúi thấp, gặp con rồng này cúi xuống là chết**. Công kênh trẻ con lên vai | Lũ trẻ ngủ gục trước người lớn. Trưởng làng khuỵu xuống thì đèn tắt |

---

## 2. Nhân vật (bản gốc, không sao chép nhân vật tham chiếu)

> Engine chỉ có **thân bean** (chỉnh tỉ lệ bằng `bodyW` / `bodyH`), outfit `hoodie | jacket`, tóc `tuft-brown | side-part-black`.

| Nhân vật | Spec engine | Màu | Đạo cụ | Vai trò |
|---|---|---|---|---|
| **Nhím** (12 tuổi) | `bodyH 0.85` · `hoodie` · `tuft-brown` | vàng mù tạt `#f2b632` | đèn dầu **[MỚI]** | Đứa trẻ quan sát giỏi |
| **Mẹ Nhím** | `bodyH 1.0` · `jacket` · tóc búi **[MỚI]** | xanh ngọc `#3fa7a0` | n/a | Mốc cảm xúc |
| **Trưởng làng** | `bodyW 1.0` · `bodyH 1.25` · `jacket` · `side-part-black` | nâu đỏ `#8c3b2e` | `golden-key` | Người hoài nghi, tự hào về căn hầm của ông nội |
| **Ông gác chuông** | `bodyH 0.95` · `jacket` · extras `glasses` | xám tro `#9a9a9a` | n/a | Người sống sót năm xưa, nay lại hoảng sợ bỏ tháp |
| **Mực** (chó) | **[MỚI]**: dựng trong `set.js`, mõm sát đất | đen, vòng cổ đỏ | n/a | "Máy dò khí" sống |
| Dân làng (~300) | instanced, silhouette đơn giản **[MỚI]** | nhiều màu | đèn lồng **[MỚI]** | Đám đông |

---

## 3. Bối cảnh (set) cần dựng

1. **Toàn cảnh lòng chảo:** miệng núi lửa cũ hình cái chén, hồ tròn phẳng như gương ở đáy, nhà ngói xếp tầng lên sườn, miếu nhỏ trên đỉnh đồi.
2. **Quảng trường chợ + tháp chuông:** tháp gỗ cao nhất làng, chuông đồng, dây kéo.
3. **Hầm chứa nhà Nhím:** cầu thang gỗ, một nến dưới sàn, một nến trên bàn.
4. **Hầm trú ẩn:** cửa sắt dày, **lỗ thông hơi có song sắt sát mặt đất**, cầu thang đá dài có đuốc từng bậc, phòng vòm bên dưới.
5. **Mặt cắt (cross-section):** lát cắt cả lòng chảo, cho thấy khí từ hồ tràn theo sườn dốc, chảy vào lỗ thông hơi rồi lấp đầy hầm.
6. **Tranh vẽ ở miếu** (cho đoạn truyền thuyết): tháp chuông đứng giữa cả xóm đang ngủ.
7. **Đỉnh đồi lúc bình minh:** miếu, cả làng, hồ đỏ như máu ở phía dưới.

> **Hình ảnh hóa "khí vô hình":** dùng một lớp sương lục nhạt, rất mờ, chảy như nước sát mặt đất (`createParticleField` + plane mờ dâng theo thời gian). **Mực khí luôn ngang với ngọn lửa vừa tắt**, đây là quy tắc hình ảnh xuyên suốt phim. Lời đọc vẫn gọi là "vô hình". Lớp sương chỉ để khán giả cảm được dòng chảy.

---

## 4. Cấu trúc nhịp (thời gian đo từ VO thật)

{{BEATS}}

---

## 5. Lời đọc (VO) đầy đủ

> Mỗi dòng là một **chunk** trong `script_vo.json`. Mỗi **mệnh đề là một shot** (1,6–2,2s), cắt trên chữ.
> Chữ **in đậm** là caption vàng `#ffd84a`. Dùng đúng 3 lần trong cả phim.

### PHẦN 1: Hook → Luật → Điềm lạ → Quiz 1

1. Đêm đó, cả làng Đáy Chén chui xuống hầm kiên cố nhất vùng để trốn rồng. Chỉ cậu bé Nhím leo ngược lên tháp chuông.
2. Và chính căn hầm ấy mới là cái bẫy. Nhưng tại sao?
3. Năm mươi năm trước, con rồng dưới đáy hồ thở ra một hơi, cả xóm ngủ mãi không dậy. Chỉ ông gác chuông trên tháp sống sót.
4. Thế là ông nội Trưởng làng xây hầm đá dưới chợ, cửa sắt, chỉ chừa lỗ thông hơi.
5. Luật làng: chuông ba tiếng, xuống hầm khóa cửa. Chỉ khi người gác chuông rung bảy tiếng bình an, mới được mở cửa lên miếu đỉnh đồi.
6. Đêm nay, mặt hồ sủi bọt ùng ục, cá nổi trắng bụng.
7. Nhím xuống hầm chứa lấy đèn, chó Mực bỗng ngã gục, còn cậu vẫn thở đều.
8. Nến dưới sàn tự tắt, nến trên bàn vẫn cháy. Cậu bế Mực lên, nó tỉnh lại.
9. Chuông ngân ba tiếng. Cả làng đổ xuống hầm, kể cả mẹ Nhím.
10. Lần này, ông gác chuông cũng bỏ tháp chạy theo.
11. Nhím chặn cửa hét: Đừng xuống! Trưởng làng cười khẩy: Rồng nào chui lọt cửa sắt hả nhóc?
12. Cửa khóa trái. Qua lỗ thông hơi, Nhím thấy đuốc dưới cầu thang tắt dần, bò lên phía cậu.
13. Dừng lại năm giây! Chó ngã, người thì không. Nến thấp tắt, nến cao vẫn cháy. Con rồng là gì?

*⏸ QUIZ 1 (5s): "CON RỒNG LÀ GÌ?"*

### PHẦN 2: "Bạn thấy đấy…" → Khủng hoảng → Quiz 2

14. Bạn thấy đấy, đáy hồ ngậm đầy khí cacbonic, như một chai nước ngọt khổng lồ. Đêm nay, nắp chai bật tung.
15. Khí ấy không màu, không mùi, nặng hơn không khí, nên không bay lên mà tràn xuống, như một cơn **lũ vô hình**.
16. Chó sát đất nên ngã trước, nến thấp tắt trước. Và con rồng chẳng cần qua cửa sắt: nó chảy vào lỗ thông hơi, như nước vào cống.
17. Gặp khói, ta cúi thấp. Gặp con rồng này, **cúi xuống là chết**.
18. Ông gác chuông năm xưa sống sót, chỉ vì ở trên cao.
19. Trong hầm, lũ trẻ ngủ gục. Nhím đập cửa gọi mẹ, bên trong chỉ đáp: Chưa có chuông, không mở!
20. Lũ khí đã tràn khỏi miệng hầm, dâng ngang gối Nhím.
21. Dừng lại năm giây! Làm sao để cả làng tự mở cửa, khi không ai tin cậu? Gợi ý: ngay đầu video.

*⏸ QUIZ 2 (5s): "LÀM SAO MỞ CỬA?"*

### PHẦN 3: Cao trào → Câu chốt

22. Nhím ngẩng cao đầu, lội qua lũ khí, leo lên tháp chuông, túm dây và kéo.
23. Một, hai, ba, bốn, năm, sáu, bảy!
24. Bảy tiếng chuông bình an. Một lời nói dối, giữa lúc nguy hiểm nhất.
25. Cửa hầm bật mở. Ba trăm người ùa ra, đi thẳng lên miếu đỉnh đồi.
26. Nhím hét vọng xuống: Công kênh trẻ con lên vai!
27. Trưởng làng khuỵu xuống, đèn tắt phụt, may được hai thanh niên xốc dậy.
28. Bình minh. Mẹ ôm chặt Nhím trên đỉnh đồi, dưới kia mặt hồ đỏ như máu.
29. Không thiếu một ai. Trưởng làng nhìn căn hầm ông nội đã xây: chính là miệng con rồng.
30. Nơi trốn sâu nhất lại là nơi nguy hiểm nhất. Muốn sống sót, phải **leo lên cao**.
31. Bạn đoán ra từ manh mối nào? Bình luận nhé!

> **Stamp cuối (chữ trên màn hình, không đọc):** "Hồ phun khí chết người là hiện tượng có thật." Câu này thay cho dòng VO cũ để tiết kiệm khoảng 5 giây.

---

## 6. Shot list theo beat

> Chỉ dùng vocabulary có trong `shared-engine/README.md`.
> - Transitions: `cut` · `flashCut` · `dissolve`.
> - Camera: `pushIn` · `revealPullback` · `trackWith` · `snapZoom` (kèm tuỳ chọn `handheld`, `arcDeg`, `lens`).
> - Lighting: `chamber-cold` · `chamber-alert` · `chamber-macro` · `canteen-spotlight` · `vault-gold`.
>
> **[MỚI]** là phần phải dựng thêm trong `set.js` hoặc `audio_mix.py`. Mỗi dòng dưới đây có thể tách thành 2–3 cut để giữ nhịp 1,6–2,2s/shot.

| Beat | VO | Shot · Camera | Nhân vật · Pose · Mặt | Ánh sáng | Chuyển · SFX |
|---|---|---|---|---|---|
| 1 | "cả làng… chui xuống hầm" | Aerial, dòng đèn lồng chảy vào cửa hầm · `pushIn` | Đám đông | `chamber-alert` | cut · `whoosh` |
| 1 | "Nhím leo ngược lên tháp chuông" | Low angle, Nhím ngược dòng người · `trackWith` → `revealPullback` lên đỉnh tháp | Nhím `point-up` · eyes `wide` | `chamber-cold` | cut · `pop` |
| 2 | "căn hầm ấy mới là cái bẫy" | `snapZoom` vào cửa sắt | n/a | `chamber-alert` | `flashCut` đỏ · `slam` |
| 3 | Truyền thuyết | **Tranh vẽ ở miếu [MỚI]**: cả xóm nằm ngủ, chỉ tháp chuông sáng đèn · `pushIn` | n/a | `canteen-spotlight` | `dissolve` · nhạc `thriller` vào |
| 4 | "cửa sắt, chỉ chừa lỗ thông hơi" | Insert cửa sắt → **tilt xuống lỗ thông hơi sát đất** (cài manh mối) | Trưởng làng `hand-on-hip` · `smug` · `golden-key` | `chamber-cold` | cut · `metal` |
| 5 | Luật chuông 3 / 7 | Insert bảng luật khắc gỗ · `pushIn` chậm | n/a | `vault-gold` | cut · `glint` nhẹ · stamp `CHUÔNG 3 = XUỐNG HẦM` / `CHUÔNG 7 = BÌNH AN` |
| 6 | Hồ sủi bọt, cá nổi | 2 insert macro: bọt / cá | n/a | `chamber-macro` | cut ×2 · `tick_low` |
| 7 | Mực ngã gục | Low angle sát sàn hầm chứa | Nhím `startled-wake` · brows `worried` / Mực **[MỚI]** | `chamber-cold` | cut · `pop` |
| 8 | Nến thấp tắt, nến cao cháy | Macro 2 ngọn nến, sương lục ngang nến dưới · `pushIn` | n/a | `chamber-macro` | cut · `scratch` |
| 9 | Chuông ba tiếng, mẹ xuống hầm | Tháp chuông rung · `handheld` → mẹ ngoái lại trên bậc thang | Mẹ `stand` · `worried` | `chamber-alert` | `flashCut` · **tiếng chuông [MỚI]** ×3 |
| 10 | Ông gác chuông bỏ tháp | Wide: tháp trống, dây chuông còn đung đưa | Ông gác chuông `look-up-awe` · `sweat-drop` | `chamber-cold` | cut · `whoosh` |
| 11 | "Đừng xuống!" / "Rồng nào chui lọt cửa sắt?" | 2-shot cửa hầm → close-up Trưởng làng `snapZoom` | Nhím `shout-with-fist-up` · `open-shout` / Trưởng làng `smirk` + `one-up` | `chamber-alert` → `canteen-spotlight` | cut · `buzzer` |
| 12 | Cửa khóa, đuốc tắt dần | Insert khóa xoay → **POV qua song lỗ thông hơi**: đuốc tắt từng bậc, sương dâng | n/a | `chamber-alert` tối dần | cut · `slam` · `tick` mỗi ngọn |
| Q1 | Quiz 1 | Overlay `quizzes` | Nhím `think-chin` | giữ | `quiz_beep` → `quiz_beep_urgent` |
| 14 | "chai nước ngọt… nắp bật tung" | **Mặt cắt** đáy hồ: chai khổng lồ ẩn dụ → bọt phun · `revealPullback` | n/a | `chamber-macro` | `dissolve` · `boom` |
| 15 | Khí tràn xuống như lũ | Mặt cắt lòng chảo, sương chảy theo sườn dốc · `trackWith` | n/a | `chamber-cold` | cut · `whoosh` |
| 16 | "chảy vào lỗ thông hơi như nước vào cống" | Sương đổ qua song sắt xuống cầu thang · `pushIn` | n/a | `chamber-cold` | cut |
| 17 | "Gặp khói, ta cúi thấp…" | Split: stickman cúi trong khói (đúng) ↔ cúi trong sương lục (gục) | Dân làng | `chamber-alert` | `flashCut` đỏ trên "chết" |
| 18 | Ông gác chuông sống sót vì ở trên cao | Tranh ở miếu quay lại, sương chỉ tới chân tháp | n/a | `vault-gold` | `dissolve` |
| 19 | Lũ trẻ ngủ gục / đập cửa gọi mẹ | Trong hầm, đèn chập chờn → close-up tay đập cửa `handheld` | Trẻ em eyes `sleep` · Nhím `worried` + `sweat-drop` | `chamber-alert` | cut · `metal` ×3 · `intercom` (giọng vọng) |
| 20 | Khí dâng ngang gối | Low angle, sương phủ ngang gối Nhím, camera nghiêng nhẹ | Nhím eyes `squint` + `stress-lines` | tối dần | cut |
| Q2 | Quiz 2 | Overlay `quizzes` | Nhím `think-chin` | giữ | `quiz_beep_urgent` |
| 22 | Ngẩng cao đầu, leo tháp | `trackWith` theo Nhím leo **[pose leo MỚI]** | Nhím `point-up` · mouth `line` | `chamber-cold` | `whoosh` |
| 23 | Đếm 1→7 | 7 cut ngắn theo từng chữ, chuông lắc, shot thứ 7 `snapZoom` | Nhím kéo dây | `vault-gold` | **tiếng chuông [MỚI]** đặt đúng `t0` mỗi chữ · stamp `7` |
| 24 | "Một lời nói dối" | Close-up Nhím, bình thản | eyes `smug` · mouth `line` | `canteen-spotlight` | cut |
| 25 | Cửa bật mở, dân ùa ra | Cửa sắt bật, đám đông tràn lên · `revealPullback` | Dân làng `startled-wake` | `chamber-alert` | `flashCut` trắng · `slam` |
| 26 | "Công kênh trẻ con lên vai!" | Wide: người lớn nhấc trẻ lên vai, đầu trẻ nhô khỏi lớp sương **[pose MỚI]** | Nhím `shout-with-fist-up` trên tháp | `vault-gold` | cut · `pop` ×n |
| 27 | Trưởng làng khuỵu, đèn tắt | Medium `handheld`: đèn rơi vào sương rồi tắt | Trưởng làng `worried` **[pose khuỵu MỚI]** | `chamber-cold` | cut · `scratch` |
| 28 | Bình minh, mẹ ôm Nhím, hồ đỏ | Wide đỉnh đồi · `revealPullback` | Mẹ + Nhím, eyes `happy` | **[MỚI] bình minh ấm** | `dissolve` · nhạc chuyển `curious` |
| 29 | "chính là miệng con rồng" | Top-down: cửa hầm + 2 lỗ thông hơi trông như cái miệng có lỗ mũi | Trưởng làng `inspect-hands` · `worried` | bình minh | cut · `glint` |
| 30 | "phải leo lên cao" | Crane-up giả bằng `revealPullback` từ tháp chuông lên đỉnh đồi | Nhím + Mực | bình minh | stamp sự thật · `fanfare` |
| 31 | CTA | Giữ khung, `endIris` khép quanh tháp chuông | n/a | bình minh | `endIris` |

**Nhạc:** `thriller` từ đầu đến hết Quiz 2, sau đó chuyển `curious` ấm ở đoạn bình minh.

**qaTimes (12):** hook · lỗ thông hơi · luật chuông · nến · đuốc tắt · Quiz 1 · mặt cắt · cúi xuống · Quiz 2 · chuông 7 · công kênh · endIris.

---

## 7. `script_vo.json`

File đã tạo sẵn tại [`script_vo.json`](./script_vo.json), nội dung khớp 100% với mục 5. **Sửa lời đọc thì sửa ở file JSON đó** rồi cập nhật lại mục 5.

---

## 8. Kiểm chứng khoa học

| Chi tiết | Cơ sở | Ghi chú |
|---|---|---|
| Hồ "thở" ra khí chết người | Hiện tượng *limnic eruption* | Thường gắn với hồ Nyos (Cameroon). **Cần đối chiếu nguồn trước khi nêu tên, năm hay số liệu**. VO cố ý không nêu |
| Ẩn dụ "chai nước ngọt bị bật nắp" | Khí hòa tan dưới áp suất ở đáy hồ bị giải phóng đột ngột | Cách giải thích phổ biến, đúng về bản chất |
| Không màu, không mùi, nặng hơn không khí, đọng chỗ trũng | Tính chất vật lý của CO₂ | Kiến thức phổ thông |
| Chó ngã trước, trẻ con gục trước người lớn | Lớp khí đậm nhất nằm sát mặt đất | Có một hang động ở Ý minh họa đúng hiện tượng này. Cần kiểm chứng nếu muốn nêu tên |
| Nến thấp tắt trước | Lửa tắt khi thiếu dưỡng khí | Thí nghiệm "rót CO₂ dập nến" là thí nghiệm phổ thông |
| "Gặp khói thì cúi thấp" | Khuyến cáo thoát hiểm cháy phổ biến | Khói nóng bốc lên, còn CO₂ thì chìm xuống, nên hai trường hợp ngược nhau |
| Hồ đỏ như máu sau sự kiện | Nước sâu giàu sắt trào lên rồi bị oxy hóa | Dùng như chi tiết siêu thực. **Cần kiểm chứng** nếu muốn khẳng định là có thật |

---

## 9. Checklist cho người duyệt

- [ ] **Tông truyện:** có người ngất, ngủ gục và chi tiết "ngủ mãi không dậy" trong truyền thuyết. Không có cảnh chết trên màn hình.
- [ ] **Engine cần dựng thêm:** chó Mực, mẹ (tóc búi), đám đông instanced, đèn lồng/nến, lớp sương dâng, tiếng chuông, ánh sáng bình minh, các pose leo / khuỵu / công kênh.
- [ ] **Nghe thử TTS:** cách đọc "cacbonic", "Đáy Chén", nhịp dòng đếm "Một, hai, ba…".
- [ ] **Sự thật:** rà mục 8 trước khi thêm tên địa danh hoặc số liệu thật vào caption/mô tả.

---

## 10. Nhật ký rà soát v1 → v2

| Lỗi ở v1 | Sửa ở v2 |
|---|---|
| **Lỗ hổng vật lý:** hầm "cửa kín" thì khí không vào được | Thêm **lỗ thông hơi**, cài ngay giây 20, và biến nó thành twist "con rồng không cần cửa" |
| **Lỗ hổng cốt truyện:** không rõ ai rung chuông bình an, nên quiz 2 thiếu áp lực | Luật ghi rõ người gác chuông rung 7 tiếng. Ông gác chuông **bỏ tháp** nên không còn ai rung |
| **Lỗ hổng cốt truyện:** dân ra khỏi hầm phải đi qua lớp khí, trẻ con thấp hơn sẽ gục | Thêm "Công kênh trẻ con lên vai!" và mẹo "cúi xuống là chết" |
| Truyền thuyết nói "người trên đồi sống sót" khiến người xem hỏi: sao không lên đồi luôn mà lại đào hầm? | Đổi thành "chỉ ông gác chuông trên tháp sống sót". Manh mối tinh tế hơn và không mâu thuẫn |
| Nhím chưa có động cơ cá nhân | Thêm mẹ Nhím ở trong hầm, gọi mẹ lúc đập cửa, mẹ ôm Nhím lúc bình minh |
| "Nín thở" sai tinh thần lời giải | Đổi thành "ngẩng cao đầu, lội qua lũ khí" |
| VO dài 3:31 (đo thật, đã tăng tốc tối đa 1.08x) | Cắt còn {{TOKENS}} âm tiết, câu fact chuyển thành stamp trên màn hình |
| 4 caption vàng (quy định tối đa 3) | Còn đúng 3: "lũ vô hình" · "cúi xuống là chết" · "leo lên cao" |
| Shot list dùng `screenReveal` và thân `capsule`, engine không có | Đổi sang `dissolve` và thân bean chỉnh `bodyH`. Phần thiếu đánh dấu [MỚI] |
| Ánh sáng đêm dùng `vault-gold` (tông vàng) | Ngoại cảnh đêm dùng `chamber-cold`, `vault-gold` chỉ dùng cho khoảnh khắc "ấm" |
| "hầm rượu" (nhà có trẻ 12 tuổi) | Đổi thành "hầm chứa" |
| "Comment" (TTS tiếng Việt đọc không chuẩn) | Đổi thành "Bình luận nhé!" |
