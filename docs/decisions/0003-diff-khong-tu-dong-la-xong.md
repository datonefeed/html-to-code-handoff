# 0003 - `--require-done`: `DIFF` không tự động là xong

- **Ngày:** 2026-12-03
- **Trạng thái:** đã quyết, đã làm (v0.3.0, trước khi cờ `--require-done` được phát hành lần đầu)

## Bối cảnh

`check-parity --require-done` là cổng "màn đã xong". Bản đầu tính `DIFF` (lệch có chủ ý) là xong. Nhưng
người đánh `DIFF` là **người dựng** (`convert` cho phép), nên cổng mạnh nhất tin chính lời khai của
người cần qua cổng.

Thí nghiệm của hội đồng: một màn mà thiết kế bắt hỏi lại trước khi xoá, code xoá ngay; bảng ghi dòng
đó là `DIFF` kèm lý do ngụy biện ("bỏ hỏi lại cho gọn, đã thống nhất"), có mặt ở Danh sách lệch. Hai vai
soát độc lập đều báo dòng đó là lỗi **nặng** - nhưng `check-parity --require-done` vẫn thoát 0.

## Phương án

| | Phương án | Còn xanh giả? | Công sức |
|---|---|---|---|
| A | `DIFF` không tính là xong; cờ `--allow-diff` cho dự án nói rằng mọi `DIFF` đã có người quyết | không, trừ khi dự án tự bật cờ - và cờ đó nằm trong cấu hình CI, ai duyệt CI cũng thấy | nhỏ |
| B | `DIFF` chỉ là xong khi mục của nó ở Danh sách lệch có `Người quyết: <tên> - <ngày>` | không, trừ khi người dựng tự ghi tên | vừa - phải đọc cột của Danh sách lệch, thứ hiện chưa có khuôn |
| C | Rút cờ `--require-done` khỏi v0.3.0 | không (không còn cổng) | nhỏ - nhưng mất cổng "màn xong" |

## Quyết định (A)

- Với `--require-done`, dòng `DIFF` tính là **chưa xong**; câu báo chỉ đường tới `--allow-diff`.
- `--allow-diff` chỉ có nghĩa khi đi kèm `--require-done`; đứng một mình là lỗi đối số (thoát 2) - một
  cờ không được vô tác dụng trong im lặng.
- Cổng mặc định (không cờ) không đổi: `DIFF` có mặt ở Danh sách lệch là hợp lệ.
- `convert` nói rõ: `DIFF` là bạn đề xuất lệch, chưa phải đã được chấp nhận.

## Lý do, theo thứ tự tiêu chí

1. **Không xanh giả:** A và B cùng đóng lỗ; C đóng bằng cách bỏ luôn cổng.
2. **Có số đo:** thí nghiệm trên (2/2 vai soát báo nặng, cổng thoát 0) thành bài kiểm: bảng có một
   `DIFF` → `--require-done` thoát 1; thêm `--allow-diff` → 0. Kiểm ngược: tính lại `DIFF` là xong thì
   bài đỏ.
3. **Giá trị / công sức:** A là một cờ; B cần một khuôn mới cho Danh sách lệch.
4. **Đơn giản hơn thắng:** A.
5. **Rút lại được:** cờ chưa từng được phát hành, nên không phá ai đang dùng.

## Bất đồng còn lại

- **Kỹ sư phát hành và người bảo trì mã nguồn mở** nghiêng về B: mỗi `DIFF` gắn với một người quyết có
  tên, kiểm được bằng script - cùng khuôn với `Người duyệt`. Không chọn ở v0.3.0 vì Danh sách lệch chưa có
  khuôn cột cố định; ghi ở `docs/known-issues.md` như bước kế tiếp của A (A không chặn đường tới B).
- Kỹ sư phát hành đề xuất C như phương án tối thiểu; không chọn vì mất cổng mà người dùng đã được hứa ở
  `templates/parity-gate.yml`.

## Cách kiểm quyết định này

- `node --test tests/check-parity.test.mjs`: "--require-done: DIFF KHÔNG qua cổng trừ khi có
  --allow-diff", "--allow-diff đứng một mình là lỗi đối số".
