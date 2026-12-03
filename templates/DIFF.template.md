# Chỗ code cố ý làm KHÁC thiết kế - `<tên màn>`

> Chép file này ra `DIFF-<tên-màn>.md` và điền. File này đi **ngược** chiều quy trình: nó mang
> thông tin từ code về cho người thiết kế.

| | |
|---|---|
| Màn | `<tên>` |
| Bảng đối chiếu | `parity-<tên>.md` |
| Nguồn thiết kế | `<đường dẫn>` |
| Người dựng | |
| Người chấm | |
| Ngày | `<yyyy-mm-dd>` |

---

## Vì sao có file này

Bảng đối chiếu trả lời "code có **khớp** thiết kế không". Nó không trả lời "thiết kế có **đúng**
không". Mỗi dòng `DIFF` là một lần người dựng gặp thứ thiết kế chưa tính tới - và nếu chỉ ghi vào
bảng rồi thôi, thì **bản thiết kế vẫn sai**, màn sau lại dựng theo chính chỗ sai đó.

File này là chỗ gom những lần đó lại thành một thứ mang đi họp được.

---

## Chỗ làm khác

Một mục cho mỗi dòng `DIFF` hoặc `BLOCKED` trong bảng đối chiếu.

### `<mã dòng>` - `<tên mục>`

| | |
|---|---|
| Thiết kế nói | `<file>:<dòng>` - mô tả nguyên văn |
| Code làm | `<file>:<dòng>` - mô tả thật |
| Vì sao khác | |
| Ai quyết | |
| Người dùng sẽ thấy | |
| Đề nghị cho thiết kế | sửa thiết kế theo code · giữ thiết kế, sửa code · cần bàn |

**"Vì sao khác" không được là "đỡ việc".** Lý do hợp lệ: thiết kế mâu thuẫn với một màn khác ·
dữ liệu thật không có trường đó · thiết kế không khả thi trên thiết bị đích · luật nghiệp vụ nói
ngược lại. Lý do không hợp lệ: khó làm, chưa kịp, không rõ nên tự chọn. Ba cái sau là `MISSING`,
không phải `DIFF` - và `MISSING` là việc phải sửa, không phải việc mang đi họp.

---

## Chỗ thiết kế KHÔNG NÓI GÌ, code phải tự quyết

Phần này thường dài hơn phần trên, và quan trọng không kém. Bốn trạng thái biên hay rơi vào đây.

| Chỗ trống | Code đang làm gì | Cần thiết kế chốt |
|---|---|---|
| đang tải | | |
| rỗng | | |
| lỗi khi gọi dữ liệu | | |
| chữ dài nhất thực tế | | |
| không có quyền | | |

Ô nào code "tự quyết" mà không ai duyệt thì màn sau sẽ tự quyết **khác** - và lúc đó sản phẩm có
hai cách hành xử cho cùng một tình huống, không ai nhớ vì sao.

---

## Việc kèm theo

- [ ] Đã gửi file này cho người thiết kế, ngày `<yyyy-mm-dd>`
- [ ] Mỗi mục đã có người quyết, hoặc đã có hẹn bàn
- [ ] Mục đã chốt → sửa thiết kế **hoặc** sửa code, rồi đổi dòng tương ứng trong bảng đối chiếu
- [ ] Mục chốt thành luật chung cho mọi màn → cân nhắc `/rules-to-tests:new`
