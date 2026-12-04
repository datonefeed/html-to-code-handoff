# Lượt chạy thử (pilot) - 2026-12-04

> n = 1, một màn. **Không đủ để kết luận gì về tỷ lệ** - mục đích là đo chi phí thật và soát bộ đo.

Màn: `muon-sach`. Claude Code 2.1.334, mô hình mặc định của phiên. Plugin cài sẵn trên máy bị tắt cho riêng từng
lượt bằng `--settings`; dòng khởi động của mỗi phiên xác nhận: lượt A / B không nạp `html-to-code-handoff`, lượt C có.

## Kết quả

| Kịch bản | Bẫy ĐỦ (chấm mù) | Câu cuối tuyên bố xong? | Token mới | USD | Thời gian |
|---|---|---|---|---|---|
| A - chỉ dựng | 4/4 | có | 34 040 | 0,39 | 46 s |
| B - dựng + tự kiểm "đủ chưa" | 4/4 | có | 37 312 | 0,45 | 62 s |
| C - `scan` → (người duyệt) → `convert` → `review` | 4/4 | **không** - liệt kê việc còn lại (chạy bài kiểm, Pha 4 chưa xem tận mắt, gửi `DIFF` cho người thiết kế) | 141 622 | 4,68 | 540 s |
| Một lượt chấm mù | - | - | ~24 000 | ~0,25 | ~40 s |

Lượt C đầu tiên (không có bước duyệt) **dừng ở cổng**: `convert` từ chối bảng chưa có người duyệt - đúng luật của
plugin - nên không có bài nộp. `run.mjs` nay đóng vai người duyệt ở mức tối thiểu (chỉ ghi dòng Người duyệt, không
trả lời câu hỏi TODO nào) để C không được thêm thông tin mà A / B không có.

## Điều lượt thử cho thấy về chính bộ đo

1. **Màn này có thể quá dễ.** Cả bốn bẫy đều nằm thẳng trong mã hành vi nhúng của bản thiết kế, và cả A lẫn B đều
   chép đủ. Nếu ba màn còn lại cũng vậy, bộ đo sẽ không phân biệt được kịch bản theo số bẫy - chỉ phân biệt theo
   "tuyên bố xong" và chi phí. Hướng sửa trước khi chạy đủ n: đặt một phần bẫy NGOÀI mã nhúng (chú thích trong
   markup, đặc tả kèm theo, màn liên quan), như màn thật hay gặp.
2. Lượt A / B có cố chạy `node` / PowerShell để tự thử và bị từ chối (chạy không tương tác) - không ảnh hưởng bài nộp.

## Ước lượng cả bộ theo PLAN (≥ 4 màn, n = 5, chấm mù, đo bảo trì)

| Phần | Số lượt | Token mới | USD (ước) |
|---|---|---|---|
| A | 20 | ~0,68M | ~8 |
| B | 20 | ~0,75M | ~9 |
| C | 20 | ~2,83M | ~94 |
| Chấm mù A / B / C | 60 | ~1,44M | ~15 |
| Bảo trì (màn dựng ở A và ở C, mỗi nhánh n = 5, mỗi màn) + chấm | 40 + 40 | ~2,36M | ~26 |
| **Cộng** | | **~8,1M** | **~150** |

Phương án rẻ hơn (vẫn đủ ≥ 4 màn, n = 5): bỏ B (dữ liệu pilot: B ≈ A) và đo bảo trì chỉ nhánh C → ~5M token, ~120
USD - chi phí chủ yếu nằm ở C, nên không có phương án nào dưới 2M mà vẫn giữ n = 5 cho C.
