# Dữ liệu mẫu phải phủ đủ nhánh

Dữ liệu mẫu nghèo = bài kiểm nghèo. Một ô trong ma trận hành vi mà dữ liệu mẫu không bao giờ dựng ra
được thì coi như chưa phủ, dù code có nhánh xử lý.

## Phải có gì

- **Mỗi trạng thái, mỗi loại, mỗi vai trò có ít nhất một bản ghi.** Bảng nhánh 4 khoá thì dữ liệu
  mẫu phải có đủ 4 dạng dòng.
- **Rỗng · một phần tử · nhiều phần tử.** "Nhiều" đủ để tràn, để phải cuộn, để sang trang hai.
- **Giá trị biên**: chuỗi dài nhất thực tế gặp, số 0, số âm, trường thiếu, ngày quá hạn, số vượt
  ngưỡng cảnh báo.
- **Nhánh lỗi và cảnh báo**: phải có bản ghi làm dòng đỏ lên, làm nhãn quá hạn hiện ra.

## Cách kiểm nhanh

Lấy bảng đối chiếu, với mỗi dòng ở mục (c) Bảng nhánh, hỏi: **dữ liệu mẫu của tôi dựng ra được khoá
này không?** Không thì thêm một bản ghi. Mười phút cho việc này tiết kiệm một vòng rà.

## Tách dữ liệu mẫu khỏi giao diện

Để ở file riêng (`*.mock.ts`, `fixtures/`), không rải trong thành phần. Ba lý do:

1. nối dữ liệu thật sau này chỉ phải đổi một chỗ;
2. nhiều màn đọc chung một nguồn mẫu thì sửa một chỗ là cả cụm đổi theo - đúng như dữ liệu thật;
3. nhìn vào file mẫu là biết đã phủ đủ nhánh chưa, không phải đọc giao diện để đoán.

## Cái bẫy "chỉ có đường hạnh phúc"

Dữ liệu mẫu hay được viết lúc dựng giao diện lần đầu, nên nó luôn là một bản ghi đẹp: đủ trường, giá
trị ngắn, trạng thái bình thường. Màn trông rất ổn. Rồi dữ liệu thật vào, và mọi thứ lệch: tên dài
gấp ba, nửa số trường rỗng, có bản ghi ở trạng thái mà giao diện chưa bao giờ vẽ.

Nếu đã có dữ liệu thật ở đâu đó (môi trường thử, bản sao), lấy một ít **dữ liệu xấu thật** làm mẫu.
Nó xấu theo những cách không ai nghĩ ra được khi ngồi bịa.
