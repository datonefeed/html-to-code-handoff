# 0006 - Chế độ nhẹ cho màn nhỏ: người duyệt bảng chọn bỏ Pha 3

- **Ngày:** 2026-12-05
- **Trạng thái:** đã quyết, đã làm (v0.4)
- **Liên quan:** roadmap mục 12; [0002](0002-done-can-dau-chay-kiem.md) (DONE cần dấu chạy kiểm - giữ nguyên)

## Bối cảnh

Benchmark của gói (`benchmarks/README.md`): quy trình đủ tốn khoảng 7-8 lần token so với dựng thẳng, và **trên bộ bẫy cài
sẵn** không bắt thêm chỗ thiếu nào. Hơn một nửa số token nằm ở Pha 3 - vai khác chấm code (lich-hen: 201 171 / 342 085 =
59%; don-hang: 270 170 / 474 732 = 57%). Hai màn nhỏ đã đo có 20-22 dòng lúc kiểm kê; màn lớn có 47.

Nhưng Pha 3 không vô ích: ở cả hai màn nó nêu chỗ hở NGOÀI bộ bẫy trong chính code vừa dựng (lich-hen 1 nặng + 9 vừa,
don-hang 7 nặng). Bộ đo không chấm những chỗ đó. Bỏ Pha 3 là bỏ lớp duy nhất đọc code bằng con mắt khác.

## Quyết định

1. Thêm dòng tuỳ chọn `| Quy trình | đủ |` / `| Quy trình | nhẹ - <lý do> |` vào bảng thông tin. `scan` sinh sẵn `đủ`.
   Không đổi version hợp đồng (bảng v1 không có dòng này đọc y như trước - không có dòng = `đủ`).
2. **Người duyệt bảng** chọn `nhẹ` khi ký bảng. `scan` được ĐỀ XUẤT khi bảng có khoảng 20 dòng trở xuống (kèm số dòng và cái
   giá); `scan` và `convert` **không được tự đổi** dòng đó.
3. `nhẹ` bỏ đúng một thứ: Pha 3. Giữ nguyên: Pha 1, cổng người duyệt, năm trạng thái, chỗ mâu thuẫn trong thiết kế đưa cho
   người quyết, luật 0002, và câu "chưa xong" khi còn dòng chưa đối chiếu. `convert` thêm một lượt tự đối chiếu từng dòng
   với code trước khi báo, và báo cuối nói thẳng "chưa có vai khác chấm code".
4. `check-parity` in `NHẮC Quy trình nhẹ: …` **mỗi lần chạy, kể cả `--quiet`**, không đổi mã thoát. Chữ khác `đủ` / `nhẹ`, hay
   hai dòng `Quy trình`, là LỖI (mã thoát 1).

## Lý do, theo thứ tự tiêu chí

1. **Không xanh giả, không ghi đè dữ liệu:** cổng xanh của màn đi đường nhẹ phải nói ra là không có người thứ hai soát -
   nên NHẮC không tắt được bằng `--quiet`. Thiếu khai hoặc ô trống thì đi đường soát NHIỀU hơn (`đủ`), không bao giờ ít
   hơn. Chữ lạ là LỖI thay vì đoán: người ghi rõ ràng muốn một chế độ, đoán theo hướng nào cũng có thể sai.
2. **Có số đo:** ngưỡng ~20 dòng và tỉ lệ token lấy từ benchmark; sẽ đo lại chi phí chế độ nhẹ trên màn nhỏ (A với C-nhẹ,
   `benchmarks/results/light-mode.md`).
3. **Giá trị / công sức:** một dòng thông tin dùng lại bộ đọc của `Người duyệt` / `Chạy kiểm`; không skill mới, không cờ mới.
4. **Đơn giản hơn thắng:** không thêm skill `quick` (đổi số skill, đổi tài liệu bên ngoài) và không thêm đối số cho
   `convert` (đối số nằm trong lời nhắn, không để lại dấu vết ai đã chọn).
5. **Rút lại được:** xoá dòng `Quy trình` là về quy trình đủ.

## Phương án không chọn

| Phương án | Vì sao không |
|---|---|
| Agent tự chọn nhẹ theo số dòng | Người dựng tự bớt bước chấm bài mình - đúng điều gói sinh ra để chặn |
| Đối số `convert <màn> nhẹ` | Quyết định nằm trong lời nhắn, không trong bảng người duyệt ký; CI không biết màn đã đi đường nào |
| Skill riêng `quick` | Thêm một lệnh cho người dùng nhớ; đổi số skill ở mọi nơi công bố |
| Chế độ nhẹ bỏ cả bảng / cổng người duyệt | Bảng + người duyệt + danh sách mâu thuẫn là phần giá trị duy nhất benchmark đo được |

## Bất đồng còn lại

Ngưỡng "khoảng 20 dòng" dựa trên 2 màn nhỏ (20 và 22 dòng) và 1 màn lớn (47). Không có dữ liệu giữa 22 và 47. Vì vậy ngưỡng
chỉ là gợi ý cho lời đề xuất của `scan`, không phải luật script chặn.
