# Màn ĐÃ CÓ code - bổ sung, không dựng lại

Khi màn đã được dựng từ trước và bạn nhận bản thiết kế mới (hoặc chỉ cần rà xem có thiếu gì), đừng
viết lại cả màn.

## Vì sao không dựng lại

- Dựng lại làm mất những quyết định đã chốt trong lúc dùng thật, mà không ai ghi lại.
- Dựng lại sinh lỗi mới ở những chỗ trước đó đang đúng.
- Tốn nhiều hơn, và khó chấm hơn: không còn phân biệt được "chỗ này vốn đúng" với "chỗ này mới sửa".

## Cách làm

**Pha 1** - bảng đối chiếu có thêm một cột `code hiện có` (ví dụ: đường dẫn + số dòng).

> **Thêm cột ở đâu cũng được.** `check-parity.mjs` và hook đọc cột theo **tên** ở hàng tiêu đề
> (`Trạng thái`, `Hành vi đúng phải là gì`), không theo vị trí. Chỉ đừng **đổi tên** hai cột đó -
> bảng không còn cột `Trạng thái` thì không được đọc là bảng dòng nữa. (Trước bản 0.3.0 script đọc
> theo vị trí, và thêm cột vào cuối làm cả bảng bị bỏ qua.)

Mỗi dòng đánh một trong ba:

| Nhãn | Trạng thái dùng trong bảng | Nghĩa |
|---|---|---|
| đã có, đúng | `DONE` | giữ nguyên, nhưng vẫn phải xem tận mắt ở Pha 4 |
| thiếu | **`MISSING`** | code chưa có, phải thêm - việc phải sửa |
| lệch | **`MISSING`** nếu là lỗi · `DIFF` nếu cố ý giữ khác | xem cột trái để biết đi vào danh sách nào |

**Pha 2** - chỉ động vào dòng `thiếu` và `lệch`. Dòng `đã có, đúng` không sửa, kể cả khi bạn thấy
cách viết chưa đẹp - đó là việc khác, làm riêng.

**Pha 3** - Auditor vẫn chấm cả ba loại. Dòng "đã có, đúng" cũng phải được kiểm, vì "đúng" ở đây
đang là lời khai của Builder.

## Khi nào được dựng lại một phần

Chỉ khi phần đó **không vá tại chỗ được**: sai kiến trúc tới mức mọi thay đổi đều kéo theo thay đổi
khác. Dựng lại thì ghi rõ lý do vào Danh sách lệch, và giới hạn trong đúng phần đó.

## Khi code hiện có khác hẳn bản thiết kế

Không phải thiếu vài mục, mà khác bản chất: bố cục khác, luồng khác, số bước khác.

**Dừng và hỏi người quyết.** Ba lựa chọn, kèm đánh đổi:

1. giữ bản hiện có, cập nhật bản thiết kế cho khớp thực tế;
2. dựng lại theo bản thiết kế, chấp nhận mất các điều chỉnh đã có;
3. trộn - lấy bố cục mới, giữ luồng cũ.

Đừng tự chọn. Đây là quyết định về sản phẩm, không phải quyết định kỹ thuật, và người đang dùng màn
đó mỗi ngày là người chịu hậu quả.

## Một chỗ hay bị bỏ

Khi bổ sung màn cũ, rất dễ quên những màn **anh em** đọc chung dữ liệu. Thêm một trường vào màn chi
tiết thì danh sách, bản in, bản xuất file có cần trường đó không? Xem [cross-screen.md](cross-screen.md).
