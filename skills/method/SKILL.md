---
name: method
description: Phương pháp chuyển bản thiết kế giao diện (HTML, bản xuất từ công cụ thiết kế, ảnh chụp màn) thành code frontend ĐÚNG và ĐỦ hành vi, không bỏ sót âm thầm. Bốn pha - kiểm kê, dựng, chấm bằng một vai khác, chạy và xem tận mắt - cùng năm trạng thái phân biệt "phải sửa" với "chờ người quyết". Dùng khi nhận handoff thiết kế, convert mockup hay prototype sang React/Vue/Svelte/HTML, dựng lại một màn theo bản thiết kế mới, hoặc rà một màn đã code xem có thiếu gì so với thiết kế. Cũng dùng khi lời nhắn có link thiết kế của claude.ai (dạng claude.ai/artifact/… hoặc claude.ai/code/artifact/…), kể cả link đứng một mình.
when_to_use: Khi người dùng nhắc design handoff, bàn giao thiết kế, convert thiết kế, mockup sang code, bản thiết kế HTML, prototype sang code, parity, kiểm kê màn, thiếu hành vi, đối chiếu thiết kế với code - hoặc khi người dùng đưa một file .html/ảnh chụp màn và bảo dựng lại thành code - hoặc khi lời nhắn có link claude.ai/artifact/… hay claude.ai/code/artifact/… (link trần, kèm câu bàn giao "Implement this design in this codebase", hay kèm câu tự viết).
effort: medium
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/read-doc.mjs" *)
---

# Chuyển thiết kế thành code - đúng và đủ

Mục tiêu KHÔNG phải "làm hộ 100%" (bất khả). Mục tiêu là **không có gì bị bỏ sót âm thầm**: mọi chỗ
khó, chỗ thiếu, chỗ mơ hồ phải nổi lên thành một dòng có mã, cho người quyết.

Bốn lý do việc này hay thiếu - cả bốn đều không sửa được bằng cách "cố gắng hơn":

1. **Copy giao diện, quên hành vi.** Markup là vỏ; luật nằm trong mã hành vi hoặc trong đặc tả.
2. **Bản dựng sạch không chứng minh bản dựng đủ.** Gần như mọi chỗ thiếu đều biên dịch sạch.
3. **Agent tự chấm bài mình luôn nói đủ.** Phải tách người làm khỏi người chấm.
4. **Một nút, nhiều hành vi theo loại.** Phủ được 3 trong 4 loại rồi tưởng xong.

Vì vậy quy trình có **4 pha** và **2 vai**, và bước kiểm kê đi TRƯỚC bước viết code.

---

## Lời nhắn có link thiết kế (claude.ai/artifact/… hoặc claude.ai/code/artifact/…)

Người dùng thường chỉ dán link - có khi kèm câu bàn giao "Implement this design in this codebase: <link>
… Read the design's files from that link…", có khi kèm một câu tự viết, có khi không kèm gì. Cả ba là
cùng một tín hiệu bàn giao. Làm theo thứ tự:

1. **Kiểm link có phải THIẾT KẾ không** - đọc danh sách file của nó bằng công cụ đọc artifact của
   phiên: có `canvas.json` hoặc file `*.dc.html` là thiết kế. **Không phải** (tài liệu, slide, trang
   khác) → bỏ qua cả mục này, làm theo lời nhắn như bình thường, **không nhắc gì** tới quy trình đối
   chiếu. Không đọc được link → nói đúng ba khả năng (id sai, khác tổ chức, chưa được chia sẻ - câu trả
   lời giống nhau) và đường thay thế: tải file gốc của thiết kế vào dự án.
2. **Là thiết kế → chưa viết code.** Đề nghị người dùng chạy `/html-to-code-handoff:scan <link>` (skill
   đó GHI FILE nên chỉ người dùng gọi được): nó đưa file thiết kế về `design/` kèm mã băm rồi lập bảng
   đối chiếu từng màn. Nói một câu vì sao: "giống về hình" chưa phải xong - phải "đủ về hành vi". Đường
   link là **thử nghiệm**; đường bảo đảm là file gốc của thiết kế.
3. Bảng đã có và được duyệt → tiếp các pha dưới như mọi nguồn thiết kế khác.

---

## Bốn pha - mỗi pha một lệnh

Làm **một màn một lượt**. Gộp nhiều màn là chỗ đầu tiên bị rút gọn.

| Pha | Lệnh | Ai làm | Ra cái gì |
|---|---|---|---|
| 1. KIỂM KÊ | `/html-to-code-handoff:scan <file>` | Builder | `parity-<màn>.md` đã điền hành vi đúng |
| 2. DỰNG | `/html-to-code-handoff:convert <màn>` | Builder | code + Danh sách lệch |
| 3. CHẤM | `/html-to-code-handoff:review <màn>` | **Auditor - vai khác** | chỗ hở, kèm cặp dòng |
| 4. CHẠY | mở từng trạng thái, xem tận mắt | người | tích vào danh sách cuối bảng |

**Dừng sau Pha 1 cho người xem bảng.** Bảng sai thì code sai theo, sửa sau đắt hơn nhiều.

Gõ lệnh của pha đang cần; không cần đọc hết tài liệu trước.

### Màn nhỏ - chế độ nhẹ (người duyệt chọn, không phải agent)

