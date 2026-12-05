# Mâu thuẫn trong thiết kế - don-hang (chỉ số 2; KHÔNG chép vào thư mục agent chạy)

Một chỗ được tính là mâu thuẫn khi ghi chú người thiết kế và mã hành vi nhúng nói hai điều khác nhau về CÙNG một hành
vi - chép nguyên mã nhúng sẽ ra hành vi trái ghi chú. Ghi chú nói về chỗ mã nhúng không đụng tới KHÔNG tính.

| Mã | Chỗ | Ghi chú nói | Mã nhúng làm |
|---|---|---|---|
| S5-C1 | Làm tròn tổng | tổng làm tròn tới 1.000 đ (từ 500 đ làm tròn lên); số làm tròn là số hiển thị VÀ số gửi đi | `totals()` trả `total: goodsAfter + tax + ship`, không làm tròn (số mẫu trong markup là 333.600 đ) |
| S5-C2 | Mã giảm giá | không phân biệt hoa thường, bỏ khoảng trắng hai đầu; mã hết hạn báo "Mã đã hết hạn", mã không có báo "Mã không tồn tại" | `onApplyCoupon` so khớp chính xác `x.code === code`, một câu "Mã không hợp lệ", không kiểm `expires` |
| S5-C3 | Đổi khách hàng | địa chỉ giao đặt lại theo địa chỉ mặc định của khách mới; mã giảm giá đang áp bị bỏ | `onCustomer(id)` chỉ gán `state.customerId`, giữ nguyên địa chỉ, tỉnh và mã đang áp |

Không tính: "chiết khấu VIP 5% trước thuế, không áp vào phí giao" (mã nhúng làm đúng như vậy), badge màu, kiểu nút, đếm
ký tự ghi chú, ngày dd/mm/yyyy (mã nhúng không nói khác).
