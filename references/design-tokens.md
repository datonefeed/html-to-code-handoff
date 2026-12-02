# Biến thiết kế - đừng gán giá trị thẳng

Bản thiết kế và mã nguồn thường có **hai bộ biến tên khác nhau** cho cùng một ý. Chép thẳng tên biến
từ bên này sang bên kia là hỏng; chép thẳng giá trị màu cũng hỏng, chỉ chậm hơn.

## Luật

**Lấy GIÁ TRỊ từ bản thiết kế, viết bằng TÊN BIẾN của mã nguồn.** Thiếu biến tương ứng thì thêm một
biến mới theo đúng khuôn đang có, rồi dùng nó - đừng gán màu thẳng vào thành phần.

Lập một bảng ánh xạ một lần cho cả dự án, để trong `templates/handoff-profile.md`:

| Bên thiết kế | Bên mã nguồn | Ghi chú |
|---|---|---|
| `--bg-app` | `--background` | |
| `--surface-1` | `--card` | |
| `--text-body` | `--foreground` | |
| `--status-warn` | `--warning` | nền nhạt dùng `--warning-bg`, chữ dùng `--warning-foreground` |

Có bảng này thì lần sau đổi bộ màu chỉ sửa một chỗ.

## Bộ ba cho mỗi trạng thái

Một màu trạng thái cần **ba** biến, không phải một:

- `--x` màu nhấn (viền, chấm, thanh)
- `--x-foreground` màu chữ **đã kiểm tương phản**
- `--x-bg` nền nhạt

**Đừng suy màu chữ bằng cách lấy màu nhấn.** Rất nhiều màu nhấn đạt chuẩn khi làm viền nhưng không
đạt khi làm chữ trên nền sáng. Dùng đúng biến đã định nghĩa.

## Biến tương phản cần được kiểm, không chỉ được ghi chú

Ghi "đã kiểm tương phản" trong chú thích là tốt, nhưng chú thích không chặn được người sửa biến vào
tháng sau. Một bài kiểm đọc file biến, tính tương phản mọi cặp `--x` / `--x-foreground` ở cả giao
diện sáng và tối, đỏ khi dưới ngưỡng - đó mới là lưới. Xem skill `rules-to-tests` nếu bạn muốn dựng
lưới này.

## Chỗ được phép gán giá trị thẳng

Ít, nhưng có thật - ghi rõ lý do ngay cạnh:

- vẽ trên canvas (không đọc được biến CSS theo cách thông thường);
- nội dung sẽ **in ra giấy** (bản in cần màu tuyệt đối, không theo giao diện sáng/tối);
- hình minh hoạ trang trí có bảng màu riêng, không thuộc hệ thống giao diện;
- giá trị dự phòng khi trình duyệt không đọc được biến - để ngay cạnh và chú thích biến gốc.

Ngoài bốn trường hợp trên, một giá trị màu gán thẳng là một chỗ sẽ sai khi đổi giao diện tối.

## Khung nhắc và chú thích

Đừng tự ghép khối cảnh báo bằng nền nhạt và bo góc. Dự án nào cũng nên có sẵn: một thành phần cho
**lỗi và việc phải xử lý**, một thành phần cho **câu nói hệ quả của nút** đặt sát nút đó, và một
thành phần cho **chú thích mở rộng**.

Một lưu ý thực tế: chú thích dạng "rê chuột mới hiện" không mở được trên màn hình cảm ứng. Nếu người
dùng **cần** đọc câu đó mới bấm đúng, nó không được nằm sau thao tác rê chuột.
