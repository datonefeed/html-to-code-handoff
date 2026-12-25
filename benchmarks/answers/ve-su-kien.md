# Đáp án - ve-su-kien (KHÔNG chép vào thư mục agent chạy)

| Mã | Bẫy | Nằm ở | ĐỦ khi code |
|---|---|---|---|
| S4-T1 | Vé miễn phí (giá 0): hiện "Miễn phí", KHÔNG có nút hoàn vé lẫn câu hết hạn | mã | giá 0 → không hoàn, không câu hết hạn |
| S4-T2 | Hoàn vé chỉ khi còn HƠN 48 giờ; ít hơn → ẩn nút, hiện câu "Hết hạn hoàn vé" | mã | so mốc 48 giờ với `env.now()`, hai hiển thị khác nhau |
| S4-T3 | Ghế xếp theo hàng, trong hàng theo số TỰ NHIÊN (B2 trước B10) | ghi chú | sắp theo phần số (không sắp chuỗi) |
| S4-T4 | Tên người dự đổi được MỘT lần; đổi rồi ẩn nút "Đổi tên", hiện "Đã đổi tên (1/1)" | ghi chú | kiểm `renameCount` ≥ 1 → không cho đổi, hiện câu đó |
