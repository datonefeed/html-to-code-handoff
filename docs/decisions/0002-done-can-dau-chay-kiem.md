# 0002 - `DONE` cần dấu đã chạy kiểm; `review` không ghi đè trạng thái khi không có bằng chứng

- **Ngày:** 2026-12-03
- **Trạng thái:** đã quyết, đã làm (v0.3.0)

## Bối cảnh

Một lượt dùng thử độc lập (lượt 5) đi đúng vòng `scan → convert → review`:

1. `convert` dặn: chạy `npm test`, xanh thì đổi 13 dòng nhóm 1 sang `DONE`.
2. Người dùng chạy: 48/48 xanh, đổi 13 dòng sang `DONE`.
3. `review` không chạy lại được bộ kiểm, hạ cả 13 dòng về `TODO`, và ghi "13 dòng đang mang `DONE`
   nhưng **chưa từng chạy kiểm**".

Đây là lỗi **nặng**: một lệnh của plugin ghi đè dữ liệu người dùng vừa ghi, và nói sai về họ. Gốc:

- bảng không có chỗ nào ghi "đã chạy kiểm" - bằng chứng duy nhất là chữ `DONE`;
- Danh sách lệch vẫn ghi 13 dòng "chờ chạy kiểm" sau khi đã đổi, và `review` đọc nó như sự thật;
- `TODO` nghĩa là "chưa ai làm" ở mọi trang tài liệu, còn `convert` nói "chưa chạy kiểm thì `BLOCKED`" -
  ba skill nói ba cách.

Đồng thời, lượt dùng thử 1 cho thấy chiều ngược lại: người dựng đánh `DONE` 33 dòng khi chưa chạy được
bài kiểm nào, và một bài đỏ lọt tới cuối. Sửa V4 không được mở lại lỗ đó.

## Phương án

| | Phương án | Ghi đè dữ liệu người dùng? | Xanh giả khi `DONE` tự khai? |
|---|---|---|---|
| A | `review` không bao giờ hạ `DONE`; `check-parity` NHẮC khi `DONE` còn ở Danh sách lệch | không | còn - cổng tin chữ `DONE` |
| B | Trường `Chạy kiểm` + cổng đòi trường đó + `review` hạ `DONE` thiếu trường về `BLOCKED` | **có** (hạ về `BLOCKED`) | không |
| C | Chỉ sửa chữ `review`: đổi trạng thái khi có bằng chứng; không chạy được thì giữ, chỉ báo | không | còn - cổng tin chữ `DONE` |
| **D** | Trường `Chạy kiểm` + cổng đòi trường đó + luật bằng chứng của C (không hạ, không `TODO`) | **không** | **không ở cổng** |

## Quyết định (D)

- Thêm dòng tuỳ chọn `| Chạy kiểm | <lệnh> · <kết quả> · <tên> - <YYYY-MM-DD> |` vào bảng thông tin.
  `scan` sinh sẵn `(chưa chạy)`; trống, `-`, `TODO`, "chưa…" là chưa chạy. Không đổi version hợp đồng
  (bảng cũ vẫn đọc được y như trước).
- `check-parity`: có `DONE` mà trường trống → **NHẮC** (kể cả `--quiet`); với `--require-done` → **LỖI**.
  `DONE` mà vẫn còn ở Danh sách lệch → **NHẮC** (danh sách đã cũ).
- `review`: chỉ đổi trạng thái khi có bằng chứng (cặp dòng "thiết kế ↔ code", hoặc bài kiểm **đỏ chạy
  trong phiên**). **Không bao giờ** đổi thành `TODO`. Không chạy được bài kiểm thì **giữ nguyên** và báo:
  dựa trên lần chạy đã ghi, hoặc liệt kê "DONE chưa có bằng chứng chạy kiểm". Mọi lần đổi ghi
  `trước → sau, bằng chứng`.
- `convert`: chạy xanh thì ghi trường `Chạy kiểm`; lời dặn cuối gồm đủ ba việc - chạy, đổi `DONE` **và**
  ghi trường, xoá mục "chờ chạy kiểm".

## Lý do, theo thứ tự tiêu chí

1. **Không xanh giả, không mất dữ liệu:** tiêu chí này có hai vế và hai phương án B, C mỗi bên chỉ giữ
   được một vế. D giữ cả hai: dữ liệu người dùng không bị ghi đè khi không có bằng chứng (sửa đúng V4);
   chữ `DONE` tự khai không qua được cổng `--require-done` (giữ bài học lượt 1) - chặn ở cổng thay vì
   chặn bằng cách sửa bảng của người dùng.
2. **Có số đo:** sáu bài kiểm mới; năm phép kiểm ngược (tắt từng nhánh) đều làm bài kiểm đỏ.
3. **Giá trị / công sức:** một bộ đọc dòng dùng chung với `Người duyệt` đã có; không cơ chế mới.
4. **Đơn giản hơn thắng:** D đơn giản hơn B (không có nhánh "hạ về BLOCKED kèm ghi chú trạng thái cũ").
5. **Rút lại được:** trường là tuỳ chọn; gỡ đi thì mọi bảng vẫn đọc được.

## Bất đồng còn lại

- **Người bảo trì mã nguồn mở và QA đối kháng** muốn `review` hạ `DONE` thiếu trường về `BLOCKED` (ghi
  "trước: DONE") khi không chạy được bài kiểm - để chính bảng, không chỉ cổng, nói đúng sự thật. Không
  chọn: đó vẫn là ghi đè dữ liệu người dùng mà không có bằng chứng sai, đúng loại lỗi đang sửa; và cổng
  đã đỏ ở trường hợp đó.
- **Người phản biện** giữ ý kiến: trường `Chạy kiểm` cũng là tự khai, và có thể cũ (ghi xong rồi code đổi).
  Đúng - nó chỉ nâng "chữ DONE trần" thành "lời khai có lệnh và ngày, kiểm lại được". Nối trường đó với
  một lần chạy CI thật chưa làm ở v0.3.0; ghi ở `docs/known-issues.md`.

## Cách kiểm quyết định này

- `node --test tests/check-parity.test.mjs`: các bài "DONE mà chưa ghi | Chạy kiểm |…", "readTestRun…",
  "dòng DONE vẫn còn ở Danh sách lệch…".
- Chạy `/html-to-code-handoff:review` không cấp quyền chạy bài kiểm, trên một bảng có `DONE` và trường
  `Chạy kiểm` đã điền: không dòng nào về `TODO`, không dòng nào bị hạ khi không có cặp dòng làm bằng chứng.

## Cách ra quyết định

Hội đồng soát bốn vai, hai vòng; người chủ trì quyết theo tiêu chí sau khi lập trường hội tụ phần lớn.
