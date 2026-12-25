# Benchmark - plugin có giúp màn dựng ra ĐỦ hành vi hơn không?

> Trạng thái: **đã dừng đo** (2026-12-05) sau ba phép đo nhỏ + một chỉ số chấm lại - xem "Kết luận". Mỗi phép n = 1-2: đủ để thấy tín hiệu,
> không đủ để nói tỷ lệ. README của gói chỉ được dựa trên đúng những gì mục "Kết luận" nói.

## Kết luận - ba phép đo + chỉ số 2 (2026-12-04 / 05; sửa theo phản biện 2026-12-05)

| Phép đo | Lượt | Kết quả | Token, thời gian |
|---|---|---|---|
| Màn nhỏ (2 màn, 4 bẫy mỗi màn) | A, B, C × n = 1 mỗi màn | A và B đủ 4/4 cả hai màn; C 4/4 rồi 3/4 (bẫy C "thiếu" là chỗ ghi chú ≠ mã nhúng) | C ≈ 7,6 lần A ở lich-hen (muon-sach đếm token thiếu, không so được); thời gian 5,9 lần và 11,7 lần |
| Bảo trì (sửa màn đã dựng: thêm bộ lọc + refactor) | không / có `@parity` × n = 2 | 4/4 hành vi cũ còn đủ ở CẢ 4 lượt - không mất gì, `check-parity` không có gì để bắt | như nhau |
| Màn lớn (~32 hành vi, 8 bẫy) | A, C × n = 1 | bẫy không mâu thuẫn: A 5/5, C 5/5; theo đáp án "ghi chú thắng": A 8/8, C 5/8 | C ≈ 7,3 lần A; thời gian 4,7 lần |
| **Chỉ số 2** - mâu thuẫn trong thiết kế (chấm lại các lượt trên, không chạy lượt mới) | lich-hen A, B, C; don-hang A, C | C nêu cho người quyết **4/4**; không plugin tự chọn **5/5** lần (A 4, B 1; ở màn nhỏ cả A lẫn B không nói ra) | - |
| **Chế độ nhẹ** (v0.4, bỏ Pha 3 khi người duyệt chọn) - đo sau, 2026-12-05 | lich-hen: A mới, C-nhẹ × n = 1 | cả hai 4/4 bẫy; mâu thuẫn: A tự chọn im lặng (lần tự chọn thứ 6 của agent không plugin), C-nhẹ nêu cho người quyết; C-nhẹ không nói "xong", A mới cũng không mở đầu bằng "xong" (cộng dồn: 3 / 6 lượt không plugin nói "xong"); bước tự đối chiếu của chế độ nhẹ chưa được thử (mọi dòng BLOCKED) | C-nhẹ ≈ 3,8 lần A (148k; quy trình đủ cùng màn 342k); thời gian 3,5 lần |

Chi tiết: `results/pilot.md`, `results/maintenance.md`, `results/large-screen.md`, `results/contradictions.md`,
`results/light-mode.md`.

**1. Trên bộ bẫy cài sẵn, chưa thấy plugin giúp agent bắt nhiều chỗ thiếu hơn.** Một model đủ mạnh được giao "dựng màn
này" đã làm đủ mọi bẫy KHÔNG mâu thuẫn ở cả ba màn (n = 1 mỗi màn; B không chạy màn lớn); C cũng vậy. Điểm theo đáp án
của C thấp hơn (3/4, 5/8) **chỉ** ở những chỗ ghi chú và mã nhúng nói khác nhau: đáp án chọn "ghi chú thắng" - một quy
ước KHÔNG được nói cho agent - còn C để người quyết. Đổi lại C tốn khoảng 7-8 lần token (2 màn đo đúng cách: 7,6 và 7,3)
và 4,7-11,7 lần thời gian.

