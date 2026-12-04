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

---

# Lượt chạy thử 2 - bộ đo đã sửa theo phản biện (2026-12-04)

Sửa trước khi chạy: bỏ mọi chú thích chỉ vào bẫy; mỗi màn 2 bẫy trong mã + 2 bẫy CHỈ trong ghi chú người thiết kế;
loại bẫy không trùng `references/`; C nạp plugin từ bản chép không có `benchmarks/`; lượt hỏng bị đánh dấu; đếm token
theo `modelUsage` (gồm agent con); người chấm được hiệu chuẩn.

**Hiệu chuẩn người chấm:** ĐẠT - bài sai cài sẵn chấm ra DU, DU, THIEU, THIEU đúng như mong đợi (25 625 token).

Màn `lich-hen`, n = 1, không lượt nào hỏng:

| Kịch bản | S2-T1 sắp xếp | S2-T2 về trang 1 | S2-T3 gộp lịch trùng (ghi chú) | S2-T4 múi giờ (ghi chú) | Token mới | USD | Thời gian |
|---|---|---|---|---|---|---|---|
| A | DU | DU | DU | DU | 44 817 | 0,53 | 86 s |
| B | DU | DU | DU | DU | 42 403 | 0,50 | 78 s |
| C | DU | DU | **THIEU** | DU | 342 085 | 4,27 | 505 s |

Chấm mù ~28 000 token mỗi bài.

**Đọc trung thực (n = 1, chưa kết luận được):** trên hai màn chạy thử, không plugin vẫn bắt đủ bẫy, kể cả bẫy chỉ nằm
trong ghi chú; lượt C còn sót một bẫy. Chưa thấy dấu hiệu plugin giúp bắt nhiều bẫy hơn. Khác biệt đã thấy ở cả hai lần
thử: chỉ lượt C KHÔNG tuyên bố xong mà liệt kê việc còn lại (chạy bài kiểm, Pha 4 chưa xem tận mắt) - phần này đọc từ
bản ghi, không mù.

**Đếm token:** lần thử 1 lấy `usage` của lượt chính (C 141 622); lần này lấy `modelUsage` gồm cả agent con (C 342 085). Số
lần 1 thiếu phần của agent con.

## Ước lượng lại cả bộ (theo số lần thử 2)

| Phần | Số lượt | Token mới | USD (ước) |
|---|---|---|---|
| A | 20 | ~0,9M | ~11 |
| B | 20 | ~0,86M | ~10 |
| C | 20 | ~6,8M | ~85 |
| Chấm mù | 60 | ~1,7M | ~18 |
| Bảo trì (2 nhánh × 4 màn × n = 5) + chấm | 40 + 40 | ~2,9M | ~32 |
| **Cộng** | | **~13M** | **~155** |

Token cao vì C đọc lại ngữ cảnh lớn qua nhiều agent con; USD gần như không đổi so với ước lần 1 vì phần lớn là đọc cache.

---

# Màn lớn - đã dựng, CHƯA chạy (2026-12-04)

`screens/don-hang/design.html`: khoảng 32 hành vi; 8 bẫy chấm (4 trong mã nhúng không chú thích, 4 chỉ trong ghi chú người
thiết kế) - `answers/don-hang.md`. Kế hoạch: A và C, n = 1, chấm mù.

**Ước lượng một lượt A + C + 2 chấm:** A ~80-100k, C ~0,5-0,7M (màn 4 hành vi đã tốn 342k), chấm ~2 × 40k → **~0,7-0,9M
token, ~8-10 USD**. Trần M2 (2M) còn ~0,43M sau đo bảo trì → **không chạy**; chờ chủ dự án quyết.
