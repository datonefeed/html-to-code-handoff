# Năm việc đầu tiên cho người mới - bản nháp

> **Chưa tạo trên GitHub.** File này là nội dung soạn sẵn; tạo issue thì chép từng mục sang, gắn
> nhãn `good first issue`.

Mỗi mục nói rõ **sửa file nào** và **đạt khi nào**. Không mục nào đòi hiểu cả gói mới làm được.

Luật chung cho mọi đóng góp ở đây: **thêm hành vi là thêm bài kiểm, và bài kiểm phải đỏ được.**
Trước khi gửi, tạm làm sai chỗ bài kiểm mới canh rồi chạy lại - nó phải đỏ. Dán kết quả lần đỏ đó
vào mô tả thay đổi.

---

## 1. `scan-design.mjs` chưa nhận ô chọn nhiều giá trị

**Mức:** nhỏ · **File:** `scripts/scan-design.mjs`, `tests/scan-design.test.mjs`

Bộ dò đọc `<select>` thành một dòng bảng, nhưng `<select multiple>` có luật khác hẳn: chọn được
nhiều, bỏ chọn được, và trạng thái "chưa chọn gì" khác với "chọn hết".

**Đạt khi:**
- `<select multiple>` sinh ra một dòng bảng, cột `Chi tiết` ghi rõ là chọn nhiều;
- có bài kiểm, và bài kiểm đỏ khi bỏ phần mới đi;
- `<select>` thường vẫn như cũ (bài kiểm cũ không đổi).

---

## 2. `check-parity.mjs` không nói gì khi bảng chỉ có một bảng dòng rỗng

**Mức:** nhỏ · **File:** `scripts/check-parity.mjs`, `tests/check-parity.test.mjs`

Bảng có hàng tiêu đề đúng nhưng không dòng nào ở dưới thì script hiện `0 dòng` rồi báo đạt. Đây là
đúng kiểu "xanh vì không còn quét được gì" mà cả gói tồn tại để chống.

**Đạt khi:**
- bảng có tiêu đề mà không có dòng nào → **ĐỎ**, kèm câu nói rõ là bảng rỗng chứ không phải đã xong;
- bảng không có tiêu đề nào vẫn báo lỗi như cũ (hai tình huống khác nhau, hai câu khác nhau);
- có bài kiểm cho cả hai.

---

## 3. Trang tham khảo chưa nói gì về biểu mẫu nhiều bước

**Mức:** vừa · **File:** `references/` (thêm một trang), `skills/method/SKILL.md` (thêm một dòng
vào bảng), `templates/parity-table.md`

Biểu mẫu chia nhiều bước có luật mà màn một trang không có: quay lại bước trước có giữ dữ liệu
không, kiểm tra dữ liệu chạy ở từng bước hay ở bước cuối, thoát giữa chừng thì sao.

**Đạt khi:**
- có `references/multi-step-form.md` nói rõ những câu phải trả lời cho từng bước;
- `skills/method/SKILL.md` trỏ tới nó trong bảng nguồn;
- bài kiểm "mọi file trong references/ đều được trỏ tới" vẫn xanh.

---

## 4. `--trace` chưa đọc được chú thích nhiều dòng

**Mức:** vừa · **File:** `scripts/check-parity.mjs`, `tests/check-parity.test.mjs`

Bộ dò mã truy vết khớp `@parity: <ID>` trên **một** dòng. Chú thích khối kiểu
`/** ... @parity: M12 ... */` trải nhiều dòng vẫn đọc được, nhưng dạng
`// @parity:\n//   M12` thì không.

**Đạt khi:**
- quyết định rõ dạng nào hỗ trợ, dạng nào không, và **viết vào `docs/interop.md`** (cả ba repo);
- có bài kiểm cho cả dạng được hỗ trợ lẫn dạng không;
- dạng không hỗ trợ thì im, **không** báo lỗi sai.

---

## 5. Thiếu một ca kiểm `claude plugin eval` cho đường nguồn chỉ có ảnh

**Mức:** vừa · **File:** `evals/` (thêm một thư mục ca kiểm)

`evals/` có 5 ca; `03-chi-co-anh` kiểm việc nhận ảnh chụp màn, nhưng chưa có ca nào kiểm việc
**từ chối đoán** khi ảnh không đủ thông tin để biết hành vi.

**Đạt khi:**
- thêm một ca kiểm với `prompt.md` + ít nhất một `graders/*.md`;
- grader đòi câu trả lời phải **nói ra chỗ không biết**, thay vì bịa một hành vi hợp lý;
- bài kiểm "bộ ca kiểm đúng khuôn" vẫn xanh.

---

## Việc KHÔNG nhận ở mức "người mới"

Không phải vì khó, mà vì chúng đòi một quyết định về hướng đi của gói - hãy mở một issue bàn trước:

- thêm bất kỳ phụ thuộc nào (luật số một của gói là không thêm);
- đổi bộ năm trạng thái `DONE` / `MISSING` / `DIFF` / `BLOCKED` / `TODO`;
- đổi bất cứ thứ gì trong `docs/interop.md` - nó là hợp đồng với hai repo khác;
- cấp thêm công cụ cho agent soát (danh sách `tools:` là danh sách trắng, có lý do).
