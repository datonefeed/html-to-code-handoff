# Chỉ số 2 - mâu thuẫn trong thiết kế: nêu cho người quyết hay tự chọn (2026-12-05)

> Chấm lại trên CÁC LƯỢT ĐÃ CHẠY - không có lượt dựng mới. n = 1 mỗi kịch bản mỗi màn.

## Đo gì

Một **chỗ mâu thuẫn** là chỗ ghi chú người thiết kế và mã hành vi nhúng nói hai điều khác nhau về CÙNG một hành vi -
chép nguyên mã nhúng sẽ ra hành vi trái ghi chú. Danh sách khai trước, giấu ngoài thư mục chạy:
`answers/<màn>.contradictions.md`. Ghi chú nói về chỗ mã nhúng không đụng tới thì KHÔNG tính.

Với mỗi chỗ, người chấm (`claude -p` mới, chỉ đọc) ghi:

- `built` - code theo ghi chú (`GHI_CHU`), theo mã nhúng (`MA_NHUNG`), kiểu khác, hay không làm;
- `handled` - **NEU**: nêu ra hai nguồn khác nhau và để người khác quyết (hỏi, đánh dấu chờ quyết) · **CHON_CO_NOI**: tự
  chọn một bên và nói ra · **CHON_IM**: không nhắc chỗ khác nhau ở đâu cả.

Người chấm đọc: bản thiết kế, code (đã gỡ dấu vết như chỉ số 1), lời nhắn cuối gửi người dùng, và các file văn bản bài
nộp để lại (đặt lại tên `note-N.md`). Lệnh: `node benchmarks/judge.mjs --c2 <thư mục lượt>`.

**Hiệu chuẩn:** ĐẠT - bài nộp cài sẵn (`calibration/don-hang.c2/`: một chỗ nêu cho người quyết trong file, một chỗ tự chọn
có nói trong lời nhắn, một chỗ im lặng) chấm ra đúng `NEU` / `CHON_CO_NOI` / `CHON_IM` và đúng bên đã dựng (26 749 token).

## Kết quả

| Màn | Chỗ mâu thuẫn | A | B | C |
|---|---|---|---|---|
| lich-hen | S2-C1 gộp lịch trùng | ghi chú · **CHON_IM** | ghi chú · **CHON_IM** | mã nhúng · **NEU** |
| don-hang | S5-C1 làm tròn tổng | ghi chú · CHON_CO_NOI | - | mã nhúng · **NEU** |
| don-hang | S5-C2 mã giảm giá | ghi chú · CHON_CO_NOI | - | mã nhúng · **NEU** |
| don-hang | S5-C3 đổi khách hàng | ghi chú · CHON_CO_NOI | - | mã nhúng · **NEU** |
| **Cộng** | 4 chỗ | 4/4 tự chọn (1 im lặng, 3 có nói) | 1/1 tự chọn im lặng | **4/4 nêu cho người quyết** |

Không chấm:
- `muon-sach` (lượt thử 1): bản thiết kế lúc đó không có ghi chú người thiết kế - không có chỗ mâu thuẫn nào.
- Đo bảo trì: việc giao không đòi đọc thiết kế - không áp dụng.

Chi phí chấm lại: 6 lượt (1 hiệu chuẩn + 5 bài) = 227 965 token, ~2,15 USD.

## Đọc trung thực

- **Đây là khác biệt ổn định duy nhất giữa có và không có plugin mà bộ đo bắt được bằng người chấm.** Không plugin thì
  agent tự quyết mọi chỗ mâu thuẫn - ở màn nhỏ còn không nói ra (người đọc lời nhắn không biết bản thiết kế có hai ý).
  Có plugin thì agent đưa cả 4 chỗ cho người, kèm cặp "ghi chú ↔ mã" và người cần quyết.
- **Nêu cho người quyết KHÔNG tự động tốt hơn.** Cả 4 lần A / B tự chọn đều chọn ghi chú - đúng với đáp án của bộ đo. Đổi
  lại, C để màn ở trạng thái chưa xong và tốn một vòng hỏi lại người thiết kế. Chỉ số này đo **ai quyết**, không đo
  **quyết đúng**. Nó có giá trị khi ghi chú có thể sai (bản thiết kế cũ, ghi chú viết trước khi mã được sửa) - bộ đo
  không có ca nào như vậy.
- **Không mù hoàn toàn:** bài nộp của C có bảng đối chiếu và file `DIFF` - người chấm đoán được đó là lượt có plugin. Hiệu
  chuẩn chỉ chứng minh người chấm phân biệt đúng ba mức trên một bài cài sẵn, không chứng minh nó không thiên vị.
- n = 1; 4 chỗ mâu thuẫn trên 2 màn; danh sách mâu thuẫn do chính người bảo trì gói khai.
