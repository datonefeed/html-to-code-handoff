# Việc cho người đóng góp - bản nháp

> **Chưa tạo trên GitHub.** File này là nội dung soạn sẵn; tạo issue thì chép từng mục sang, gắn
> đúng nhãn ghi ở dòng "Nhãn" của mục đó (bảng nhãn ở docs/labels.md).

Mỗi mục nói rõ **sửa file nào** và **đạt khi nào**. Không mục nào đòi hiểu cả gói mới làm được.

Luật chung cho mọi đóng góp ở đây: **thêm hành vi là thêm bài kiểm, và bài kiểm phải đỏ được.**
Trước khi gửi, chứng minh bài kiểm đỏ được: viết nó trước và thấy nó đỏ trên mã cũ, HOẶC tạm làm sai chỗ nó canh rồi
chạy lại. Dán kết quả lần đỏ đó
vào mô tả thay đổi.

---

## 1. `scan-design.mjs` chưa nhận ô chọn nhiều giá trị

**Mức:** nhỏ · **File:** `scripts/scan-design.mjs`, `tests/scan-design.test.mjs`

**Nhãn:** `good first issue`

Bộ dò đọc `<select>` thành một dòng bảng, nhưng `<select multiple>` có luật khác hẳn: chọn được
nhiều, bỏ chọn được, và trạng thái "chưa chọn gì" khác với "chọn hết".

**Đạt khi:**
- `<select multiple>` sinh ra một dòng bảng, cột `Chi tiết` ghi rõ là chọn nhiều;
- có bài kiểm, và bài kiểm đỏ khi bỏ phần mới đi;
- `<select>` thường vẫn như cũ (bài kiểm cũ không đổi).

---

## 2. `design-source.mjs import` chưa từ chối `--to` nằm trong `--from`

**Mức:** nhỏ · **File:** `scripts/design-source.mjs`, `tests/design-source.test.mjs`

**Nhãn:** `good first issue`

Đặt `--to` bên trong (hoặc trùng) thư mục `--from`: lần chạy đầu thoát 0 và ghi `design/` cùng sổ nguồn vào ngay
trong thư mục nguồn; lần sau bị từ chối với một câu lạc đề về `sources.json` (known-issues K16).

**Đạt khi:**
- `--to` trùng với `--from`, `--to` nằm trong `--from`, hoặc `--from` nằm trong `--to` → thoát 1, câu báo có cụm
  "phải rời nhau" và nêu hai đường dẫn;
- có bài kiểm cho cả ba ca trên, và bài kiểm đỏ khi bỏ phần mới;
- dòng K16 trong `docs/known-issues.md` được gỡ.

---

## 3. Trang tham khảo chưa nói gì về biểu mẫu nhiều bước

**Mức:** vừa · **File:** `references/` (thêm một trang), `skills/method/SKILL.md` (thêm một dòng
vào bảng), `templates/parity-table.md`

**Nhãn:** `good first issue`

Biểu mẫu chia nhiều bước có luật mà màn một trang không có: quay lại bước trước có giữ dữ liệu
không, kiểm tra dữ liệu chạy ở từng bước hay ở bước cuối, thoát giữa chừng thì sao.

**Đạt khi:**
- có `references/multi-step-form.md` nói rõ những câu phải trả lời cho từng bước;
- `skills/method/SKILL.md` trỏ tới nó trong bảng nguồn;
- bài kiểm "mọi file trong references/ đều được trỏ tới" vẫn xanh.

---

## 4. `--trace` chưa đọc được chú thích nhiều dòng

**Mức:** vừa · **File:** `scripts/check-parity.mjs`, `tests/check-parity.test.mjs`

**Nhãn:** `discussion`

Bộ dò mã truy vết khớp `@parity: <ID>` trên **một** dòng. Chú thích khối kiểu
`/** ... @parity: M12 ... */` trải nhiều dòng vẫn đọc được, nhưng dạng
`// @parity:\n//   M12` thì không.

**Đạt khi:**
- quyết định rõ dạng nào hỗ trợ, dạng nào không - bàn ở Discussions trước, vì đây là hợp đồng chung; người bảo
  trì đồng bộ `docs/interop.md` sang cả ba repo (file dùng chung, khoá bằng mã băm - người đóng góp KHÔNG tự sửa nó);
- có bài kiểm cho cả dạng được hỗ trợ lẫn dạng không;
- dạng không hỗ trợ thì im, **không** báo lỗi sai.

---

## 5. Thiếu một ca kiểm `claude plugin eval` cho đường nguồn chỉ có ảnh

