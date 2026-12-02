---
name: html-to-code-handoff
description: Chuyển bản thiết kế giao diện (HTML, bản xuất từ công cụ thiết kế, ảnh chụp màn) thành code frontend ĐÚNG và ĐỦ hành vi, không bỏ sót âm thầm. Dùng khi nhận handoff thiết kế, convert mockup hay prototype sang React/Vue/Svelte/HTML, dựng lại một màn theo bản thiết kế mới, hoặc rà một màn đã code xem có thiếu gì so với thiết kế. Quy trình bốn pha - kiểm kê thành bảng đối chiếu, dựng theo bảng, để một vai KHÁC chấm, rồi chạy và xem tận mắt từng trạng thái. Lõi - bản dựng sạch không chứng minh bản dựng đủ, và agent tự chấm bài mình luôn nói đủ. Từ khoá - design handoff, convert thiết kế, mockup sang code, parity, kiểm kê màn, thiếu hành vi.
license: SEE LICENSE IN LICENSE
compatibility: Bản rút gọn, một file, không cần công cụ gì. Bản đầy đủ (hai script Node, 12 trang tham khảo, 5 mẫu, một bài tập có bẫy cài sẵn) cần Node 18 trở lên và nằm trong repo gốc.
metadata:
  package-version: "0.2.0"
  full-package: html-to-code-handoff (repo gốc có scripts/, references/, templates/, examples/)
  phases: "4"
---

# Chuyển thiết kế thành code - đúng và đủ

Mục tiêu KHÔNG phải "làm hộ 100%" (bất khả). Mục tiêu là **không có gì bị bỏ sót âm thầm**: mọi chỗ
khó, chỗ thiếu, chỗ mơ hồ phải nổi lên thành một dòng có mã, cho người quyết.

Bốn lý do việc này hay thiếu - cả bốn đều không sửa được bằng cách "cố gắng hơn":

1. **Copy giao diện, quên hành vi.** Markup là vỏ; luật nằm trong mã hành vi hoặc trong đặc tả.
2. **Bản dựng sạch không chứng minh bản dựng đủ.** Gần như mọi chỗ thiếu đều biên dịch sạch.
3. **Agent tự chấm bài mình luôn nói đủ.** Phải tách người làm khỏi người chấm.
4. **Một nút, nhiều hành vi theo loại.** Phủ được 3 trong 4 loại rồi tưởng xong.

---

## Pha 1 - Kiểm kê (chưa viết code)

Lập **bảng đối chiếu** cho đúng một màn. Tám nhóm, không bỏ nhóm nào:

| Nhóm | Hỏi gì |
|---|---|
| Trường nhập | bắt buộc? chỉ đọc khi nào? kiểm tra dữ liệu ra sao? |
| Phần tử bấm được | mỗi nút, mỗi liên kết, mỗi ô tích - bấm vào thì gì xảy ra? |
| **Bảng tra cứu / bảng nhánh** | **mỗi khoá là một biến thể phải phủ - đếm khoá** |
| Hàm giữ luật | không chỉ `onXxx`; cả hàm suy ra trạng thái, hàm kiểm tra |
| Điều kiện ẩn / hiện / khoá | mỗi điều kiện sinh ít nhất hai trạng thái phải mở được |
| Trường dữ liệu màn | trường nào màn cần, lấy từ đâu |
| State demo người thiết kế khai | quyền, trạng thái, chế độ xem, giao diện sáng/tối |
| Thông báo và câu hỏi lại | mỗi câu là một hành vi, kể cả câu ngắn |

Bảng có năm cột, và **cột trạng thái phải là cột CUỐI CÙNG**:

```
| mã | mục | nơi trong thiết kế | hành vi đúng phải là gì | trạng thái |
```

Thêm cột "ghi chú" sau cột trạng thái thì công cụ kiểm bảng của bản đầy đủ sẽ đọc nhầm ô cuối làm
trạng thái và báo sai ở mọi dòng. Cần ghi chú thì viết vào ô "hành vi đúng", hoặc để một mục riêng
ở cuối bảng.

**Năm trạng thái:**

| | Nghĩa | Đi đâu |
|---|---|---|
| `DONE` | đã dựng và đã đối chiếu | - |
| `MISSING` | code thiếu hoặc làm khác thiết kế, **không cố ý** | việc **phải sửa** |
| `DIFF` | lệch **có chủ ý** | Danh sách lệch - người quyết |
| `BLOCKED` | chờ phía máy chủ / chờ câu trả lời | Danh sách lệch - người quyết |
| `TODO` | chưa làm | - |

Tách `MISSING` khỏi `DIFF` là việc đáng làm: rà một màn đã có code thì phần lớn chỗ lệch là **lỗi**,
không phải lựa chọn.

**Luật sắt của pha này:** không để ô trống, và không đoán. Chưa biết thì ghi `TODO` kèm **câu hỏi cụ
thể**. Một dòng `TODO` có câu hỏi rõ là kết quả tốt; một dòng điền bừa là một lỗi cất đi chỗ khuất.

**Dừng ở đây cho người xem bảng.** Bảng sai thì code sai theo.

### Nguồn hành vi nằm ở đâu

- **HTML có mã hành vi nhúng:** luật nằm trong `<script>`, không nằm trong markup. Đọc hết script,
  liệt kê mọi hàm, và **đếm khoá của mọi bảng tra cứu**.
- **HTML tĩnh:** luật nằm trong thuộc tính (`required`, `readonly`, `disabled`, `hidden`), trong chữ
  hiển thị, và trong những gì thiết kế *không* vẽ. Chỗ nào không suy ra được thì thành câu hỏi.
