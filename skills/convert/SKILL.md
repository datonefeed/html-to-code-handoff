---
name: convert
description: Pha 2 - dựng code bám theo bảng đối chiếu đã điền, và ghi mọi chỗ cắt vào Danh sách lệch thay vì bỏ im. Bốn luật cứng - không cắt mục nào mà không ghi lại, chuyển hết hành vi chứ không chỉ markup, dữ liệu mẫu phủ mọi nhánh, ghép bằng thành phần và biến thiết kế sẵn có.
when_to_use: Gõ tay sau khi bảng đối chiếu đã được người duyệt. Skill này GHI CODE nên không tự kích hoạt.
argument-hint: "<tên-màn> (phải có parity-<tên-màn>.md)"
arguments: screen
disable-model-invocation: true
effort: high
---

# Pha 2 - Dựng theo bảng

Vào việc này chỉ khi `parity-$0.md` đã **được người duyệt**. Chưa duyệt thì quay lại
`/html-to-code-handoff:scan`.

Đọc `parity-$0.md` trước khi viết dòng đầu tiên. Bảng là hợp đồng; code bám bảng, không bám trí nhớ.

---

## Bốn luật cứng

**1. Không cắt mục nào mà không ghi vào Danh sách lệch.**
Làm không được (phía máy chủ chưa có, thư viện thiếu, chờ câu trả lời) thì **giữ nguyên giao diện**,
gán tạm, và ghi một dòng: mã dòng trong bảng → lý do → xử lý tạm. Đổi trạng thái dòng sang `DIFF`
(cắt có chủ ý) hoặc `BLOCKED` (chờ người khác). **Không tự bỏ.**

Một mục bị bỏ im lặng không có cách nào tìm lại được - đó là toàn bộ lý do skill này tồn tại.

**2. Chuyển hết hành vi, không chỉ markup.**
Markup là vỏ. Dựng đủ mọi trạng thái, nhất là **sửa khác tạo mới**: giá trị điền sẵn, ô bị khoá khi
sửa, luật trùng mã khác nhau giữa hai chế độ.

**3. Dữ liệu mẫu phải phủ mọi nhánh của bảng nhánh.**
Thiếu một nhánh trong dữ liệu mẫu thì nhánh đó không bao giờ hiện ra để ai nhìn thấy - kể cả bạn.
Cách dựng dữ liệu mẫu đủ: [mock-coverage.md](../../references/mock-coverage.md).

**4. Ghép bằng thành phần và biến thiết kế sẵn có.**
Không viết bản thứ hai của một thành phần đã có; không gán màu, khoảng cách, cỡ chữ thẳng vào code.
[code-quality.md](../../references/code-quality.md) · [design-tokens.md](../../references/design-tokens.md).

---

## Màn đã có code rồi

Làm **chế độ bổ sung**, không dựng lại từ đầu: giữ nguyên phần đang chạy đúng, chỉ vá chỗ lệch, và
đánh dấu mỗi chỗ lệch là `MISSING` (lỗi, phải sửa) hay `DIFF` (cố ý).
[existing-screen.md](../../references/existing-screen.md).

---

## Trước khi báo xong

Rà [templates/missing-behaviour-checklist.md](../../templates/missing-behaviour-checklist.md) - 12
chỗ hay thiếu ở mọi dự án. Mục nào không chắc thì **để trống và nói ra**; để trống một ô trung thực
đáng giá hơn mười ô tích cho đủ.

Rồi chạy:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" parity-$0.md
```

Script đỏ khi: còn dòng `TODO` · dòng `DIFF`/`BLOCKED` không có mặt ở Danh sách lệch (cắt bớt rồi
im) · dòng `DONE` mà cột hành vi trống hoặc chỉ có một dấu gạch.

**Xanh ở đây không có nghĩa là màn đã đủ.** Nó chỉ có nghĩa là bảng không còn ô hở. Bản dựng sạch
không chứng minh bản dựng đủ - vì vậy mới có Pha 3.

---

## Rồi sang Pha 3

```
/html-to-code-handoff:review $0
```

Đừng tự chấm bài mình. Lý do: [two-roles.md](../../references/two-roles.md).