**Mức:** vừa · **File:** `evals/` (thêm một thư mục ca kiểm)

**Nhãn:** `good first issue`

`evals/` có 5 ca; `03-chi-co-anh` kiểm việc nhận ảnh chụp màn, nhưng chưa có ca nào kiểm việc
**từ chối đoán** khi ảnh không đủ thông tin để biết hành vi.

**Đạt khi:**
- thêm một ca kiểm với `prompt.md` + ít nhất một `graders/*.md`;
- grader đòi câu trả lời phải **nói ra chỗ không biết**, thay vì bịa một hành vi hợp lý;
- bài kiểm "bộ ca kiểm đúng khuôn" vẫn xanh.

---

## 6. Vai chấm chưa soát khả năng truy cập

**Mức:** vừa · **File:** `agents/parity-auditor.md`, `references/` (thêm `accessibility-checklist.md`), `skills/review/SKILL.md`

**Nhãn:** `help wanted`

Vai chấm (`parity-auditor`) so hành vi thiết kế với code, nhưng không có mục nào về bàn phím, nhãn ô nhập, thứ tự
focus hay độ tương phản - những thứ bản thiết kế thường có mà bản dựng hay rơi.

**Đạt khi:**
- `references/accessibility-checklist.md` liệt kê các câu phải kiểm, mỗi câu kèm cặp "thiết kế ↔ code" làm bằng chứng;
- vai chấm và `review` trỏ tới nó; bài kiểm "mọi file trong references/ đều được trỏ tới" vẫn xanh;
- một ca `claude plugin eval` có màn thiếu nhãn ô nhập, và vai chấm nêu ra được.

---

## 7. Đo chất lượng câu hỏi nghiệp vụ trong bảng đối chiếu

**Mức:** vừa · **File:** `tests/EVAL.md`, một thư mục đo mới (vd `benchmarks/question-quality/`)

**Nhãn:** `help wanted`

Bảng đối chiếu ghi `TODO` kèm câu hỏi cho người quyết. Chưa ai đo câu hỏi có đúng chỗ cần quyết không, có thừa không.

**Đạt khi:**
- có thang chấm (đúng chỗ / thừa / thiếu) viết ra trước khi đo;
- đo trên ít nhất 4 màn tự dựng (miền trung tính), n ≥ 5, người chấm không biết bảng do ai lập;
- kết quả ghi trung thực cạnh bộ đo, kể cả khi xấu.

---

## 8. Mẫu dựng cho Vue / Svelte / Angular

**Mức:** vừa · **File:** `templates/`, `references/`, `skills/convert/SKILL.md`

**Nhãn:** `help wanted`

`convert` không gắn với khung nào, nhưng ví dụ và mẫu đang nghiêng về React. Người dùng khung khác phải tự đoán chỗ
đặt mã `@parity` và cách viết bài kiểm cho từng trạng thái.

**Đạt khi:**
- mỗi khung một trang ngắn: đặt mã `@parity` ở đâu, kiểm một trạng thái thế nào;
- `convert` trỏ tới trang theo khung người dùng đang dùng;
- thêm ca kiểm `check-parity --trace` cho mã `@parity` trong file `.vue` / `.svelte` (script đã quét hai đuôi này,
  nhưng chưa có ca kiểm nào giữ điều đó).

---

## 9. `design-source.mjs import` văng lỗi khi file đích là một thư mục

**Mức:** nhỏ · **File:** `scripts/design-source.mjs`, `tests/design-source.test.mjs`

**Nhãn:** `good first issue`

`design/<file>` đã có dưới dạng thư mục thì `import` văng `EISDIR` kèm stack, thoát 1 cả khi có `--exit-zero`
(known-issues K22). Chưa chép gì nên không mất dữ liệu, nhưng câu báo vô dụng.

**Đạt khi:**
- câu báo gọn nói file nào vướng; `--exit-zero` thì thoát 0; `--force` cũng từ chối (không thể ghi một file đè lên
  một thư mục);
- có bài kiểm, đỏ khi bỏ phần mới.

---

## Việc KHÔNG nhận ở mức "người mới"

Không phải vì khó, mà vì chúng đòi một quyết định về hướng đi của gói - hãy mở một issue bàn trước:

- thêm bất kỳ phụ thuộc nào (luật số một của gói là không thêm);
- đổi bộ năm trạng thái `DONE` / `MISSING` / `DIFF` / `BLOCKED` / `TODO`;
- đổi bất cứ thứ gì trong `docs/interop.md` - nó là hợp đồng với hai repo khác;
- cấp thêm công cụ cho agent soát (danh sách `tools:` là danh sách trắng, có lý do).