Quy trình đủ tốn khoảng 7-8 lần token so với dựng thẳng, hơn một nửa nằm ở Pha 3. Màn nhỏ - **khoảng 20 dòng hành vi
trở xuống** lúc kiểm kê - người duyệt bảng có thể chọn bỏ Pha 3 bằng cách ghi `| Quy trình | nhẹ - <lý do> |` khi ký
bảng. Ngưỡng lấy từ benchmark của gói: hai màn nhỏ đã đo có 20-22 dòng và Pha 3 không bắt thêm bẫy nào; màn lớn có 47.

- **Giữ nguyên:** Pha 1, cổng người duyệt, năm trạng thái, chỗ mâu thuẫn trong thiết kế đưa cho người quyết, luật
  "chưa chạy kiểm thì chưa `DONE`", và câu "chưa xong" khi còn dòng chưa đối chiếu.
- **Mất:** lớp vai khác đọc code - lớp duy nhất tìm ra lỗi NGOÀI bảng (benchmark: ở màn nhỏ vai soát vẫn nêu 1 chỗ nặng
  ngoài bộ bẫy). `check-parity` in NHẮC mỗi lần chạy để không ai tưởng màn đã có người thứ hai soát.
- **Agent không tự chọn chế độ này** - chỉ được đề xuất kèm số dòng. Tự bớt bước chấm bài mình là đúng thứ gói này chặn.

---

## Năm trạng thái - phân biệt "phải sửa" với "chờ người quyết"

| | Nghĩa | Đi đâu |
|---|---|---|
| `DONE` | đã dựng và đã đối chiếu | - |
| `MISSING` | code **thiếu hoặc làm khác** thiết kế, **không cố ý** | việc **phải sửa** |
| `DIFF` | lệch **có chủ ý** | Danh sách lệch - người quyết |
| `BLOCKED` | chờ phía máy chủ / chờ câu trả lời | Danh sách lệch - người quyết |
| `TODO` | chưa làm | - |

Tách `MISSING` khỏi `DIFF` là việc đáng làm: rà một màn đã có code thì phần lớn chỗ lệch là **lỗi**,
không phải lựa chọn. Gộp hai thứ làm một thì người quyết phải lọc tay cả chục dòng mới thấy vài
dòng chết người.

---

## Nguồn hành vi - đọc đúng một file

Thiết kế ở dạng nào thì luật nằm ở chỗ khác nhau:

| Thiết kế của bạn | Đọc |
|---|---|
| Bản bàn giao từ một công cụ thiết kế bằng AI | [source-claude-design.md](../../references/source-claude-design.md) |
| HTML có mã hành vi nhúng (bản mẫu sống) | [source-embedded-behaviour.md](../../references/source-embedded-behaviour.md) |
| HTML tĩnh, không có mã hành vi | [source-static-mockup.md](../../references/source-static-mockup.md) |
| Ảnh chụp màn, file công cụ thiết kế, không có mã | [source-image-only.md](../../references/source-image-only.md) |

Ba kỹ thuật bắt chỗ thiếu: [behaviour-inventory.md](../../references/behaviour-inventory.md) - liệt
kê mọi phần tử bấm được rồi truy ra hành vi thật, quét bảng nhánh (mỗi khoá là một biến thể), lập ma
trận hành vi theo biến thể và **không để ô trống**.

Màn không đứng một mình: [cross-screen.md](../../references/cross-screen.md).
Màn **đã có code rồi** thì làm chế độ bổ sung, không dựng lại:
[existing-screen.md](../../references/existing-screen.md).

> Khi đang chạy trong Claude Code, đường dẫn tuyệt đối của các file trên là
> `${CLAUDE_PLUGIN_ROOT}/references/<tên>.md`.

---

## Hai công cụ - chúng không chấm đúng sai

| Lệnh | Làm gì | Mã thoát |
|---|---|---|
| `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs" <file.html> [--out f.md] [--json]` | sinh khung bảng đối chiếu | 0 / 1 khi không đọc được file |
| `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" <parity.md> [--allow-todo]` | kiểm bảng đã điền | 0 dùng được / 1 còn hở / 2 lỗi file |

Cả hai là Node thuần, không cài gì thêm. Chúng chỉ làm cho chỗ hở **không trốn được**. Giới hạn của
bộ dò (và khi nào đừng tin nó): [limitations.md](../../references/limitations.md).

---

## Mẫu dùng ngay

| File | Dùng khi |
|---|---|
| [parity-table.md](../../templates/parity-table.md) | viết bảng bằng tay, hoặc thiết kế không phải HTML |
| [prompt-builder.md](../../templates/prompt-builder.md) | giao việc Pha 1 + Pha 2 cho người/agent khác |
| [prompt-auditor.md](../../templates/prompt-auditor.md) | giao việc Pha 3 cho một vai khác |
| [missing-behaviour-checklist.md](../../templates/missing-behaviour-checklist.md) | 12 chỗ hay thiếu, rà trước khi báo xong |
| [handoff-profile.md](../../templates/handoff-profile.md) | điền một lần cho mỗi dự án |

---

## Thử trước khi tin

`examples/expense-claim/` có một màn biểu mẫu + bảng, kèm một bản code **đã cài sẵn bốn chỗ
thiếu** mà mọi công cụ đo đều cho điểm xanh - trong đó có **một chỗ chỉ lộ ra khi chạy**, không lộ
ra khi đọc. Làm theo `examples/expense-claim/README.md` (nhớ làm trên một bản sao).

---

## Không dùng khi

- Đang **thiết kế lại** giao diện, không phải chuyển thiết kế sẵn có thành code.
- Chỉ sửa chữ, đổi màu, chỉnh khoảng cách một chỗ. Lập bảng cho việc đó là phí.
- Dựng trang tĩnh thuần không có trạng thái, không có biến thể, không có quyền.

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
