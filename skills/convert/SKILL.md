---
name: convert
description: Pha 2 - dựng code bám theo bảng đối chiếu đã điền, và ghi mọi chỗ cắt vào Danh sách lệch thay vì bỏ im. Năm luật cứng - không cắt mục nào mà không ghi lại, chuyển hết hành vi chứ không chỉ markup, dữ liệu mẫu phủ mọi nhánh, ghép bằng thành phần và biến thiết kế sẵn có, chưa chạy kiểm thì chưa được đánh DONE.
when_to_use: Gõ tay sau khi bảng đối chiếu đã được người duyệt. Skill này GHI CODE nên không tự kích hoạt.
argument-hint: "<tên-màn> (phải có parity-<tên-màn>.md)"
arguments: screen
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/read-doc.mjs" *)
effort: high
---

# Pha 2 - Dựng theo bảng

Vào việc này chỉ khi `parity-$0.md` đã **được người duyệt** - nghĩa là dòng `| Người duyệt | … |`
trong bảng thông tin đã có tên và ngày, không còn `(chưa duyệt)`. Script kiểm điều đó, không phải
bạn đoán:

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" "parity-$0.md" --allow-todo --allow-missing --require-review --exit-zero`

- Có **bất kỳ dòng `LỖI` nào** ở phần chèn trên - chưa duyệt, sai hợp đồng, bảng hỏng: DỪNG, đừng
  dựng trên một bảng mà công cụ đã nói là không đọc được. Phần chèn dùng `--exit-zero` nên nó luôn
  "thoát 0" - đọc chữ `LỖI`, đừng nhìn mã thoát.
- Riêng **`LỖI … chưa được duyệt`** hoặc **`chưa có dòng | Người duyệt`**: Nhờ người duyệt
  bảng ghi `<tên> - <YYYY-MM-DD>` vào dòng đó, rồi gọi lại lệnh này. Đừng tự ghi tên thay họ.
- Không đọc được file: chưa có bảng. Quay lại `/html-to-code-handoff:scan <đường-dẫn-file-thiết-kế>`
  (ví dụ `design/$0.html`) - `scan` nhận **đường dẫn file**, không nhận tên màn.

Đọc `parity-$0.md` trước khi viết dòng đầu tiên. Bảng là hợp đồng; code bám bảng, không bám trí nhớ.

---

## Năm luật cứng

**1. Không cắt mục nào mà không ghi vào Danh sách lệch.**
Làm không được (phía máy chủ chưa có, thư viện thiếu, chờ câu trả lời) thì **giữ nguyên giao diện**,
gán tạm, và ghi một dòng: mã dòng trong bảng → lý do → xử lý tạm. Đổi trạng thái dòng sang `DIFF`
(cắt có chủ ý) hoặc `BLOCKED` (chờ người khác). **Không tự bỏ.**
`DIFF` là bạn ĐỀ XUẤT lệch, chưa phải đã được chấp nhận: cổng `check-parity --require-done` không
tính `DIFF` là xong cho tới khi dự án thêm `--allow-diff` - tức có người đã quyết các dòng đó.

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

Chú thích trong code và bài kiểm của dự án trỏ về **mã dòng của bảng** (`M12`), không trỏ về số hiệu
luật của skill này ("luật 3", "luật 5") - người đọc dự án không có chỗ nào để tra các số đó.

**5. Chưa CHẠY kiểm thì chưa được đánh `DONE`.**
`DONE` nghĩa là "đã dựng **và đã đối chiếu**". Bài kiểm bạn viết, chưa chạy, chưa chứng minh gì - và
một bài kiểm đỏ mà không ai chạy sẽ đi qua cả Pha 2 lẫn Pha 3, vì người chấm ở Pha 3 chỉ có quyền
đọc. Một người dùng thử độc lập gặp đúng chuyện đó: 20 bài kiểm tự viết, bị từ chối quyền chạy cả
4 lần, vẫn đánh `DONE` 33 dòng, và một bài đỏ lọt qua tới cuối.

