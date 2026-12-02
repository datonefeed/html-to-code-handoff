# Bản mẫu giao việc - vai Builder

> Chép, thay phần `<…>`, dán vào phiên làm việc. Phần in đậm là phần không được rút gọn.

---

Chuyển `<đường dẫn file thiết kế>` thành code trong dự án này.

Màn này phục vụ các chế độ: `<tạo mới / sửa / xem / duyệt / …>`.
Nguồn nghiệp vụ: `<mã hành vi nhúng trong file / đặc tả ở … / chưa có, phải hỏi>`.
Code đích: `<đường dẫn, hoặc "dựng mới">`.

Làm theo pha, **không bỏ pha, không gộp pha**.

## Pha 1 - Kiểm kê. CHƯA viết code.

Chạy `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs" <file> --out parity-<màn>.md`, rồi **đọc nguồn nghiệp vụ** và
điền cột "hành vi đúng phải là gì" cho từng dòng.

Bắt buộc có trong bảng:

- (a) từng trường: nhãn, kiểu nhập, có bắt buộc không, thuộc chế độ nào;
- (b) từng phần tử bấm được → **hành vi thật**, không ghi "có nút";
- (c) từng bảng nhánh → **liệt kê mọi khoá**, mỗi khoá kéo theo luật gì;
- (d) từng hàm xử lý;
- (e) từng điều kiện ẩn / hiện / khoá, nhất là về quyền và trạng thái;
- (f) trường dữ liệu của màn;
- (g) mọi trạng thái demo người thiết kế đã khai;
- (h) mọi thông báo, mọi câu hỏi lại;
- (i) quan hệ liên màn: thực thể dùng chung · phụ thuộc nối chuỗi · điều hướng · bộ nhớ đệm chung ·
  ràng buộc toàn vẹn;
- **ma trận hành vi theo biến thể** cho mọi phần tử xuất hiện trên nhiều loại. Không để ô trống.

**Dừng lại cho tôi xem bảng trước khi viết dòng code đầu tiên.**

## Pha 2 - Dựng

Bám bảng. Luật cứng:

- **Không cắt mục nào mà không ghi vào Danh sách lệch** (mã dòng → lý do → xử lý tạm). Làm không
  được thì **giữ giao diện**, gán tạm, ghi ra. Không tự bỏ, không im lặng.
- **Chuyển hết hành vi**, không chỉ markup. Dựng đủ mọi trạng thái; *sửa* khác *tạo mới*.
- **Dữ liệu mẫu phủ mọi nhánh** của mục (c) và mọi ô của ma trận.
- Ghép bằng thành phần và biến thiết kế sẵn có; **không gán màu, khoảng cách thẳng**; thiếu thành
  phần thì hỏi trước khi tự thêm thư viện.
- Cờ quyền đọc từ dữ liệu thật, **không gán cứng**.
- Xong: bộ kiểm kiểu và bản dựng phải sạch. (Sạch là điều kiện cần, không phải điều kiện đủ.)

## Pha 3 - Tự báo cáo

Điền trạng thái cho từng dòng: `DONE` / `DIFF` / `BLOCKED`. Dòng `DIFF` và `BLOCKED` phải có mặt ở
Danh sách lệch.

Rồi chạy `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-parity.mjs" parity-<màn>.md --allow-todo` và dán kết quả.

**Không tự chấm là "đủ".** Việc chấm do một phiên khác làm.

## Báo lại

1. bảng đối chiếu (đường dẫn file);
2. Danh sách lệch - những gì cần tôi quyết;
3. những gì đã dựng nhưng **chưa chạy xem tận mắt**;
4. câu hỏi còn treo, mỗi câu kèm: nó quyết định gì, các lựa chọn, đề xuất của bạn, nó đang chặn gì.
