# 0004 - Cổng `--require-done` sau lượt kiểm độc lập: khuôn `Chạy kiểm`, dòng lạc bảng, `review` không đụng `DIFF`

- **Ngày:** 2026-12-03
- **Trạng thái:** đã quyết, đã làm (v0.3.0)
- **Bổ sung cho:** [0002](0002-done-can-dau-chay-kiem.md), [0003](0003-diff-khong-tu-dong-la-xong.md)

## Bối cảnh

Sau 0002 và 0003, một người kiểm độc lập (agent mới, không biết quá trình trước) thử phá cổng
`check-parity --require-done` và đọc lại hai skill như một model sẽ đọc. Những gì dựng lại được:

1. **Dòng `Chạy kiểm` nhận mọi chuỗi không phải chỗ giữ chỗ:** cổng thoát 0 với chính chuỗi mẫu
   `<lệnh> · <kết quả> · <tên> - <YYYY-MM-DD>`, với `N/A`, `TBD`, `...`, và với lời ghi tự nói là hỏng -
   `npm test · 3/48 ĐỎ`, `không chạy được (bị từ chối quyền)`. Xanh giả theo đúng chữ định nghĩa.
2. Dòng thông tin được đọc ở **bất cứ đâu** trong file: trong khối ví dụ, trong `<!-- -->`, trong Danh
   sách lệch.
3. **Dòng bị bỏ qua im lặng** (có từ trước): một dòng trống giữa bảng, hoặc bảng thứ hai đặt cột là
   `Status`, và một dòng `TODO` không ai đếm - cổng xanh. Khối code chứa `## Danh sách lệch` cũng làm
   bộ đọc đổi mục.
4. `review/SKILL.md` còn bảo "đổi thành `DIFF` khi hoá ra là cố ý" (trái với luật mới đòi người dùng
   xác nhận), và luật bằng chứng không che dòng `DIFF` người dùng đã ghi: với `DIFF`, cặp dòng "code làm
   khác thiết kế" luôn có sẵn, nên một model đọc đúng chữ có thể đổi `DIFF` đã duyệt thành `MISSING` -
   lại là ghi đè dữ liệu người dùng.

## Quyết định

1. `testRunProblem`: dòng `Chạy kiểm` chỉ được tính khi đủ ba phần ngăn bằng `·`, phần cuối có ngày,
   không còn `<…>`, kết quả không có chữ báo hỏng ("đỏ", "fail", "lỗi", "không", "chưa", "từ chối",
   "skip" - trừ dạng `0 fail`), và `a/b` thì `a = b`. Câu NHẮC / LỖI nói rõ vì sao chưa được tính.
2. Dòng thông tin chỉ đọc ở phần đầu file (trước `##` đầu tiên), không trong khối code hay `<!-- -->`.
3. Bộ đọc bỏ qua nội dung khối code. Dòng có mã + ô trạng thái mà không thuộc bảng nào có cột
   `Trạng thái` là **LỖI** ("không được đếm").
4. `review`: không tự đổi sang `DIFF` (đề xuất, hỏi người dùng); **không đổi trạng thái dòng `DIFF` /
   `BLOCKED` đã có** - phát hiện trên chúng ghi vào báo cáo; phiên chạy được bộ kiểm và xanh thì được
   nâng `BLOCKED` "chờ chạy kiểm" lên `DONE` kèm dòng `Chạy kiểm`, nói ra trong báo cáo.
5. Trợ giúp của `--require-done` nói rõ cờ này KHÔNG kiểm state đã xem hay người duyệt (chỉ NHẮC).

## Lý do, theo thứ tự tiêu chí

1. **Không xanh giả, không ghi đè dữ liệu:** (1) và (3) là xanh giả dựng lại được; (4) là đường ghi
   đè đúng loại lỗi 0002 sửa. Chặt hơn chỉ có thể làm cổng đỏ oan (một lời ghi kết quả lạ) - người
   dùng thấy lý do ngay trong câu báo và viết lại.
2. **Có số đo:** mỗi ca của người kiểm thành một bài kiểm (16 giá trị `Chạy kiểm` hỏng phải đỏ, 3 giá
   trị lành phải qua; ba vị trí dòng thông tin; hai kiểu dòng lạc bảng; khối code). Tám phép kiểm ngược
   đều làm bài kiểm đỏ.
3. **Giá trị / công sức:** khoảng 70 dòng, không cơ chế mới.
4. **Đơn giản hơn thắng:** không tách một trường "kết quả" riêng (đổi khuôn bảng); đọc từ dòng đang có.
5. **Rút lại được:** chỉ thêm điều kiện; không đổi version hợp đồng.

## Bất đồng còn lại

Không họp hội đồng cho đợt này - mọi điểm là xanh giả hoặc ghi đè đã dựng lại được, hướng sửa đi
thẳng từ 0002 / 0003. Hành vi thật của `review` đã được đo bằng hai lượt `claude -p` trên trạng thái
lượt dùng thử 5 sau bước 3b (13 dòng `DONE`, không cấp quyền chạy bài kiểm): có và không có dòng
`Chạy kiểm`, **không dòng có sẵn nào bị đổi**; lượt có dòng `Chạy kiểm` dẫn lại đúng lần chạy đó.

## Cách kiểm quyết định này

`node --test tests/check-parity.test.mjs tests/scan-design.test.mjs`: "--require-done: dòng Chạy kiểm
phải ĐÚNG khuôn…", "dòng Chạy kiểm chỉ được đọc ở bảng thông tin đầu file…", "dòng có mã + trạng thái
mà không thuộc bảng nào…", "nội dung khối code là ví dụ…", "bảng xuất ra có sẵn hai dòng chờ người ghi…".
