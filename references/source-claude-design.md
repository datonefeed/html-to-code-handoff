# Nguồn: bản bàn giao từ một công cụ thiết kế bằng AI

Gói này đọc **file**, không đọc công cụ. Hệ quả tốt: bất kỳ công cụ nào xuất ra HTML có mã hành vi
nhúng đều dùng được ngay, không cần tích hợp gì.

Kiểu nguồn này là kiểu **tốt nhất** cho quy trình bốn pha, vì nó mang theo thứ mà ảnh chụp màn và
file xuất từ công cụ vẽ không có: **nghiệp vụ viết thành mã**. Xem
[source-embedded-behaviour.md](source-embedded-behaviour.md) để biết đọc nó thế nào.

## Cách dùng

Xuất màn ra một file HTML đơn, rồi:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-design.mjs" design/man-hinh.html --out-auto
```

Đuôi file không quan trọng - `.html`, `.dc.html`, `.prototype.html` đều được đọc như nhau. Bộ dò
tìm khối `<script>` chứa mã hành vi; không thấy thì nó **nói thẳng** trong bảng là nghiệp vụ không
nằm trong file này, thay vì im lặng dựng một bảng chỉ có markup.

## Nối thẳng qua MCP: chưa mở được

Về lý thuyết, một máy chủ MCP của công cụ thiết kế sẽ bỏ được bước xuất file. Đã thử nối vào ngày
gói ra bản v0.3.0:

```bash
claude mcp add --scope user --transport http claude-design https://api.anthropic.com/v1/design/mcp
claude mcp list
```

Kết quả thật:

```
claude-design: https://api.anthropic.com/v1/design/mcp (HTTP) - × Failed to connect (HTTP 403)
```

Tài khoản dùng để thử **không có quyền truy cập**, nên không kiểm chứng được gì về định dạng dữ
liệu máy chủ đó trả về. Vì vậy gói này **không** khai một tính năng MCP nào - luật của repo là
thứ không xác nhận được thì không dùng, và một đường dẫn mã viết theo phỏng đoán về một API chưa
từng gọi được là một thứ sẽ hỏng ở lần đầu có người dùng thật.

**Điều này không làm hỏng gì.** `scan-design.mjs` không biết MCP là gì và chưa bao giờ gọi mạng -
xem luật `HOOK-02` trong `rules.json` của gói anh em `rules-to-tests`. Đường file là đường chính,
không phải đường dự phòng.

## Sẽ làm gì khi nối được

Ghi ra đây để lần sau khỏi bàn lại:

1. Gọi thử, **xem dữ liệu thật trả về**, rồi mới quyết. Không thiết kế trước khi nhìn.
2. Câu hỏi quyết định: dữ liệu đó có mang **nghiệp vụ** không, hay chỉ mang cây node và giá trị
   hình thức? Chỉ có cây node thì nó ngang với một file xuất tĩnh, và
   [source-static-mockup.md](source-static-mockup.md) đã nói cách xử lý - thêm MCP không mua được
   gì ngoài việc đỡ một lần xuất file.
3. Giữ đường file chạy song song **vĩnh viễn**. Người dùng không có quyền truy cập máy chủ đó vẫn
   phải dùng được trọn gói - đó là lý do gói này đọc file ngay từ đầu.

Mục 3 là mục dễ bị bỏ nhất khi một tích hợp mới trông hấp dẫn.
