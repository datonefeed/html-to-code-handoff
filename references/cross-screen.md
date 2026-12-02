# Màn không đứng một mình

Làm một màn một lượt, nhưng mỗi màn ràng buộc với màn khác. Bỏ qua phần này thì màn nào cũng "xong"
mà ghép lại thì lệch.

Với mỗi màn, kiểm kê năm thứ sau vào bảng đối chiếu (mỗi thứ một dòng):

## 1. Thực thể dùng chung

Cùng một đối tượng xuất hiện ở nhiều màn (khách hàng, người dùng, dự án, tài liệu). Tên trường, nhãn
trạng thái, cách hiển thị phải **giống nhau ở mọi nơi**. Đổi ở màn này phải soát màn kia.

Câu hỏi: đối tượng tôi đang hiển thị ở đây còn xuất hiện ở màn nào nữa?

## 2. Phụ thuộc nối chuỗi

Chọn ở ô A lọc ô B (quốc gia → tỉnh → quận). Luật phải viết ra rõ:

- chưa chọn cấp trên thì cấp dưới khoá hay để trống?
- đổi cấp trên thì cấp dưới có bị xoá lựa chọn cũ không?
- sửa một bản ghi có sẵn mà cấp trên đã đổi nghĩa thì sao?

## 3. Điều hướng

Nút "xem", "mở", "tạo mới" phải trỏ tới **đường dẫn thật** của màn đích, kèm tham số để màn đích
điền sẵn. Một thông báo giả thay cho điều hướng là chỗ hay bị bỏ lại lâu nhất.

Thêm một luật nhỏ nhưng người dùng cảm nhận ngay: từ chi tiết **quay lại danh sách** phải giữ
nguyên tìm kiếm, bộ lọc, trang và thứ tự sắp xếp lúc rời đi.

## 4. Bộ nhớ đệm dùng chung

Sửa ở màn A thì màn B phải thấy. Nếu dùng thư viện truy vấn có khoá bộ nhớ đệm, ghi rõ khoá nào
phải làm mới sau mỗi thao tác ghi. Dữ liệu mẫu cũng vậy: sửa một chỗ, mọi màn đọc chung phải đổi.

## 5. Ràng buộc toàn vẹn

Xoá hoặc ngừng dùng một đối tượng còn được tham chiếu ở màn khác: **chặn và báo số nơi đang dùng**,
không xoá mù. Và ô chọn trong biểu mẫu chỉ lấy mục còn hiệu lực, trong khi màn quản lý vẫn phải
hiện cả mục đã ngừng dùng - hai yêu cầu ngược nhau trên cùng một tập dữ liệu, rất dễ làm một nửa.

---

Chưa xử lý được thứ nào thì ghi vào Danh sách lệch với mã dòng, đừng để nó thành "sẽ tính sau" không
ai nhớ.
