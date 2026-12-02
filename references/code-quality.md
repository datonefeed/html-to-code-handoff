# Chất lượng code khi dựng (Pha 2)

Đang **chuyển thiết kế thành code**, không thiết kế lại. Lấy giá trị và hành vi từ nguồn thiết kế,
nhưng viết bằng khuôn mẫu và thư viện của dự án.

## Luật nền

1. **Không dán thẳng markup của bản thiết kế vào ứng dụng.** Dựng lại bằng thành phần sẵn có. Markup
   bản thiết kế mang theo lớp css, cấu trúc thẻ và cách bố trí riêng của công cụ thiết kế - dán vào
   là có hai hệ thống giao diện sống song song.
2. **Khảo sát thành phần sẵn có TRƯỚC khi viết cái mới.** Liệt kê ra, đối chiếu với danh sách thành
   phần của bản thiết kế, rồi mới quyết thiếu cái gì. Viết thành phần thứ hai cho cùng một việc là
   nợ, không phải tiến độ.
3. **Thiếu thành phần hoặc thiếu biến thiết kế thì thêm có chủ đích**, theo đúng khuôn đang có -
   đừng gán giá trị thẳng tại chỗ. Xem [design-tokens.md](design-tokens.md).
4. **Không thêm thư viện mới** khi chưa hỏi. Một thư viện kéo theo bản cập nhật, lỗ hổng, và một
   cách làm thứ hai trong cùng dự án.
5. **Thao tác không lùi lại được: cảnh báo và bắt xác nhận ở giao diện, còn ràng buộc cứng đặt
   ở phía máy chủ.** Chặn cứng ở giao diện làm người ta kẹt mà không hiểu vì sao, và một luật chỉ
   sống ở giao diện thì gọi thẳng API là đi vòng qua được.

## Danh sách rà trước khi báo xong

- [ ] Không có giá trị màu, khoảng cách, cỡ chữ gán thẳng trong thành phần
- [ ] Không có thành phần nào trùng chức năng với thành phần đã có
- [ ] Mọi chuỗi hiển thị nằm đúng chỗ dự án quy ước (không rải chuỗi trong logic)
- [ ] Đặt tên theo quy ước dự án, không trộn hai kiểu trong cùng một file
- [ ] Mọi nhánh của bảng nhánh đều có mã xử lý, không dựa vào nhánh mặc định
- [ ] Cờ quyền đọc từ dữ liệu thật, không gán cứng
- [ ] Thao tác mất dữ liệu đều có bước hỏi lại
- [ ] Rời trang khi còn thay đổi chưa lưu thì được cảnh báo
- [ ] Bản dựng và bộ kiểm kiểu chạy sạch

Mục cuối là **điều kiện cần**, không phải điều kiện đủ. Xem tiêu đề của skill này.

## Khi phía máy chủ chưa có

Giữ giao diện, gán tạm (`null`, dấu gạch, dữ liệu mẫu), ghi vào Danh sách lệch. **Không tự cắt phần
giao diện** vì chưa có dữ liệu - cắt rồi thì không ai nhớ là đã từng có, và bản thiết kế mất tiếng
nói.

Ngược lại, phía máy chủ trả trường mà giao diện chưa có chỗ hiển thị: thêm vào, đừng bỏ qua im lặng.
Dữ liệu theo phía máy chủ, hình thức theo bản thiết kế.
