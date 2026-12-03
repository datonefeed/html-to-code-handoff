# Giới hạn của bộ dò - và khi nào đừng tin nó

`scan-design.mjs` là bộ dò theo mẫu chuỗi, **không phải trình phân tích cú pháp**. Nó đủ tốt để
không ai phải liệt kê bằng mắt nữa, và không đủ tốt để thay người đọc.

## Nó bỏ sót gì

| Bỏ sót | Ví dụ | Làm gì |
|---|---|---|
| Hành vi dựng bằng chuỗi lúc chạy | `this['on' + name]()` | đọc tay phần đó |
| Bảng nhánh tạo lúc chạy | bảng dựng từ một mảng bằng `reduce` | đọc tay, ghi số nhánh vào bảng |
| Mã đã rút gọn | bản thiết kế xuất ra đã nén | xin bản chưa nén, hoặc chuyển sang quy trình "chỉ có ảnh" |
| Hành vi nằm trong file ngoài | `<script src="...">` | mở file đó và quét riêng |
| Trạng thái chỉ có trong kiểu dáng | lớp css điều khiển ẩn hiện | đọc phần kiểu dáng |
| Luật nằm trong chú thích bằng lời | "nhớ chặn nếu quá hạn" | đọc chú thích, đừng lướt |
| Chữ hiển thị nằm trong chuỗi HTML mà hàm vẽ trả về | `render()` trả `'<p>Chỉ xem - bạn không có quyền…</p>'` | bộ dò chỉ bắt câu thông báo khi nó đi qua lời gọi `toast` / `notify` / `alert` / `confirm` / `message(`; đọc tay hàm vẽ và thêm dòng |

## Số dòng - tin tới đâu

Số dòng tính trên **bản đã gỡ chú thích**, nhưng mỗi chú thích khối được thay bằng đúng số dòng
trống nó chiếm, nên số dòng khớp file gốc. Có một bài kiểm hồi quy canh đúng chuyện này
(`tests/scan-design.test.mjs`), vì bản đầu tiên của bộ dò lấy dòng của **thẻ mở script** thay vì
dòng của **nội dung script** và làm cả bảng lệch 3 dòng - loại lỗi không ai để ý cho tới lúc đi
theo số dòng và không thấy gì ở đó.

Vẫn còn một ca lệch: file thiết kế dùng dấu xuống dòng kiểu cũ của máy Mac đời đầu (chỉ ký tự "về
đầu dòng", không có ký tự "xuống dòng"). Hiếm, nhưng nếu số dòng trông vô lý thì kiểm nó trước.

## Nó liệt kê thừa gì

- Một hằng số cấu hình trông giống bảng nhánh (ví dụ bảng cấu hình biểu đồ).
- Phần tử bấm được chỉ để trang trí.
- Câu điều kiện có chứa từ khoá nhưng không liên quan nghiệp vụ.

Dòng thừa thì **xoá**, và ghi một dòng lý do ở cuối bảng. Xoá im lặng thì lần sau quét lại nó hiện
ra và bạn lại phải nghĩ từ đầu.

Thà thừa còn hơn thiếu: một dòng thừa tốn mười giây để xoá, một dòng thiếu tốn một vòng rà.

## Những gì script KHÔNG làm, và cố tình không làm

- **Không chấm đúng sai.** Nó không biết dự án của bạn, không biết luật nghiệp vụ.
- **Không đọc code của bạn để tự so.** So sánh là việc của người và của Auditor, vì nó cần hiểu ý
  định, không chỉ hiểu cú pháp.
- **Không tự điền trạng thái.** Nếu máy điền được trạng thái thì cột đó vô nghĩa.

## Khi nào nên nâng lên phân tích cú pháp thật

Nếu bạn chuyển hàng chục màn mỗi tháng từ cùng một công cụ thiết kế, viết bộ đọc riêng cho định dạng
đó sẽ chính xác hơn hẳn. Lúc đó giữ nguyên quy trình và định dạng bảng, chỉ thay phần sinh bảng -
đó là lý do script này tách hàm `scanDesign()` khỏi phần in ra.

## Một cảnh báo cuối

Bảng đối chiếu có thể tạo cảm giác an toàn sai. Nó liệt kê được cái **có mặt trong nguồn**. Thứ
không ai nghĩ tới - một trạng thái chưa ai vẽ, một luật chưa ai nói - thì không nguồn nào chứa, và
không script nào dò ra. Đó là lý do Pha 4 bắt phải mở màn ra nhìn, và lý do Danh sách lệch phải có
người đọc.
