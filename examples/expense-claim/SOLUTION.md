# Đáp án - bốn chỗ thiếu

> Chỉ đọc sau khi đã tự lập bảng đối chiếu. Đọc trước thì bài tập mất hết giá trị: cái cần luyện
> không phải "biết đáp án", mà là **quy trình tìm ra nó khi chưa ai nói cho biết**.

Cả bốn chỗ dưới đây đều **không có lỗi cú pháp**, `node --check` xanh, không công cụ tĩnh nào báo.

Ba chỗ đầu bắt được bằng **đọc**, nếu bảng đối chiếu đủ sâu.

Chỗ thứ tư thì đọc ra được **nếu bạn đọc đủ kỹ** - bản thiết kế có một khối chú thích nói thẳng
phải dọn gì khi xoá dòng, và bộ dò có sinh ra một dòng cho đúng điều kiện ấy. Nhưng nó là chỗ **dễ
trượt nhất khi đọc**: hai hàm `onRemoveRow()` đặt cạnh nhau trông gần như giống hệt, khác đúng hai
dòng dọn dẹp, và hai dòng đó không gây ra triệu chứng nào cho tới khi bạn làm đủ ba thao tác theo
đúng thứ tự.

Khi chạy thì nó không trượt được: Pha 4 cho bạn nhìn thấy nút Lưu tắt vĩnh viễn mà trên màn không
còn ô nào đỏ. Đó là khác nhau giữa *suy ra* và *nhìn thấy* - và nó là lý do Pha 4 không phải bước
"nếu còn thời gian".

## 1. Bảng nhánh thiếu một khoá (nặng nhất)

- **Thiết kế**: `rowKindConfig` có **4** khoá - `FULL`, `CUT`, `OVER`, `REJECTED`. Khoản bị loại bắt
  buộc ghi lý do (`needsReason: true`) và **không cho sửa số duyệt** (`editableAmount: false`).
- **Code**: `rowKindConfig` chỉ có **3** khoá. `kindOf()` vẫn trả về `'REJECTED'`, nhưng khoá đó
  không có trong bảng nên rơi vào `DEFAULT_KIND` - `needsReason: false`.
- **Hậu quả thật**: đánh dấu một khoản là bị loại rồi gửi duyệt, hệ thống **không đòi lý do**, và
  vẫn cho sửa số duyệt. Bảng kê đi qua mà không ai biết khoản đó bị loại vì sao.
- **Vì sao nguy hiểm**: dòng `DEFAULT_KIND` trông như phòng thủ tốt. Nó che đúng cái lỗi nó gây ra.
- **Bắt bằng cách nào**: mục `(c) Bảng nhánh` của bảng đối chiếu ghi `rowKindConfig` có 4 khoá.
  Đếm là thấy.

## 2. Cờ phân quyền bị bỏ

- **Thiết kế**: `canEditPerm()` đọc `props.canEdit`; `isReadOnly()` tính **cả quyền lẫn trạng thái**;
  `render()` có khối "Chỉ xem - bạn không có quyền sửa bảng kê."
- **Code**: `canEdit()` trả `true` cứng, `isReadOnly()` chỉ xét trạng thái, không có khối thông báo.
- **Hậu quả thật**: người không có quyền vẫn sửa được phiếu nháp trên giao diện. Nếu phía máy chủ
  chặn thì họ gõ xong mới bị từ chối; nếu không chặn thì thành lỗ hổng.
- **Bắt bằng cách nào**: mục `(e) Điều kiện` liệt kê `canEdit`, `props.canEdit !== false`. Mục
  `(g) State demo` liệt kê `canEdit` trong `data-props` - người thiết kế đã nói thẳng đây là một
  state phải dựng.

## 3. Thao tác mất dữ liệu không hỏi lại

