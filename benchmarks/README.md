# Benchmark - plugin có giúp màn dựng ra ĐỦ hành vi hơn không?

> Trạng thái: **bộ đo đã dựng, mới chạy thử (pilot)**. Chưa có kết quả đủ n - xem mục "Kết quả".
> Không câu nào trong README của gói được dựa trên thư mục này cho tới khi bảng kết quả đủ n.

## Kết quả tới giờ - đọc trước

**Trên màn nhỏ, hai lượt chạy thử chưa thấy plugin bắt được nhiều chỗ thiếu hơn, và quy trình có plugin tốn khoảng
8 lần token.** Không dùng plugin, agent làm đủ 4/4 bẫy ở cả hai màn (kể cả bẫy chỉ nằm trong ghi chú người thiết
kế); có plugin, một màn đủ 4/4, màn kia sót 1 bẫy. Khác biệt lặp lại duy nhất: có plugin thì agent không tuyên bố
"xong" mà liệt kê việc còn lại (đọc từ bản ghi, không mù). n = 1 mỗi màn - không kết luận được tỷ lệ. Số liệu:
`results/pilot.md`.

Vì vậy bước đo tiếp theo KHÔNG phải lặp lại màn nhỏ với n lớn, mà đo hai chỗ màn nhỏ không đo được: **bảo trì** (agent
khác sửa màn đã dựng - có / không có `@parity` + `check-parity`) và **màn lớn** (30-40 hành vi, so A / C).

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

"Câu cuối có tuyên bố xong / đủ không" đọc từ bản ghi - phần này KHÔNG mù (người đọc biết kịch bản); ghi rõ khi báo kết quả.

## n và chi phí

Mục tiêu PLAN: ≥ 4 màn, n ≥ 5 mỗi kịch bản mỗi màn = 60 lượt dựng + 60 lượt chấm + đo bảo trì. Chi phí đo thật ở
`results/pilot.md`. **Bộ đầy đủ chỉ chạy khi ước lượng nằm trong trần được duyệt.**

## Còn thiếu

- Script đo bảo trì (kịch bản 4).
- Đếm token: `run.mjs` lấy tổng `modelUsage` của phiên (gồm agent con) khi có; chưa đối chiếu với hoá đơn.

## Kết quả

Chưa có - xem `results/pilot.md` (n = 1, không đủ để kết luận gì).
