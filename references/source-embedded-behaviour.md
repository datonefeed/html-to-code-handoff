# Nguồn 1 - HTML có mã hành vi nhúng ("bản mẫu sống")

Dấu hiệu: file `.html` có `<script>` chứa hẳn một lớp hoặc một hàm dựng màn - có dữ liệu mẫu, có
trạng thái, có hàm xử lý sự kiện, có hàm vẽ. Người thiết kế đã viết sẵn nghiệp vụ, không chỉ vẽ.

## Luật số một

**Mã hành vi là nguồn nghiệp vụ, markup chỉ là vỏ.** Nếu có kèm đặc tả `.md` mà đặc tả nói khác mã
hành vi thì **mã hành vi thắng**, vì nó là thứ người thiết kế bấm thử và sửa tới lúc hài lòng. Đặc
tả thường viết trước, rồi lạc hậu.

Không có đặc tả là chuyện bình thường. Suy toàn bộ nghiệp vụ từ mã nhúng.

## Đọc gì trong mã nhúng

| Chỗ | Ra cái gì | Vì sao dễ sót |
|---|---|---|
| Bảng tra cứu (`xxxConfig`, `statusMap`, `typeOf`…) | **mỗi khoá = một biến thể phải phủ** | code phủ 3 trong 4 khoá vẫn chạy, không ai báo |
| Hàm xử lý `onXxx` / `handleXxx` | hành vi thật của từng phần tử bấm được | markup chỉ cho biết "có nút" |
| Câu điều kiện nhắc quyền, trạng thái, rỗng, lỗi, tải | các chế độ phải dựng | chỉ dựng chế độ thường là xong việc trên máy mình |
| Hàm kiểm tra dữ liệu | luật chặn, thông báo kèm theo | hay bị hạ thành "gợi ý" |
| Câu hỏi lại trước thao tác mất dữ liệu | một hành vi bắt buộc | bỏ đi thì code vẫn chạy, chỉ người dùng mất việc |
| Thuộc tính `data-props` / `data-state` trên thẻ script | **danh sách trạng thái demo người thiết kế bắt phải phủ** | đây là checklist viết sẵn, hay bị bỏ qua |
| Hàm vẽ: các nhánh trả về sớm | khối rỗng, khối lỗi, khối chỉ xem | mỗi nhánh là một màn hình khác nhau |

## Thứ tự làm

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs" <file> --out parity-<màn>.md`
2. Mở mục **(c) Bảng nhánh** trước tiên. Với mỗi bảng, viết ra từng khoá nghĩa là gì và kéo theo
   luật gì. Đây là mục đắt nhất.
3. Mục **(g) State demo**: mỗi mục là một trạng thái bắt buộc có trong Pha 4.
4. Mục **(b) Phần tử bấm được**: truy từng cái về hàm xử lý, ghi **hành vi**, không ghi "có nút".
5. Mục **(h) Thông báo**: mỗi câu là một hành vi. Thao tác nào mất dữ liệu mà không hỏi lại?
6. Phần còn lại.

## Bẫy hay gặp

- **Nhánh mặc định che chỗ thiếu.** Code có `config[kind] || DEFAULT` trông như phòng thủ tốt, thực
  ra nó nuốt đúng cái khoá bị quên. Thấy nhánh mặc định thì hỏi: nếu bảng thiếu một khoá, nhánh này
  có làm sai nghiệp vụ không?
- **Cờ quyền bị gán cứng.** `canEdit = true` trong lúc dựng rồi quên gỡ. Tìm mọi hằng số bool trong
  code và đối chiếu với `data-props`.
- **Nhiều đời thiết kế cùng tên file.** Đợt bàn giao mới và đợt cũ cùng tên màn. Xác định đợt chuẩn **trước khi
  đọc**, ghi vào `templates/handoff-profile.md`; lô cũ chỉ dùng để xem có mục nào bị bỏ khi cập nhật.
- **Mã nhúng gọi tài nguyên ngoài** (thư viện biểu tượng, bộ dựng riêng). Mở file trực tiếp có thể
  trắng trang. Ghi cách chạy được vào hồ sơ dự án, đừng kết luận "thiết kế hỏng".
