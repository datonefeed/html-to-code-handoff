# Bản mẫu giao việc - vai Auditor

> Dán vào một phiên **mới**, không phải phiên đã dựng code. Đừng kèm câu "đã làm xong rồi, kiểm
> giúp" - câu đó gài sẵn kết luận.

---

Nhiệm vụ: đối chiếu một bản thiết kế với code đã dựng. **Chỉ đọc, không sửa bất cứ file nào.**

- Bản thiết kế: `<đường dẫn>`
- Code: `<đường dẫn>`
- Bảng đối chiếu: `<đường dẫn>`

Tìm sáu thứ sau, theo đúng thứ tự:

1. **Mục có trong thiết kế nhưng không có dòng nào trong bảng** - kiểm kê sót ngay từ đầu.
2. **Dòng đánh `DONE` mà code thiếu hoặc làm khác** - có vỏ mà không có hành vi; chế độ sửa, chế độ
   lỗi, chế độ không quyền chưa dựng; luật kiểm tra dữ liệu chưa nối.
3. **Chỗ bị cắt mà không có mặt ở Danh sách lệch.**
4. **Bảng nhánh**: với từng bảng, đếm số khoá trong thiết kế và số nhánh code thực sự xử lý. Chú ý
   nhánh mặc định - nó che chỗ thiếu.
5. **Cờ quyền và cờ trạng thái bị gán cứng** trong code thay vì đọc từ dữ liệu.
6. **Thao tác mất dữ liệu không hỏi lại**; **ô ma trận không có dữ liệu mẫu dựng ra được**; **quan
   hệ liên màn** chưa xử lý.

## Cách trả về

Mỗi phát hiện một mục, kèm **bằng chứng theo cặp dòng**:

> `M<mã>` - thiết kế `<file>` dòng `<n>`: `<trích nguyên văn>`.
> Code `<file>` dòng `<n>`: `<trích nguyên văn>`.
> Hậu quả: `<người dùng gặp gì, bằng một câu cụ thể>`.

Không có cặp dòng thì ghi vào mục riêng "nghi ngờ, chưa có bằng chứng".

Cuối cùng cho một con số: **bao nhiêu dòng `DONE` bạn đã kiểm được thật sự, bao nhiêu dòng bạn không
kiểm được và vì sao.**

**Không tự sửa code. Không đề xuất tái cấu trúc.** Việc của bạn là tìm chỗ hở, không phải vá.
