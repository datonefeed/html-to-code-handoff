# Hồ sơ handoff - điền MỘT LẦN cho mỗi dự án

> Một file mang theo mọi màn. Điền xong thì mọi lượt chuyển thiết kế sau chỉ việc tra ở đây, không
> phải khảo sát lại. Để file này cạnh bộ thiết kế, hoặc trong tài liệu dự án.

## 1. Nguồn thiết kế

| | |
|---|---|
| Thư mục chứa | `<đường dẫn>` |
| Loại nguồn | có mã hành vi nhúng / tĩnh / chỉ có ảnh |
| **Đợt bàn giao chuẩn** (nếu có nhiều đời) | `<thư mục>` - các đợt cũ chỉ dùng để đối chiếu xem có mục nào bị bỏ |
| Có đặc tả kèm không | có / không - nếu có thì ở `<đường dẫn>` |
| Lệch giữa đặc tả và mã hành vi thì cái nào thắng | `<thường là mã hành vi>` |
| Cách mở xem được | `<lệnh hoặc thao tác; ghi cả tài nguyên ngoài cần có>` |

## 2. Bộ công nghệ

| | |
|---|---|
| Khung giao diện, phiên bản | |
| Bộ định tuyến | |
| Quản lý dữ liệu máy chủ | |
| Quản lý trạng thái cục bộ | |
| Biểu mẫu và kiểm tra dữ liệu | |
| Kiểu dáng | |
| Thư viện thành phần | **tự viết / dùng sẵn - ghi rõ, vì nó quyết định "thiếu thành phần thì làm gì"** |
| Bộ biểu tượng | |
| Có được thêm thư viện mới không | `<thường là: hỏi trước>` |

## 3. Thành phần đã có - tra ở đây TRƯỚC khi viết cái mới

| Nhóm | Danh sách |
|---|---|
| Thành phần cơ bản | |
| Thành phần dùng chung | |
| Khung dựng sẵn cho màn lặp lại (danh sách, biểu mẫu) | |
| Bố cục | |
| Móc nối dùng chung | |

**Bản thiết kế có mà dự án chưa có:** `<liệt kê - gặp cái nào thì thêm theo khuôn hiện có>`

## 4. Ánh xạ biến thiết kế

| Bên thiết kế | Bên mã nguồn |
|---|---|
|  |  |

Quy ước chung hai bên: phông chữ `<…>` · bo góc `<…>` · bóng đổ `<…>` · thời lượng chuyển động `<…>`

Chỗ được phép gán giá trị thẳng: `<canvas, bản in, hình minh hoạ - ghi rõ>`

## 5. Ngôn ngữ hiển thị

| | |
|---|---|
| Ngôn ngữ | |
| Kiểu viết hoa | |
| Thuật ngữ giữ nguyên | |
| Định dạng số, đơn vị | |
| Định dạng ngày giờ | |

## 6. Cách chạy và xem

| | |
|---|---|
| Chạy giao diện | `<lệnh, cổng>` |
| Chạy phía máy chủ | `<lệnh, cổng>` |
| Tài khoản thử | `<nói rõ lấy ở đâu - KHÔNG ghi thông tin đăng nhập vào file này>` |
| Có công cụ chụp màn tự động không | có / không - nếu chưa có thì **hỏi trước khi cài** |
| Lệnh kiểm trước khi báo xong | `<kiểm kiểu, bộ lọc mã, bản dựng, bài kiểm>` |

## 7. Tài liệu phía máy chủ

| | |
|---|---|
| Danh sách điểm cuối | `<đường dẫn>` |
| Hình dạng phản hồi | `<ví dụ>` |
| Chỗ đặt mã lỗi | `<ví dụ>` |
| Cách xác thực | `<ví dụ - không ghi khoá vào đây>` |
| Phần nào còn dùng dữ liệu mẫu | |

## 8. Cụm màn ràng buộc nhau

| Cụm | Các màn |
|---|---|
|  |  |

Ràng buộc toàn cục (áp cho mọi màn): `<ví dụ: mọi màn dùng chung một định dạng ngày>`
