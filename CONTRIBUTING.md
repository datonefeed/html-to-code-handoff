# Đóng góp

## Bắt đầu trong 5 phút

```bash
git clone https://github.com/datonefeed/html-to-code-handoff.git
cd html-to-code-handoff
npm test                                   # ~10 giây trên máy người bảo trì; chỉ cần Node 18+, không cài gì
claude --plugin-dir .                      # mở một phiên Claude Code có nạp plugin từ thư mục này
```

Sửa skill hay hook rồi gõ `/reload-plugins` trong phiên đó để nạp lại, không cần mở phiên mới.

### Cấu trúc

```
skills/        method · scan · convert · review   → bốn lệnh /html-to-code-handoff:…
agents/        parity-auditor.md                   → vai chấm, chỉ đọc
hooks/         parity-reminder.mjs (Stop) · design-link-hint.mjs (UserPromptSubmit)
scripts/       scan-design · check-parity · design-source · read-doc · trio-hint
references/    trang kỹ thuật theo nguồn thiết kế / theo pha
templates/     khung bảng đối chiếu, DIFF
examples/      bài tập có chỗ thiếu cài sẵn (KHÔNG "dọn" chúng)
tests/         node --test - không cần mạng, không cần Claude
```

### Thêm một thứ mới

- **Ví dụ bẫy mới** (hành vi hay bị sót): mở issue bằng form "Ví dụ bẫy mới" trước. Được nhận thì thêm một ca nhỏ
  vào `examples/` - đáp án để riêng, không để cạnh bản thiết kế (xem `examples/expense-claim/SOLUTION.md`).
- **Một dòng bộ dò mới** cho `scan-design`: thêm ca vào `tests/scan-design.test.mjs` trước, thấy đỏ, rồi mới sửa script.
- **Một trang tham khảo**: thêm vào `references/` và trỏ tới từ skill liên quan (bài kiểm đòi mọi trang đều được trỏ).

### Quy ước commit

Conventional Commits: `feat(...)`, `fix(...)`, `docs(...)`, `test(...)`. Tiêu đề ≤ 100 ký tự, viết tiếng Anh; thân
nói **vì sao**, kèm lần bài kiểm đỏ trước khi sửa nếu có.

### Quy trình review

0. Trước khi gửi: `npm test` VÀ `claude plugin validate . --profile directory` (cả hai phải qua). Sửa hành vi
   thì ghi một dòng vào mục `[Unreleased]` của `CHANGELOG.md` (tạo tiểu mục `### Sửa` / `### Thêm` nếu chưa có), và
   gỡ dòng tương ứng trong `docs/known-issues.md` nếu việc bạn làm trỏ tới nó.
1. Mở PR vào `main`. CI phải xanh (Linux + Windows × Node 18/20/22, cùng `plugin validate`) - chờ CI chạy XONG.
2. Thay đổi hành vi phải có bài kiểm, và bài kiểm phải đỏ được: dán lần đỏ vào mô tả PR.
3. Không thêm phụ thuộc; không đổi hợp đồng file trong `docs/interop.md` mà không nâng version.
4. Người bảo trì (`.github/CODEOWNERS`) review. Câu hỏi hướng làm thì mở ở Discussions trước.

Việc có sẵn cho người mới: `docs/issues-draft.md` (nhãn ở `docs/labels.md`).

## Trước khi gửi thay đổi

```bash
npm test                                   # = node --test "tests/*.test.mjs"
claude plugin validate . --profile directory
```

Cả hai phải qua - đây là MỘT danh sách, giống bước 0 của "Quy trình review" ở trên.

- **CHANGELOG:** thêm một dòng vào `## [Unreleased]`, dưới tiểu mục đúng loại (`### Sửa` cho sửa lỗi, `### Thêm` cho
  tính năng); chưa có tiểu mục đó thì tạo nó ngay dưới `## [Unreleased]`.
- **known-issues:** việc bạn làm gỡ một dòng `Kn` thì tìm mọi chỗ khác còn nhắc `Kn` (`git grep -n "Kn"`) và sửa theo.
- **Việc nháp:** KHÔNG sửa `docs/issues-draft.md` - người bảo trì gỡ mục đó khi gộp.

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
