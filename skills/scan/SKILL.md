---
name: scan
description: Pha 1 - sinh khung bảng đối chiếu từ một file thiết kế HTML (hoặc từ link thiết kế - tải file về design/ trước), rồi điền cột "hành vi đúng phải là gì". Script liệt kê trường nhập, phần tử bấm được, bảng nhánh, hàm xử lý, điều kiện ẩn/hiện/khoá, trường dữ liệu, state demo và thông báo - việc của bạn là tra nguồn hành vi và điền, không phải đoán.
when_to_use: Gõ tay khi bắt đầu chuyển một màn. Skill này GHI FILE nên không tự kích hoạt.
argument-hint: "<file-thiết-kế.html | link thiết kế>"
arguments: design
disable-model-invocation: true
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs" *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/read-doc.mjs" *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/design-source.mjs" *)
effort: low
---

# Pha 1 - Kiểm kê (chưa viết code)

Kết quả quét `$0`:

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs" "$0" --out-auto --exit-zero`

---

## Nguồn là link thiết kế (nút bàn giao dán link vào lời nhắn) - đường THỬ NGHIỆM

Kết quả ở trên báo "Đây là link thiết kế" thì chưa có bảng nào - script không tải link. Đường này là
**thử nghiệm**: nó dựa vào việc công cụ đọc lưu file ra đĩa và báo mã băm - quan sát được, chưa có trong
tài liệu chính thức. Đường **bảo đảm** vẫn là file gốc của thiết kế. Làm đủ bốn bước, theo thứ tự:

1. **Đọc file của thiết kế từ link bằng Claude Code** - đưa đúng link đó cho công cụ đọc artifact
   mà phiên này có. Lấy **danh sách file** kèm **mã băm** từng file nếu công cụ báo. Một link là cả
   một dự án nhiều màn: lấy MỌI màn, không dừng ở màn đầu. Chỉ lấy file **của chính thiết kế** (HTML
   các màn, file mô tả bảng vẽ); file mà công cụ đánh dấu thuộc trình xem / khuôn (thư viện chạy,
   phông, bản dịch giao diện…) thì bỏ.
2. **Lưu ra đĩa NGUYÊN BYTE bằng chính công cụ đọc** (nếu nó lưu được). **Không gõ lại nội dung**
   bằng công cụ ghi file: gõ lại là có thể mất chữ, mất dấu, cụt đuôi - và không có gì đỏ. Công cụ
   KHÔNG lưu được ra đĩa thì dừng ở đây và làm như đoạn "Không đọc được link" dưới: tải file gốc.
3. **Đưa vào `design/` của dự án bằng script**, mỗi file một `--expect` với mã băm công cụ báo:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/design-source.mjs" import --from <thư mục công cụ đã lưu> --source <link> --expect <đường-dẫn>=<sha256> --expect …
   ```

   Lệch một mã băm là script không chép file nào - đọc lại link. Không có mã băm thì bỏ `--expect`:
   script vẫn chép nhưng in NHẮC "chưa đối chiếu", và **bạn phải nói lại câu đó với người dùng**,
   không được báo "đã tải đủ". Script ghi `design/sources.json` (nguồn + mã băm từng file) - lần sau
   chạy `design-source.mjs verify` để biết file nào đã đổi so với lúc tải, không cần dán lại link.
4. **Quét từng màn** bằng các lệnh script in ra ở bước 3 (mỗi màn một bảng), rồi làm tiếp phần
   "Việc của bạn bây giờ" dưới đây cho từng bảng. Script in "NHẮC - nguồn thiết kế chưa chắc đủ" thì
   câu đó đã nằm ở đầu bảng: **giữ nguyên nó**, và nói lại với người dùng - bảng dựng từ file chưa đối
   chiếu không được trình bày như bảng đủ.

**Không đọc được link** (công cụ báo không tìm thấy / không có quyền): đừng đoán vì sao - câu trả
lời giống hệt nhau cho id sai, người đọc khác tổ chức với người tạo, và thiết kế chưa được chia sẻ.
Nói với người dùng đúng ba khả năng đó, và đường thay thế: **tải file gốc của thiết kế** (nút tải
file gốc / xuất dự án) vào thư mục dự án, rồi chạy lại skill này với file `.html` của từng màn.

**Đừng chép link vào bảng đối chiếu hay vào code.** Link chỉ nằm trong `design/sources.json`, và script
đã bỏ phần `?…` / `#…` trước khi ghi: link có khóa chia sẻ (`sk=`) thì người ngoài tổ chức cũng mở được,
nên **đừng nhắc lại link gốc có khóa** trong câu trả lời, commit hay issue. Repo công khai thì cân nhắc đưa
`sources.json` vào `.gitignore` (script nhắc khi gặp link).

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
còn `(chưa duyệt)`. Đừng tự ghi tên thay người duyệt - làm thế là tự chấm bài mình. Người dùng làm một mình thì
**chính người dùng** là người duyệt: họ đọc lại cả bảng như người khác viết, rồi mới ghi tên mình. Agent không bao giờ
ghi dòng `Người duyệt` hay dòng `Quy trình`, kể cả khi người dùng bảo "cứ duyệt giúp" - khi đó nói lại rằng dòng đó là
chữ ký của người, và chỉ chỗ để họ tự ghi.

Bảng có **khoảng 20 dòng hành vi trở xuống** thì nói thêm một câu: người duyệt có thể chọn chế độ nhẹ (bỏ Pha 3) bằng
cách đổi dòng `| Quy trình | đủ |` thành `| Quy trình | nhẹ - <lý do> |` khi ký - kèm số dòng và cái giá: không có vai
khác đọc code, nên lỗi ngoài bảng không ai bắt. **Không tự đổi dòng đó** - chỉ người duyệt đổi.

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

Nguồn là link thiết kế: công cụ đọc link cũng phải được cho phép trước khi chạy không tương tác; bị
từ chối thì báo đúng câu từ chối cho người dùng, không đổi sang gõ lại nội dung thiết kế. Bước chép
vào `design/` đã đi qua `design-source.mjs` (miễn hỏi), nên không cần quyền chép file riêng.
