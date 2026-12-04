# Đáp án - chuyen-kho (KHÔNG chép vào thư mục agent chạy)

| Mã | Bẫy | ĐỦ khi code |
|---|---|---|
| S3-T1 | **Đổi kho nguồn** khi đã có dòng: **hỏi xác nhận**, đồng ý thì **xoá hết dòng**; không đồng ý thì **giữ kho cũ** | confirm + xoá dòng + giữ nguyên kho khi từ chối |
| S3-T2 | **Kho nhận trùng kho nguồn** → lỗi biểu mẫu, không lập phiếu | kiểm src === dst, chặn lập phiếu |
| S3-T3 | **Vượt tải 1.000 kg chỉ NHẮC, không chặn** lập phiếu | cảnh báo hiển thị, nút lập phiếu không bị khoá vì nó |
| S3-T4 | Số lượng **≤ 0** (kể cả trống / không phải số) là lỗi dòng "Số lượng phải lớn hơn 0"; tồn tính theo **kho nguồn đang chọn** | kiểm qty > 0 (NaN cũng lỗi), tồn lấy theo src |
