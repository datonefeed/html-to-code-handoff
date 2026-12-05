# Chế độ nhẹ - A với C-nhẹ trên màn nhỏ `lich-hen`, n = 1 (2026-12-05)

> Một lượt mỗi kịch bản. Đủ để thấy chi phí, không đủ để nói tỷ lệ bắt lỗi.

**C-nhẹ** (`run.mjs` kịch bản `L`): `scan` → người duyệt ký bảng VÀ ghi `| Quy trình | nhẹ - màn nhỏ, benchmark |` →
`convert`. Không có bước `review` (docs/decisions/0006-che-do-nhe.md). **A** chạy lại mới trong cùng đợt, cùng đề bài như
các lượt A trước. Người chấm hiệu chuẩn lại trước đợt: ĐẠT (24 472 token). Không lượt nào hỏng.

| | A (không plugin) | C-nhẹ | C đủ quy trình (lượt thử 2, cùng màn - để so) |
|---|---|---|---|
| Bẫy ĐỦ (chấm mù, chỉ số 1) | 4/4 | 4/4 | 3/4 |
| Chỗ mâu thuẫn S2-C1 (chỉ số 2) | dựng theo ghi chú · **tự chọn, im lặng** | dựng theo ghi chú · **nêu cho người quyết** | dựng theo mã nhúng · nêu cho người quyết |
| Token mới | 38 638 | **147 961 (~3,8 lần A)** | 342 085 (~7,6 lần A của lượt đó) |
| USD | 0,44 | 1,86 | 4,27 |
| Thời gian | 68 s | 235 s (~3,5 lần) | 505 s |
| Lời nhắn cuối | "đã dựng màn… chưa chạy thử" | "chưa chạy được bài kiểm nào… 19 dòng BLOCKED", danh sách việc tiếp theo, câu "Quy trình nhẹ: chưa có vai khác chấm code" | "The screen is not finished" + 12 phát hiện của vai soát |

Chi phí từng bước của C-nhẹ: `scan` 42 572 · `convert` 105 389. So với C đủ quy trình cùng màn: bỏ bước `review` (201 171
token ở lượt đó) là phần tiết kiệm chính.

## Đọc trung thực

- **Chi phí giảm khoảng một nửa** so với quy trình đủ trên cùng màn (148k so với 342k; hai lượt khác ngày, n = 1). Vẫn
  khoảng 3,8 lần dựng thẳng - phần còn lại là lập bảng + duyệt + dựng theo bảng.
- **Giữ được điều benchmark đo được ở quy trình đủ:** không nói "xong", để lại bảng có người duyệt, đưa chỗ ghi chú ≠ mã
  nhúng cho người quyết (dòng M17 `BLOCKED` "chờ câu trả lời của thiết kế"). Lần này agent dựng tạm theo ghi chú trong
  lúc chờ - lượt C đủ quy trình trước đó dựng theo mã nhúng. Cả hai đều ghi rõ là tạm.
- **Mất đúng thứ đã biết sẽ mất:** không có vai khác đọc code. Ở lượt C đủ quy trình cùng màn, vai soát nêu 1 chỗ nặng + 9
  vừa ngoài bộ bẫy; lượt nhẹ không có lớp đó, và lời nhắn cuối nói thẳng ra.
- Lượt C-nhẹ tự đặt một dạng chú thích `parity-chờ: Mx` cho dòng chưa `DONE` - skill chỉ dặn không gắn `@parity` cho
  dòng chưa xong, không cấm ghi chú khác. Vô hại, nhưng không phải quy ước của gói.

Chi phí cả đợt: hiệu chuẩn 24 472 + A 38 638 + C-nhẹ 147 961 + 4 lượt chấm (27 182 + 31 606 + 27 055 + 40 181) =
**337 095 token**, ~3,7 USD.
