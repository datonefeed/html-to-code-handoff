# Nhật ký thay đổi

Theo [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/), đánh số theo [SemVer](https://semver.org/lang/vi/).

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
- `docs/claude-code-features.md` - 56 tính năng Claude Code, mỗi dòng ghi có trong tài liệu chính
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
