# Đóng góp

## Trước khi gửi thay đổi

```bash
node --test "tests/*.test.mjs"
```

Phải xanh hết. Bài kiểm chạy bằng Node có sẵn, không cài gì.

## Ba luật của repo này

1. **Không thêm phụ thuộc.** Hai script phải chạy được trên một máy chỉ có Node. Cần phân tích cú
   pháp thật thì tách thành gói riêng, đừng kéo vào đây.
2. **Thêm hành vi là thêm bài kiểm.** Nhất là phần đếm nhánh của bảng tra cứu - đó là chỗ đã sai
   một lần và là lý do skill này tồn tại.
3. **Mỗi file trong `references/` làm đúng một việc** và phải có ít nhất một tài liệu trỏ tới. Có
   một bài kiểm canh điều này.

## Viết tài liệu

- Viết cho người sắp làm việc đó, không viết cho người đang đánh giá.
- Mỗi luật kèm **vì sao** - tốt nhất là kèm chỗ nó đã hỏng thật. Luật không có lý do thì người ta
  bỏ qua ở lần bận đầu tiên.
- **Ví dụ phải tự đứng được.** Người đọc không cần biết gì ngoài chính ví dụ mới hiểu được nó.
  Ví dụ ở đây để minh hoạ PHƯƠNG PHÁP; mọi chữ không phục vụ phương pháp đều là chữ làm loãng.

## Báo lỗi

Mở issue kèm: file thiết kế nhỏ nhất tái hiện được, lệnh đã chạy, kết quả mong đợi và kết quả thật.
Nếu bộ dò sót một mẫu nào đó, đoạn mẫu đó là thứ đáng giá nhất trong báo cáo.

---

## Plugin: ba thứ đừng làm hỏng

Từ 0.2.0 repo này là một **plugin Claude Code**. Ba luật riêng cho phần đó:

1. **Thêm hoặc đổi frontmatter thì tra tài liệu trước.** Claude Code **bỏ qua im lặng** khoá nó
   không biết - một khoá gõ sai tên trông y hệt một tính năng đang chạy. Mọi khoá đang dùng có mặt
   trong [docs/claude-code-features.md](docs/claude-code-features.md) kèm nguồn; khoá nào không xác
   nhận được thì **không dùng**, và vẫn ghi vào bảng ở trạng thái *chưa xác nhận*. Bài kiểm
   `skill-meta` chỉ nhận danh sách khoá đã biết.

2. **Agent `parity-auditor` không bao giờ được cấp `Bash`.** Không phải vì shell nguy hiểm, mà vì shell
   **ghi được file** - và lời hứa của vai đó là nó không sửa được thứ nó đang xem.
   `allowed-tools` ở skill **không** hạn chế công cụ (nó chỉ miễn hỏi phép), nên chỗ duy nhất giữ
   lời hứa đó là `tools:` trong file agent. Có bài kiểm canh.

3. **Hook không bao giờ được chặn.** Không `process.exit(2)`, ở bất kỳ đâu, kể cả nhánh lỗi. Hook
   chạy bằng quyền của người dùng, trong dự án của họ, trên sự kiện họ không gọi. Có bài kiểm canh.

## Trước khi gửi

```bash
node --test "tests/*.test.mjs"
claude plugin validate . --profile directory
```

## Một chỗ chưa canh được, nói thẳng

`tests/lib/skill-suite.mjs` **giống hệt nhau** ở cả ba repo của bộ (`html-to-code-handoff`,
`ai-rules-setup`, `rules-to-tests`). Sửa ở đây thì chép sang hai repo kia.

Đây đúng là kiểu luật `identical` mà `rules-to-tests` kiểm được - nhưng ba repo nằm rời nhau,
không có vùng quét chung, nên **không có gì đỏ khi ba bản lệch nhau**. Ghi ra đây thay vì giả vờ đã
canh. Cách chặn thật là gộp ba repo vào một kho đa gói; đó là việc của v0.3.

---

## Trước khi mở issue hay PR

- **Quy tắc ứng xử:** [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- **Lỗ hổng bảo mật:** đừng mở issue công khai - [SECURITY.md](SECURITY.md).
- **Câu hỏi cách dùng:** mở ở Discussions của repo, đừng mở issue.
- **Mẫu issue và PR** nằm ở `.github/`. Mẫu PR có một ô bắt buộc: *dán kết quả lần bài kiểm của
  bạn ĐỎ*. Không có nó thì không biết bài kiểm mới có canh được gì không.
