# Ba kỹ thuật bắt chỗ thiếu (Pha 1)

Đọc markup rồi liệt kê thì luôn sót. Ba kỹ thuật dưới đây bắt ba lớp sót khác nhau. Làm đủ cả ba.

---

## 1. Liệt kê mọi phần tử bấm được, rồi truy ra HÀNH VI

Quét từng thứ bấm được: nút, biểu tượng, mục menu, dấu cộng, công tắc, mũi tên mở rộng, thẻ, chip,
cả **dòng bảng** (bấm vào dòng thường cũng là một hành vi).

Với mỗi cái, ghi **hành vi thật**, không ghi sự tồn tại:

| Viết thế này là sai | Viết thế này mới dùng được |
|---|---|
| có nút Xoá | Xoá: hỏi lại; còn nơi khác tham chiếu thì chặn và báo số nơi dùng; xoá xong ở lại danh sách |
| có nút + | dấu cộng ở dòng cha: thêm dòng con; ở dòng con: thêm bản ghi; ở dòng rỗng: không hiện |
| có ô tìm kiếm | tìm theo mã và tên, bỏ dấu, chờ gõ xong 300ms, rỗng thì hiện khối "không có kết quả" |

Một dòng bảng đối chiếu không ghi được hành vi là một dòng chưa kiểm kê xong.

---

## 2. Quét bảng nhánh - mỗi khoá là một biến thể phải phủ

Tìm mọi bảng tra cứu trong mã hành vi: `xxxConfig`, `statusMap`, `typeOf`, `kindOf`, `labelByX`…

**Mỗi khoá là một biến thể.** Bảng 4 khoá mà code phủ 3 thì:

- không có lỗi cú pháp,
- không có cảnh báo,
- màn vẫn chạy,
- và một nghiệp vụ biến mất.

`scan-design.mjs` đếm sẵn số khoá cho bạn (`4 nhánh: FULL · CUT · OVER · REJECTED`). Việc của bạn
là đối chiếu con số đó với code, và viết ra từng khoá kéo theo luật gì.

Cẩn thận với **nhánh mặc định**: `config[kind] || DEFAULT`. Nó biến một khoá bị quên thành một hành
vi "trông hợp lý" thay vì một lỗi. Mỗi lần thấy nhánh mặc định, hỏi: thiếu một khoá thì nhánh này
có làm sai nghiệp vụ không? Có thì đó là chỗ phải kiểm tận tay.

---

## 3. Ma trận hành vi theo biến thể - không để ô trống

Áp dụng khi một phần tử xuất hiện trên nhiều loại hoặc nhiều trạng thái.

Hàng = mỗi loại / trạng thái. Cột = mỗi phần tử điều khiển. Ô = **hành vi chính xác**, hoặc chữ
"không có" - cũng phải viết ra.

| Loại khoản chi | Ô số tiền | Ô lý do | Menu thao tác |
|---|---|---|---|
| Duyệt đủ | sửa được | ẩn | Xoá dòng |
| Cắt bớt | sửa được | **bắt buộc** | Xoá dòng · Ghi chú |
| Duyệt vượt | sửa được | **bắt buộc** | Xoá dòng · Ghi chú |
| Bị loại | **khoá** | **bắt buộc** | Xoá dòng · Bỏ đánh dấu loại |

Ô trống = chưa kiểm kê, không phải "không có gì". Phân biệt rõ hai thứ đó là toàn bộ giá trị của ma
trận này.

Khi điền xong, mỗi **ô** là một thứ phải xem tận mắt ở Pha 4.

---

## Dấu hiệu bảng chưa đủ sâu

- Mọi dòng đều `DONE` ngay vòng đầu.
- Không có dòng nào ở Danh sách lệch (thật sự không có gì phải quyết?).
- Số dòng bảng xấp xỉ số phần tử nhìn thấy trên ảnh - nghĩa là chưa kiểm kê hành vi, chỉ kiểm kê vỏ.
- Không có dòng nào về quyền, về trạng thái rỗng, về lỗi nhập liệu.
