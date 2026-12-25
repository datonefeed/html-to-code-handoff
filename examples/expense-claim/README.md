# Bài tập - màn "Bảng kê chi phí công tác"

Một màn có đủ hai thứ hay làm hỏng việc chuyển thiết kế thành code: **biểu mẫu** ở đầu và **bảng
khoản chi** có nhiều biến thể ở dưới.

| File | Là gì |
|---|---|
| `design/expense-claim.html` | bản thiết kế kiểu "bản mẫu sống": markup + mã hành vi nhúng trong `<script>` |
| `code-before/expense-claim.js` | bản đã chuyển sang code - **đang thiếu hành vi**, nhưng không có lỗi cú pháp |
| `run/walkthrough.mjs` | **Pha 4** - mở từng trạng thái bằng Node và in ra thứ quan sát được |
| `run/index.html` | **Pha 4** trong trình duyệt - bấm được thật (cần một máy chủ tĩnh) |
| `SOLUTION.md` | đáp án - **chỉ mở sau khi đã tự lập bảng đối chiếu** |

> **Làm trên một BẢN SAO.** Chép thư mục này ra chỗ khác rồi làm, đừng sửa tại chỗ: có một bài kiểm
> của gói canh rằng ví dụ còn nguyên vi phạm cài sẵn (nếu không thì người sau không còn bài để làm).
> Sửa tại chỗ thì `node --test "tests/*.test.mjs"` của gói sẽ đỏ.
>
> Đã chép ra chỗ khác thì đường dẫn tương đối tới script của gói không còn đúng. Đặt một lần biến `P` trỏ tới thư mục
> repo plugin, mọi lệnh dưới đây đi qua nó:
>
> ```bash
> P=/đường/dẫn/tới/html-to-code-handoff     # thư mục chứa scripts/ của plugin
> ```

## Nhiệm vụ

1. Sinh khung bảng đối chiếu:

   ```bash
   node "$P/scripts/scan-design.mjs" design/expense-claim.html --out parity-expense-claim.md
   ```

2. Điền bảng: với mỗi dòng, ghi **hành vi đúng phải là gì** (đọc từ `<script>`, không đọc từ
   markup), rồi đối chiếu với `code-before/expense-claim.js` và đánh trạng thái.

3. Kiểm bảng:

   ```bash
   node "$P/scripts/check-parity.mjs" parity-expense-claim.md
   ```

4. Sửa `code-before/expense-claim.js` cho khớp bản thiết kế, rồi chạy lại bước 3.

5. **Pha 4 - chạy và xem tận mắt.** Đừng bỏ bước này; nó là bước duy nhất bắt được một trong các
   chỗ thiếu.

   ```bash
   node run/walkthrough.mjs                 # bản code đang có
   node run/walkthrough.mjs --impl design   # bản thiết kế, để đối chiếu
   ```

   Hoặc bấm thật trong trình duyệt (cần một máy chủ tĩnh - xem chú thích đầu `run/index.html`):

   ```bash
   npx --yes serve .     # rồi mở /run/
   ```

   > Chạy `--impl design` **trước khi** lập xong bảng là tự đưa đáp án cho mình. Pha 4 tồn tại để
   > bắt thứ bảng đã bỏ sót, không phải để thay bảng.

## Đạt khi

- Bảng không còn dòng `TODO`.
- Mọi dòng `DIFF` / `BLOCKED` đều có mặt ở Danh sách lệch.
- **Tìm ra ít nhất một chỗ thiếu mà máy không thể báo**: `node --check code-before/expense-claim.js`
  xanh, không có cảnh báo nào, mà hành vi vẫn sai.

Đó chính là điều cần nhớ: **bản dựng sạch không chứng minh bản dựng đủ.**

Có **bốn** chỗ thiếu trong file này. Ba chỗ bắt được bằng cách đọc, nếu bảng đủ sâu. Chỗ thứ tư
đọc ra được nhưng **dễ trượt nhất khi đọc** - hai hàm đặt cạnh nhau trông gần như giống hệt, và
triệu chứng chỉ hiện ra sau ba thao tác liên tiếp; chạy thì không trượt được.

Tìm được ba chỗ đầu là tốt. Tìm được cả chỗ thứ tư, **và chứng minh được bằng một lượt chạy**,
nghĩa là bạn đã thật sự làm Pha 4 chứ không chỉ đọc code.

## Bí thì làm gì

Đừng mở `SOLUTION.md` ngay. Theo thứ tự:

1. Đã chạy Pha 4 trên **cả hai** bản chưa? Phần lớn người bí là vì bỏ bước này.
2. Chưa ra thì mở [HINTS.md](HINTS.md) - bốn gợi ý, không có đáp án.
3. Vẫn chưa ra thì mở [SOLUTION.md](SOLUTION.md).

Gợi ý để ở file riêng là có chủ ý: để trong file này thì mắt bạn đọc trúng nó trước khi kịp tự
tìm, và bài tập mất hết giá trị.
