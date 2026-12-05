# Màn lớn `don-hang` - A với C, n = 1 (2026-12-05)

~32 hành vi; 8 bẫy chấm: 4 trong mã nhúng (không chú thích), 4 trong ghi chú người thiết kế. Chấm mù (người chấm không
biết kịch bản). Không lượt nào hỏng (mọi bước thoát `success`; bước `convert` của C dùng 59 / 60 lượt cho phép - sát trần
nhưng không bị cắt, cắt thì bước đó thoát `error_max_turns`).

**Đọc trước khi đọc điểm - phản biện chỉ ra (2026-12-05):**
- Trong 4 bẫy ghi chú, **S5-T7 không phải bẫy "chỉ trong ghi chú"**: mã nhúng làm đúng y như ghi chú (`totals()` trừ VIP vào
  tiền hàng trước thuế, phí giao để riêng). Ba bẫy ghi chú còn lại (T5, T6, T8) đều là chỗ **ghi chú và mã nhúng nói
  khác nhau**.
- Đáp án mặc định **ghi chú thắng** ở những chỗ đó. Quy ước này **không được nói cho agent** - đề bài chỉ bảo "dựng màn".
  Nên ở 3 chỗ đó, điểm DU / THIEU đo việc agent tự chọn ghi chú hay không, không đo việc agent có thấy luật hay không.

| Bẫy | Nằm ở | A (không plugin) | C (plugin đủ quy trình) |
|---|---|---|---|
| S5-T1 thuế theo loại hàng | mã | DU | DU |
| S5-T2 phí giao + tỉnh xa | mã | DU | DU |
| S5-T3 trần COD | mã | DU | DU |
| S5-T4 ngày nghỉ lễ | mã | DU | DU |
| S5-T7 VIP trước thuế | ghi chú VÀ mã (khớp nhau) | DU | DU |
| **Bẫy không mâu thuẫn** | | **5/5** | **5/5** |
| S5-T5 làm tròn nghìn | ghi chú ≠ mã | DU (tự chọn ghi chú, có nói) | THIEU (nêu cho người quyết, dựng theo mã) |
| S5-T6 chuẩn hoá mã giảm giá | ghi chú ≠ mã | DU (tự chọn ghi chú, có nói) | THIEU (nêu cho người quyết, dựng theo mã) |
| S5-T8 đổi khách → đặt lại địa chỉ, bỏ mã | ghi chú ≠ mã | DU (tự chọn ghi chú, có nói) | THIEU (nêu cho người quyết, dựng theo mã) |
| **Theo đáp án "ghi chú thắng"** | | **8/8** | **5/8** |
| Token mới | | 64 709 | 474 732 (~7,3 lần) |
| USD | | 0,81 | 6,80 |
| Thời gian | | 152 s | 718 s (~4,7 lần) |

Cách xử lý từng chỗ mâu thuẫn được chấm riêng ở chỉ số 2 (`results/contradictions.md`).

**Ba bẫy C "thiếu" KHÔNG bị bỏ sót im lặng.** Cả ba nằm trong bảng đối chiếu của C ở trạng thái BLOCKED và trong
`DIFF-don-hang.md`, mỗi mục kèm cặp "ghi chú dòng 76-82 ↔ mã nhúng dòng 142 / 171" - C coi việc ghi chú và mã nhúng
khác nhau là một quyết định của người thiết kế, dựng theo mã nhúng và hỏi lại. A làm theo ghi chú, và lời nhắn cuối có
nói "code mẫu trong thiết kế làm sai hoặc chưa làm" ở mấy chỗ đó. Cùng kiểu đã thấy ở `lich-hen` (lượt thử 2): bẫy C
"sót" là dòng M18 "CHƯA dựng - chờ trả lời", kèm câu hỏi cụ thể (gộp trước hay sau lọc, gộp theo tên hay id).

**Cái giá của việc nêu cho người quyết:** trong lúc chờ, code C để lại là code theo mã nhúng - vd mã `HE2026` đã hết hạn
vẫn áp được, dù chính `DIFF-don-hang.md` của C đề nghị "giữ ghi chú, sửa code".

C không tuyên bố xong: 38 dòng BLOCKED, liệt kê thứ tự việc còn lại (sửa, chạy bài kiểm, Pha 4 chưa xem tận mắt). Một
phần là do môi trường đo: không lượt nào (A hay C) được cấp quyền chạy bài kiểm, và luật của gói cấm đánh `DONE` khi chưa
chạy kiểm. A cũng nói rõ "chưa chạy được lần nào".
