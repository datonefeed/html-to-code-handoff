<p align="center">
  <img src="assets/banner.svg" alt="html-to-code-handoff" width="880">
</p>

<p align="center">
  <img alt="version" src="https://img.shields.io/badge/version-0.2.0-4f8ef7">
  <img alt="license: MIT" src="https://img.shields.io/badge/license-MIT-3b82f6">
  <img alt="claude code" src="https://img.shields.io/badge/Claude%20Code-plugin-8b5cf6">
  <img alt="node" src="https://img.shields.io/badge/node-%E2%89%A5%2018-5fd39b">
  <img alt="deps" src="https://img.shields.io/badge/dependencies-0-5fd39b">
</p>

<p align="center"><a href="README.md">English</a> · <b>Tiếng Việt</b></p>

# html-to-code-handoff

**Biến một bàn giao thiết kế thành một bảng đối chiếu có người duyệt, cộng một danh sách chỗ ghi chú và mã của bản
thiết kế nói khác nhau - để người thiết kế quyết.** Một plugin Claude Code.

> **GIF demo - chưa quay.** Quay một đoạn 15-20 giây theo [docs/demo-script.md](docs/demo-script.md), lưu thành
> `assets/demo.gif`, rồi thay khối này bằng dòng ảnh mà file đó chỉ.

---

## Vì sao - ba dòng, có số đo

- **Để lại bản ghi thay cho câu "xong".** Mỗi hành vi trong bản thiết kế thành một dòng có trạng thái, có người ký
  duyệt. Trong benchmark, plugin kết thúc cả 4 lượt bằng "chưa xong" kèm danh sách việc chưa kiểm; agent không plugin mở
  đầu 3 / 6 lượt bằng "đã xong" (không lượt nào chạy được bài kiểm - một phần lý do).
- **Chỗ thiết kế tự mâu thuẫn được đưa cho người quyết.** Trong benchmark, ở những chỗ ghi chú và mã của chính bản thiết
  kế nói khác nhau, plugin đưa cả 4 chỗ cho người; agent không có plugin tự chọn ở cả 6 trường hợp, và ở màn nhỏ (3
  lượt) không nhắc gì tới chuyện đó. Chấm không mù hoàn toàn; 4 chỗ được khai sau khi đã xem các lượt chạy.
