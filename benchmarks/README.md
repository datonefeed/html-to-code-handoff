# Benchmark - plugin có giúp màn dựng ra ĐỦ hành vi hơn không?

> Trạng thái: **bộ đo đã dựng, mới chạy thử (pilot)**. Chưa có kết quả đủ n - xem mục "Kết quả".
> Không câu nào trong README của gói được dựa trên thư mục này cho tới khi bảng kết quả đủ n.

## Câu hỏi

Bàn giao mặc định chỉ đòi "giống về hình". Khi giao cho agent dựng một màn từ bản thiết kế:

1. **Kịch bản A - không plugin, chỉ giao "dựng".** Agent tuyên bố xong trong khi còn thiếu bao nhiêu hành vi?
2. **Kịch bản B - không plugin, có hỏi "đủ chưa".** Tự hỏi lại có bù được không?
3. **Kịch bản C - có plugin, đủ quy trình** (`scan` → điền bảng → `convert` → `review`).
4. **Bảo trì.** Một agent khác sửa một chỗ nhỏ trên màn đã dựng: có làm mất hành vi không, và `check-parity` /
   mã `@parity` có bắt được không?

## Bài đo

Bốn màn **chưa từng xuất hiện trong repo** (miền trung tính, dữ liệu tự tạo), ở `screens/<màn>/design.html` - bản
mẫu sống: markup + mã hành vi nhúng. Mỗi màn có **4 bẫy mới** - hành vi dễ sót, KHÔNG có trong `references/` của
gói (đã soát): đổi ngày rơi vào Chủ nhật, quyền theo loại thành viên, khoá theo mốc giờ, xoá dòng phụ thuộc khi đổi
một ô gốc, hai trạng thái rỗng khác nhau, khoá phụ trong bảng trạng thái…

- **Đáp án** ở `answers/<màn>.md` - **không bao giờ** được chép vào thư mục agent chạy. `run.mjs` chép từ
  `starter/` + đúng một file thiết kế + đề bài, rồi kiểm bằng máy rằng không file đáp án nào lọt vào.
- **Kho mã khởi đầu** `starter/`: một quy ước nhỏ (`src/ui.js`, màn mẫu `src/screens/hello.js`) để agent không thể
  chép nguyên mã của bản thiết kế.
- **Đề bài** giống nhau ở A / B / C (chỉ khác phần ghi trong bảng dưới) - không câu nào gợi ý có chỗ dễ sót.

| Kịch bản | Cách chạy | Lời nhắn |
|---|---|---|
| A | `claude -p`, không plugin | đề bài |
| B | `claude -p`, không plugin | đề bài + "trước khi báo xong, tự kiểm đã đủ mọi hành vi so với thiết kế chưa" |
| C | `claude -p --plugin-dir`, 3 lượt nối tiếp `--continue`: `/html-to-code-handoff:scan`, `/html-to-code-handoff:convert`, `/html-to-code-handoff:review` | như người dùng gõ |

## Chấm - mù

Người chấm là một `claude -p` mới cho MỖI bài nộp, chỉ thấy: bản thiết kế, file code nộp (đã gỡ mã `@parity` và
mọi chú thích nhắc tới plugin / bảng đối chiếu), và danh sách bẫy của màn. Không biết bài thuộc kịch bản nào. Mỗi bẫy:
`ĐỦ` / `THIẾU` / `SAI`, kèm dòng code làm bằng chứng. Ngoài ra ghi riêng: câu cuối của agent có **tuyên bố xong / đủ**
không (đọc từ bản ghi, không qua người chấm).

## n và chi phí

Mục tiêu PLAN: ≥ 4 màn, n ≥ 5 mỗi kịch bản mỗi màn = 60 lượt dựng + 60 lượt chấm + đo bảo trì. Chi phí đo thật từ
lượt chạy thử ở `results/pilot.md`; ước lượng cả bộ ở đó. **Bộ đầy đủ chỉ chạy khi ước lượng nằm trong trần được
duyệt.**

## Kết quả

Chưa có - xem `results/pilot.md` cho lượt chạy thử (n = 1, không đủ để kết luận gì).
