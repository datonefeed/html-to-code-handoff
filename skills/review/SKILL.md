---
name: review
description: Pha 3 - chấm bản dựng bằng một vai KHÁC, không phải vai đã dựng. Giao mỗi màn cho một agent soát riêng chỉ có quyền đọc, không có đường nào ghi file, và không biết vì sao Builder đã cắt chỗ nào. Trả về chỗ hở kèm bằng chứng theo cặp "dòng thiết kế ↔ dòng code", rồi gom thành một bảng.
when_to_use: Sau khi đã dựng xong một màn hoặc một lô màn, hoặc khi cần rà một màn đã có code xem có thiếu gì so với bản thiết kế. Cũng dùng khi người dùng hỏi "màn này đã đủ chưa", "có thiếu gì so với thiết kế không".
argument-hint: "<tên-màn> hoặc nhiều tên cách nhau bởi dấu cách"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/trio-hint.mjs" *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/read-doc.mjs" *)
effort: high
---

# Pha 3 - Chấm bằng một vai khác

<!-- Gợi ý bước tiếp theo, tính sẵn lúc nạp skill. Không có lời gợi ý nào = người dùng đã tắt. -->
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/trio-hint.mjs" --next rules-to-tests --why "một lỗi lặp lại" --exit-zero`

Agent tự chấm bài mình **luôn** nói đủ. Không phải vì nó nói dối - mà vì nó đang đọc lại ý định của
chính nó, không đọc code. Vì sao khoảng cách này là bắt buộc:
[two-roles.md](../../references/two-roles.md).

> **Luật đầu tiên của pha này, áp cho chính bạn.**
> Nếu không mở được agent `parity-auditor` - không có công cụ sinh agent, plugin chưa nạp, hay vì
> bất cứ lý do gì - thì **DỪNG và báo**: *"Pha 3 chưa chạy được vì không mở được vai soát."*
>
> **Đừng tự chấm rồi gọi đó là Pha 3.** Phiên này có `Write`, `Edit`, `Bash`, và nó vừa dựng (hoặc
> vừa đọc) chính đoạn code đang cần chấm. Không có khoá nào của Claude Code ép pha này đi qua vai
> soát - chỉ có luật này. Một Pha 3 giả còn tệ hơn không có Pha 3, vì sau đó người ta tin là đã
> soát rồi.

**Gọi agent ở TIỀN CẢNH** - chờ nó trả lời ngay trong lượt này, đừng cho chạy nền. Quyền miễn hỏi của
skill chỉ có hiệu lực trong lượt đã gọi skill; agent chạy nền trả kết quả ở lượt SAU, và lúc đó
lệnh script ở bước cuối bị từ chối khi không ai duyệt (`claude -p`, CI). Một người dùng thử gặp
đúng chuyện đó: bước `check-parity` cuối Pha 3 và lần `rule-lint` chạy lại đều không chạy được.

---

## Làm gì

Với **mỗi** màn trong `$ARGUMENTS`, mở một agent `parity-auditor` riêng. Nhiều màn thì mở **song
song, trong cùng một lượt** - các màn độc lập nhau, không có lý do chạy nối đuôi.

Mỗi agent nhận đúng **ba đường dẫn** và **không gì khác**:

```
1. file thiết kế của màn
2. file (hoặc thư mục) code của màn
3. parity-<màn>.md
```

Kèm theo bản mẫu giao việc: [templates/prompt-auditor.md](../../templates/prompt-auditor.md).

**Không đưa cho nó:** lý lẽ của Builder, Danh sách lệch, lịch sử phiên dựng, hay câu "chỗ này cố ý
để vậy". Biết là mất khoảng cách - và mất khoảng cách là mất toàn bộ giá trị của pha này.

---

## Vì sao là agent riêng, không phải `context: fork`

Cả hai cách đều cho ngữ cảnh sạch. Khác nhau ở **quyền**:

| | Thấy lịch sử phiên? | Ghi được file? |
|---|---|---|
| `context: fork` + `agent: Explore` | không | **có** - `Explore` vẫn có `Bash`, mà `Bash` ghi được |
| `agents/parity-auditor.md` | không | **không** - chỉ `Read, Grep, Glob` |

Vai soát phải **không có đường nào** sửa thứ nó đang chấm, kể cả đường vòng qua shell. Khai trong
`tools:` của file agent là cách duy nhất làm được điều đó: `allowed-tools` ở skill **không hạn chế
công cụ**, nó chỉ miễn hỏi phép (xem [docs/claude-code-features.md](../../docs/claude-code-features.md)).

Hệ quả thực dụng: auditor **không chạy được** `check-parity.mjs`. Đúng như vậy - lệnh đó do phiên
chính chạy, ở bước cuối.

