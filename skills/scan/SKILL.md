---
name: scan
description: Pha 1 - sinh khung bảng đối chiếu từ một file thiết kế HTML, rồi điền cột "hành vi đúng phải là gì". Script liệt kê trường nhập, phần tử bấm được, bảng nhánh, hàm xử lý, điều kiện ẩn/hiện/khoá, trường dữ liệu, state demo và thông báo - việc của bạn là tra nguồn hành vi và điền, không phải đoán.
when_to_use: Gõ tay khi bắt đầu chuyển một màn. Skill này GHI FILE nên không tự kích hoạt.
argument-hint: "<file-thiết-kế.html>"
arguments: design
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs" *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/read-doc.mjs" *)
effort: low
---

# Pha 1 - Kiểm kê (chưa viết code)

Kết quả quét `$0`:

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs" "$0" --out-auto --exit-zero`

---

## Việc của bạn bây giờ

Bảng ở trên mới là **khung**: script biết màn có những gì, nó **không** biết mỗi thứ phải làm gì.
Cột `Hành vi đúng phải là gì` đang trống. Điền nó.

### 1. Mở đúng nguồn hành vi

| File thiết kế dạng nào | Đọc |
|---|---|
| HTML có `<script>` mang luật (bản mẫu sống) | [source-embedded-behaviour.md](../../references/source-embedded-behaviour.md) |
| HTML tĩnh, luật nằm trong thuộc tính và chữ hiển thị | [source-static-mockup.md](../../references/source-static-mockup.md) |
| Chỉ có ảnh chụp màn hoặc file công cụ thiết kế | [source-image-only.md](../../references/source-image-only.md) |

### 2. Điền từng dòng, theo thứ tự ưu tiên

1. **Bảng nhánh trước tiên.** Mỗi khoá là một biến thể phải phủ. Script đã đếm khoá cho bạn - đây
   là chỗ duy nhất máy biết thứ người hay quên.
2. **Điều kiện ẩn / hiện / khoá.** Mỗi điều kiện sinh ra ít nhất hai trạng thái phải mở được.
3. **Thông báo và câu hỏi lại.** Mỗi câu trong thiết kế là một hành vi, kể cả câu ngắn.
4. **Trường nhập.** Bắt buộc? chỉ đọc khi nào? kiểm tra dữ liệu ra sao?

Kỹ thuật chi tiết: [behaviour-inventory.md](../../references/behaviour-inventory.md). Màn nối màn:
[cross-screen.md](../../references/cross-screen.md).

### 3. Không để ô trống - và `TODO` là trạng thái TẠM

Chưa biết thì ghi `TODO` kèm **câu hỏi cụ thể**, đừng đoán rồi ghi như đã biết. Một dòng `TODO` có
câu hỏi rõ là kết quả tốt ở pha này; một dòng điền bừa là một lỗi được cất đi chỗ khuất.

**Suy ra không phải là đọc được.** Ghi vào cột hành vi chỉ những gì mã thiết kế THẬT SỰ làm. Một
hàm được khai mà không được gọi ở đâu, một chú thích nói "từ 1 đến 30 ngày" mà code không kiểm -
đó là câu hỏi, không phải hành vi: ghi `TODO` và trích đúng dòng làm bạn nghi. Một người dùng thử
độc lập thấy bảng ghi "chỉ đọc khi `isReadOnly()`" cho bốn ô, trong khi hàm đó không được gọi ở
đâu trong thiết kế - một suy đoán đội lốt sự thật, đúng thứ Pha 3 sẽ phải mất công gỡ ra.

Nhưng `TODO` là chỗ **đỗ tạm**, không phải chỗ đến:

| Lúc nào | `TODO` nghĩa là gì | `check-parity.mjs` |
|---|---|---|
| đang ở Pha 1 | "đang chờ người trả lời câu hỏi tôi ghi ở đây" | chạy với `--allow-todo` |
| trước khi coi màn là xong | **không được còn dòng nào** | `TODO` là đỏ |

Điền xong thì kiểm khuôn bảng (TODO chưa tính là lỗi ở pha này):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" parity-<tên-file-thiết-kế>.md --allow-todo
```

Câu hỏi có câu trả lời rồi thì dòng đó đổi sang trạng thái thật. Câu hỏi **chưa có** câu trả lời mà
vẫn phải dựng tiếp thì đổi sang `BLOCKED` và ghi vào Danh sách lệch - `BLOCKED` nói "đang chờ
người khác", còn `TODO` chỉ nói "chưa ai đụng tới".

### 4. Dừng lại cho người xem

Bảng đã điền phải được người duyệt **trước khi viết dòng code đầu tiên**. Bảng sai thì code sai
theo, và lúc đó sửa đắt gấp nhiều lần.

Người duyệt xong thì **chính họ** ghi `<tên> - <YYYY-MM-DD>` vào dòng `| Người duyệt | (chưa duyệt) |`
ở đầu bảng. Pha 2 kiểm dòng đó bằng script (`check-parity --require-review`) và không chạy khi nó
còn `(chưa duyệt)`. Đừng tự ghi tên thay người duyệt - làm thế là tự chấm bài mình. Làm một mình thì **bạn** là người
duyệt: đọc lại cả bảng như người khác viết, rồi mới ghi tên mình.

---

### 5. Bảng này nằm ở đâu, và có nên vào git không

`--out-auto` ghi `parity-<tên-file-thiết-kế>.md` vào **thư mục làm việc hiện tại**, không phải
cạnh file thiết kế. Thích chỗ khác thì dùng `--out <đường dẫn>`.

Bảng là hiện vật của dự án **bạn**: nó ghi lại vì sao màn này phải làm thế, và nó đáng vào git -
đặt trong thư mục tài liệu thiết kế thì hợp hơn là để ở gốc kho. Không muốn vào git thì thêm một
dòng `parity-*.md` vào `.gitignore` của bạn, nhưng khi đó nhớ là người sau sẽ phải lập lại từ đầu.

Script **không ghi đè** một bảng đã có hành vi điền tay (cần `--force`) - cột đó là công đọc thiết
kế, không phải thứ sinh lại được.

---

## Rồi sang Pha 2

```
/html-to-code-handoff:convert <tên-màn>
```

## Nếu thiết kế không phải HTML

Script chỉ đọc HTML. Ảnh chụp màn hoặc file công cụ thiết kế thì chép
[templates/parity-table.md](../../templates/parity-table.md) và điền tay - cách suy ra hành vi từ
ảnh nằm ở [source-image-only.md](../../references/source-image-only.md).

## Giới hạn của bộ dò

Nó dò **mẫu chuỗi**, không phân tích cú pháp. Nó bỏ sót gì và khi nào đừng tin nó:
[limitations.md](../../references/limitations.md). Bảng nó sinh ra là **sàn**, không phải trần -
thêm dòng khi bạn thấy thứ nó không thấy. **Dòng thêm đánh số TIẾP** (bảng tới `M33` thì dòng mới
là `M34`), không chèn hậu tố kiểu `M4b` - mã sai khuôn thì `check-parity` báo lỗi và không đếm
dòng đó, và mã truy vết `@parity` trong code cũng phải theo đúng khuôn này.

---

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
