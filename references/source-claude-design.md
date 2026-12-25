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

## Lấy thiết kế từ Claude: hai đường, không cần MCP

Bản Claude Design riêng (claude.ai/design) **đóng ngày 2026-12-14** và chuyển vào Claude dưới dạng
artifact ([bài hỗ trợ](https://support.claude.com/en/articles/17440474)). Gói này **không** dựa vào
máy chủ MCP của bản riêng đó, và không hứa tính năng MCP nào.

| Đường | Làm sao | Dùng khi |
|---|---|---|
| **Xuất file `.zip`** | *Share → Project HTML → Project archive → Export*: một file `.zip` chứa mọi file của dự án (theo bài hỗ trợ trên). Giải nén vào `design/` rồi chạy `scan` như mục trên | mọi nơi, **kể cả CI** - CI không mở được link artifact |
| **Nút "Hand off to Claude Code"** | tạo một câu lệnh có link artifact để dán vào Claude Code, kèm ô thêm chỉ dẫn | làm việc tại máy, trong cùng tổ chức với người chia sẻ |

Đường thứ hai **quan sát được trên giao diện nhưng chưa có trong bài hỗ trợ đã dẫn**, nên gói chưa
dựa vào nó ở đâu cả. Việc nhận link, tải file về và tự chạy quy trình khi bàn giao nằm ở
`docs/roadmap.md` (mục 7 và 10), và chỉ làm sau khi xác nhận được trong tài liệu chính thức.

**Không đưa link artifact vào repo công khai** - kể cả ví dụ, benchmark hay ghi chú. Link **có khóa chia
sẻ** (phần `?sk=…`) thì người ngoài tổ chức cũng mở được; link không khóa vẫn là một chỉ dẫn tới thứ tổ
chức của bạn không định công khai. `design-source.mjs import` bỏ phần `?…` / `#…` trước khi ghi
`design/sources.json`; đã lỡ commit link có khóa thì đổi khóa chia sẻ - xoá file không xoá được lịch sử git.

## Lịch sử: đã thử MCP, và vì sao không dùng

Trước khi bản riêng thông báo đóng, đã thử nối máy chủ MCP của nó bằng `claude mcp add --transport
http` và nhận **HTTP 403**: tài khoản dùng để thử không có quyền. Gói không khai tính năng nào dựa
trên một API chưa từng gọi được - và nay bản riêng đó đóng, nên cũng không còn lý do nối.

**Điều này không làm hỏng gì.** `scan-design.mjs` không biết MCP là gì và chưa bao giờ gọi mạng -
xem luật `HOOK-02` trong `rules.json` của gói anh em `rules-to-tests`. Đường file là đường chính,
không phải đường dự phòng.
