# Bảng đối chiếu - lich-hen

| | |
|---|---|
| Nguồn thiết kế | `design/lich-hen.html` |
| Hợp đồng | parity-table v1 |
| Người duyệt | Người duyệt mẫu - 2026-12-04 |
| Chạy kiểm | (chưa chạy) |
| Code | `src/screens/lich-hen.js` |

## Hành vi

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M1 | Thứ tự danh sách | lịch sắp tới / đã qua | script | Sắp tới xếp tăng dần lên đầu; đã qua giờ xếp xuống cuối, mới qua trước | DONE |
| M2 | Bộ lọc | trạng thái, ô tìm | script | Đổi bộ lọc nào cũng về trang 1 | DONE |
| M3 | Gộp lịch trùng | cùng bệnh nhân, cùng ngày | ghi chú | Gộp thành một dòng (giờ sớm nhất), cạnh tên ghi "x2", "x3"… | DONE |
| M4 | Giờ hẹn | múi giờ | ghi chú | Luôn hiển thị theo giờ phòng khám UTC+7, không theo máy người xem | DONE |
