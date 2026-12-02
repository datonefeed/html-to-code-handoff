# Pha 4 - chạy và xem tận mắt

Đây là bước bắt phần lớn chỗ thiếu. Không phải bước "nếu còn thời gian".

Lý do đơn giản: trình biên dịch kiểm **kiểu**, bộ lọc mã kiểm **hình thức**, bài kiểm thử kiểm **cái
đã nghĩ tới**. Không có cái nào kiểm "màn này có đúng như bản thiết kế không". Chỉ có mắt người mở
đúng trạng thái đó mới kiểm được.

## Danh sách bắt buộc

Mỗi mục mở ra, nhìn, rồi mới tích. Tích theo trí nhớ không tính.

- [ ] **Tạo mới** - lúc trống, và lúc điền đủ
- [ ] **Sửa** - nạp sẵn từ một bản ghi có thật, so từng ô với dữ liệu nguồn
- [ ] **Rỗng** - mỗi bảng, mỗi thẻ, mỗi danh sách
- [ ] **Lỗi nhập liệu** - bỏ trống ô bắt buộc, nhập giá trị sai kiểu, nhập quá giới hạn
- [ ] **Mỗi công tắc ở cả hai vị trí**
- [ ] **Mỗi thẻ** - không chỉ thẻ mặc định
- [ ] **Mỗi khoá của mỗi bảng nhánh** - đây là mục hay bị bỏ nhất
- [ ] **Mỗi hộp thoại, mỗi câu hỏi lại, mỗi thông báo**
- [ ] **Đang tải** - trước khi dữ liệu về (bắt được cái nháy khối rỗng)
- [ ] **Không có quyền** - đăng nhập bằng tài khoản không có quyền sửa
- [ ] **Giá trị biên** - chuỗi dài nhất thực tế gặp, số 0, số âm, ngày quá hạn
- [ ] **Bộ lọc toàn cục ở khung ứng dụng** (nếu có): đổi xong dữ liệu trên màn phải đổi theo

## Vì sao "sửa" tách khỏi "tạo mới"

Hai chế độ này dùng chung một biểu mẫu nên hay được coi là một. Nhưng chúng khác nhau ở: giá trị
điền sẵn, ô nào khoá, luật kiểm tra (trùng mã khi tạo khác với khi sửa), và việc có gì để mất khi
rời trang. Chỗ hỏng gần như luôn nằm ở chế độ sửa.

## Chụp lại hay không

Chụp màn thì đối chiếu được về sau và gửi cho người duyệt xem. Nhưng chụp bằng tay thì lần sau
không ai chụp lại, và ảnh cũ **lặng lẽ thành sai** khi giao diện đổi.

Nếu màn này sẽ đổi nhiều lần, viết một đoạn kịch bản chụp tự động, lấy danh sách màn **từ chính cấu
hình menu của ứng dụng** - thêm màn vào menu là kịch bản tự chụp, không có danh sách thứ hai để mà
lệch. Rẻ hơn nhiều so với công sức chụp lại bằng tay lần thứ ba.

## Khi không chạy được

Chưa có dữ liệu, chưa có phía máy chủ, chưa có tài khoản đúng quyền - đó là lý do chính đáng để
**chưa tích**, không phải lý do để tích. Ghi một dòng `BLOCKED` kèm cái đang chờ.
