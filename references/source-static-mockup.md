# Nguồn 2 - HTML tĩnh, không có mã hành vi

Dấu hiệu: file HTML chỉ có markup và kiểu dáng. Có thể có `<script>` nhưng chỉ để chuyển thẻ, mở
menu - không có trạng thái, không có luật.

## Luật số một

**Hành vi KHÔNG nằm trong file này.** Đừng suy luật từ markup - suy ra là bịa. `scan-design.mjs` sẽ
in sẵn một dòng cảnh báo vào đầu bảng khi không thấy mã hành vi.

Markup vẫn cho bạn ba thứ chắc chắn, hãy lấy đủ:

1. **Giá trị hình thức**: màu, khoảng cách, cỡ chữ, bo góc, bóng - lấy đúng, đừng ước lượng.
2. **Danh sách trường và nhãn**: tên, kiểu nhập, cái nào có dấu bắt buộc.
3. **Cấu trúc**: thứ tự khối, thẻ, cột bảng, chỗ đặt nút.

## Lấy hành vi ở đâu

Theo thứ tự ưu tiên:

1. **Đặc tả viết kèm** (nếu có) - đọc hết, kể cả phần phụ lục.
2. **Màn tương đương đã có trong sản phẩm** - cùng kiểu màn thì theo luật đã chạy, đừng phát minh.
3. **Hỏi người ra yêu cầu.** Gom thành một lượt hỏi, mỗi câu kèm: câu này quyết định gì, các lựa
   chọn, cái bạn đề xuất, và nó đang chặn phần nào.

Chưa có câu trả lời thì **dựng giao diện, để hành vi ở trạng thái chặn**, ghi dòng `BLOCKED` trong
bảng và một dòng ở Danh sách lệch. Không đoán rồi dựng - đoán sai thì không ai biết là đoán.

## Những câu markup không trả lời được, phải hỏi

- Ô này bắt buộc theo nghĩa nào: không cho lưu, hay chỉ cảnh báo?
- Lưu xong đi đâu: ở lại, về danh sách, hay mở bản ghi mới?
- Ai được sửa? Sửa được ở trạng thái nào?
- Bảng này sắp xếp mặc định theo gì? Bao nhiêu dòng một trang?
- Xoá là xoá hẳn hay ngừng dùng? Còn nơi khác tham chiếu thì sao?
- Trường tính ra từ trường khác: tính lúc nào, người dùng sửa đè được không?
- Rỗng thì hiện gì? Lỗi tải thì hiện gì? Đang tải thì hiện gì?

## Mẹo rút ngắn

Nếu bộ thiết kế có nhiều màn cùng kiểu (danh sách, chi tiết, biểu mẫu), hãy hỏi một lần cho **mẫu
màn**, chốt thành luật chung, rồi áp cho mọi màn cùng kiểu. Hỏi lại từng màn là cách nhanh nhất làm
người ra yêu cầu mệt và bắt đầu trả lời cho xong.