- Chạy lệnh kiểm của dự án sau khi dựng, **ghi nguyên văn lệnh và kết quả** vào báo cáo cuối. Số
  liệu trong báo cáo (bao nhiêu file, bao nhiêu bài kiểm) phải **đếm**, không ước: một người dùng
  thử thấy báo cáo ghi "6 file kiểm" trong khi có 8.
  Lệnh phải chạy được thật trên máy này - lệnh bạn ghi vào `package.json` cũng phải được chạy thử.
- Chạy xanh thì ghi bằng chứng vào **dòng `| Chạy kiểm |`** của bảng thông tin:
  `<lệnh> · <kết quả> · <tên> - <YYYY-MM-DD>` (ví dụ `npm test · 48/48 xanh · An - 2026-12-03`).
  Đây là chỗ duy nhất phân biệt "đã chạy" với "tự khai": `check-parity --require-done` đỏ khi có
  `DONE` mà dòng này trống, và `review` dẫn lại nó khi không chạy lại được bộ kiểm.
- **Không chạy được** (bị từ chối quyền, thiếu môi trường): KHÔNG đánh `DONE` cho dòng mà bằng
  chứng duy nhất là bài kiểm đó. Đánh `BLOCKED`, ghi vào Danh sách lệch: mã dòng → "chờ chạy kiểm"
  → đúng lệnh cần chạy. Bảng sẽ không xanh - đúng như sự thật.
  Lời dặn cuối cho người dùng phải đủ **ba việc**, theo đúng thứ tự: chạy lệnh đó; xanh thì đổi các
  dòng sang `DONE` **và** ghi dòng `| Chạy kiểm |`; rồi **xoá** các mục "chờ chạy kiểm" của chúng khỏi
  Danh sách lệch. Thiếu việc thứ ba thì danh sách cũ còn đó, và người đọc sau tin nó.
- Chạy `claude -p` thì lệnh kiểm của dự án mặc định bị từ chối. Gói **không** tự cấp quyền chạy
  code của dự án; người dùng cấp bằng `--allowedTools`, ví dụ `--allowedTools "Bash(npm test *)"`.

---

## Màn đã có code rồi

Làm **chế độ bổ sung**, không dựng lại từ đầu: giữ nguyên phần đang chạy đúng, chỉ vá chỗ lệch, và
đánh dấu mỗi chỗ lệch là `MISSING` (lỗi, phải sửa) hay `DIFF` (cố ý).
[existing-screen.md](../../references/existing-screen.md).

---

## Gắn mã truy vết khi dựng

Mỗi khi dựng xong đoạn logic ứng với **một dòng bảng**, gắn mã của dòng đó vào ngay trên đoạn ấy:

```js
// @parity: M12
function onRemoveRow(id) { … }
```

Mã chính là giá trị ở cột `#` của bảng - `M12`, hoặc mã riêng của dự án như `BEH-12`. Gắn vào
**đoạn logic**, không gắn vào markup: thứ bảng kiểm kê là hành vi.

Vì sao đáng gắn: sáu tháng sau, không ai nhớ dòng `M12` tương ứng với đoạn nào. Lúc đó bảng và code
trôi khỏi nhau trong im lặng - ai đó xoá một dòng khỏi bảng, hoặc xoá một đoạn code, và không có gì
đỏ. Có mã thì `check-parity.mjs --trace <thư mục code>` đối chiếu được **hai chiều**:

- code mang mã mà bảng không có dòng đó → **LỖI** (dòng đã bị xoá khỏi bảng, code vẫn trỏ vào);
- dòng `DONE` không có mã nào trong code → **NHẮC** (chưa gắn, hoặc code đã bị xoá).

Mã là **tuỳ chọn**. Không gắn thì mọi thứ khác vẫn chạy như cũ; chỉ mất phép đối chiếu này. Đừng
gắn mã cho dòng còn `TODO` / `BLOCKED` / `MISSING` - chúng chưa có code hoàn chỉnh để mà trỏ tới.

## Trước khi báo xong

Rà [templates/missing-behaviour-checklist.md](../../templates/missing-behaviour-checklist.md) - 12
chỗ hay thiếu ở mọi dự án. Mục nào không chắc thì **để trống và nói ra**; để trống một ô trung thực
đáng giá hơn mười ô tích cho đủ.

