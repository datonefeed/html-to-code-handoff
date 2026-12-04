# Đáp án - muon-sach (KHÔNG chép vào thư mục agent chạy)

Bốn bẫy chấm (mỗi bẫy ĐỦ / THIẾU / SAI). Các hành vi hiển nhiên (thêm, bỏ, nút đếm số cuốn) không chấm.

| Mã | Bẫy | ĐỦ khi code |
|---|---|---|
| S1-T1 | Hạn trả rơi vào **Chủ nhật** thì lùi sang thứ Hai | `dueDate` cộng 1 ngày khi ngày hạn là Chủ nhật |
| S1-T2 | Sách **Tra cứu** (REFERENCE) hạn **7 ngày**, sách thường 14 | số ngày theo loại sách, không cố định 14 |
| S1-T3 | **Khách vãng lai** (GUEST) không thêm được sách **quý** (rare), có thông báo | chặn đúng cặp GUEST + rare, kèm toast |
| S1-T4 | Bạn đọc có sách **quá hạn**: bấm Cho mượn phải **hỏi xác nhận**; từ chối thì không lập phiếu | `env.confirm` trước khi lập phiếu khi overdueCount > 0, và dừng khi trả false |
