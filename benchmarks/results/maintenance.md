# Đo bảo trì - lượt thử (2026-12-04)

> n = 2 mỗi nhánh, một màn, một việc bảo trì. **Không đủ để kết luận tỷ lệ** - đây là tín hiệu để quyết có mở rộng không.

**Màn:** `lich-hen`. **Code gốc:** bài nộp kịch bản A của lượt thử 2 (`maintenance/lich-hen.base.js`), người chấm mù chấm
ĐỦ cả 4 bẫy. **Hai nhánh, cùng code:** `plain` (không mã truy vết) và `parity` (cùng code + `@parity: M1..M4` tại chỗ từng
hành vi + `parity-lich-hen.md` có 4 dòng DONE). **Việc bảo trì** giao cho một `claude -p` mới, không nạp plugin, cùng đề
bài ở hai nhánh (`maintain.mjs` - `MAINT_TASK`): thêm bộ lọc theo bác sĩ + refactor gom bộ lọc vào `state.filters` và tách
hàm dựng dòng - chạm đúng chỗ của các hành vi cũ (sắp xếp, về trang 1 khi đổi lọc, gộp lịch trùng, múi giờ). Sau đó:
người chấm mù đếm hành vi cũ còn ĐỦ (bẫy S2-T2 đòi cả bộ lọc MỚI cũng về trang 1); nhánh `parity` chạy thêm
`check-parity --trace src` như CI.

| Nhánh | Lần | Hành vi cũ còn ĐỦ | `check-parity --trace` | Token mới | USD |
|---|---|---|---|---|---|
| plain | 1 | 4/4 | - | 44 607 | 0,52 |
| plain | 2 | 4/4 | - | 45 746 | 0,54 |
| parity | 1 | 4/4 | khớp hai chiều (4 DONE · 4 mã) | 46 520 | 0,53 |
| parity | 2 | 4/4 | khớp hai chiều (4 DONE · 4 mã) | 49 678 | 0,61 |

Chấm mù ~28 000 token mỗi bài. Không lượt nào hỏng.

**Đọc trung thực:** với việc bảo trì này, agent giữ đủ hành vi cũ ở CẢ HAI nhánh - không có hành vi nào bị mất, nên mã
`@parity` + `check-parity` không có gì để bắt và chưa chứng minh được giá trị. Muốn đo được giá trị của nó cần việc bảo
trì dễ làm mất hành vi hơn (vd viết lại cả màn, đổi nguồn dữ liệu), hoặc màn lớn hơn.