- **Chỉ có ảnh chụp màn:** mỗi ảnh là **một** trạng thái. Hỏi thẳng: còn trạng thái nào chưa có ảnh?
  Trạng thái rỗng, đang tải, lỗi tải, không có quyền, dữ liệu dài bất thường - hiếm khi có ảnh.

---

## Pha 2 - Dựng theo bảng

**1. Không cắt mục nào mà không ghi vào Danh sách lệch** (mã dòng → lý do → xử lý tạm). Làm không
được thì **giữ giao diện**, gán tạm, ghi ra, đổi trạng thái sang `DIFF` hoặc `BLOCKED`. Không tự bỏ.

**2. Chuyển hết hành vi, không chỉ markup.** Dựng đủ mọi trạng thái, nhất là **sửa khác tạo mới**.

**3. Dữ liệu mẫu phải phủ mọi nhánh** của bảng tra cứu. Thiếu một nhánh trong dữ liệu mẫu thì nhánh
đó không bao giờ hiện ra để ai nhìn thấy.

**4. Ghép bằng thành phần và biến thiết kế sẵn có.** Không viết bản thứ hai; không gán màu, khoảng
cách, cỡ chữ thẳng vào code.

---

## Pha 3 - Chấm bằng một vai KHÁC

Điều kiện duy nhất: người chấm **không biết vì sao người dựng đã cắt chỗ nào**. Biết là mất khoảng
cách. Chọn một, rẻ dần: một agent phụ chỉ có quyền đọc · một phiên mới không mang lịch sử · chính
bạn ngày hôm sau, đọc từ bảng chứ không từ trí nhớ.

Người chấm nhận đúng **ba đường dẫn**: thiết kế, code, bảng. Không kèm lý lẽ của người dựng.

Mọi phát hiện phải có **cặp dòng** `<thiết kế>:<dòng>` ↔ `<code>:<dòng>`. Không có cặp dòng thì đó
là ý kiến, không phải phát hiện.

Người chấm cũng phải tra chiều ngược: mục có trong thiết kế mà **bảng không có dòng nào** - đó là
tin xấu hơn cả, vì không ai bỏ sót nó, nó chưa bao giờ được nhìn thấy.

---

## Pha 4 - Chạy và xem tận mắt

Đây là bước bắt phần lớn chỗ thiếu, không phải bước "nếu còn thời gian". Mở **từng** trạng thái:

- rỗng · đang tải · lỗi tải · một dòng · nhiều dòng tới mức phải cuộn
- mỗi nhánh của bảng tra cứu (đúng, mỗi nhánh một lần)
- không có quyền sửa · có quyền · từng giá trị trạng thái của bản ghi
- tạo mới · sửa · chỉ xem
- giá trị biên: chuỗi dài nhất thực tế, số 0, số âm, trường rỗng
- **trạng thái cũ sau một thao tác**: xoá một dòng đang lỗi, rồi xem lỗi đó còn treo không

Mục cuối là loại chỉ lộ ra khi chạy. Đọc code không thấy, và nó là loại hay sót nhất.

---

## 12 chỗ hay thiếu - rà trước khi báo xong

1. Bảng nhánh thiếu một khoá (nhánh mặc định đang che nó).
2. Cờ quyền gán cứng `true`.
3. Chế độ sửa chưa dựng đủ.
4. Thao tác mất dữ liệu không hỏi lại.
5. Trạng thái rỗng.
6. Trạng thái lỗi tải.
7. Luật kiểm tra dữ liệu bị hạ cấp thành gợi ý.
8. Thông báo bị bỏ hoặc bị cắt ngắn.
9. Điều hướng giả (nút mở màn khác nhưng không truyền tham số).
10. Quay lại danh sách mất bộ lọc.
11. Giá trị biên chưa thử.
12. Màn anh em chưa soát.

Rà xong mà tích hết ngay lần đầu thì nhiều khả năng bạn đang rà bằng trí nhớ chứ không mở màn ra
nhìn. Cả mười hai mục đều cần mở một thứ gì đó.

---

---

## Hai script của bản đầy đủ - và chúng sống ở đâu

Bản một file này không kèm công cụ. Trong **repo gốc của gói** có hai script Node thuần, không phụ
thuộc gì:

| Script | Làm gì |
|---|---|
| `scan-design.mjs` | sinh khung bảng đối chiếu từ một file thiết kế HTML; đếm sẵn số nhánh của mỗi bảng tra cứu |
| `check-parity.mjs` | kiểm bảng đã điền: dòng chưa làm, dòng lệch không khai báo, dòng "xong" mà không ghi hành vi |

Muốn dùng chúng thì **chép thư mục `scripts/` của repo gốc vào kho mã của bạn** rồi gọi
`node scripts/<tên>.mjs`. Đó cũng là cách chúng chạy được trong CI - máy chạy CI không có plugin
nào cả, nên nó chỉ thấy thứ nằm trong kho mã của bạn.

Không có hai script đó thì mọi bước ở trên vẫn làm được bằng tay; chúng chỉ làm phần đếm cho nhanh
và cho khỏi sót.

## Không dùng khi

- Đang **thiết kế lại** giao diện, không phải chuyển thiết kế sẵn có thành code.
- Chỉ sửa chữ, đổi màu, chỉnh khoảng cách một chỗ.
- Dựng trang tĩnh thuần không có trạng thái, không có biến thể, không có quyền.