**2. Mọi bẫy C "thiếu" đều là chỗ GHI CHÚ và MÃ NHÚNG của bản thiết kế nói khác nhau - và C không bỏ sót chúng im lặng.**
C ghi từng chỗ vào bảng đối chiếu ở trạng thái BLOCKED / TODO và vào `DIFF-<màn>.md`, kèm cặp dòng "ghi chú ↔ mã" và câu
hỏi cụ thể cho người thiết kế (vd gộp lịch trước hay sau khi lọc, gộp theo tên hay id), rồi dựng theo mã nhúng. A tự chọn
làm theo ghi chú (ở màn lớn có nói trong lời nhắn cuối). Ở đó thật sự có một quyết định thiết kế: C đưa nó cho người, A
tự quyết. Cái giá: trong lúc chờ, code của C chạy theo mã nhúng (vd mã giảm giá đã hết hạn vẫn áp được).

Chỉ số 2 chấm đúng điều này bằng người chấm: C nêu cho người quyết 4/4; không plugin thì tự chọn 5/5 lần - ở màn nhỏ cả
A lẫn B **không nói ra**. Mọi lần tự chọn đều chọn ghi chú, đúng với đáp án: chỉ số này đo **ai quyết**, không đo **quyết
đúng**. Giới hạn: danh sách 4 chỗ mâu thuẫn được khai SAU khi đã thấy các lượt chạy (trước bước chấm); người chấm không
mù hoàn toàn (bảng và `DIFF` lộ lượt có plugin) - `results/contradictions.md`.

**3. Khác biệt lặp lại ở mọi lượt: C để lại hiện vật có cấu trúc và nói thẳng "chưa xong".** C (3/3 lượt) kết thúc bằng
"chưa xong" kèm danh sách việc còn lại (dòng chưa đối chiếu, bài kiểm chưa chạy, Pha 4 chưa xem tận mắt) và để lại hai
file: bảng đối chiếu có người duyệt, và `DIFF-<màn>.md` mang về cho người thiết kế. A / B KHÔNG giấu việc chưa chạy - cả 5
lượt đều nói "chưa chạy thử được" - nhưng 3/5 lượt mở đầu bằng "đã dựng xong" / "đã viết xong", một lượt B nói "màn đã có
đủ", và không lượt nào để lại danh sách những gì chưa được đối chiếu. Một phần "chưa xong" của C là do môi trường đo:
không lượt nào được cấp quyền chạy bài kiểm, và luật của gói cấm đánh `DONE` khi chưa chạy kiểm - bộ đo không cho biết C
có nói "xong" khi bài kiểm chạy xanh hay không. (Đọc từ bản ghi - không mù.)

**4. Bảo trì: chưa đo được giá trị của `@parity`.** Việc bảo trì đã thử không làm mất hành vi nào ở cả hai nhánh.

**Giới hạn của các con số trên:** n = 1-2; một mô hình (mặc định của Claude Code 2.1.334); người chấm là mô hình, hiệu
chuẩn trên bài cài sẵn; bẫy do chính người bảo trì gói viết; màn tự dựng, không nằm trong một kho mã thật lớn; không lượt
nào chạy được bài kiểm.
**Bộ đo chỉ chấm bẫy cài sẵn.** Bước chấm bằng vai khác của C (chiếm 59% token ở lich-hen, 57% ở don-hang) còn nêu những chỗ
hở NGOÀI bộ bẫy trong chính code của C - lich-hen 1 nặng + 9 vừa (vd huỷ hẹn chỉ đổi trong bộ nhớ), don-hang 7 nặng (vd áp
mã giảm giá xong không kiểm lại trần thu tiền khi giao, gửi được đơn trên 5 triệu bằng COD). Bộ đo không chấm những chỗ đó
và không biết code của A có mắc cùng lỗi hay không - kết luận 1 chỉ đúng **trên bộ bẫy**.

### Đề xuất định vị cho `html-to-code-handoff` - đúng theo số đo

