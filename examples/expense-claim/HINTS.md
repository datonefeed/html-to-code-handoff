# Gợi ý - chỉ mở khi đã bí thật

> Bốn gạch đầu dòng dưới đây chỉ thẳng vào bốn chỗ thiếu. Đọc trước là bài tập biến mất, và cái
> bạn luyện được chỉ còn là trí nhớ, không phải phương pháp.
>
> Trước khi mở: bạn đã **lập xong bảng đối chiếu** chưa? Đã **chạy Pha 4** chưa
> (`node run/walkthrough.mjs` trên cả hai bản)? Chưa thì quay lại làm hai việc đó trước - phần lớn
> người bí ở đây là vì bỏ Pha 4.

---

**Gợi ý 1.** Mục `(c) Bảng nhánh` trong bảng đối chiếu đếm số khoá của từng bảng tra cứu. So con
số đó với số nhánh trong code. Và nhìn kỹ nhánh "mặc định": nó đang che cái gì?

**Gợi ý 2.** Mục `(e) Điều kiện` liệt kê các câu điều kiện nhắc tới quyền và trạng thái. Đối chiếu
từng câu một. Mục `(g) State demo` cho biết người thiết kế đã khai sẵn những state nào phải dựng -
state nào trong đó không có chỗ nào trong code đọc tới?

**Gợi ý 3.** Mục `(h) Thông báo` liệt kê mọi câu hỏi lại. Thao tác nào **mất dữ liệu** mà không hỏi
lại?

**Gợi ý 4.** Màn lưu những gì **theo id của một dòng**? Chuyện gì xảy ra với những thứ đó khi chính
dòng ấy biến mất? (Kịch bản 8 của `walkthrough.mjs` làm đúng ba thao tác cần thiết.)

---

Đáp án đầy đủ, kèm hậu quả thật của từng chỗ: [SOLUTION.md](SOLUTION.md).
