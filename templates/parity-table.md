# Bảng đối chiếu - <Tên màn>

> Chép file này khi nguồn thiết kế không phải HTML (ảnh, file công cụ thiết kế), hoặc khi muốn viết
> tay. Nguồn HTML thì dùng `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs"` để có sẵn dòng.

| | |
|---|---|
| Nguồn thiết kế | `<đường dẫn hoặc liên kết>` |
| Hợp đồng | parity-table v1 |
| Người duyệt | (chưa duyệt) - ghi `<tên> - <YYYY-MM-DD>` khi đã duyệt xong bảng |
| Chạy kiểm | (chưa chạy) - ghi `<lệnh> · <kết quả> · <tên> - <YYYY-MM-DD>` sau khi CHẠY bộ kiểm |
| Quy trình | đủ - người duyệt đổi thành `nhẹ - <lý do>` nếu chọn bỏ Pha 3 cho màn nhỏ |
| Loại nguồn | có mã hành vi nhúng / tĩnh / chỉ có ảnh |
| Chế độ màn phục vụ | tạo mới · sửa · xem · duyệt · … |
| Code | `<đường dẫn>` (ghi "chưa có" nếu dựng mới) |
| Người dựng | |
| Người chấm | |
| Ngày | |

Trạng thái: `DONE` xong · **`MISSING` code thiếu / làm khác, KHÔNG cố ý -> việc phải sửa** · `DIFF`
lệch có chủ ý (phải có mặt ở Danh sách lệch) · `BLOCKED` chờ phía khác (cũng vào Danh sách lệch) ·
`TODO` chưa làm.

---

## (a) Trường nhập

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M1 |  |  |  |  | TODO |

## (b) Phần tử bấm được - ghi HÀNH VI thật, không ghi "có nút"

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M2 |  |  |  |  | TODO |

## (c) Bảng nhánh - MỖI KHOÁ là một biến thể phải phủ

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M3 |  | `n` nhánh: … |  |  | TODO |

## (d) Hàm xử lý

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M4 |  |  |  |  | TODO |

## (e) Điều kiện ẩn / hiện / khoá

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M5 |  |  |  |  | TODO |

## (f) Trường dữ liệu của màn

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M6 |  |  |  |  | TODO |

## (g) Trạng thái demo người thiết kế khai - phải phủ hết

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M7 |  |  |  |  | TODO |

## (h) Thông báo / hỏi lại

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M8 |  |  |  |  | TODO |

## (i) Quan hệ liên màn

| # | Mục | Chi tiết | Dòng | Hành vi đúng phải là gì | Trạng thái |
|---|-----|----------|------|-------------------------|------------|
| M9 | thực thể dùng chung |  |  |  | TODO |
| M10 | phụ thuộc nối chuỗi |  |  |  | TODO |
| M11 | điều hướng tới màn khác |  |  |  | TODO |
| M12 | bộ nhớ đệm dùng chung |  |  |  | TODO |
| M13 | ràng buộc toàn vẹn |  |  |  | TODO |

---

## Ma trận hành vi theo biến thể

> Một bảng cho mỗi phần tử xuất hiện trên nhiều loại / trạng thái. **Không để ô trống** - không có
> hành vi thì viết "không có".

| Loại | Điều khiển 1 | Điều khiển 2 | Điều khiển 3 |
|---|---|---|---|
|  |  |  |  |

---

## Danh sách lệch (cần người quyết)

| # | Lệch chỗ nào | Vì sao | Xử lý tạm |
|---|--------------|--------|-----------|
|  |  |  |  |

---

## Dòng đã xoá khỏi bảng (và vì sao)

> Bảng này KHÔNG có cột Trạng thái, nên `check-parity.mjs` bỏ qua nó - cứ ghi tự nhiên.

| # | Vì sao xoá |
|---|------------|
|  |  |

---

## State đã chạy và xem tận mắt

- [ ] Tạo mới - trống và điền đủ
- [ ] Sửa - nạp sẵn từ bản ghi thật, so từng ô
- [ ] Rỗng - mỗi bảng, mỗi thẻ
- [ ] Lỗi nhập liệu - thiếu ô bắt buộc, giá trị sai
- [ ] Mỗi công tắc ở cả hai vị trí
- [ ] Mỗi thẻ
- [ ] Mỗi khoá của mỗi bảng nhánh ở mục (c)
- [ ] Mỗi hộp thoại, mỗi câu hỏi lại, mỗi thông báo ở mục (h)
- [ ] Đang tải
- [ ] Không có quyền sửa
- [ ] Giá trị biên - chuỗi dài nhất, số 0, số âm
- [ ] Đổi phạm vi (nếu màn lọc theo đơn vị)