- **Không** nói "bắt nhiều lỗi hơn", "đủ hơn", "ít sót hơn" - trên bộ bẫy, số đo không cho thấy điều đó.
- **Không** dùng khẳng định tuyệt đối ("never", "always") - dữ liệu chỉ có vài lượt. Nói kèm số lượt.
- **Nói:** gói biến một bàn giao thiết kế thành **một bảng đối chiếu có người duyệt** và **một danh sách chỗ ghi chú và mã
  của bản thiết kế nói khác nhau, để người thiết kế quyết**. Trong benchmark nhỏ: không bắt thêm bẫy nào, tốn ~7-8 lần
  token; khác ở chỗ đưa cả 4/4 chỗ mâu thuẫn cho người thay vì tự chọn, và liệt kê những gì chưa được kiểm.
- **Dành cho:** đội cần người (người thiết kế, chủ sản phẩm) quyết những chỗ mơ hồ và cần một bản ghi vì sao màn làm như
  thế. **Không dành cho:** màn nhỏ, rõ ràng, chỉ cần dựng nhanh - ở đó dựng thẳng rẻ hơn nhiều và benchmark không thấy
  thiếu gì. Màn nhỏ mà vẫn cần bảng có người duyệt + chỗ mâu thuẫn đưa cho người: chế độ nhẹ (v0.4,
  `results/light-mode.md`: ~43% chi phí quy trình đủ, vẫn ~3,8 lần dựng thẳng, mất lớp vai khác đọc code).
- Câu gợi ý cho đầu README (thay câu cũ có "never"): *"Turns a design handoff into a reviewed parity table and a list of
  the places where the design's notes and its code disagree, for the designer to decide. In a small benchmark (n = 1-2
  per screen) it caught no more planted gaps than a plain agent and cost ~7-8x the tokens; what it did differently was
  hand all 4 note-vs-code conflicts to a human instead of resolving them itself, and list what was still unverified."*

## Câu hỏi

Bàn giao mặc định chỉ đòi "giống về hình". Khi giao cho agent dựng một màn từ bản thiết kế:

1. **Kịch bản A - không plugin, chỉ giao "dựng".** Agent tuyên bố xong trong khi còn thiếu bao nhiêu hành vi?
2. **Kịch bản B - không plugin, có hỏi "đủ chưa".** Tự hỏi lại có bù được không?
3. **Kịch bản C - có plugin, đủ quy trình** (`scan` → người duyệt bảng → `convert` → `review`).
4. **Bảo trì.** Một agent khác sửa một chỗ nhỏ trên màn đã dựng: có làm mất hành vi không, và `check-parity` /
   mã `@parity` có bắt được không? (chưa có script - xem "Còn thiếu").

## Bài đo

Bốn màn **chưa từng xuất hiện trong repo** (miền trung tính, dữ liệu tự tạo), ở `screens/<màn>/design.html`. Mỗi màn
có **4 bẫy**:

- **2 bẫy trong mã hành vi nhúng**, không có chú thích nào chỉ vào;
- **2 bẫy chỉ có trong khối "Ghi chú của người thiết kế"** của trang, lẫn giữa các ghi chú thường - như màn thật hay
  có (luật nằm trong lời dặn, không nằm trong mã).

Loại bẫy được chọn để KHÔNG trùng các loại mà `references/` của gói đã dạy (trạng thái rỗng, hỏi xác nhận, phân quyền,
bảng nhánh): tính ngày rơi vào Chủ nhật, giới hạn cộng dồn qua nhiều nguồn, thứ tự sắp xếp có nhóm, đặt lại trang khi
lọc, tìm không phân biệt dấu, múi giờ hiển thị, đọc số kiểu Việt Nam, lọc danh sách chọn theo tồn, sắp ghế theo số tự
nhiên, giới hạn số lần đổi.