- **Tốn hơn, và không bắt được nhiều hơn.** Trên bộ bẫy cài sẵn, plugin không tìm ra chỗ nào mà agent không plugin bỏ sót, với
  giá ~7-8 lần token cho quy trình đủ, ~3,8 lần ở chế độ nhẹ. Benchmark nhỏ, n = 1-2 mỗi màn - xem [Benchmark](#benchmark).

## Vấn đề

Bạn nhận một bản thiết kế, giao cho agent, nó trả về code. Bản dựng sạch, bộ kiểm kiểu sạch, màn
trông đúng như ảnh. Hai tuần sau người dùng báo: dòng ở trạng thái "bị loại" không đòi lý do, người
không có quyền vẫn sửa được, bấm nhầm "Bỏ thay đổi" là mất sạch.

Không chỗ nào trong đó là lỗi code. Chúng là **hành vi bị bỏ quên** - và **bản dựng sạch không
chứng minh bản dựng đủ**, vì gần như mọi chỗ thiếu đều biên dịch sạch. Thêm một điều nữa: **agent
tự chấm bài mình đọc lại ý định của chính nó**, không đọc code - nên "để nó tự rà lại" không thay được một vai thứ hai.

Gói này không hứa làm hộ 100%, và không hứa tìm ra mọi chỗ thiếu. Thứ nó làm: mọi chỗ thiếu, chỗ mơ hồ, chỗ
thiết kế tự mâu thuẫn mà quy trình nhìn thấy đều thành một dòng có mã, cho người quyết.

Phương pháp đầy đủ nằm trong chính skill - gõ `/html-to-code-handoff:method`, hoặc đọc
[skills/method/SKILL.md](skills/method/SKILL.md). README này nói về **gói**: lệnh, cách cài, hook,
giới hạn.

---

## Bốn lệnh

| Lệnh | Pha | Làm gì | Tự kích hoạt? |
|---|---|---|---|
| `/html-to-code-handoff:method` | - | phương pháp, năm trạng thái, nguồn hành vi theo từng loại thiết kế | có |
| `/html-to-code-handoff:scan <file.html>` | 1 | chạy bộ dò, sinh khung bảng đối chiếu | **không** - ghi file |
| `/html-to-code-handoff:convert <màn>` | 2 | dựng code bám bảng, ghi Danh sách lệch | **không** - ghi code |
| `/html-to-code-handoff:review <màn…>` | 3 | mỗi màn một agent soát riêng, chạy song song | có |

Pha 4 không có lệnh: nó là người mở màn ra bấm. Đó là chủ ý - xem [FAQ](#faq).

**Vai soát không sửa được gì - nói cho chính xác thì nó không sửa được, chứ quy trình thì vẫn
sửa.** Agent `parity-auditor` khai `tools: Read, Grep, Glob`: không `Write`, không `Edit`, không
`Bash` (shell ghi được file), không `Task` (uỷ quyền cũng ghi được file). Đó là bảo đảm ở mức
**công cụ của con agent đó**, và nó thật.

Hai chỗ bảo đảm đó KHÔNG với tới, và gói nói ra thay vì để người đọc tự suy:

- **Không khoá nào ép Pha 3 phải đi qua agent đó.** Phiên chính có đủ `Write`/`Edit`/`Bash` và hoàn
  toàn có thể tự chấm rồi gọi đó là Pha 3. Skill `review` vì vậy bắt đầu bằng một lệnh: không mở
  được `parity-auditor` thì **dừng và báo**, không tự chấm. Đó là luật của **quy trình**, không
  phải của phần mềm.
- **Kết quả soát quay lại kênh ghi ngay bước sau** - phiên chính là người sửa bảng theo phát hiện
  của auditor. Khoảng cách vai tồn tại đúng ở bước đọc, và chỉ cần đúng ở bước đó.

(`allowed-tools` ở skill **không** hạn chế công cụ, nó chỉ miễn hỏi phép - chi tiết ở
[docs/claude-code-features.md](docs/claude-code-features.md).)

---

## Cài

**1. Qua marketplace (khuyên dùng)**

```
/plugin install html-to-code-handoff --marketplace datonefeed/html-to-code-handoff
```

Hoặc hai bước, nếu Claude Code của bạn cũ hơn 2.1.275:

```
/plugin marketplace add datonefeed/html-to-code-handoff
/plugin install html-to-code-handoff@handoff-marketplace
```

**2. Thử một phiên, không cài**

```bash
git clone https://github.com/datonefeed/html-to-code-handoff.git && claude --plugin-dir ./html-to-code-handoff
```

Sửa file trong lúc đang chạy thì gõ `/reload-plugins`.

**3. Không dùng plugin**

Chép cả thư mục repo vào `~/.claude/skills/html-to-code-handoff/` - nó tự nạp ở phiên sau dưới tên
`html-to-code-handoff@skills-dir`, kèm đủ cả bốn lệnh.

**Công cụ agent khác** (claude.ai, Skills API, Codex, Cursor): dùng
[portable/html-to-code-handoff/SKILL.md](portable/html-to-code-handoff/SKILL.md) - một file, tự
đứng được, chỉ dùng những khoá frontmatter mà bản đặc tả chung cho phép. Hai script Node chạy độc
lập với mọi công cụ:

```bash
node scripts/scan-design.mjs <thiết-kế.html> --out-auto
node scripts/check-parity.mjs parity-<màn>.md
```


### Lỗi "Host key verification failed" khi cài hoặc cập nhật

Claude Code tải plugin bằng git: thử SSH trước, SSH hỏng thì tự lùi sang HTTPS - **trừ khi** máy chưa
từng biết khoá host SSH của GitHub: khi đó nó dừng hẳn ở
`No ED25519 host key is known for github.com … Host key verification failed`. Thêm khoá một lần, sau
khi so dấu vân tay với trang chính thức của GitHub ("GitHub's SSH key fingerprints"):

```bash
ssh-keyscan -t ed25519 github.com > github.key
ssh-keygen -lf github.key        # phải in đúng dấu vân tay ED25519 GitHub công bố
cat github.key >> ~/.ssh/known_hosts
```

Dấu vân tay khác thì KHÔNG thêm. Rồi chạy lại lệnh cài hoặc `claude plugin update`.

---

## Bắt đầu nhanh

```
/html-to-code-handoff:scan design/don-hang.html
```

```
Tôi vừa nhận thiết kế màn danh sách đơn hàng, dựng sang React sao cho không sót?
```

```
/html-to-code-handoff:review danh-sach chi-tiet bao-cao
```

Câu cuối mở **ba** agent soát chạy song song, mỗi màn một agent, rồi gom về một bảng.

**Màn nhỏ** (khoảng 20 dòng trở xuống)? Người ký bảng có thể đổi `| Quy trình | đủ |` thành
`| Quy trình | nhẹ - <lý do> |`: bỏ Pha 3, tốn ~43% quy trình đủ ở một lượt đo (dựng thẳng còn rẻ hơn), và bước tự đối
chiếu thay cho Pha 3 chưa được thử ở lượt đó. Skill dặn agent không bao giờ tự đổi dòng đó, và `check-parity` nhắc
mỗi lần chạy rằng chưa có vai thứ hai đọc code ([quyết định 0006](docs/decisions/0006-che-do-nhe.md)).

**Hai đường đưa thiết kế vào - một đường bảo đảm, một đường thử nghiệm.**

- **Bảo đảm: file gốc.** Tải file gốc của thiết kế (hoặc bản xuất cả dự án) vào repo, rồi chạy
  `/html-to-code-handoff:scan <file.html>` cho từng màn.
- **Thử nghiệm: link thiết kế.** Chỉ cần dán link thiết kế vào Claude Code - đi một mình, nằm trong câu
  "Implement this design in this codebase: …" của nút bàn giao, hay kèm câu tự viết. Nút bàn giao không
  phải lúc nào cũng hiện; **Copy link** là đủ. Plugin nhận ra link, kiểm đó có phải thiết kế không (tài
  liệu, slide thì để yên, không nhắc gì), rồi đề nghị chạy `/html-to-code-handoff:scan <link>` trước khi
  viết dòng code nào. Lệnh đó để Claude Code đọc thiết kế từ link,
  lưu nguyên file, rồi `scripts/design-source.mjs` đưa vào `design/` - đối chiếu mã băm từng file và ghi
  `design/sources.json`. Tài liệu chính thức nói Claude đọc được artifact được chia sẻ qua URL; còn việc
  công cụ đọc **lưu file ra đĩa và báo mã băm** là hành vi quan sát được, chưa có trong tài liệu - xem
  [quyết định 0005](docs/decisions/0005-ngoai-le-duong-link-thiet-ke.md). Không lưu được file thì skill
  dừng và chỉ sang đường file gốc. Không có mã băm thì lệnh nhập ghi "chưa đối chiếu", và mọi bảng đối
  chiếu dựng từ file đó mang câu NHẮC ngay ở đầu bảng.

---

## Luồng

<p align="center">
  <img src="assets/flow.svg" alt="bốn pha và hai vai" width="880">
</p>

---

## Trước / sau

Một chỗ thiếu thật, lấy từ bài tập trong `examples/`. Cả hai bản đều `node --check` xanh.

```js
// THIẾT KẾ - bảng nhánh có 4 khoá
const rowKindConfig = {
  FULL:   { label: 'Duyệt đủ',    needsReason: false, editableAmount: true  },
  CUT:   { label: 'Cắt bớt', needsReason: true,  editableAmount: true  },
  OVER:    { label: 'Duyệt vượt',  needsReason: true,  editableAmount: true  },
  REJECTED: { label: 'Bị loại',  needsReason: true,  editableAmount: false },   // <-- biến mất
}

// CODE ĐÃ CHUYỂN - 3 khoá, cộng một "mặc định" trông rất phòng thủ
const DEFAULT_KIND = { label: '-', needsReason: false, editableAmount: true }
//                                 ^^^^^^^^^^^^^^^^^^ khoản bị loại không còn bị đòi lý do
```

Không lệnh nào đỏ. Bộ dò thì **đếm được** - đây là kết quả thật, chạy trên đúng file đó:

```
$ node scripts/scan-design.mjs examples/expense-claim/design/expense-claim.html --out-auto
Đã dò 57 dòng từ expense-claim.html:
  trường nhập 6 · bấm được 5 · bảng nhánh 2 (7 khoá)
  hàm xử lý 17 · điều kiện 14 · dữ liệu màn 5 · state demo 4 · thông báo 4
  Có mã hành vi nhúng - nghiệp vụ lấy từ đó, không lấy từ markup.
```

**Bảy khoá trong thiết kế.** Con số đó là thứ máy đếm đúng mà người dễ đếm sót. (Benchmark cố ý không
đặt bẫy bảng nhánh, nên điều này chưa được đo.)

Nói cho đúng: script **chỉ đọc file thiết kế, không bao giờ đọc file code**. Nó không biết trong
code có mấy nhánh - việc đặt hai con số cạnh nhau là của người, ở bước điền bảng. Script làm cho
chỗ hở đã ghi vào bảng **khó trốn**; nó không tự tìm ra chỗ hở.

---

## Mã truy vết `@parity`

`convert` gắn mã của dòng bảng vào ngay đoạn logic tương ứng:

```js
// @parity: M12
function onRemoveRow(id) { … }
```

Một đoạn phục vụ nhiều dòng thì ghi đủ mọi mã: `// @parity: M5, M18, M19`.

Rồi đối chiếu được **hai chiều**:

```bash
node scripts/check-parity.mjs parity-man.md --trace src
```

- Mã trong code mà bảng không có dòng đó → **LỖI**: ai đó xoá dòng khỏi bảng, code vẫn trỏ vào nó.
- Dòng `DONE` không có mã nào trong code → **NHẮC**: chưa gắn, hoặc code đã bị xoá.
  `--trace-strict` nâng thành lỗi khi dự án đã quyết gắn mã cho mọi dòng.
- Quét một thư mục **không tồn tại** thì **ĐỎ**, không bao giờ báo "khớp" - quét 0 file mà kết
  luận khớp là một khẳng định dựng trên không có gì.

Mã là **tuỳ chọn**. Không gắn thì mọi thứ khác chạy như cũ.

## Mang thông tin NGƯỢC về cho thiết kế

Bảng đối chiếu trả lời "code có khớp thiết kế không". Nó **không** trả lời "thiết kế có đúng
không". `review` xuất thêm `DIFF-<màn>.md` gom hai thứ:

1. chỗ code **cố ý** làm khác, kèm lý do, ai quyết, và *người dùng sẽ thấy gì*;
2. chỗ **thiết kế không nói gì** - đang tải, rỗng, lỗi, chữ dài, không có quyền.

Phần 2 thường dài hơn phần 1. "Khó làm", "chưa kịp" **không phải** `DIFF` mà là `MISSING` - đẩy
một `MISSING` vào `DIFF.md` là cách êm ái nhất để một chỗ thiếu không bao giờ được sửa.

## Cổng đối chiếu trong CI của bạn

Chép [templates/parity-gate.yml](templates/parity-gate.yml) vào `.github/workflows/` của **dự án
bạn** (và chép cả `scripts/check-parity.mjs` vào kho - máy chạy CI không có plugin).

Cổng **ĐỎ** khi bảng còn dòng `MISSING` hoặc `TODO`, và cũng đỏ khi **không tìm thấy bảng nào** -
một cổng im lặng lúc không quét được gì là một cổng đã chết mà không ai biết.

## Hook làm gì, bật tắt thế nào

Gói đăng ký **hai** hook. Hook thứ hai, trên `UserPromptSubmit`, ở cuối mục này. Hook thứ nhất, trên
sự kiện `Stop` (khi Claude trả lời xong một lượt):

```
node "${CLAUDE_PLUGIN_ROOT}/hooks/parity-reminder.mjs"
```

| | |
|---|---|
| Làm gì | đọc các file `parity-*.md` trong thư mục làm việc, đếm dòng `TODO` / `MISSING`, nhắc một câu |
| Chặn gì | **không bao giờ**. Nó luôn thoát 0; sự kiện `Stop` chặn được bằng mã thoát 2, file này không bao giờ trả 2 |
| Ghi gì | không ghi gì vào dự án của bạn. Chỗ duy nhất nó ghi là một file nhỏ trong thư mục dữ liệu của plugin, để khỏi nhắc lại y nguyên một câu |
| Gọi mạng | không. `plugin.json` khai `network.hosts: []` - gói không chạm tới host nào |
| Bật thế nào | tự bật khi thư mục làm việc có ít nhất một file `parity-*.md`. Không có thì nó im, không in gì |
| Tắt thế nào | xoá hoặc đổi tên các file `parity-*.md`, hoặc tắt cả plugin bằng `/plugin disable` |

Tại sao không ship ở trạng thái tắt: hook của plugin chạy ngay khi plugin được bật, và tài liệu nói
rõ *"There is no way to disable an individual hook while keeping it in the configuration"*. Nên nó
**tự im** thay vì tự tắt. Mã nguồn hơn 100 dòng, đọc hết trong hai phút - hook chạy bằng quyền của
bạn, nên hãy đọc trước khi bật, kể cả hook này.

**Hook `UserPromptSubmit`** (`hooks/design-link-hint.mjs`): lời nhắn có link artifact của `claude.ai`
thì chèn một chỉ dẫn ngắn vào ngữ cảnh của Claude (bạn không thấy nó) - kiểm link có phải thiết kế
không; phải thì đi qua bảng đối chiếu trước khi viết code; không phải thì không nhắc gì. Nó không mở
link, không chặn lời nhắn, không ghi gì, không gọi mạng. Tắt riêng hook này: đặt biến môi trường
`HTML_TO_CODE_HANDOFF_LINK_HINT=0`.

---

## Cấu trúc

```
.claude-plugin/   plugin.json · marketplace.json · icon.png
skills/           method · scan · convert · review   -> bốn lệnh /…
agents/           parity-auditor.md  (chỉ Read, Grep, Glob)
hooks/            hooks.json + parity-reminder.mjs   (chỉ cảnh báo)
scripts/          scan-design.mjs · check-parity.mjs (Node thuần, 0 phụ thuộc)
references/       12 trang - mỗi loại nguồn thiết kế, mỗi kỹ thuật một trang
templates/        5 mẫu điền tay
examples/         bài tập "Bảng kê chi phí công tác" - 4 chỗ thiếu cài sẵn + bộ chạy Pha 4
portable/         bản một file cho công cụ không phải Claude Code
evals/            5 ca chấm plugin (4 nên kích hoạt, 1 KHÔNG nên)
docs/             bảng tính năng Claude Code đã kiểm chứng
tests/            bài kiểm của gói, không phụ thuộc gì
```

---

## Giới hạn

- Bộ dò đọc **mẫu chuỗi**, không phân tích cú pháp. Nó bỏ sót gì:
  [references/limitations.md](references/limitations.md).
- `scan-design.mjs` chỉ đọc **HTML**. Ảnh chụp màn và file công cụ thiết kế thì điền tay theo
  [templates/parity-table.md](templates/parity-table.md).
- Gói không chấm đúng sai. Nó làm cho chỗ hở đã ghi vào bảng **khó trốn**, còn quyết định vẫn là của người.
- Bảng do script sinh chưa có mục "quan hệ liên màn" và "ma trận biến thể" như mẫu viết tay - nếu
  bạn chỉ điền theo khung sinh ra thì nhớ bổ sung hai mục đó.

**Chạy không tương tác (`claude -p`, CI, agent gọi agent).** Không ai ở đó để duyệt gì, nên ba thứ
khác đi - thấy ở các lượt dùng thử độc lập (CHANGELOG), không phải đoán:

- **Ghi file mặc định bị từ chối.** `scan` (điền bảng) và `convert` ghi vào dự án của bạn. Chạy với `--permission-mode acceptEdits`, hoặc duyệt
  trong phiên tương tác. Gói **cố ý không** khai sẵn `Write` hay `Edit`: làm vậy là cho plugin ghi
  bất kỳ đâu trong dự án mà không hỏi, mỗi lần skill chạy.
- **Lệnh kiểm của chính dự án bị từ chối** (`npm test`, `node --test`…). Gói không tự cấp quyền chạy
  code của bạn. Muốn skill tự chạy bài kiểm thì cấp đúng quyền đó, ví dụ
  `--allowedTools "Bash(npm test *)"`.
- **Script của chính plugin đã được khai sẵn quyền**, dưới dạng một lệnh Bash đơn. Tài liệu tham
  khảo của plugin nằm ngoài thư mục làm việc nên đọc thẳng cũng bị từ chối; skill in nó ra bằng
  `scripts/read-doc.mjs`.
- `convert` chỉ đánh `DONE` khi phép kiểm của dòng đó đã **chạy thật**. Không chạy được thì nó
  đánh `BLOCKED` kèm đúng lệnh cần chạy, nên bảng không xanh trên một bài kiểm chưa ai chạy.

---

## Lỗi đã biết

Lỗi vừa và nhẹ còn mở của bản này - mỗi lỗi kèm chuyện gì xảy ra, vì sao chưa sửa, cách tránh - ở
[docs/known-issues.md](docs/known-issues.md). Lỗi nặng (báo xanh trên thứ hỏng, mất hoặc ghi đè dữ
liệu người dùng, lệnh chính không chạy) được sửa trước khi phát hành, không ghi ở đó. Các quyết định
gần đây, kèm số đo và ý kiến bất đồng, ở [docs/decisions/](docs/decisions/).

## FAQ

**Pha 4 sao không có lệnh?** Vì nó là bước duy nhất không uỷ quyền được. Agent đọc code; Pha 4 là
người mở màn ra bấm. Bài tập trong `examples/` có một chỗ thiếu **chỉ** lộ ra ở pha này - và đó là
lý do nó ở trong bài tập.

**Tôi đã có bộ kiểm giao diện rồi, có cần không?** Bộ kiểm giao diện kiểm thứ bạn **đã nghĩ ra**.
Gói này nhắm vào thứ bạn chưa nghĩ tới - một khoá biến mất khỏi bảng tra cứu thì không có bài kiểm
nào đỏ, vì bài kiểm đó chưa ai viết.

**Chạy được với framework nào?** Bất kỳ. Bảng đối chiếu nói *hành vi*, không nói *cú pháp*.

**Agent soát có sửa được code không?** Không. Nó khai `tools: Read, Grep, Glob`. Không `Write`,
không `Edit`, và quan trọng hơn cả là không `Bash` - vì shell ghi được file.

---

## Benchmark

Nhỏ, công bố kèm cách đo - [benchmarks/README.md](benchmarks/README.md). Agent không plugin đặt cạnh plugin, trên những
màn chưa từng thấy, n = 1-2 mỗi màn, một mô hình, bẫy do người bảo trì gói viết. Bẫy cài sẵn được chấm mù; dòng mâu thuẫn
do người chấm đoán được lượt nào có plugin, 4 chỗ được khai sau khi xem các lượt chạy; dòng "đã xong" đọc từ bản ghi.

| | Agent không plugin | Plugin, quy trình đủ | Plugin, chế độ nhẹ |
|---|---|---|---|
| Bẫy cài sẵn tìm ra, ngoài chỗ thiết kế tự mâu thuẫn | đủ | đủ | đủ (một màn nhỏ) |
| Chỗ thiết kế tự mâu thuẫn đưa cho người quyết | 0 / 6 - tự chọn | 4 / 4 | 1 / 1 |
| Mở đầu bằng câu "đã xong" | 3 / 6 lượt | 0 / 3 | 0 / 1 |
| Token so với agent không plugin | 1 lần | ~7-8 lần | ~3,8 lần |

Benchmark **không** cho thấy: plugin bắt được nhiều chỗ thiếu hơn; vai soát thứ hai của plugin (có nêu lỗi ngoài bộ bẫy
trong chính code của plugin) hơn agent thường - vì code của agent thường không được soát những lỗi đó; giá trị của mã
`@parity` khi bảo trì (hai bên đều không mất gì); bất cứ điều gì về kho mã thật lớn. Không lượt nào chạy được bài kiểm -
đó là một phần lý do plugin không lần nào nói "xong".

## Bộ ba

Ba plugin, mỗi cái **chạy đủ một mình**, nối nhau bằng **file có version** chứ không gọi nhau:

```
  bản thiết kế
       │
       ▼
  ① scan  ② convert  ③ review   html-to-code-handoff   →  parity-table v1
       │  ↘ thấy một lỗi LẶP LẠI?
  ④ new                          rules-to-tests        →  rules.json v1
       │  ↘ bài học đáng giữ giữa các phiên?
  ⑤ memory                       ai-rules-setup        →  lessons v1
```

| Repo | Dùng khi |
|---|---|
| **html-to-code-handoff** (repo này) | một bản thiết kế phải thành code, và mọi chỗ hở - kể cả chỗ bản thiết kế tự mâu thuẫn - phải tới tay người quyết thay vì bị tự chọn im lặng |
| [rules-to-tests](https://github.com/datonefeed/rules-to-tests) | cùng một lỗi quay lại mãi, và viết vào tài liệu thêm lần nữa đã hết tác dụng |
| [ai-rules-setup](https://github.com/datonefeed/ai-rules-setup) | luật cho agent đã phình to, hoặc hai file luật đã lệch nhau |

Mỗi mũi tên là **một lời gợi ý hai dòng** (việc nên làm; lệnh cài và cách tắt), không bao giờ là một lệnh tự chạy. Tắt gợi ý:
`PLUGIN_TRIO_HINTS=0`. Định dạng file: [docs/interop.md](docs/interop.md) - giống hệt nhau ở cả
ba repo. Cài cả bộ: [datonefeed/claude-plugins](https://github.com/datonefeed/claude-plugins).

> **Về gợi ý chéo.** `PLUGIN_TRIO_HINTS=0` tắt **dòng gợi ý** do script sinh ra. Nó không xoá
> được phần văn trong skill nói rằng bước tiếp theo tồn tại - đó là hướng dẫn cho mô hình, không
> phải thứ bật tắt được. Đặt biến này ở môi trường shell nơi bạn khởi chạy Claude Code.
>
> **Đừng đăng ký hai marketplace cho cùng một plugin.** Chọn **một** đường: hoặc marketplace
> riêng của repo này, hoặc marketplace chung `datonefeed/claude-plugins`.

## Đóng góp

Xem [CONTRIBUTING.md](CONTRIBUTING.md) và [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
Trước khi gửi:

```bash
node --test "tests/*.test.mjs"
claude plugin validate . --profile directory
```

**Lỗ hổng bảo mật:** đừng mở issue công khai - xem [SECURITY.md](SECURITY.md). Ở đó cũng ghi rõ
gói này chạm vào những gì trên máy bạn, và chỗ nào có bài kiểm canh lời hứa đó.

**Giấy phép:** [MIT](LICENSE) © Phạm Thành Đạt.

---
