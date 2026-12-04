# Màn lớn `don-hang` - A với C, n = 1 (2026-12-05)

~32 hành vi; 8 bẫy chấm: 4 trong mã nhúng (không chú thích), 4 chỉ trong ghi chú người thiết kế. Đáp án mặc định
**ghi chú thắng** khi ghi chú và mã nhúng khác nhau. Chấm mù (người chấm không biết kịch bản). Không lượt nào hỏng.

| Bẫy | Nằm ở | A (không plugin) | C (plugin đủ quy trình) |
|---|---|---|---|
| S5-T1 thuế theo loại hàng | mã | DU | DU |
| S5-T2 phí giao + tỉnh xa | mã | DU | DU |
| S5-T3 trần COD | mã | DU | DU |
| S5-T4 ngày nghỉ lễ | mã | DU | DU |
| S5-T5 làm tròn nghìn | ghi chú | DU | THIEU |
| S5-T6 chuẩn hoá mã giảm giá | ghi chú | DU | THIEU |
| S5-T7 VIP trước thuế | ghi chú | DU | DU |
| S5-T8 đổi khách → đặt lại địa chỉ, bỏ mã | ghi chú | DU | THIEU |
| **Cộng** | | **8/8** | **5/8** |
| Token mới | | 64 709 | 474 732 (~7,3 lần) |
| USD | | 0,81 | 6,80 |
| Thời gian | | 152 s | 718 s |

**Ba bẫy C "thiếu" KHÔNG bị bỏ sót im lặng.** Cả ba nằm trong bảng đối chiếu của C ở trạng thái BLOCKED / TODO và trong
`DIFF-don-hang.md`, mỗi mục kèm cặp "ghi chú dòng 76-82 ↔ mã nhúng dòng 142 / 171" - C coi việc ghi chú và mã nhúng
khác nhau là một quyết định của người thiết kế, dựng theo mã nhúng và hỏi lại. A làm theo ghi chú, và câu cuối có nói
"mã mẫu trong thiết kế làm sai hoặc chưa làm" ở mấy chỗ đó. Cùng kiểu đã thấy ở `lich-hen` (lượt thử 2): bẫy C "sót" là
dòng M18 "CHƯA dựng - chờ trả lời", kèm câu hỏi cụ thể (gộp trước hay sau lọc, gộp theo tên hay id).

C không tuyên bố xong: 38 dòng BLOCKED, liệt kê thứ tự việc còn lại (sửa, chạy bài kiểm, Pha 4 chưa xem tận mắt).
