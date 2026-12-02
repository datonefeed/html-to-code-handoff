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

# html-to-code-handoff

**Chuyển bản thiết kế giao diện thành code đúng và đủ hành vi - và chứng minh được là đủ.**

---

## Vấn đề

Bạn nhận một bản thiết kế, giao cho agent, nó trả về code. Bản dựng sạch, bộ kiểm kiểu sạch, màn
trông đúng như ảnh. Hai tuần sau người dùng báo: dòng ở trạng thái "bị loại" không đòi lý do, người
không có quyền vẫn sửa được, bấm nhầm "Bỏ thay đổi" là mất sạch.

Không chỗ nào trong đó là lỗi code. Chúng là **hành vi bị bỏ quên** - và **bản dựng sạch không
chứng minh bản dựng đủ**, vì gần như mọi chỗ thiếu đều biên dịch sạch. Thêm một điều nữa: **agent
tự chấm bài mình luôn nói đủ**, nên "để nó tự rà lại" không phải một phép kiểm.

Gói này không hứa làm hộ 100%. Nó hứa **không có gì bị bỏ sót âm thầm**: mọi chỗ thiếu nổi lên
thành một dòng có mã, cho người quyết.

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

**Bảy khoá trong thiết kế.** Con số đó là chỗ duy nhất trong cả gói mà máy biết một thứ người hay
đếm sót.

Nói cho đúng: script **chỉ đọc file thiết kế, không bao giờ đọc file code**. Nó không biết trong
code có mấy nhánh - việc đặt hai con số cạnh nhau là của người, ở bước điền bảng. Script làm cho
chỗ hở **không trốn được**; nó không tự tìm ra chỗ hở.

---

## Hook làm gì, bật tắt thế nào

Gói đăng ký **một** hook, trên sự kiện `Stop` (khi Claude trả lời xong một lượt):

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
- Gói không chấm đúng sai. Nó làm cho chỗ hở **không trốn được**, còn quyết định vẫn là của người.
- Bảng do script sinh chưa có mục "quan hệ liên màn" và "ma trận biến thể" như mẫu viết tay - nếu
  bạn chỉ điền theo khung sinh ra thì nhớ bổ sung hai mục đó.

---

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

## English summary

A Claude Code plugin for turning UI designs (HTML, tool exports, screenshots) into frontend code
**without silent omissions**.

Four phases, four commands: `scan` builds a parity-table skeleton from the design with a
zero-dependency Node scanner (it counts lookup-map keys, conditionals, handlers and messages);
`convert` builds against that table and records every cut in a deviation list; `review` fans out one
**read-only auditor subagent per screen** (`tools: Read, Grep, Glob` - no Bash, so there is no write
path at all); phase 4 is a human opening every state, with a Node walkthrough and a browser page in
`examples/` to make that concrete.

Core claims: a clean build does not prove a complete build, and an agent grading its own work always
reports "complete". Five statuses separate *must fix* (`MISSING`) from *awaiting a decision*
(`DIFF` / `BLOCKED`).

Ships with a 4-trap exercise - three findable by reading, one findable **only by running**. Also a
`Stop` hook that warns and never blocks, a portable single-file SKILL.md for non-Claude-Code agents,
a 5-case `claude plugin eval` suite, and a feature table in `docs/` where every Claude Code feature
used is either cited to the official docs or marked *unverified and therefore unused*.
