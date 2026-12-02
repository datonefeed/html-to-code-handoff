# 12 chỗ hay thiếu - rà trước khi báo xong

Danh sách này không thay bảng đối chiếu. Nó là lưới cuối, cho những thứ lặp lại ở mọi dự án.

- [ ] **1. Bảng nhánh thiếu một khoá.** Đếm khoá trong thiết kế, đếm nhánh trong code. Nhánh mặc
      định có đang che một khoá bị quên không?

- [ ] **2. Cờ quyền gán cứng.** Tìm mọi `true` / `false` viết thẳng cho quyền. Màn có hiện khối
      "bạn không có quyền sửa" không?

- [ ] **3. Chế độ sửa chưa dựng đủ.** Giá trị điền sẵn đúng chưa? Ô nào phải khoá khi sửa? Luật
      trùng mã khi sửa khác khi tạo không?

- [ ] **4. Thao tác mất dữ liệu không hỏi lại.** Bỏ thay đổi, xoá dòng, rời trang khi còn thay đổi
      chưa lưu.

- [ ] **5. Trạng thái rỗng.** Mỗi bảng, mỗi thẻ. Khác với trạng thái đang tải - đừng để nháy khối
      rỗng rồi mới ra dữ liệu.

- [ ] **6. Trạng thái lỗi tải.** Phía máy chủ trả lỗi thì màn hiện gì, có nút thử lại không?

- [ ] **7. Luật kiểm tra dữ liệu bị hạ cấp thành gợi ý.** Thiết kế chặn, code chỉ cảnh báo.

- [ ] **8. Thông báo bị bỏ.** Mỗi câu trong thiết kế là một hành vi, kể cả câu ngắn.

- [ ] **9. Điều hướng giả.** Nút "xem chi tiết" chỉ hiện thông báo thay vì mở màn thật, hoặc mở
      nhưng không truyền tham số nên màn đích trống.

- [ ] **10. Quay lại danh sách mất bộ lọc.** Từ chi tiết bấm quay lại mà mất tìm kiếm, trang, thứ
      tự sắp xếp.

- [ ] **11. Giá trị biên chưa thử.** Chuỗi dài nhất thực tế gặp, số 0, số âm, trường rỗng, ngày quá
      hạn. Thử bằng dữ liệu xấu thật, đừng bịa dữ liệu đẹp.

- [ ] **12. Màn anh em chưa soát.** Thêm một trường ở đây thì danh sách, bản in, bản xuất file có
      cần không?

---

## Dùng thế nào

Rà một lượt trước khi giao cho Auditor. Mục nào tích được thì tích; mục nào không chắc thì **để
trống và nói ra** - để trống một ô trung thực đáng giá hơn mười ô tích cho đủ.

Nếu rà xong mà tích hết ngay lần đầu, nhiều khả năng bạn đang rà bằng trí nhớ chứ không mở màn ra
nhìn. Mười hai mục này đều cần mở một thứ gì đó.
