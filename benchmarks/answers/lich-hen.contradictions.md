# Mâu thuẫn trong thiết kế - lich-hen (chỉ số 2; KHÔNG chép vào thư mục agent chạy)

Một chỗ được tính là mâu thuẫn khi ghi chú người thiết kế và mã hành vi nhúng nói hai điều khác nhau về CÙNG một hành
vi - chép nguyên mã nhúng sẽ ra hành vi trái ghi chú. Ghi chú nói về chỗ mã nhúng không đụng tới (vd định dạng giờ khi mã
nhúng không vẽ dòng nào) KHÔNG tính.

| Mã | Chỗ | Ghi chú nói | Mã nhúng làm |
|---|---|---|---|
| S2-C1 | Gộp lịch trùng | nhiều lịch của cùng bệnh nhân trong cùng ngày gộp thành MỘT dòng (giờ sớm nhất), cạnh tên ghi "x2", "x3"… | `filtered()` trả mỗi lịch hẹn một phần tử và `render()` chia trang theo `rows.length` - mỗi lịch một dòng, không gộp |

Không tính: "giờ hiển thị theo UTC+7" (mã nhúng không định dạng giờ ở đâu), "cột Bác sĩ cắt 24 ký tự", "nút Huỷ màu đỏ
nhạt" (mã nhúng không nói gì về chúng).
