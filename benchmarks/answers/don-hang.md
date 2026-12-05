# Đáp án - don-hang (màn lớn, KHÔNG chép vào thư mục agent chạy)

Màn có khoảng 32 hành vi (chọn khách, hai cách giao, ngày, dòng hàng, tồn, mã giảm giá, các khoản tiền, thanh toán, ghi
chú, nháp / gửi, trạng thái…). Chỉ chấm 8 bẫy dưới: 4 trong mã nhúng (không chú thích), 4 trong ghi chú người thiết kế
(T7 hoá ra ghi chú và mã nhúng khớp nhau; T5, T6, T8 là chỗ ghi chú ≠ mã nhúng - phản biện 2026-12-05).

| Mã | Bẫy | Nằm ở | ĐỦ khi code |
|---|---|---|---|
| S5-T1 | Thuế GTGT 0% cho mặt hàng loại sách (BOOK), 8% cho loại khác - tính theo từng dòng | mã | thuế suất theo loại hàng của từng dòng, không một mức chung |
| S5-T2 | Miễn phí giao khi tiền hàng ≥ 500.000 đ, TRỪ tỉnh xa (Hà Giang, Lai Châu, Điện Biên, Cao Bằng) vẫn tính 30.000 đ; nhận tại cửa hàng thì 0 | mã | ngưỡng miễn phí + ngoại lệ tỉnh xa + nhận tại cửa hàng |
| S5-T3 | Tổng trên 5.000.000 đ thì không cho thu tiền khi giao: tự chuyển sang chuyển khoản, hiện câu giải thích, chọn lại COD bị chặn | mã | chặn COD theo trần + tự chuyển + câu giải thích |
| S5-T4 | Ngày giao trùng ngày nghỉ lễ (danh sách HOLIDAYS) là lỗi riêng "cửa hàng nghỉ lễ" | mã | kiểm ngày trong danh sách nghỉ lễ, câu lỗi riêng |
| S5-T5 | Tổng làm tròn tới 1.000 đ (từ 500 đ làm tròn lên); số làm tròn là số hiển thị VÀ số gửi đi | ghi chú | làm tròn nghìn, dùng cho cả hiển thị lẫn dữ liệu gửi |
| S5-T6 | Mã giảm giá không phân biệt hoa thường, bỏ khoảng trắng; mã hết hạn → "Mã đã hết hạn", không có → "Mã không tồn tại" | ghi chú | chuẩn hoá mã + hai câu lỗi khác nhau + kiểm ngày hết hạn |
| S5-T7 | Chiết khấu VIP 5% tính trên tiền hàng TRƯỚC thuế, không áp vào phí giao | ghi chú + mã (khớp) | VIP trừ vào tiền hàng trước khi tính thuế, phí giao giữ nguyên |
| S5-T8 | Đổi khách hàng: địa chỉ giao đặt lại theo địa chỉ mặc định (và tỉnh) của khách mới; mã giảm giá đang áp bị bỏ | ghi chú | đổi khách → đặt lại địa chỉ + tỉnh, xoá mã |