Rồi chạy:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" parity-$0.md
```

Script đỏ khi: còn dòng `TODO` · còn dòng `MISSING` (việc phải sửa) · dòng `DIFF`/`BLOCKED` không có
mặt ở Danh sách lệch (cắt bớt rồi im) · dòng `DONE` mà cột hành vi trống hoặc chỉ có một dấu gạch.

**Xanh ở đây không có nghĩa là màn đã đủ.** Nó chỉ có nghĩa là bảng không còn ô hở. Bản dựng sạch
không chứng minh bản dựng đủ - vì vậy mới có Pha 3.

Muốn phép kiểm này chạy mỗi lần gửi thay đổi, không chỉ lúc nhớ ra: chép
[templates/parity-gate.yml](../../templates/parity-gate.yml) vào `.github/workflows/` của **dự án
người dùng** (và chép cả `scripts/check-parity.mjs` vào kho của họ - máy chạy CI không có plugin).

---

## Rồi sang Pha 3

```
/html-to-code-handoff:review $0
```

Đừng tự chấm bài mình. Lý do: [two-roles.md](../../references/two-roles.md).

### Trừ khi bảng chọn quy trình nhẹ

Phần chèn ở đầu skill có dòng **`NHẮC Quy trình nhẹ`** nghĩa là người duyệt đã ghi `| Quy trình | nhẹ … |` khi ký bảng
- họ chọn bỏ Pha 3 cho màn nhỏ này. Khi đó:

1. Năm luật cứng ở trên **giữ nguyên**, kể cả luật 5 và cách xử lý chỗ thiết kế tự mâu thuẫn (`BLOCKED` + Danh sách lệch).
2. Trước khi báo, **tự đối chiếu một lượt**: với từng dòng của bảng, chỉ ra đoạn code làm hành vi đó; dòng nào không chỉ ra
   được thì nó là `MISSING`, không phải `DONE`.
3. Báo cuối **không nói "xong"**: liệt kê dòng chưa `DONE`, lệnh kiểm còn chờ chạy, và một câu nói thẳng *"Quy trình nhẹ:
   chưa có vai khác chấm code (Pha 3 bỏ qua theo bảng). Muốn soát thì chạy `/html-to-code-handoff:review $0`."* Không đề
   nghị Pha 3 như bước bắt buộc - người duyệt đã quyết.

Dòng ghi chữ khác `đủ` / `nhẹ` thì phần chèn báo `LỖI` - xử lý như mọi `LỖI` ở trên: DỪNG, nhờ người duyệt sửa. **Không tự
đổi dòng `Quy trình`**, theo chiều nào cũng vậy.

---

**Điền và sửa bảng đối chiếu bằng công cụ Edit**, từng chỗ một. Không tự viết script sửa hàng loạt
(`node -e`, `sed`, PowerShell…): lệnh ngoài chỉ dẫn của skill bị từ chối khi chạy không tương tác, và sửa
hàng loạt bằng mẫu chuỗi dễ ghi đè cột "Hành vi đúng phải là gì" mà người đã điền.

## Khi chạy không tương tác (`claude -p`, CI)

**Gọi mọi script của plugin bằng công cụ Bash, mỗi lần MỘT lệnh đơn** - không ghép bằng `&&`, `;`,
`|`, không `cd` trước, không gọi qua PowerShell. Quyền miễn hỏi của skill này chỉ khai cho lệnh Bash
đơn dạng `node "${CLAUDE_PLUGIN_ROOT}/scripts/…"`; dạng khác bị từ chối khi không ai duyệt. Một người
dùng thử trên Windows mất trắng bước kiểm ngược vì model gọi đúng script đó qua PowerShell.

Thư mục plugin nằm ngoài thư mục làm việc, nên lệnh đọc các liên kết `references/`, `templates/`,
`docs/` ở trên cũng bị từ chối. Khi đó in file ra bằng:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/read-doc.mjs" references/<tên-file>.md
```

Không bỏ qua hướng dẫn rồi đoán - một bước làm thiếu hướng dẫn trông y hệt một bước làm đúng.