- **Thiết kế**: `onCancelAll()` chỉ chạy khi đang có thay đổi chưa lưu, và **hỏi lại** trước khi bỏ.
- **Code**: `onCancelAll()` xoá sạch khoản chi ngay, không hỏi, không kiểm `dirty`.
- **Hậu quả thật**: bấm nhầm là mất toàn bộ dòng vừa nhập, không hoàn tác được.
- **Bắt bằng cách nào**: mục `(h) Thông báo` liệt kê câu `'Bỏ toàn bộ thay đổi chưa lưu?'`. Câu này
  có trong thiết kế, không có trong code.

## 4. Trạng thái cũ không được dọn sau khi xoá dòng - CHỈ LỘ RA KHI CHẠY

- **Thiết kế**: `onRemoveRow()` xoá dòng **và** dọn hai thứ gắn theo id dòng đó -
  `delete this.state.errors[lineId]` và trả `expandedRowId` về `null` nếu đang mở đúng dòng ấy.
- **Code**: `onRemoveRow()` chỉ lọc mảng `lines`. Hai dòng dọn kia không có.
- **Hậu quả thật**: gõ số âm vào một dòng (dòng đó báo lỗi) rồi xoá chính dòng đó. Lỗi vẫn nằm
  trong `state.errors`, nên `canSave()` trả `false` và thanh chân màn vẫn ghi *"Còn 1 ô đang lỗi"* -
  **trong khi trên màn không còn ô nào đỏ để người dùng sửa**. Nút Lưu tắt vĩnh viễn, không ai biết
  vì sao. Cách duy nhất thoát ra là tải lại trang và nhập lại từ đầu.
- **Vì sao ba kỹ thuật của Pha 1-3 bắt hụt**: không có khoá nào bị thiếu, không có cờ nào gán cứng,
  không có câu thông báo nào bị bỏ. Hai hàm `onRemoveRow()` đặt cạnh nhau trông **gần như giống
  hệt** - khác đúng hai dòng dọn dẹp, mà hai dòng đó không gây ra triệu chứng nào cho tới khi bạn
  thực hiện đủ **ba** thao tác theo đúng thứ tự: gõ lỗi → xoá dòng → nhìn nút Lưu.
- **Bắt bằng cách nào**: Pha 4, kịch bản 8.

  ```bash
  node run/walkthrough.mjs --impl code-before --only 8
  node run/walkthrough.mjs --impl design      --only 8
  ```

  Hoặc trong trình duyệt: mở `run/index.html`, chọn dữ liệu mẫu "đủ 4 loại khoản chi", gõ `-5` vào một
  dòng, bấm Xoá dòng đó, rồi nhìn dòng `footer()` và `canSave()` ở dưới bảng.

- **Loại lỗi này tên là gì**: *trạng thái mồ côi* - dữ liệu phụ được gắn theo khoá của một bản ghi
  đã biến mất. Nó không nằm trong danh sách 12 chỗ hay thiếu, và cố ý không nằm ở đó: mục đích của
  bẫy này là cho thấy **danh sách nào cũng có đáy**, còn việc mở màn ra bấm thì không.

---

## Điểm chung

Không chỗ nào trong bốn chỗ này là "code xấu". Chúng là **hành vi bị bỏ quên**, và mọi công cụ đo
chất lượng code đều cho điểm xanh. Đó là lý do quy trình này đặt bước kiểm kê **trước** bước viết
code, đặt một người (hoặc một phiên) **khác** vào vai chấm - và vẫn **chưa coi là xong** cho tới
khi có người mở từng trạng thái ra nhìn.

| Chỗ thiếu | Bắt được ở pha nào | Bằng gì |
|---|---|---|
| 1. bảng nhánh thiếu khoá | 1 | đếm khoá, script đếm hộ |
| 2. cờ quyền gán cứng | 1 hoặc 3 | đối chiếu điều kiện + state demo |
| 3. thao tác mất dữ liệu không hỏi lại | 1 hoặc 3 | đối chiếu danh sách thông báo |
| 4. **trạng thái mồ côi sau khi xoá** | **4** | **chạy, theo đúng thứ tự ba thao tác** |
