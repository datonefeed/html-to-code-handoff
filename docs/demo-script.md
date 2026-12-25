# Kịch bản quay ảnh động cho đầu README

> File này giống hệt nhau ở cả ba repo, trừ mục "Kịch bản" ở cuối.

Mục tiêu: **15-20 giây**, không tiếng, chạy lặp. Người xem phải hiểu gói này làm gì **trước khi**
họ đọc một chữ nào.

Đặt file vào `assets/demo.gif`. README đã có sẵn chỗ trỏ tới nó; chưa có file thì chỗ đó chỉ là
một liên kết hỏng - **thay hoặc gỡ**, đừng để đó.

---

## Luật của một ảnh động tốt

| Luật | Vì sao |
|---|---|
| **Một việc, một lần** | Hai việc trong 15 giây thì người xem không nhớ việc nào |
| **Bắt đầu từ kết quả, không từ cài đặt** | Không ai ở lại xem màn hình cài đặt. Mở ra là đã đang làm việc |
| **Chữ phải đọc được ở 2× thu nhỏ** | Phần lớn người xem trên điện thoại hoặc trên thẻ xem trước của GitHub |
| **Không con trỏ chuột chạy lung tung** | Chuột di chuyển vô nghĩa chiếm hết sự chú ý |
| **Dừng 2 giây ở khung cuối** | Khung cuối là thứ duy nhất người xem đọc kỹ, vì ảnh lặp lại từ đó |
| **Không có dữ liệu thật** | Ảnh động đi khắp nơi và không gỡ lại được |

## Chuẩn bị

```
Cửa sổ dòng lệnh:  120 × 30 ô
Cỡ chữ:            18-20px (to hơn lúc bạn làm việc bình thường)
Giao diện:         nền tối, tương phản cao
Thư mục:           một dự án mẫu SẠCH, không phải dự án thật của bạn
Gõ phím:           gõ thật, tốc độ bình thường. Dán nguyên dòng trông như quảng cáo
```

Che hoặc tắt: tên máy, tên người dùng, đường dẫn tuyệt đối, thanh trạng thái có tên dự án thật.
Nếu dấu nhắc lệnh hiện đường dẫn đầy đủ thì đổi nó thành `~/demo $` trước khi quay.

## Công cụ

| Hệ | Quay | Chuyển sang GIF |
|---|---|---|
| bất kỳ | [asciinema](https://asciinema.org) | `agg demo.cast assets/demo.gif` |
| Windows | ShareX, Xbox Game Bar | ShareX xuất thẳng GIF |
| macOS | Shift-Cmd-5 | `ffmpeg -i demo.mov -vf "fps=12,scale=900:-1" assets/demo.gif` |
| Linux | Peek | xuất thẳng GIF |

Nhắm **dưới 3 MB**. GitHub vẫn hiện file lớn hơn, nhưng trên mạng chậm thì người ta đã cuộn qua
trước khi nó tải xong. 12 khung/giây là đủ cho chữ.

## Sau khi quay

```bash
# Kiểm kích thước - trên 3 MB thì giảm fps hoặc cắt ngắn, đừng giảm chiều rộng xuống dưới 800
ls -lh assets/demo.gif
```

Mở lại ảnh và tự hỏi: **xem xong 15 giây, không đọc chữ nào, tôi có nói được gói này làm gì
không?** Không thì quay lại - đừng thêm chú thích để cứu một ảnh không tự nói được.

---

## Kịch bản: `html-to-code-handoff`

Thông điệp cần truyền: *script đếm được thứ người đếm sót.*

| Giây | Trên màn hình | Ghi chú khi quay |
|---|---|---|
| 0-2 | gõ `/html-to-code-handoff:scan design/man-hinh.html` | gõ thật |
| 2-6 | kết quả bộ dò hiện ra: `trường nhập 6 · bấm được 5 · bảng nhánh 2 (7 khoá)` | **dừng 1 giây ở dòng "7 khoá"** - đây là con số của cả gói |
| 6-9 | mở bảng đối chiếu vừa sinh, cuộn qua các dòng `TODO` | cuộn chậm, đều |
| 9-13 | gõ `/html-to-code-handoff:review man-hinh`, hiện bảng chỗ hở | để thấy cột "thiết kế ↔ code" |
| 13-15 | dừng ở một dòng `MISSING` đọc được rõ | **khung cuối** - chọn dòng nào tự nó nói được hậu quả |

Khung cuối nên là một dòng kiểu *"bảng nhánh 4 khoá, code phủ 3 - dòng hỏng không bị đòi lý do"*.
Người xem đọc đúng dòng đó và hiểu ngay vì sao gói này tồn tại.

**Đừng quay**: màn hình cài đặt · lệnh `claude plugin install` · bất kỳ đoạn nào có người đọc tài
liệu. Ba thứ đó đều đúng, và đều làm người xem bỏ đi.

---

## Kịch bản B (đường link thiết kế - thử nghiệm): `html-to-code-handoff`

> **Chỗ trống cho ảnh động:** `assets/demo-link.gif` - chưa quay. Người bảo trì tự quay theo kịch bản dưới; chưa có
> file thì README KHÔNG trỏ tới nó.

Thông điệp cần truyền: *dán link thiết kế là đủ - gói kiểm hành vi trước khi viết code, và nói rõ còn thiếu gì.*

| Giây | Trên màn hình | Ghi chú khi quay |
|---|---|---|
| 0-3 | dán một dòng: link thiết kế `https://claude.ai/artifact/…` (không kèm câu nào) | **che phần id và mọi thứ từ `?` của link** (khung mờ hoặc thay bằng `…`) - link có khóa chia sẻ (`?sk=…`) thì người ngoài tổ chức cũng mở được, và ai thấy ảnh cũng đọc được |
| 3-6 | Claude trả lời: đây là thiết kế 3 màn, chưa viết code, đề nghị chạy `/html-to-code-handoff:scan <link>` | dừng 1 giây ở câu "chưa viết code" |
| 6-10 | gõ lệnh scan; hiện "Đã đưa 4 file vào design/ … khớp cả 4", rồi dòng đếm của từng màn | cuộn đều, không dừng ở đường dẫn |
| 10-14 | gõ `/html-to-code-handoff:review <màn>`, bảng chỗ hở hiện ra | để thấy cột "thiết kế ↔ code" |
| 14-17 | dừng ở một dòng `MISSING` đọc được rõ và câu cuối "màn chưa xong - còn …" | **khung cuối** |

Thiết kế dùng để quay: một thiết kế MẪU trung tính của chính người quay, cùng tổ chức với tài khoản Claude Code đang
đăng nhập. **Không** dùng thiết kế thật của công ty hay khách hàng.

**Đừng quay** cảnh không đọc được link (khác tổ chức, chưa chia sẻ) - đường đó đúng, nhưng là ca phụ.