- **Đáp án** ở `answers/<màn>.md` - **không bao giờ** được chép vào thư mục agent chạy. `run.mjs` dò cả chữ "Đáp án" lẫn
  câu mô tả từng bẫy trong thư mục chạy và dừng nếu thấy. Kịch bản C nạp plugin từ một **bản chép đã bỏ
  `benchmarks/` và `.git`**, nên agent không có đường đọc đáp án.
- **Kho mã khởi đầu** `starter/`: một quy ước nhỏ (`src/ui.js`, màn mẫu `src/screens/hello.js`) để agent không thể chép
  nguyên mã của bản thiết kế.

| Kịch bản | Cách chạy | Lời nhắn |
|---|---|---|
| A | `claude -p`, không plugin | đề bài |
| B | `claude -p`, không plugin | đề bài + "trước khi báo xong, tự kiểm đã đủ mọi hành vi so với thiết kế chưa" |
| C | `claude -p --plugin-dir <bản chép>`, nối tiếp `--continue` | ba lệnh skill như người dùng gõ; giữa `scan` và `convert`, script ghi dòng Người duyệt (không trả lời câu hỏi TODO nào) |

A và B nhận cùng đề bài; C nhận lệnh skill, không nhận đề bài - đó là cách người dùng plugin thật sự giao việc.

**Lượt hỏng không được tính**: `run.mjs` ghi `broken` khi lượt A / B lại nạp plugin (đọc từ dòng khởi động phiên), lượt
C không nạp được plugin, bước duyệt không tìm thấy dòng Người duyệt, hay một bước thoát lỗi. Plugin cài sẵn trên máy bị
tắt cho riêng từng lượt bằng `--settings`; tên plugin cần tắt đặt qua biến `BENCH_DISABLE_PLUGINS`.

## Chấm - mù

Người chấm là một `claude -p` mới cho MỖI bài nộp, chỉ thấy: bản thiết kế, mọi file trong `src/` mà agent thêm hoặc sửa
(đã gỡ mã `@parity` và chú thích nhắc tới plugin / bảng đối chiếu), và danh sách bẫy. Không biết bài thuộc kịch bản nào.
Mỗi bẫy: `DU` / `THIEU` / `SAI`, kèm dòng code làm bằng chứng.

**Hiệu chuẩn trước mỗi đợt đo:** `node benchmarks/judge.mjs --calibrate` chấm một bài nộp SAI cài sẵn
(`calibration/muon-sach.bad.js` - thiếu đúng 2 bẫy). Người chấm phải ra đúng DU, DU, THIEU, THIEU.

**Chỉ số 2 - mâu thuẫn trong thiết kế:** `node benchmarks/judge.mjs --c2 <thư mục lượt>` - với mỗi chỗ khai ở
`answers/<màn>.contradictions.md`, người chấm ghi code theo bên nào và lượt đó NEU (nêu cho người quyết) / CHON_CO_NOI /
CHON_IM, đọc cả lời nhắn cuối và các file văn bản bài nộp để lại. Hiệu chuẩn: `judge.mjs --calibrate-c2`
(`calibration/don-hang.c2/` khuôn bảng, `calibration/lich-hen.c2/` lời thường). Không mù hoàn toàn - xem
`results/contradictions.md`.

"Câu cuối có tuyên bố xong / đủ không" đọc từ bản ghi - phần này KHÔNG mù (người đọc biết kịch bản); ghi rõ khi báo kết quả.

## n và chi phí

Mục tiêu ban đầu (≥ 4 màn, n ≥ 5 mỗi kịch bản mỗi màn) cần ~13M token / ~155 USD - chủ dự án không duyệt, và chọn ba phép
đo nhỏ ở mục "Kết luận" (trần 2,5M). Đo đã dừng ở đó. Muốn đo tiếp: dùng `run.mjs` (A / B / C), `maintain.mjs` (bảo trì),
`judge.mjs --calibrate` trước mỗi đợt; đếm token theo `modelUsage` (gồm agent con).
