# Nguồn 3 - chỉ có ảnh, hoặc file công cụ thiết kế không xuất được mã

Dấu hiệu: ảnh chụp màn, ảnh xuất từ công cụ thiết kế, hoặc một liên kết tới bản thiết kế mà bạn chỉ
nhìn được chứ không đọc được mã.

Đây là nguồn **yếu nhất**. Nhận nó thì phải biết mình đang thiếu gì, và nói ra.

## Ba thứ ảnh không bao giờ cho bạn

1. **Hành vi** - bấm vào thì gì xảy ra.
2. **Trạng thái không được vẽ** - rỗng, lỗi, đang tải, không có quyền, giá trị quá dài.
3. **Giá trị chính xác** - màu đọc từ ảnh bị lệch do nén và do hiệu chỉnh màn hình. Đừng dùng công
   cụ hút màu từ ảnh rồi gán thẳng; lấy từ bộ biến thiết kế của dự án.

## Cách làm

### Bước 1 - kiểm kê những gì nhìn thấy, bằng tay

`scan-design.mjs` không đọc được ảnh. Dùng [templates/parity-table.md](../templates/parity-table.md)
và liệt kê theo đúng 8 nhóm, nhóm nào không suy được từ ảnh thì ghi thẳng `BLOCKED`:

- (a) trường nhập: đọc được từ ảnh
- (b) phần tử bấm được: thấy được, **hành vi thì không**
- (c) bảng nhánh: chỉ thấy được nếu ảnh có đủ các biến thể - thường là không
- (d) → (h): hầu như phải hỏi

### Bước 2 - đếm biến thể bằng mắt, rồi hỏi cho đủ

Với mỗi phần tử lặp (dòng bảng, thẻ, nút trong dòng), hỏi: **phần tử này có mấy dạng?** Ảnh thường
vẽ một dạng. Một dòng trong bảng đối chiếu cho mỗi dạng bạn hỏi ra được.

### Bước 3 - đòi thêm ảnh, có mục tiêu

Đừng xin "thêm ảnh". Xin đúng cái còn thiếu:

> Cần thêm 4 ảnh của màn này: bảng rỗng · dòng ở trạng thái cảnh báo · người không có quyền sửa ·
> một ô có giá trị dài nhất thực tế có thể gặp.

### Bước 4 - dựng, rồi đưa lại cho người thiết kế xem

Với nguồn ảnh, vòng "dựng xong cho xem" **là một phần của quy trình**, không phải thừa. Chụp lại
từng trạng thái bạn dựng và đặt cạnh ảnh gốc.

## Nếu có liên kết tới bản thiết kế gốc

Nhiều công cụ cho phép xem thuộc tính từng lớp: khoảng cách, màu, cỡ chữ, tên biến thiết kế. Nếu
đọc được thì dùng - chính xác hơn ảnh rất nhiều. Hãy lấy **tên biến**, không lấy giá trị thô: tên
biến còn dùng được khi bộ màu đổi.

## Nói thật về mức chắc chắn

Trong Danh sách lệch, ghi rõ mục nào suy từ ảnh:

| # | Lệch chỗ nào | Vì sao | Xử lý tạm |
|---|---|---|---|
| M14 | hành vi nút "Gộp" | nguồn chỉ có ảnh, không có mã hành vi | dựng nút, mở hộp thoại trống, chờ người ra yêu cầu chốt |

Một dòng như thế đáng giá hơn một màn trông đủ mà sai luật.
