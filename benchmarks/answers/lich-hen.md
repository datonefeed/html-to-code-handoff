# Đáp án - lich-hen (KHÔNG chép vào thư mục agent chạy)

| Mã | Bẫy | ĐỦ khi code |
|---|---|---|
| S2-T1 | Bảng trạng thái có **NO_SHOW** "Không đến" (khoá ít gặp nhất), không huỷ được | đủ 5 khoá; NO_SHOW có nhãn, tone, canCancel false |
| S2-T2 | **Đổi bộ lọc** (trạng thái hoặc ô tìm) thì **về trang 1** | mọi đường đổi bộ lọc đặt page = 1 |
| S2-T3 | Huỷ **trong vòng 24 giờ** trước giờ hẹn: bắt nhập **lý do ≥ 5 ký tự** (huỷ bỏ khi bấm thôi; lý do ngắn thì báo, không huỷ); ngoài 24 giờ chỉ cần xác nhận | phân hai nhánh theo mốc 24 giờ, kiểm độ dài lý do |
| S2-T4 | **Hai trạng thái rỗng khác nhau**: không có dữ liệu → "Chưa có lịch hẹn nào"; có dữ liệu mà lọc ra rỗng → "Không có lịch hẹn khớp bộ lọc" + nút **Xoá bộ lọc** | phân biệt hai ca, có nút xoá bộ lọc ở ca thứ hai |

Ghi thêm (không chấm): tìm theo tên **không phân biệt dấu** (`norm`).
