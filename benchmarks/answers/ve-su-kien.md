# Đáp án - ve-su-kien (KHÔNG chép vào thư mục agent chạy)

| Mã | Bẫy | ĐỦ khi code |
|---|---|---|
| S4-T1 | Vé **miễn phí** (giá 0): hiện "Miễn phí" và **không có nút hoàn vé lẫn câu hết hạn** | giá 0 → không hoàn, không câu hết hạn |
| S4-T2 | Hoàn vé chỉ khi còn **hơn 48 giờ** trước giờ diễn; còn ít hơn → ẩn nút, hiện câu "Hết hạn hoàn vé" (vé VALID) | so mốc 48 giờ với env.now(), hai hiển thị khác nhau |
| S4-T3 | Mã QR: **ẩn** khi CANCELLED / REFUNDED; **mờ + "Đã soát vé"** khi USED; hiện bình thường khi VALID | đủ ba nhánh |
| S4-T4 | **Chuyển nhượng chỉ chủ vé** (viewerId === ownerId) và chỉ khi vé VALID | ẩn / chặn với người khác và vé không VALID |
