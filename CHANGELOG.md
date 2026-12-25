# Nhật ký thay đổi

Theo [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/), đánh số theo [SemVer](https://semver.org/lang/vi/).

## [0.4.1] - 2026-12-25

### Bảo mật

- **Khóa chia sẻ không còn vào `design/sources.json`.** 0.4.0 ghi nguyên link thiết kế được dán vào, kể cả phần
  `?sk=…` (khóa chia sẻ) và `#…` - mà link có khóa chia sẻ thì người ngoài tổ chức cũng mở được. `design-source.mjs
  import` nay bỏ phần từ `?` hoặc `#` của link `claude.ai` trước khi ghi sổ và trước khi in ra màn hình. Nhãn, tên file
  và link của dịch vụ khác giữ nguyên: ở đó phần sau `?` có thể chính là định danh.
- **Bạn đã commit `design/sources.json` có `sk=`: đổi khóa chia sẻ của thiết kế đó.** Xoá file, sửa file hay viết lại
  các commit sau đó đều không xoá được khóa khỏi lịch sử git - và khỏi các bản clone, fork đã có.

### Sửa

- `verify` NHẮC khi sổ còn link có phần `?…` / `#…` (sổ do 0.4.0 ghi) và chỉ cách gỡ: chạy lại `import` cho thiết kế
  đó, hoặc xoá tay từ dấu `?` (hoặc `#`) tới hết link trong `"source"`. Mục được chỉ ra bằng link đã bỏ khóa, không in
  lại khóa. Nhắc cả khi file khớp lẫn khi lệch; mã thoát không đổi; `verify` vẫn chỉ đọc, không tự sửa sổ.
- `import` lại cùng thiết kế so nguồn ở dạng đã bỏ khóa: mọi mục cũ của thiết kế đó - kể cả nhiều mục do 0.4.0 tạo khi
  dán cùng link với khóa khác nhau - được thay bằng MỘT mục sạch, không tạo mục trùng. Thiết kế khác id vẫn là nguồn khác.
- Câu NHẮC về link nói đúng: link có khóa chia sẻ thì người ngoài tổ chức cũng mở được (0.4.0 nói "link chỉ người cùng
  tổ chức được chia sẻ mới mở được"). Sửa cùng câu ở README, skill `scan`, `references/source-claude-design.md` và
  kịch bản demo.

## [0.4.0] - 2026-12-25

### Đổi

- **README nói đúng điều benchmark đo được.** Câu đầu đổi từ "không bỏ sót - và chứng minh được" thành: biến bàn giao
  thiết kế thành bảng đối chiếu có người duyệt + danh sách chỗ ghi chú và mã của bản thiết kế nói khác nhau, để người
  thiết kế quyết. Thêm mục "Why" ba dòng có số và mục "Benchmark" (gồm cả điều benchmark KHÔNG cho thấy: plugin không
  bắt thêm bẫy nào, tốn ~7-8 lần token). Bảng "bộ ba" mô tả gói theo cùng cách ở cả ba repo.

### Cho người đóng góp

- `CONTRIBUTING.md` mở đầu bằng "Bắt đầu trong 5 phút": `npm test` (dưới 1 phút, đã đo), `claude --plugin-dir .`, hình
  cấu trúc, cách thêm ví dụ / luật / mẫu, quy ước commit, quy trình review.
- Issue form dạng YAML (`.github/ISSUE_TEMPLATE/*.yml`) thay mẫu `.md`; `.github/CODEOWNERS`; `docs/labels.md`;
  `docs/issues-draft.md` 8-10 việc có nhãn; `docs/discussions-draft.md` ba bài mở đầu. Bộ kiểm dùng chung (từ v18; bản phát hành dùng v20) canh
  nhãn trong form / việc nháp phải có trong `docs/labels.md`.

### Thêm

- **Chế độ nhẹ cho màn nhỏ** ([quyết định 0006](docs/decisions/0006-che-do-nhe.md)). Dòng mới `| Quy trình | đủ |` trong
  bảng thông tin (`scan` sinh sẵn `đủ`). Người duyệt bảng đổi thành `nhẹ - <lý do>` khi ký thì bỏ Pha 3 (vai khác chấm):
  `convert` tự đối chiếu từng dòng với code rồi báo "chưa có vai khác chấm code", không nói "xong". `check-parity` in
  `NHẮC Quy trình nhẹ` mỗi lần chạy, kể cả `--quiet`; chữ khác `đủ` / `nhẹ` hay hai dòng là LỖI. `scan` chỉ ĐỀ XUẤT chế độ
  nhẹ khi bảng có khoảng 20 dòng trở xuống - không agent nào được tự đổi dòng đó. Lý do: benchmark cho thấy quy trình
  đủ tốn ~7-8 lần token, hơn nửa ở Pha 3, mà trên bộ bẫy của màn nhỏ không bắt thêm gì (`benchmarks/`). Đo trên
  một màn nhỏ: chế độ nhẹ tốn ~43% quy trình đủ, vẫn ~3,8 lần dựng thẳng (`benchmarks/results/light-mode.md`).
- Bảng thông tin của bảng đối chiếu (`Người duyệt`, `Chạy kiểm`, `Quy trình`) nay được đọc cả khi nằm trong trích dẫn `>`,
  với `\|` là gạch đứng trong ô và nhãn so ở dạng NFC - như `docs/interop.md` đã hứa; nhãn có dấu hai chấm cuối là cùng
  nhãn; khối code (kể cả khối nằm TRONG trích dẫn), khối thụt lề và `<pre>` bị bỏ qua; `Người duyệt` còn chỗ giữ chỗ `<…>`
  không tính là đã duyệt; nhận "Qui trình"; dòng nhắc chế độ nhẹ mang tên file (chạy `--quiet` trên nhiều bảng vẫn biết
  màn nào đi đường nhẹ).
- **Đọc CHẶT: chỉ dòng mở bằng `|` là dòng thông tin** (như v0.3.1, có hay không có hàng `---`). Dòng mang một trong ba nhãn
  mà không mở bằng `|` - gạch đầu dòng, câu văn, bảng GFM bỏ `|` đầu dòng - hoặc không đúng hai ô là **LỖI** kèm cách sửa
  ("mở dòng bằng dấu |"), không đọc lỏng, không bỏ qua im lặng. Hai dòng `Người duyệt` thì không tính là đã duyệt (như
  `Chạy kiểm`, `Quy trình`). Bảng dòng, dòng thông tin và hook đi qua MỘT bộ duyệt dòng (`blockWalker`: gỡ `>` rồi mới
  nhận khối code / `<!-- -->`); hook giữ bản chép y hệt, có bài kiểm canh. Vì sao: ba bản đọc lỏng trước đó, bản nào cũng
  mở một đường xanh giả mới cho `--require-review` / `--require-done` - câu văn "Người duyệt | …", dòng `* Người duyệt | …`
  hay `> Người duyệt | …` ngay dưới bảng, chữ ký nằm trong khối code trong trích dẫn - và bảng GFM bỏ `|` đầu dòng ghi
  `nhẹ` bị đọc "đủ" im lặng. Bảng viết không có `|` đầu dòng nay ĐỎ oan, phải viết lại: hướng an toàn.
- **Người duyệt phải đúng khuôn `<tên> - <YYYY-MM-DD>`** (tên có chữ, ngày có thật): "Chờ duyệt", "N/A", tên trần không còn
  là đã duyệt. **Nhãn đếm trên chữ thô**: ở phần đầu file, `Người duyệt` / `Chạy kiểm` / `Quy trình` / `Hợp đồng` đứng
  trước dấu `|` quá một lần - kể cả trong chú thích, khối code, HTML - là LỖI kèm số dòng; bản giấu trong khối HTML hay
  chú thích thành lần thứ hai. Cố ý giấu khi đã xoá dòng thật thì vẫn qua: giới hạn có chủ ý, known-issues K31.

- `scan`, `review`, `convert` dặn **điền và sửa bảng đối chiếu bằng công cụ Edit**, không tự viết script sửa hàng
  loạt (`node -e`, `sed`…) - lệnh ngoài chỉ dẫn bị từ chối khi chạy không tương tác, và sửa hàng loạt dễ ghi đè cột đã
  điền. Câu này được bài kiểm giữ.
- **Chỉ cần dán link thiết kế.** Skill `method` kích hoạt khi lời nhắn có link `claude.ai/artifact/…` hoặc
  `claude.ai/code/artifact/…` - link trần, trong câu của nút bàn giao ("Implement this design in this
  codebase: …"), hay kèm câu tự viết. Nó kiểm link có phải THIẾT KẾ (có `canvas.json` / `*.dc.html`) trước:
  tài liệu, slide, trang khác thì bỏ qua, không nhắc gì; là thiết kế thì đề nghị chạy
  `/html-to-code-handoff:scan <link>` trước khi viết code. Nút bàn giao không phải lúc nào cũng hiện -
  **Copy link** là đủ (README).
- **Hook `UserPromptSubmit` (`hooks/design-link-hint.mjs`)**: lời nhắn có link artifact thì chèn một chỉ dẫn
  ngắn vào ngữ cảnh của Claude (không hiện cho người dùng, không mở link, không chặn, không ghi gì). Tắt
  riêng: `HTML_TO_CODE_HANDOFF_LINK_HINT=0`. Ca eval có link thật chỉ chạy trên máy người bảo trì - repo
  công khai không chứa link nào.
- **`scan` nhận link thiết kế** (link xem, hoặc link do nút bàn giao sang Claude Code dán vào lời nhắn).
  Skill dặn đọc file của thiết kế từ link bằng Claude Code, lưu nguyên byte ra đĩa - không gõ lại nội
  dung - rồi đưa vào `design/` bằng script mới. Không đọc được link (id sai, khác tổ chức, chưa chia
  sẻ - ba ca trả lời giống nhau) thì nói đúng ba khả năng đó và hướng dẫn tải file gốc.
  Tài liệu chính thức chỉ nói "đưa link cho Claude đọc" (F57). Việc công cụ đọc **lưu được file ra đĩa
  và báo mã băm** là quan sát trên bản Claude Code đã thử, chưa có trong tài liệu: công cụ không báo
  mã băm thì script nói rõ "chưa đối chiếu"; không lưu được ra đĩa thì skill dừng, hướng dẫn tải file gốc.
  Vì vậy đường link là **thử nghiệm** ([quyết định 0005](docs/decisions/0005-ngoai-le-duong-link-thiet-ke.md),
  known-issues K19); đường **bảo đảm** là file gốc - README ghi rõ cả hai.
- **Bảng đối chiếu không bao giờ dựng từ dữ liệu thiếu mà không báo:** `scan-design` tra sổ
  `design/sources.json` của file đang quét; file chưa đối chiếu mã băm, đã đổi sau khi tải, không có trong
  sổ, hay sổ hỏng → câu NHẮC nằm ngay ở đầu bảng sinh ra (bảng vẫn qua `check-parity`). `sources.json`
  khác khuôn của gói (file khác của dự án) bị bỏ qua. Sổ được tìm từ đường dẫn tuyệt đối, đi lên tới gốc ổ đĩa (kiểm độc lập:
  đường dẫn trần `A.html` gọi từ trong thư mục của file, hay sổ xa hơn 8 cấp, từng làm mất câu NHẮC).
- **`scripts/design-source.mjs`**: `import` chép nguyên byte từ thư mục công cụ đã lưu vào `design/`,
  đối chiếu mã băm nguồn báo (`--expect`; lệch một file là không chép gì; thiếu mã băm thì nói rõ "chưa
  đối chiếu"), không ghi đè im lặng file đã sửa tay (cần `--force`), ghi `design/sources.json` -
  `verified` ghi theo TỪNG file, nên file không có `--expect` không bao giờ mang nhãn "đã đối chiếu".
  `verify` báo file nào đã đổi / mất so với lúc tải, và nhắc file nào lúc tải chưa đối chiếu. File tên
  `sources.json` ở BẤT KỲ cấp nào của nguồn bị từ chối (sổ lồng che sổ thật); sổ của gói (có khoá `v` hoặc
  `sources`) sai khuôn thì bảng NHẮC "sai khuôn"; sổ lưu kèm BOM vẫn đọc được. Giới hạn
  còn biết: K15-K18 ở `docs/known-issues.md`.
- `scan-design.mjs` gặp link thì chỉ đường tiếp thay vì báo "không đọc được file"; gặp thư mục thì liệt
  kê từng màn `.html`.
- `docs/claude-code-features.md`: F57 (đưa link artifact được chia sẻ cho Claude đọc - có trong tài
  liệu) và F58 (tên công cụ đọc artifact - chưa xác nhận, nên skill không gọi đích danh; có bài kiểm canh).
  Bài kiểm mới: không file nào trong repo chứa link artifact có id.

### Sửa

- **Sổ nhớ của hook loại nhầm dự án vừa dùng** khi đầy 50 dự án, nên dự án đang làm bị nhắc lại y nguyên. Một
  phiên Claude đi tìm bug trong bài thi nội bộ chỉ ra (2026-12-24).
- **`scan` ghi đè bảng đã điền tay** khi bảng có thêm cột (vd "Ghi chú") hoặc ô trạng thái để trống - mất công người
  điền. Nay đọc cột theo tên; không nhận ra được thì coi là đã điền (đòi `--force`). Cùng bài thi.
- **`check-parity` xanh giả ở hai chỗ** cùng bài thi tìm ra: một dòng mã sai khuôn có chữ "trạng thái" trong ô bị nuốt
  thành hàng tiêu đề (dòng TODO không được đếm, các dòng sau đọc lệch cột); dòng `Chạy kiểm` chỉ soát tỉ số a/b đầu tiên
  ("48/48, e2e 3/5" từng được tính là xanh). Lỗi vừa và nhẹ cùng đợt: `docs/known-issues.md` K27-K29.
- **```` ``` ```` trong `<!-- -->` mở "khối code"** nuốt các dòng TODO / MISSING GitHub vẫn vẽ phía sau chú thích:
  `--require-done` thoát 0, hook im. Theo CommonMark, trong khối HTML thì ```` ``` ```` là chữ thô (lượt tấn công độc lập).
- **Bảng không có `|` cuối dòng bị bỏ qua cả bảng** - còn dòng TODO mà thoát 0; dòng `| Hợp đồng | parity-table v9`
  (thiếu `|` cuối) thành "không khai" rồi bảng v9 bị đọc bằng luật v1. `|` cuối dòng giờ không bắt buộc, ở script và hook.
- **Đọc như GitHub hiện ra:** bỏ BOM (chú thích ở dòng 1 sau BOM không được nhận), nhận CR đơn (cả file thành một dòng),
  chuẩn hoá ô về NFC, bỏ ký tự vô hình, đọc `\(` như `(` - "(chưa duyệt)" gõ NFD, có ZWSP chen trước hay viết `\(chưa
  duyệt)` từng là đã duyệt; trích dẫn có tab sau `>` được đọc. Hook và script dùng chung `splitLines` / `cleanCell` /
  `splitCells` (bản chép y hệt, có bài canh).
- **`Chạy kiểm` nhận thêm cách ghi hỏng / chưa chạy:** "tạch", "vỡ", "panicked", "aborted", `npm ERR!`, `red`, `❌ 3`,
  `exit code: 1`, "xanh: không", tỉ số `3⁄12` / `3 trong 12`, chữ xanh bị gạch ngang, "chưa chạy" / "chưa thử" / "dự
  kiến" ở phần lệnh hay phần tên. Vẫn là danh sách chữ - xem K31.
- **`--trace` chạy nhiều bảng một lượt** (đúng lệnh mẫu CI dặn): mỗi bảng từng bị so với MỌI mã trong thư mục code - mã của
  màn B thành "mồ côi" ở bảng màn A (đỏ oan), và mã trùng số của màn B che dòng DONE của màn A dù code màn A đã mất (xanh
  giả). Nay mã có ở bảng khác không phải mồ côi; mã có ở hai bảng không bao giờ được báo "khớp" - NHẮC, `--trace-strict`
  là LỖI, câu báo chỉ cách sửa (tiền tố mã riêng cho từng màn). `templates/parity-gate.yml` nói rõ điều kiện đó.
- **Mọi dấu `@parity:` trên một dòng** đều được đọc; bản trước chỉ đọc dấu đầu, mã mồ côi thứ hai lọt.
- **`--quiet`** không in dòng thành công "Mã truy vết: khớp hai chiều" nữa; dòng NHẮC (cố ý vẫn in) đi sau tên file; trợ
  giúp nói đúng điều đó thay cho "chỉ in khi có lỗi".
- **Ô hành vi có chữ "x"** ("Xuất") không còn bị đếm thiếu và báo "chỉ có một dấu gạch"; chỉ dấu tick đứng riêng mới bỏ.
- Vòng "người ngoài" trước phát hành: `check-parity parity-*.md` chạy được cả trên PowerShell / cmd (shell không mở rộng
  `*` thì script tự mở rộng; không khớp file nào thì nói đúng vậy); hướng dẫn ví dụ `expense-claim` dặn chép ra chỗ khác
  rồi lại dùng `../../scripts` - nay đi qua biến `P` trỏ tới repo plugin; mẫu CI dặn sinh bảng có tiền tố bằng script
  trong repo plugin (chép riêng `scan-design.mjs` thì thiếu script nó cần); huy hiệu số bản trong README.vi. Lỗi nhỏ cùng
  vòng: `docs/known-issues.md` K32-K39.

### Bộ kiểm dùng chung (người đóng góp)

- Bộ kiểm dùng chung (v17, v20): hook `UserPromptSubmit` không được chặn (không `decision`, không khoá `continue`,
  không `stopReason` - hai khoá sau thêm ở v20 sau kiểm độc lập v0.4) và không nhắn người dùng
  (chỉ chèn ngữ cảnh); hook khác vẫn phải nói qua thông báo hệ thống. Bảng tính năng thêm F59 (stdout của hook
  `UserPromptSubmit` vào ngữ cảnh của Claude - có trong tài liệu hooks).
- Bộ kiểm dùng chung: không file nào trong repo (kể cả file chưa commit) được chứa link artifact có id -
  dạng thường gặp `claude.ai/…/artifact(s)/<id>`. Bài kiểm dựng link lúc chạy. Dạng lạ (host viết hoa, `%2F`, file
  UTF-16) không bắt được - xem `docs/known-issues.md`.

## [0.3.1] - 2026-12-04

### Sửa

- **Dòng `| Chạy kiểm |` chặt hơn.** Phần cuối phải là `<tên> - <YYYY-MM-DD>` với tên có chữ và ngày
  có thật (`- 2026-99-99` từng qua cổng `--require-done`), và bảng thông tin chỉ được có **một** dòng
  `Chạy kiểm` - trước đây dòng đầu thắng, nên một dòng cũ xanh đứng trên che một dòng mới đỏ.
- **Bảng trong trích dẫn `>`** (GFM vẫn hiện là bảng) được đọc như bảng thường, ở cả `check-parity`
  lẫn hook. Trước đây dòng `TODO` trong đó không được đếm. Khối code hay `<!--` mở trong trích dẫn đóng khi
  trích dẫn hết; khối mở ngoài trích dẫn thì dòng `> …` bên trong vẫn là nội dung của khối (như CommonMark).
- **Hook nói khi khối code / `<!--` mở mà không đóng** - mọi dòng sau chỗ mở không được đếm, nên con
  số có thể thiếu. Trước đây hook im trong khi `check-parity` báo LỖI. Hook vẫn chỉ nhắc, không chặn.
- **`--trace` không còn nói "khớp hai chiều" khi chưa có gì để đối chiếu** (bảng 0 `DONE`, code 0 mã):
  in NHẮC "chưa có gì để đối chiếu". Khi khớp thật thì kèm số đếm `(N dòng DONE · M mã trong code)`.
- **Cột `Mục` do `scan` sinh giữ đủ dấu đóng ngoặc**: `if (!this.canSubmitPerm())` ra
  `!this.canSubmitPerm()`, không còn `!this.canSubmitPerm(`.
- **`review`: `DIFF-<màn>.md` đã có thì không chép đè mẫu lên** - file đó có thể đã mang câu trả lời của
  người thiết kế.

### Bộ kiểm dùng chung (người đóng góp)

- Mục đầu CHANGELOG được là `[Unreleased]` trên nhánh phát triển; trên `main`, thẻ, hoặc khi đặt
  `RELEASE_CHECK` thì vẫn phải là số bản trùng `plugin.json`. Commit đã có thẻ cũng tính là nơi phát hành,
  và CI chạy cả khi đẩy thẻ `v*`.

## [0.3.0] - 2026-12-03

Ba plugin thành một bộ: vẫn chạy riêng được, nhưng nối nhau bằng **file có version**, và gợi ý
nhau bằng **một dòng chữ** thay vì gọi nhau.

### Bộ ba nối nhau bằng file, không gọi nhau

- **`docs/interop.md`** - đặc tả ba hợp đồng file, **giống hệt nhau ở cả ba repo**:
  `parity-table v1` · `rules.json v1` · `lessons v1`. Mỗi hợp đồng có dấu version, và mỗi bên
  đọc xử lý đúng ba trường hợp: đúng version thì im · **thiếu** khai thì NHẮC rồi chạy tiếp (file
  viết trước v0.3.0 không có khoá này) · **khác** version thì **DỪNG**, in cả hai số, không đoán.
  Trường hợp thứ ba là lý do cả mục này tồn tại: đọc định dạng mới bằng luật cũ cho ra kết quả
  trông hợp lý mà sai, và đó là loại sai không ai kiểm.
- **`scripts/trio-hint.mjs`** - gợi ý bước tiếp theo: **một lời, hai dòng** - việc nên làm, rồi lệnh cài và cách tắt trong ngoặc.
  Tắt bằng `PLUGIN_TRIO_HINTS=0`. Luôn thoát 0 kể cả khi gõ sai cờ: script này chạy ở cuối một
  việc đã xong, làm hỏng lượt trả lời vì một lời gợi ý là đánh đổi tệ nhất có thể. **Không** dò
  xem plugin kia đã cài chưa - dò sai thì in ra một câu sai, mà một dòng vẫn đủ ngắn để luôn kèm
  lệnh cài.
- **Mỗi plugin vẫn chạy đủ một mình.** Không cài hai cái kia thì không lỗi, không cảnh báo, không
  mất chức năng nào.
- **`docs/roadmap.md`** - mười thứ cố ý chưa làm, mỗi thứ kèm lý do hoãn và dấu hiệu đã tới lúc làm.
- **Repo marketplace chung** `datonefeed/claude-plugins` - liệt kê cả ba, mỗi cái trỏ về repo
  riêng bằng `source: github` có ghim thẻ. Đã cài thử thật từ đó, không chỉ `validate`.
  **Không có lệnh nào cài cả bộ bằng một lệnh** - tài liệu chính thức nói rõ
  `claude plugin install` nhận một plugin mỗi lần, nên README ghi ba dòng thay vì bịa một lệnh.

### Tài liệu và đóng gói

- **README tiếng Anh là bản chính**, `README.vi.md` là bản tiếng Việt, hai bản trỏ qua lại ở dòng đầu.
- **`docs/demo-script.md`** - kịch bản quay ảnh động 15-20 giây, kèm chỗ đặt sẵn ở đầu README.
- **`docs/issues-draft.md`** - năm việc "good first issue" đã soạn sẵn: sửa file nào, đạt khi nào.
  Chưa tạo trên GitHub.
- **Phép kiểm: một số version, khai ở đâu cũng phải khớp.** Bản 0.2.0 khai số version ở **bốn**
  chỗ chép tay - `plugin.json`, `package.json`, frontmatter bản portable, tiêu đề mục đầu
  CHANGELOG - và không có gì canh chúng khớp nhau.
- Gộp 10 dòng chú thích bị lặp trong `tests/skill-meta.test.mjs`.
- **Bước CI chạy hook không còn phụ thuộc trạng thái máy.** Hook cố ý không nhắc lại khi chữ
  ký không đổi, và nó lưu chữ ký NGOÀI kho mã - nên bước `grep -q systemMessage` ngầm dựa vào
  việc runner luôn sạch. Trên GitHub thì đúng, nhưng chạy tay lần thứ hai ở cùng thư mục là đỏ mà
  không ai hiểu vì sao. Nay bước đó trỏ `CLAUDE_PLUGIN_DATA` vào một thư mục mới mỗi lượt.

### Mã truy vết `@parity`

- `convert` gắn `// @parity: <ID>` vào đoạn logic ứng với từng dòng bảng. Mã chính là cột `#`
  của bảng - `M12`, hoặc mã riêng của dự án như `BEH-12`. **Một** không gian mã, không phải hai:
  hai không gian mã thì phải có bảng ánh xạ, và bảng ánh xạ là chỗ sinh lỗi.
- `check-parity.mjs --trace <thư mục code>` đối chiếu **hai chiều**. Code mang mã mà bảng không
  có dòng đó → **LỖI** (ai đó xoá dòng khỏi bảng, code vẫn trỏ vào). Dòng `DONE` không có mã nào
  trong code → **NHẮC** (chưa gắn, hoặc code đã bị xoá); `--trace-strict` nâng thành lỗi.
- Dòng `TODO` / `BLOCKED` / `MISSING` **không** bị đòi mã - chúng chưa có code hoàn chỉnh để
  trỏ tới, và đòi mã ở đó chỉ sinh tiếng ồn đúng lúc người ta đang làm dở.
- Mã truy vết là **tuỳ chọn**. Không gắn thì mọi thứ khác chạy y như cũ.

### Soát kỹ hơn

- `parity-auditor` thêm hai mục **bắt buộc kiểm**, kể cả khi bảng không nhắc tới:
  **(A)** hành động nhạy cảm (xoá · duyệt · đổi giá · đổi quyền…) phải chặn ở **logic**, không chỉ
  ẩn nút - ẩn nút chỉ giấu lối vào, gọi thẳng hàm hoặc bật lại nút bằng công cụ trình duyệt đều đi
  vòng qua được; **(B)** bốn trạng thái biên: đang tải · rỗng · lỗi · chữ dài. Thiết kế không vẽ
  chúng là chuyện thường, và điều đó **không** có nghĩa code được phép không có.
- `review` xuất thêm **`DIFF.md`** - chỗ code cố ý làm khác thiết kế, kèm lý do và "người dùng
  sẽ thấy gì", để mang **ngược** về cho người thiết kế. Bảng đối chiếu trả lời "code có khớp thiết
  kế không"; nó không trả lời "thiết kế có đúng không".
  Kèm bộ lọc: "khó làm", "chưa kịp" **không phải** `DIFF` mà là `MISSING` - đẩy một `MISSING`
  vào `DIFF.md` là cách êm ái nhất để một chỗ thiếu không bao giờ được sửa.

### Nguồn thiết kế

- `references/source-claude-design.md` - đường file là đường **chính**, không phải dự phòng.
  Đã thử nối máy chủ MCP của công cụ thiết kế bằng `claude mcp add`; kết quả thật: **HTTP 403**,
  tài khoản không có quyền. Vì không gọi được lần nào nên gói **không** khai tính năng MCP nào -
  viết mã theo phỏng đoán về một API chưa từng chạy là thứ sẽ hỏng ở người dùng đầu tiên.
- `templates/parity-gate.yml` - cổng đối chiếu cho **dự án người dùng**, chạy trên cả Linux lẫn
  Windows, và **đỏ khi không tìm thấy bảng nào** thay vì im lặng cho qua.

### Sửa sau vòng duyệt độc lập (cùng ngày)

Một người duyệt chưa từng thấy bộ này đã chạy thật, cố ý phá code **14 lần** để xem bài kiểm có
đỏ không, và tìm ra **sáu đường cho ra kết quả xanh trên thứ đang hỏng**. Sáu đường đó nay đều đỏ,
và mỗi đường có một bài kiểm riêng.

- **Năm file chép tay giữa ba repo, chỉ MỘT được canh.** `sharedSha` nay băm **cả sáu**
  (`skill-suite.mjs`, `feature-usage.mjs`, `trio-hint.test.mjs`, `interop.md`, `roadmap.md`,
  `trio-hint.mjs`). Trước đó: sửa `interop.md`, `roadmap.md`, `trio-hint.mjs` hay
  `feature-usage.mjs` - cả bộ vẫn xanh.
- **`scripts:` là danh sách chép tay, không ai soát nó phủ hết thư mục.** Thêm một script mới mà
  quên khai = không phép kiểm nào chạm tới nó. Nay có bài kiểm so danh sách với `readdirSync`.
- **`AGENTS.md` khai sai hai lần** ở chính mục "nói thẳng chỗ chưa canh được": nó liệt kê hai
  file trong khi có năm, và khai `feature-usage.mjs` được `suiteSha` canh - không hề. Mục đó là
  tài sản lớn nhất của bộ và mất giá ngay khi liệt kê thiếu, nên nay nó ghi cả hai lỗi cũ.
- **`scripts/trio-hint.mjs` không có một bài kiểm nào**, trong khi chú thích đầu file tự khai
  *"cái 'không in gì' kiểm được bằng bài kiểm"*. Nay có `tests/trio-hint.test.mjs` (9 ca).
- **Khoá `statusMessage` trong `hooks.json` không có trong bảng tính năng đã kiểm chứng** - vi
  phạm chính luật số 1 phần plugin của repo. Đã gỡ, và thêm danh sách trắng khoá hook để không tái.
- **Danh sách khoá hợp lệ của mục `plugins[]` đã lỗi thời** so với `marketplace-reference.md`:
  thiếu `tags`, `relevance`, `dependencies`, `engines`, `defaultEnabled`, `displayName`,
  `metadata`, `headers`, `headersHelper`. `tags` đang được dùng thật, nên bài kiểm sẽ ĐỎ OAN -
  đúng lớp lỗi nó được viết ra để chống.
- **Bài kiểm "con số trong tài liệu khớp số thật" không quét `README.vi.md`**, nên sau khi README
  chuyển sang tiếng Anh thì một nửa tài liệu nằm ngoài tầm. Đã thêm vào danh sách quét.
- **Job CI tên "claude plugin validate" không bao giờ đỏ được** - runner mặc định không có lệnh
  `claude` nên nó luôn rơi vào nhánh bỏ qua. Tên bước nay nói đúng điều đó, và câu in ra nói rõ
  **"KHÔNG kiểm gì cả"**. Bỏ luôn mấy dòng `echo "exit=$?"` là code chết dưới `bash -e`.
- **Số phiên bản tối thiểu cho lệnh cài một bước sai ở bản tiếng Anh**: ghi 2.1.292, tài liệu
  chính thức và bảng tự khai của repo đều ghi **2.1.275**.
- `docs/interop.md` khai *"thiếu dấu version thì NHẮC"* trong khi `check-memory-links` im lặng
  (có lý do: một kho ghi nhớ có hàng chục file). Nay có bảng nói rõ bên nào nói, bên nào im, vì sao.
- `docs/roadmap.md` khai "giống hệt ba repo" nhưng trỏ tới hai file chỉ tồn tại ở 1/3 repo.
- Công tắc `PLUGIN_TRIO_HINTS=0` tắt **dòng gợi ý**, không tắt được phần văn trong skill - README
  nay nói rõ, và nói đặt biến ở đâu. Thêm cảnh báo đừng đăng ký hai marketplace cho một plugin.
- `trio-hint.mjs`: `calledDirectly` so **đường dẫn đầy đủ** thay vì đuôi tên file (một file
  khởi chạy tên `hint.mjs` làm module tự chạy khi chỉ được import).

- **`MISSING` KHÔNG làm đỏ** - trong khi `templates/parity-gate.yml` khai với người dùng rằng
  cổng sẽ đỏ, và ba trang tài liệu gọi `MISSING` là "việc phải sửa". Người dùng chép cổng đó về
  CI của họ và nhận một **cổng xanh trên màn đang thiếu hành vi**. Nay `MISSING` chặn, có
  `--allow-missing` cho lúc làm dở, và có bài kiểm CLI đọc mã thoát cho cả hai nhánh.
  Một bài kiểm cũ còn **khoá cứng** đúng hành vi sai này - đã sửa.
- **`--trace` vào thư mục gõ nhầm tên báo "Mã truy vết: khớp hai chiều" rồi thoát 0** - một
  khẳng định dương dựng trên 0 file quét được. Nay phân biệt "thư mục không có" với "thư mục không
  có mã nào": cái đầu là **LỖI**. `--trace` thiếu đối số thoát 2 thay vì đoán.
- **Hợp đồng `parity-table v1` không có bài kiểm nào nối tới chỗ áp dụng.** Người duyệt gỡ hẳn
  dòng áp dụng ở CLI và **69/69 vẫn xanh**, trong khi công cụ in "Bảng dùng được." trên bảng khai
  `parity-table v9`. Nay có 8 bài kiểm chạy CLI thật và đọc mã thoát; đúng đột biến đó làm đỏ 2 bài.
- **`hooks/parity-reminder.mjs` cũng là một bên đọc định dạng này** nhưng không nhìn dòng khai
  hợp đồng. Nay nó bỏ qua bảng khai version lạ và **nói ra là đã bỏ qua** - im ở đây nghĩa là
  người dùng tưởng mọi bảng đều sạch.
- `check-parity` gặp file đầu tiên đọc không được thì dừng cả lượt, bỏ qua mọi bảng còn lại.

### Sửa sau lượt dùng thử độc lập (cùng ngày)

Một agent chưa từng thấy gói cài cả ba bằng `--plugin-dir` rồi đi hết vòng quét -> dựng -> chấm ->
luật mới -> ghi nhớ. Lượt đó chạy trên một bản chép cũ, nên một phần lỗi nó báo đã sửa từ trước;
phần dưới đây là những lỗi kiểm lại trên code hiện tại thì **vẫn còn**.

- **`check-parity` đọc cột theo TÊN ở hàng tiêu đề**, không theo vị trí. Thêm một cột "Ghi chú"
  vào cuối từng làm cả bảng bị bỏ qua, trong khi hook đọc theo tên và vẫn đếm bảng đó - hai bên
  đọc cùng một file mà hiểu khác nhau. Có bài kiểm so số đếm của script và hook trên cùng một bảng.
- Sai hợp đồng thì `check-parity` dừng **trước khi** in bất kỳ con số nào đọc bằng luật cũ.
- `Nguồn thiết kế` ghi đường dẫn tương đối, không chỉ tên file - hai màn trùng tên ở hai thư mục
  từng cho ra hai bảng không phân biệt được.
- Skill `review` và `convert` khai quyền chạy `check-parity.mjs` - bước cuối của Pha 3 trước đó
  bị từ chối trong `claude -p`.
- **Bài kiểm mới cho cả bộ (bộ kiểm dùng chung v9):** mọi lệnh `node "${CLAUDE_PLUGIN_ROOT}/scripts/…"`
  trong THÂN skill phải được `allowed-tools` phủ - không chỉ dòng chèn `!`. Nó tìm ra ba chỗ ngoài
  chỗ người dùng thử gặp. Và: skill có đối số **tuỳ chọn** không được dùng biến đối số trong dòng
  chèn `!` - bỏ trống thì biến còn nguyên và Claude Code từ chối chạy cả dòng.
- Tài liệu khai gợi ý chéo là "một dòng"; thực tế luôn là **một lời, hai dòng** (việc nên làm; lệnh
  cài và cách tắt). Sửa chữ ở `interop.md`, CHANGELOG và README hai thứ tiếng.
- README thêm một đoạn ở mục Giới hạn: chạy `claude -p` thì skill ghi file bị từ chối ghi; dùng
  `--permission-mode acceptEdits`. Gói **cố ý không** khai sẵn `Write`/`Edit` - lý do ghi ở đó.
- **Mã dòng sai khuôn trong bảng dòng (vd `M4b`) nay là LỖI**, kèm gợi ý số tiếp theo. Trước đó dòng
  đó bị bỏ qua im lặng - lượt dùng thử lần hai chèn `M4b` và bảng 34 dòng thành 33 dòng trong mắt
  script, trong khi hook vẫn đếm nó. Skill `scan` dặn đánh số tiếp khi thêm dòng.
- **`scripts/read-doc.mjs` - mở được tài liệu của chính plugin khi chạy `claude -p`.** Thư mục plugin
  nằm ngoài thư mục làm việc, nên lệnh đọc các liên kết `references/` trong skill bị từ chối khi không
  ai duyệt - lượt dùng thử lần hai gặp ở bước `scan`. Script chỉ đọc trong `references/`, `templates/`,
  `docs/` của plugin, không ra ngoài được; mọi skill có liên kết tài liệu đều chỉ cách dùng nó. Không
  khai `Read` trần vì đó là cho đọc mọi file trên máy. Thành file chép tay thứ bảy giữa ba repo.

### Sửa sau lượt dùng thử lần 2 (cùng ngày, chạy mù bằng `claude -p`)

- **`convert` không đánh `DONE` khi chưa chạy kiểm** (luật cứng thứ năm). Lượt thử: 20 bài kiểm tự
  viết, bị từ chối quyền chạy cả 4 lần, vẫn đánh `DONE` 33 dòng, và một bài đỏ lọt qua tới cuối.
  Không chạy được thì `BLOCKED` kèm đúng lệnh cần chạy. `review` cũng dặn chạy lệnh kiểm ở phiên chính.
- **Dòng `| Người duyệt | … |`** trong bảng thông tin; `scan` sinh sẵn `(chưa duyệt)`; `check-parity
  --require-review` ĐỎ khi chưa duyệt; `convert` dùng đúng phép kiểm đó làm điều kiện vào việc.
  Trước đây `convert` đòi "đã duyệt" mà không chỗ nào định nghĩa cách ghi việc duyệt.
- **Mã thoát `check-parity` đúng như tài liệu hứa**: 2 cho lỗi file hay định dạng (không mở được,
  sai hợp đồng, không có bảng nào), 1 cho bảng còn hở. Trước đây mọi thứ là 1. Ba bài kiểm cũ từng
  khoá mã 1 - tức khoá đúng hành vi trái tài liệu - đã sửa kỳ vọng, có ghi lý do tại chỗ.
- **Hook chống nhắc lặp theo phiên** (`session_id` từ stdin): trong `-p` câu nhắc không tới người
  dùng mà vẫn bị ghi là "đã nói". Câu báo bỏ qua bảng nêu tên file và version đọc được.
- `scan` dặn: suy ra không phải đọc được - hàm khai mà không gọi là câu hỏi, không phải hành vi.
  `review`: dòng thêm mới đánh số tiếp và không bao giờ là `DONE`. `convert`: gợi ý `scan` đúng đối số.
- **Skill gọi script bằng Bash, MỘT lệnh đơn.** Quyền miễn hỏi chỉ khai được cho luật `Bash(...)`
  (chỗ duy nhất tài liệu chính thức xác nhận `${CLAUDE_PLUGIN_ROOT}` được thay). Trên Windows model
  từng gọi đúng script đó qua PowerShell và mất trắng bước kiểm ngược. Cả 10 skill dặn rõ; bộ kiểm
  dùng chung v11 canh câu dặn đó.
- **README, đoạn "chạy không tương tác"**: viết lại theo điều đã đo - ghi file bị từ chối, lệnh kiểm
  của dự án bị từ chối (cấp bằng `--allowedTools "Bash(npm test *)"`), script của plugin được khai
  sẵn. Câu cũ "mọi bước chỉ đọc chạy trong `-p` như tương tác" là sai.
- `trio-hint.mjs`: chú thích còn ghi "một dòng" - sửa thành một lời hai dòng.

### Sửa sau lượt dùng thử lần 4 (cùng ngày, chạy mù bằng `claude -p`)

- **`--trace` đọc đủ mọi mã trong `// @parity: M5, M18, M19`.** Bản trước chỉ đọc mã đầu, nên báo
  "M18, M19 không có mã nào trong code" trên chính chú thích `convert` tự viết.
- **Bảng 0 `DONE`**: cổng mặc định vẫn qua (không chặn `BLOCKED` là quyết định có chủ ý) nhưng nay
  in NHẮC, kể cả `--quiet`. Cờ mới `--require-done` cho cổng nghĩa là "màn đã xong";
  `templates/parity-gate.yml` chỉ cách dùng.
- `scan` khai quyền chạy `check-parity` mà nó bảo chạy, và ghi lệnh đó ra thành một dòng thật.
- `convert`: gặp bất kỳ dòng `LỖI` nào ở phần chèn đầu skill thì dừng; số liệu trong báo cáo phải
  đếm; không ghi số hiệu luật của skill vào code dự án.
- `references/limitations.md`: chữ hiển thị nằm trong chuỗi HTML mà hàm vẽ trả về - bộ dò bỏ sót.
- **Gọi agent ở TIỀN CẢNH.** Quyền miễn hỏi của skill chỉ có hiệu lực trong lượt đã gọi skill;
  agent chạy nền trả kết quả ở lượt sau, và script ở bước cuối bị từ chối khi chạy `claude -p` -
  lượt thử gặp ở `check-parity` cuối Pha 3 và `rule-lint` sau `rule-breaker`. Năm skill giao việc
  cho agent đều dặn; bộ kiểm dùng chung v12 canh.
- Gợi ý chéo: "(nếu chưa cài: …)" thay cho "(chưa cài: …)" - lệnh cài chỉ dành cho ai chưa cài.
  Phần chèn "không có lời gợi ý nào" mới là đã tắt (Claude Code có thể nối thêm dòng hệ thống).

### Sửa sau hội đồng soát trước phát hành (cùng ngày)

- **`review` không còn ghi đè trạng thái người dùng đã ghi (lỗi NẶNG).** Lượt dùng thử 5: người dùng
  chạy bộ kiểm 48/48 xanh, đổi 13 dòng sang `DONE`; `review` không chạy lại được nên hạ cả 13 về `TODO`
  và ghi "chưa từng chạy kiểm". Nay `review` chỉ đổi trạng thái khi có bằng chứng (cặp dòng thiết kế ↔
  code, hoặc bài kiểm đỏ chạy trong phiên), không bao giờ đổi thành `TODO`, không chạy được thì giữ
  nguyên và báo; mọi lần đổi ghi `trước → sau, bằng chứng`.
- **Dòng `| Chạy kiểm | <lệnh> · <kết quả> · <tên> - <ngày> |`** trong bảng thông tin (tuỳ chọn, không
  đổi version hợp đồng; `scan` sinh sẵn `(chưa chạy)`). `check-parity`: có `DONE` mà dòng này trống thì
  NHẮC, với `--require-done` thì LỖI - cổng "màn xong" không còn tin chữ `DONE` trần. `DONE` còn nằm ở
  Danh sách lệch thì NHẮC. `convert` dặn ghi dòng này và xoá mục "chờ chạy kiểm".
  Xem `docs/decisions/0002-done-can-dau-chay-kiem.md`.
- **`--require-done` không tính `DIFF` là xong**, trừ khi có cờ mới `--allow-diff` (dự án nói rõ mọi
  `DIFF` đã có người quyết). Người dựng tự đánh `DIFF` được, nên trước đó cổng mạnh nhất tin chính lời
  khai của người cần qua cổng. `--allow-diff` đứng một mình là lỗi đối số.
  Xem `docs/decisions/0003-diff-khong-tu-dong-la-xong.md`.
- **`docs/interop.md` được khôi phục (file dùng chung).** Một lần đồng bộ bằng `String.replace` đã chèn
  7909 ký tự đầu file vào giữa bảng khoá `rules.json v1`: 180 dòng lặp, một dòng bảng gãy, mất luật
  "khoá `$` là ghi chú" - trong khi cả ba bộ kiểm vẫn xanh vì mã băm được khai lại theo bản hỏng.
  Khôi phục bằng máy (bốn lần độc lập ra cùng một mã băm). Hai phép canh mới: `markdownIntegrity`
  trong bộ kiểm dùng chung (đầu / đuôi file không lặp, bảng đủ ô - trên mọi `.md`), và luật đồng bộ
  bằng chép nguyên file trong `AGENTS.md`. Xem `docs/decisions/0001-dong-bo-file-dung-chung.md`.
- **Phép canh hook của bộ kiểm dùng chung dò toàn văn**, không gỡ chú thích trước - cùng lý do với
  `rules-to-tests` (gỡ chú thích bằng regex có lúc nuốt nhầm code).
- **`docs/known-issues.md`** (lỗi vừa / nhẹ còn mở, kèm cách tránh) và **`docs/decisions/`** (ADR:
  bối cảnh, phương án, số đo, ý kiến bất đồng). README có mục trỏ tới cả hai.

### Sửa sau lượt kiểm độc lập (cùng ngày)

Một agent mới, không biết quá trình trước, thử phá phần vừa sửa. Xem
`docs/decisions/0004-cong-require-done-sau-kiem-doc-lap.md`.

- **Dòng `Chạy kiểm` phải đúng khuôn** - đủ `<lệnh> · <kết quả> · <tên> - <ngày>`, không còn `<…>`, kết
  quả là chạy xanh. Trước đó `--require-done` thoát 0 với chính chuỗi mẫu, với `N/A`, và với
  `npm test · 3/48 ĐỎ` (lỗi NẶNG). Câu báo nói rõ vì sao dòng chưa được tính.
- Dòng thông tin chỉ đọc ở phần đầu file, không trong khối code hay `<!-- -->`.
- **Dòng có mã + trạng thái mà không thuộc bảng nào có cột `Trạng thái` là LỖI** - trước đó một dòng
  trống giữa bảng, hay một bảng đặt cột `Status`, làm một dòng `TODO` không được đếm và cổng xanh.
  Nội dung khối code không còn đổi mục của bộ đọc.
- `review` không tự đổi sang `DIFF`, và không đổi trạng thái dòng `DIFF` / `BLOCKED` đã có. Đo bằng hai
  lượt `claude -p` trên trạng thái lượt dùng thử 5 (13 dòng `DONE`, không cấp quyền chạy bài kiểm):
  không dòng có sẵn nào bị đổi, có hay không có dòng `Chạy kiểm`.
- `convert`: danh sách "script đỏ khi" có thêm `MISSING`. Trợ giúp `--require-done` nói rõ cờ này
  không kiểm state đã xem hay người duyệt.
- Bảng ở `AGENTS.md` nói đúng phép canh `.md` bắt được gì: chèn nhầm ≥ 120 ký tự đầu / cuối file hoặc
  làm gãy dòng bảng - **có**; `$&`, `$$`, đoạn ngắn giữa đoạn văn - **không**.

### Sửa sau lượt kiểm độc lập lần 2 (cùng ngày)

Một agent kiểm mới khác phá được phần vừa sửa; hai lỗ do chính lần sửa trước sinh ra. Xem phần bổ sung
của `docs/decisions/0004-cong-require-done-sau-kiem-doc-lap.md`.

- **Khối code nhận theo luật CommonMark** (lỗi NẶNG, mới ở lần sửa trước): một `~~~` trong khối ```,
  khối 4 backtick, hay ```` ```npm test``` ```` đầu dòng từng làm lệch nhịp và giấu dòng `TODO` phía
  sau. Hook `parity-reminder` dùng bản chép y hệt, nên hook và script đếm như nhau.
- **Lời ghi `Chạy kiểm` theo khuôn xác định** thay cho đoán chữ: soát mọi phần giữa; phải có dấu xanh
  (chữ xanh / đạt / pass / ok / success, hoặc số lỗi bằng 0); không có số đếm lỗi nào > 0. Trước đó nhận
  `45 qua, 3 hỏng` và `exit 1`, lại từ chối `pass 48, fail 0` của chính `node --test`. Đo lại: 0/29 lời
  ghi xanh thật bị từ chối.
- Dòng không còn bị bỏ qua không đếm: dòng bảng thiếu `|` ở đầu, tiêu đề chỉ nhắc tới "Danh sách lệch",
  tiêu đề trong `<!-- -->`; bảng có hai cột "Trạng thái…" là LỖI; `\|` trong ô không làm lệch cột.
- `review` không nâng dòng nào lên `DONE` - chỉ đề xuất ba việc cho người dùng, như `convert`.

### Sửa sau lượt so sánh với bản cũ (cùng ngày)

Một agent kiểm mới so bản mới với bản trước loạt sửa trên 88 ca × 7 bộ cờ. Xem bổ sung 2 của
`docs/decisions/0004-cong-require-done-sau-kiem-doc-lap.md`.

- **Chú thích HTML nội dòng không còn làm mất dòng** (lỗi NẶNG, do lần sửa trước): chỉ `<!--` đứng đầu
  dòng mới mở khối chú thích (`commentStep`, theo CommonMark); hook dùng bản chép y hệt.
- **Khối code hoặc khối `<!--` mở mà không đóng tới hết file là LỖI**; dòng giống dòng bảng nằm trong
  khối thì NHẮC.
- Tiêu đề `## **Danh sách lệch**`, `## Phụ lục: Danh sách lệch` được nhận lại.

### Sửa sau lượt kiểm cuối trước phát hành (2026-12-04)

Một agent kiểm mới so cả khoảng sửa với bản đầu khoảng (190 ca × 7 bộ cờ). Xem bổ sung 3 của
`docs/decisions/0004-cong-require-done-sau-kiem-doc-lap.md`.

- **Bảng có cột "Trạng thái" dưới mục Danh sách lệch được đếm** (lỗi NẶNG, có từ trước): dòng TODO /
  MISSING ở đó từng bị coi là "mục lệch" và cổng thoát 0.
- **Lời ghi `Chạy kiểm`** (lỗi NẶNG): bỏ "qua" khỏi dấu xanh (`bỏ qua` từng được nhận); "0 bài chạy" là
  hỏng; thêm phủ định tiếng Việt / Anh, `a of b`, "trượt", "crash"; `pass` / `ok` phải đứng thành từ.

### Đã biết, dự kiến sửa ở 0.3.1

Không lỗi nặng nào còn mở. Lỗi vừa / nhẹ còn mở (vai soát đọc được Danh sách lệch nhưng không vì thế
mà cho qua dòng thiếu - đã đo 14 lượt; "khớp hai chiều" trên bảng 0 `DONE`; mã `@parity` dưới `-p`;
năm chỗ nhẹ): `docs/known-issues.md`.

## [0.2.0] - 2026-12-02

Đóng gói lại thành **plugin Claude Code**. Mỗi chức năng thành một lệnh riêng, thay cho một file
SKILL.md ở gốc.

### Thêm

- `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` - cài được bằng
  `/plugin install html-to-code-handoff --marketplace datonefeed/html-to-code-handoff`, hoặc hai bước qua
  `html-to-code-handoff@handoff-marketplace`.
- `skills/` - `method` · `scan` · `convert` · `review`, mỗi thư mục một lệnh `/html-to-code-handoff:<tên>`.
- `agents/` - `parity-auditor`, khai `tools: Read, Grep, Glob`. Không `Bash`, nên không có đường
  nào ghi file, kể cả đường vòng qua shell.
- `hooks/` - một hook trên sự kiện `Stop`, nhắc khi bảng đối chiếu còn dòng chưa xong. Chỉ cảnh
  báo, không bao giờ chặn, không ghi gì vào dự án, không gọi mạng. Tự im khi chưa được mời.
- `portable/html-to-code-handoff/SKILL.md` - bản một file cho claude.ai, Skills API và các công cụ agent khác.
  Chỉ dùng sáu khoá frontmatter mà bản đặc tả chung cho phép; một bài kiểm canh điều đó, vì khoá
  thừa làm **hỏng hẳn** lượt tải lên chứ không bị bỏ qua.
- `evals/` - 5 ca chấm plugin theo khuôn `claude plugin eval`: 4 ca **nên** kích hoạt, 1 ca
  **không nên**.
- `docs/claude-code-features.md` - bảng tính năng Claude Code, mỗi dòng ghi có trong tài liệu chính
  thức hay **chưa xác nhận**, phiên bản tối thiểu, và dùng ở đâu trong repo. Tính năng chưa xác
  nhận thì **không dùng** - có một bài kiểm canh đúng điều đó.
- `.claude-plugin/icon.png` - sinh bằng `zlib` có sẵn của Node, không kéo thư viện ảnh.
- `tests/lib/skill-suite.mjs` - bộ kiểm đóng gói dùng chung, thay ba bản chép tay khác nhau đúng
  hai dòng (chính là lỗi mà `ai-rules-setup` tồn tại để cấm).
- **Bẫy thứ tư trong bài tập, loại CHỈ lộ ra khi chạy**: `onRemoveRow()` không dọn trạng thái
  gắn theo id dòng, nên lỗi của một dòng đã bị xoá vẫn chặn nút Lưu mà trên màn không còn ô nào
  để sửa. Ba bẫy cũ đọc kỹ là thấy; bẫy này thì không - nó cần ba thao tác đúng thứ tự.
- `examples/expense-claim/run/walkthrough.mjs` - mở chín trạng thái bằng Node và in ra thứ
  quan sát được. Chạy được trên cả bản code lẫn bản thiết kế, nên hai bản ghi đặt cạnh nhau là
  một phép đối chiếu khi CHẠY.
- `examples/expense-claim/run/index.html` - bấm thật trong trình duyệt (cần máy chủ tĩnh).
- `--out-auto` cho `scan-design.mjs`: tên bảng suy từ tên file thiết kế.

### Sửa

- Cờ `--exit-zero` cho mọi script: luôn thoát 0 và đưa thông báo ra stdout. Dùng khi kết quả được
  chèn vào một skill. Lý do không dùng `|| true`: tài liệu quyền nói rõ lệnh ghép **không** được
  quy tắc `Bash(… *)` phủ, nên `node x.mjs || true` có thể bị chặn và làm hỏng lượt gọi.
- Mọi lệnh chèn dùng `${CLAUDE_PLUGIN_ROOT}`, **không** dùng `${CLAUDE_SKILL_DIR}` - biến thứ
  hai trỏ vào `skills/<tên>/`, không phải gốc plugin. Dùng nhầm thì lệnh sai đường dẫn mà không
  có gì đỏ. Một bài kiểm canh điều này.
- Bỏ `SKILL.md` ở gốc repo: khi có `skills/`, file đó nạp thành một lệnh thừa tên
  `html-to-code-handoff:html-to-code-handoff`.
- `walkthrough.mjs --only N` so theo **mã kịch bản**, không so theo vị trí trong mảng. Danh sách
  có một kịch bản mang nhãn `6b`, nên từ đó trở đi vị trí lệch số in ra một bậc: `--only 8` chạy
  kịch bản `7.` và in ra bình thường, trong khi HINTS và SOLUTION đều chỉ người học tới kịch bản
  `8` - đúng kịch bản duy nhất làm lộ ra chỗ thiếu thứ tư. Mã không khớp nay báo lỗi và thoát 2
  thay vì in một bản ghi rỗng.

- **`.gitattributes` neo lại mẫu bỏ qua bảng đối chiếu - và tag `v0.2.0` đã được dời.** Mẫu cũ
  `parity-*.md` không có dấu `/` nên khớp ở **mọi độ sâu** và nuốt luôn `agents/parity-auditor.md`.
  Commit đầu đẩy lên GitHub vì thế **thiếu hẳn agent của gói**, và tag `v0.2.0` từng trỏ vào đúng
  commit đó; nay tag đã dời sang commit có đủ file. Nguy hiểm ở chỗ **không có gì đỏ**:
  `claude plugin validate` đọc đĩa chứ không đọc git nên vẫn liệt kê đủ agent, CI vẫn xanh. Chỉ lộ
  ra khi cài thật từ GitHub rồi thấy `Agents (0)`. Mẫu nay neo rõ: `/parity-*.md` và
  `examples/*/parity-*.md`.
- **`.gitattributes` khoá LF (`* text=auto eol=lf`), và CI chạy thêm trên `windows-latest`.**
  Bài kiểm `suiteSha` băm BYTE THÔ của `tests/lib/skill-suite.mjs`. Không có `.gitattributes`,
  Git for Windows (mặc định `core.autocrlf=true`) trả về file CRLF, sha lệch, và bài kiểm đỏ ngay
  lần chạy đầu sau khi clone - vì một lý do không liên quan gì tới code. Đo được: sha bản LF
  `c9c8513a0635259a`, bản CRLF `f591e63b22e9e44d`. CI cũ chỉ chạy `ubuntu-latest` nên sẽ mãi
  xanh trong khi người dùng Windows thấy đỏ - đúng kiểu "xanh giả" mà gói này viết ra để chống.
- **Bước CI không còn ghi vào `/tmp`** mà ghi vào `tmp-ci/` trong chính kho. Trên Windows, Node
  hiểu `/tmp/x` là `C:\tmp\x`, thư mục không tồn tại.
- **Glob trong CI bỏ ngoặc kép** (`node --test tests/*.test.mjs`) để shell bung thành danh sách
  file trước khi gọi Node - đúng ở mọi bản Node trong ma trận. Dạng thư mục `node --test tests/`
  không dùng được: nó nhận cả `tests/lib/*.mjs`, vốn là thư viện dùng chung chứ không phải bài kiểm.

### Sửa sau vòng thử độc lập (cùng ngày)

Ba agent làm bài tập của gói và một agent đóng vai người duyệt, mỗi agent chỉ được đọc đúng thư mục
gói. Chi tiết từng lỗi, kèm cách tái hiện, ở [tests/EVAL.md](tests/EVAL.md). Nặng nhất:

- **Lệnh trong `skills/` và `hooks/` gọi script bằng đường dẫn TƯƠNG ĐỐI.** Cài plugin rồi thì
  thư mục làm việc là dự án của người dùng - ở đó không có `scripts/`. Lệnh in ra rất tự tin mà
  chạy là `Cannot find module`. Nay mọi lệnh đi qua `${CLAUDE_PLUGIN_ROOT}`, và có một bài kiểm
  quét cả `skills/` lẫn `hooks/` để chặn tái phạm. Khối CI mẫu thì ngược lại - CI không có
  plugin - nên nó giữ đường dẫn tương đối VÀ nói thẳng là script phải được chép vào kho mã của bạn.
- **Cột "Dùng ở đâu" của `docs/claude-code-features.md` mô tả một gói KHÁC với gói đang ship.**
  Nó khai `context: fork` ở một skill không có khoá đó, khai lệnh chèn ở một skill không có lệnh
  chèn nào. Mà đó đúng là trang tự quảng cáo "mọi dòng đều đã đối chiếu". Nay cột đó **đọc ra từ
  repo** (`tests/lib/feature-usage.mjs`), và một bài kiểm sinh lại trong bộ nhớ rồi so với file
  trên đĩa - lệch là đỏ.
- **Bộ kiểm cũ không bắt được đúng thứ nó tuyên bố canh.** Người duyệt chứng minh được bốn đường
  lách, cả bốn đều giữ bài kiểm xanh: thêm `Task`/`WebFetch` cho vai soát (danh sách ĐEN bốn
  tên), hook viết `process.exit(1 + 1)`, hook thêm `fetch(...)`, hook `writeFileSync` vào thư
  mục dự án. Nay: danh sách **TRẮNG** `Read, Grep, Glob` cho vai soát; mọi `process.exit` trong
  hook phải là hằng `0`; cấm `fetch` và các mô-đun mạng; cấm lệnh ghi trên dòng có nhắc `cwd`.
  Cả bốn đường lách nay đều đỏ.
- **Gói tự áp luật một-nguồn-luật cho chính mình**: repo có `AGENTS.md` thật và một `CLAUDE.md`
  8 dòng trỏ về nó. Trước đây không repo nào có file luật, nên bước CI "gói tự soi chính nó" đi qua
  gần như rỗng.

- **`scan-design.mjs` ghi đè IM LẶNG một bảng đã điền tay.** Chạy lại Pha 1 sau khi thiết kế đổi
  là việc hoàn toàn tự nhiên, và nó xoá trắng cột "Hành vi đúng phải là gì" - thứ đắt nhất trong cả
  quy trình. Nay từ chối, trừ khi có `--force`.
- **Kịch bản Pha 4 không phủ hậu quả nặng nhất của bẫy số 1.** Kịch bản "gửi duyệt khi còn dòng
  thiếu lý do" dựng bằng dòng Thiếu/Thừa, nên cả hai bản đều chặn và không phân biệt được. Thêm
  kịch bản **6b**: dòng duy nhất là dòng HỎNG - bản thiếu khoá cho phiếu đi thẳng, bản đúng chặn.
- **Hạ giọng một câu nói quá.** "Chỗ thứ tư không đọc ra được" là sai: agent thử nghiệm tìm ra cả
  bốn chỗ bằng cách đọc. Nay nói đúng: nó *đọc ra được nhưng dễ trượt nhất khi đọc*.
- **Gợi ý tách sang `HINTS.md`.** Để trong README thì mắt đọc trúng trước khi kịp tự tìm.
- README: thay số liệu mẫu bịa bằng **kết quả chạy thật**, và nói rõ script **chỉ đọc file thiết
  kế, không bao giờ đọc file code** - việc đặt hai con số cạnh nhau là của người.
- README: nói đúng phạm vi của lời hứa least-privilege - agent soát không ghi được file, nhưng
  **không khoá nào ép Pha 3 phải đi qua nó**. Skill `review` nay mở đầu bằng lệnh "không mở được
  vai soát thì DỪNG và báo, đừng tự chấm".
- `portable` mô tả bảng 6 cột với "ghi chú" ở cuối, trong khi công cụ đọc ô CUỐI làm trạng thái.
- Chuỗi hook lưu một chữ ký chung cho cả máy → làm xen kẽ hai dự án là bị nhắc lại. Nay theo từng
  thư mục làm việc.

### Sửa sau vòng duyệt thứ hai (cùng ngày)

Người duyệt chấm lại bản đã sửa và **tự tay đột biến từng hàng rào** để kiểm chứng. Nó tìm ra 12
chỗ nữa, trong đó **hai lỗi do chính đợt sửa trước đẻ ra**. Chi tiết ở [tests/EVAL.md](tests/EVAL.md).

- **Phép kiểm hook đổi từ dò mã nguồn sang CHẠY THẬT.** Mỗi repo khai 5 tình huống, ba trong đó là
  đầu vào hỏng; bài kiểm chạy hook trong thư mục tạm và đòi thoát 0 **và** đòi thư mục không đổi.
  Dò chữ không phân biệt được một mô-đun vừa-là-thư-viện-vừa-là-CLI, nên nó hoặc bỏ lọt hoặc đỏ oan.
- **Hook không còn thoát 2** khi file ngoại lệ của người dùng hỏng cú pháp (`loadAllowList` có
  chế độ không-thoát dành riêng cho hook).
- **`--exit-zero` nay được tôn trọng ở MỌI nhánh**, kể cả lỗi đối số - trước đó lời khai "luôn
  thoát 0" sai ở 5 chỗ.
- **Phép kiểm đường dẫn mở rộng** sang `agents/`, `references/`, `templates/`; `examples/`
  cố ý nằm ngoài (ví dụ chạy từ trong repo).
- **Phép kiểm "không ghi vào dự án" siết lại**: đối số thứ nhất của mọi lệnh ghi phải là `store`,
  và `store` phải tính từ thư mục dữ liệu của plugin.
- **Ô F56 của bảng tính năng đọc ra từ mã nguồn hook**, không suy từ "có hooks.json" - nó từng nói
  dối ở một repo.
- **Ba `AGENTS.md` bỏ một câu khẳng định sai** về phạm vi của `suiteSha`, thay bằng bảng nói
  đúng nó bắt được gì và không bắt được gì.
- Hai script của `html-to-code-handoff` nay từ chối cờ gõ sai; `tools:` dạng danh sách YAML
  không còn đỏ oan; `--only --json` không còn nuốt cờ trong im lặng.
- **Gói tự chạy công cụ của chính nó**: `rules-to-tests` có `rules.json` khai bốn luật về chính
  nó và CI chạy chúng; CI cả ba repo chạy hook thật; CI của `rules-to-tests` **chạy** bài kiểm nó
  vừa sinh ra và đòi nó đỏ.

### Biết nhưng chưa làm

- **`claude plugin eval` chưa chạy lần nào.** Bộ 5 ca kiểm đã viết đúng khuôn và
  `claude plugin validate` nhận, nhưng chạy nó sẽ nạp plugin và chạy hook **trên máy bạn, với
  quyền của bạn** - CLI đòi xác nhận `--trust-plugin` trước lần đầu. Hãy đọc `hooks/` rồi tự
  quyết.
- **Hai file trong `tests/lib/` giống hệt nhau ở cả ba repo của bộ** và chép tay. `suiteSha`
  bắt được chuyện sửa mà quên khai lại; nó **không** bắt được chuyện quên chép sang repo khác.
  Xem mục cuối `AGENTS.md`.
- **Bộ dò là mẫu chuỗi, không phân tích cú pháp.** Giới hạn đã ghi rõ ở `references/`, nhưng nó
  là giới hạn thật - đừng tin màu xanh hơn mức nó đáng.

## [0.1.0] - bản đầu, không phát hành công khai

Bản đầu tiên, một file `SKILL.md` ở gốc kèm `scripts/`, `references/`, `templates/`,
`examples/` và 34 bài kiểm. Xem
`tests/EVAL.md` để biết vòng thử độc lập đầu tiên đã tìm ra những gì.