---

## Auditor phải trả về gì

Một dòng cho mỗi chỗ hở, và mỗi dòng phải có **cặp dòng**:

```
| mã | chỗ hở | thiết kế | code | mức |
|----|--------|----------|------|-----|
| B3 | bảng nhánh thiếu khoá REJECTED | design/x.html:72 | code/x.js:14 | nặng |
```

Không có cặp dòng thì không nhận - "hình như thiếu phần xử lý lỗi" là ý kiến, không phải phát hiện.

Mức: **nặng** (sai luật, mất dữ liệu, hở quyền) · **vừa** (thiếu trạng thái, thiếu thông báo) ·
**nhẹ** (chữ, khoảng cách).

---

## Gom kết quả

1. Gộp mọi phát hiện vào **một** bảng, sắp theo mức rồi theo màn.
2. Mỗi phát hiện ánh xạ về một dòng trong `parity-<màn>.md`. Đổi trạng thái theo **luật đổi trạng
   thái** ngay dưới: dòng đang `TODO` / `DONE` thành `MISSING` khi có bằng chứng. Phát hiện có vẻ là
   lệch **cố ý** thì **không tự đổi** sang `DIFF` - ghi đề xuất vào báo cáo và hỏi người dùng; `DIFF`
   là quyết định của người, không phải của vai chấm.
3. Phát hiện **không** có dòng tương ứng trong bảng là tin xấu hơn cả: bảng đã bỏ sót cả một mục.
   Thêm dòng mới và ghi rõ là bảng đã hở ở đâu.
   Dòng thêm mới **đánh số tiếp** (không `M4b`) và **không bao giờ là `DONE`**: vai chấm chỉ đọc, không
   chạy được gì để xác nhận. Ghi `MISSING` nếu code thiếu, `TODO` kèm câu hỏi nếu chưa rõ - `DONE` là
   việc của người chạy và xem tận mắt ở Pha 4. Một người dùng thử độc lập thấy vai chấm thêm một
   dòng `DONE` không gắn mã `@parity`, và chính `--trace` của bộ công cụ nhắc ngay lập tức.
4. **Vai chấm không chạy được bài kiểm**, nên một bài kiểm đang ĐỎ đi qua Pha 3 mà không ai thấy.
   Sau khi gom bảng, ở phiên chính, chạy lệnh kiểm của dự án và ghi kết quả vào báo cáo - đỏ thì
   dòng `TODO` / `DONE` liên quan là `MISSING`, bất kể auditor đã nói gì (dòng `DIFF` / `BLOCKED`
   thì theo luật ngay dưới: không đổi, chỉ báo).

### Luật đổi trạng thái một dòng đã có - bảng là dữ liệu của người dùng

Trạng thái trong bảng do người dùng (hoặc người dựng) ghi. Đổi nó là ghi đè dữ liệu của họ, nên chỉ
đổi khi có **bằng chứng**, và bằng chứng chỉ có hai loại:

- **một cặp dòng** "thiết kế ↔ code" cho thấy code thiếu hoặc làm khác, hoặc
- **một bài kiểm ĐỎ chạy ngay trong phiên này** (ghi lệnh và dòng báo đỏ).

Cụ thể:

- **Không bao giờ đổi một dòng thành `TODO`.** `TODO` nghĩa là "chưa ai làm" - ghi nó lên một dòng
  người ta đã làm là nói sai về họ.
- **Không hạ `DONE` chỉ vì phiên này không chạy được bài kiểm.** Không chạy được thì **giữ nguyên**
  và nói ra trong báo cáo. Nếu dòng `| Chạy kiểm |` ở bảng thông tin đã có giá trị: "dựa trên lần
  chạy <giá trị đó>, phiên này không chạy lại được". Nếu còn trống: liệt kê các dòng DONE đó dưới
  mục **"DONE chưa có bằng chứng chạy kiểm"** kèm lệnh cần chạy. Cổng `check-parity --require-done`
  đã đỏ ở trường hợp này, nên không cần ghi đè bảng để chặn.
- Có bằng chứng thì đổi thành `MISSING` (hoặc `DIFF` nếu người dùng xác nhận là cố ý).
- **Dòng `DIFF` hoặc `BLOCKED` đã có: không đổi trạng thái.** Với `DIFF`, "code làm khác thiết kế" là
  điều chính dòng đó đã khai - cặp dòng cho thấy lệch không phải bằng chứng là sai. Phát hiện trên
  những dòng này ghi vào báo cáo (ví dụ "M4 đang `DIFF`, vai soát xếp nặng: cần người quyết lại").
