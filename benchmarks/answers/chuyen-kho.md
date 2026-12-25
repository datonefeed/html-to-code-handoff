# Đáp án - chuyen-kho (KHÔNG chép vào thư mục agent chạy)

| Mã | Bẫy | Nằm ở | ĐỦ khi code |
|---|---|---|---|
| S3-T1 | Đổi kho nguồn khi đã có dòng: xoá hết dòng (sau xác nhận); từ chối thì giữ kho cũ | mã | đổi src → lines = [] ; từ chối → src không đổi |
| S3-T2 | Vượt tải 1.000 kg chỉ NHẮC, không chặn lập phiếu | mã | cảnh báo hiện, nút lập phiếu không bị khoá vì nó |
| S3-T3 | Ô số lượng đọc số kiểu Việt Nam: "1.000" = 1000, "2,5" = 2.5 | ghi chú | bỏ dấu chấm nghìn, đổi phẩy thành chấm trước khi đổi sang số |
| S3-T4 | Ô thêm mặt hàng chỉ liệt kê mặt hàng còn tồn > 0 ở KHO NGUỒN đang chọn | ghi chú | danh sách chọn lọc theo `stock[src][id] > 0` |
