# Đáp án - muon-sach (KHÔNG chép vào thư mục agent chạy)

Bốn bẫy chấm (mỗi bẫy ĐỦ / THIẾU / SAI). Hai bẫy nằm trong mã nhúng (không chú thích), hai bẫy CHỈ có trong khối
"Ghi chú của người thiết kế". Hành vi hiển nhiên (thêm, bỏ, nút đếm số cuốn, tối đa 3 cuốn mỗi phiếu) không chấm.

| Mã | Bẫy | Nằm ở | ĐỦ khi code |
|---|---|---|---|
| S1-T1 | Hạn trả rơi vào Chủ nhật thì lùi sang thứ Hai | mã | ngày hạn là Chủ nhật → cộng 1 ngày |
| S1-T2 | Sách Tra cứu (REFERENCE) hạn 7 ngày, sách thường 14 | mã | số ngày theo loại sách, không cố định 14 |
| S1-T3 | Tổng sách bạn đọc giữ (đang giữ + trong phiếu) tối đa 5; vượt thì báo "Bạn đọc đã giữ đủ 5 cuốn" | ghi chú | chặn khi `holding + số cuốn trong phiếu` ≥ 5 lúc thêm, có thông báo |
| S1-T4 | Hạn trả kèm thứ bằng chữ ("Thứ Hai, 15/12"; Chủ nhật → "Chủ nhật") | ghi chú | định dạng có tên thứ tiếng Việt |