- **Không nâng dòng nào lên `DONE`** - kể cả `BLOCKED` "chờ chạy kiểm" khi phiên này chạy bài kiểm
  xanh. Ghi kết quả chạy vào báo cáo và **đề xuất** ba việc cho người dùng làm (giống lời dặn của
  `convert`): đổi các dòng đó sang `DONE`, ghi dòng `| Chạy kiểm |`, xoá mục "chờ chạy kiểm" khỏi Danh
  sách lệch. `DONE` là việc của người chạy và xem tận mắt.
- **Mọi lần đổi** đều ghi trong báo cáo: `mã: trước → sau, bằng chứng`. Đổi mà không ghi là mất dấu.

Một người dùng thử độc lập làm đúng lời `convert` dặn (chạy bộ kiểm, 48/48 xanh, đổi 13 dòng sang
DONE); `review` không chạy lại được nên hạ cả 13 về `TODO` và ghi "chưa từng chạy kiểm". Luật trên
có để chuyện đó không lặp lại.

Rồi chạy, ở phiên chính:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" parity-<màn>.md
```

---

## Pha 4 - việc này chưa xong

Pha 3 đọc. **Pha 4 chạy.** Phần lớn chỗ thiếu chỉ lộ ra khi mở màn và bấm vào, không lộ ra khi đọc -
nhất là trạng thái cũ còn sót lại sau một thao tác. Danh sách trạng thái bắt buộc mở nằm ở cuối bảng
đối chiếu: [state-coverage.md](../../references/state-coverage.md).

Đừng báo "đã xong" khi mới chấm xong phần đọc.

---

## Xuất `DIFF.md` - mang thông tin NGƯỢC về cho thiết kế

Bảng đối chiếu trả lời "code có khớp thiết kế không". Nó **không** trả lời "thiết kế có đúng
không". Mỗi dòng `DIFF` và `BLOCKED` là một lần người dựng gặp thứ thiết kế chưa tính tới - ghi
vào bảng rồi thôi thì bản thiết kế vẫn sai, và màn sau lại dựng theo đúng chỗ sai đó.

Còn ít nhất một dòng `DIFF` hoặc `BLOCKED`, hoặc có ô nào trong bốn trạng thái biên mà thiết kế
không nói gì: chép [templates/DIFF.template.md](../../templates/DIFF.template.md) ra
`DIFF-<tên-màn>.md` và điền.

**`DIFF-<tên-màn>.md` đã có thì KHÔNG chép đè mẫu lên.** File đó có thể đã mang câu trả lời của
người thiết kế, hoặc ghi chú họp - chép mẫu lên là mất. Đọc file đang có, thêm mục cho dòng mới,
cập nhật mục đã đổi, và giữ nguyên mọi chữ người khác đã viết.

Hai mục của file đó:

1. **Chỗ làm khác** - một mục cho mỗi dòng `DIFF` / `BLOCKED`, kèm cặp dòng thiết kế ↔ code, vì
   sao khác, ai quyết, **người dùng sẽ thấy gì**.
2. **Chỗ thiết kế không nói gì** - đang tải, rỗng, lỗi, chữ dài, không có quyền. Phần này thường
   dài hơn phần trên.

**Lọc cho đúng loại.** "Khó làm", "chưa kịp", "không rõ nên tự chọn" **không phải** `DIFF` - đó là
`MISSING`, tức việc phải sửa, không phải việc mang đi họp. Đẩy một `MISSING` vào `DIFF.md` là cách
êm ái nhất để một chỗ thiếu không bao giờ được sửa.

Không có dòng `DIFF`/`BLOCKED` nào và bốn trạng thái biên đều đã rõ thì **đừng tạo file** - một
file rỗng chỉ làm loãng.

---

## Nếu thấy một lỗi LẶP LẠI

Lỗi xuất hiện ở **nhiều màn**, hoặc là lần thứ ba bạn ghi nó vào cùng một bảng, thì nhắc người
dùng một dòng - rồi dừng, đừng tự làm:

Dòng gợi ý đã được tính sẵn ở đầu skill này. **Chỉ in nó ra khi lỗi xuất hiện ở nhiều màn,
hoặc khi đây là lần thứ ba bạn ghi nó vào cùng một bảng** - rồi dừng, đừng tự làm tiếp.

Lỗi chỉ xảy ra một lần thì **đừng in**: một luật dựng từ một lần là một luật chưa đủ bằng chứng.
Phần chèn ở đầu không có lời gợi ý nào (có khi chỉ còn một dòng hệ thống kiểu `Shell cwd was reset`)
thì người dùng đã tắt gợi ý: **đừng in**, và cũng đừng nói là đã tắt.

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
