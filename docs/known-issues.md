# Lỗi đã biết - html-to-code-handoff

Những chỗ đã biết là chưa đúng, đều tìm ra bằng các lượt dùng thử độc lập và hội đồng soát.
Không chỗ nào thuộc loại **nặng** - báo xanh trên thứ hỏng, mất hoặc ghi đè dữ liệu người dùng, hay
lệnh chính không chạy được. Lỗi nặng thì được sửa trước khi phát hành, không ghi vào đây.

Mỗi mục: chuyện gì xảy ra · vì sao chưa sửa · cách tránh cho tới khi sửa.

## Còn mở

### Vừa

**K1. `review` nói không đưa Danh sách lệch cho vai soát, nhưng vai soát vẫn đọc được nó.**
`skills/review/SKILL.md` ghi "Không đưa cho nó: lý lẽ của Builder, Danh sách lệch…", trong khi vai
soát nhận nguyên `parity-<màn>.md`, mà file đó chứa Danh sách lệch. `templates/prompt-auditor.md` còn
bảo soát "chỗ bị cắt mà không có mặt ở Danh sách lệch".
*Vì sao chưa sửa:* hội đồng đo xem điều này có làm vai soát cho qua dòng thiếu không - 14 lượt soát
độc lập trên một màn có `DIFF` ngụy biện, mọi lượt vẫn báo dòng đó là nặng (vai soát được dặn "trông
như cố ý thì cứ báo"). Không gây xanh giả, nên là sửa chữ, không phải sửa lỗi nặng.
*Cách tránh:* không cần làm gì; đọc báo cáo vai soát như bình thường.

**K3. Chạy `claude -p`, mã `@parity` gần như không được gắn.** `convert` chỉ gắn mã cho dòng `DONE`,
mà dưới `-p` bài kiểm của dự án mặc định bị từ chối nên dòng thường dừng ở `BLOCKED`. Đổi sang `DONE`
sau khi tự chạy bài kiểm thì `--trace` nhắc từng dòng chưa có mã, và phải gắn tay.
*Cách tránh:* cấp quyền chạy bài kiểm khi gọi `-p` (`--allowedTools "Bash(npm test *)"`).

### Nhẹ

- **K5.** `docs/interop.md` nói cột "Hành vi đúng phải là gì" do **người** điền, còn `scan` bảo model
  điền. Phần model điền đã được đối chiếu là tốt; tài liệu cần nói đúng một cách.
- **K6.** `docs/interop.md` nói khi cài cả ba thì "mỗi cái" gợi ý bước tiếp; thực tế chỉ `review`
  (của gói này), `new` và `audit` có gợi ý.
- **K7.** Ngôn ngữ trả lời có lúc đổi giữa chừng (tiếng Việt ở bước này, tiếng Anh ở bước sau).
- **K8.** Nhãn gần giống: `| Hợp đồng (bản) | parity-table v9 |` vẫn bị đọc như v1, và câu NHẮC nói
  "bảng không khai hợp đồng" trong khi bảng có khai. Đã ghi ở `docs/interop.md`; hướng đóng hẳn ở
  `docs/roadmap.md`.
- **K9.** Tiêu đề kiểu setext (`Danh sách lệch` rồi dòng `-----`) không được nhận là mục Danh sách
  lệch. Hướng hỏng là ĐỎ (dòng `DIFF` / `BLOCKED` bị báo "không có mặt ở Danh sách lệch"), không xanh
  giả; viết tiêu đề `## Danh sách lệch`.
- **K10 (bộ kiểm của người đóng góp).** Phép canh `.md` dùng chung báo nhầm trên vài dạng Markdown hợp
  lệ: bảng không có `|` cuối dòng, khối code thụt 4 dấu cách có dòng bắt đầu bằng `|`, fence 4 backtick
  chứa fence 3 backtick. Chỉ ảnh hưởng người sửa tài liệu của ba repo; viết bảng có `|` hai đầu.
- **K14 (nhẹ).** Luật đổi trạng thái của `review` (không TODO, không đụng DIFF / BLOCKED) chưa có bài kiểm
  tự động - chỉ đo bằng hai lượt `claude -p`.
- **K15 (vừa, `design-source.mjs`).** Lỗi giữa chừng để lại trạng thái nửa vời - **đỏ, không xanh**,
  nhưng không khôi phục: (a) `import --force` khi `design/sources.json` hỏng thay file trước rồi mới báo
  sổ hỏng; (b) một file đích chỉ-đọc làm lệnh văng lỗi (thoát 1 cả khi có `--exit-zero`), file trước nó
  đã bị thay, sổ không cập nhật. *Cách tránh:* chạy `verify` sau mỗi `import`; giữ `design/` trong git.
- **K16 (vừa, `design-source.mjs`).** `--to` nằm trong `--from` (hay trùng nó) không bị từ chối: lần chạy đầu thoát 0 và ghi `design/` cùng sổ
  nguồn vào NGAY TRONG thư mục nguồn; lần sau bị từ chối với câu lạc đề ("Nguồn có file design/sources.json - trùng
  tên…") thay vì nói hai thư mục phải rời nhau. *Cách tránh:* để `--from`
  là thư mục công cụ đã lưu, `--to` là `design` của dự án - hai thư mục rời nhau.
- **K17 (vừa, `design-source.mjs`).** Liên kết (symlink / junction): trong `--from` thì bị bỏ qua im lặng
  (có `--expect` cho file đó thì đỏ); trong `design/` trỏ ra ngoài thì file được ghi theo liên kết, ra
  ngoài `design/`. *Cách tránh:* không đặt liên kết trong `design/`.
- **K18 (nhẹ, `design-source.mjs`).** Sổ nguồn sai cấu trúc (`sources: [null]`, `files: 5`) làm lệnh văng
  lỗi thay vì báo "sổ hỏng"; `--to ""` ghi vào thư mục đang đứng; tên file khác dạng Unicode (NFC / NFD)
  đỏ nhưng câu báo in hai tên trông y hệt.

- **K19 (thử nghiệm).** Đường `scan <link thiết kế>` dựa vào hành vi quan sát được, chưa có trong tài liệu
  chính thức (công cụ đọc artifact lưu file ra đĩa và báo mã băm) - có thể đổi mà không báo. Hỏng thì hỏng
  ồn: dừng, hoặc "chưa đối chiếu" ghi ngay trong bảng. *Đường bảo đảm:* tải file gốc. Xem
  [decisions/0005](decisions/0005-ngoai-le-duong-link-thiet-ke.md).
- **K20 (nhẹ).** `scan-design` báo "không có trong sổ nguồn" khi đường dẫn khác hoa / thường trên Windows
  (nhắc oan, không xanh giả). **Bộ kiểm của người đóng góp:**
  bộ kiểm dùng chung "không link artifact có id" không bắt: file UTF-16, host viết hoa (`Claude.ai`), link
  trong JSON có `/` thoát, link mã hoá phần trăm (`%2F`). Chỉ là lưới an toàn cho dán nhầm thông thường.
- **K21 (nhẹ).** `design/sources.json` bị thay bằng `[]`, `{}` hay `null` thì bị coi là file khác của dự án - bảng
  không NHẮC (sổ có khoá `v` hoặc `sources` mà sai khuôn thì có NHẮC). Cùng lớp: sổ bị sửa tay thành khoá viết hoa
  (`{"Sources":[]}`, `{"V":1,"Sources":[]}`) - kiểm độc lập v0.4 chỉ ra; tương đương xoá sổ.
- **K22 (nhẹ).** `design/<file>` đã có dưới dạng THƯ MỤC thì `import` văng lỗi `EISDIR` (thoát 1 cả khi có
  `--exit-zero`; chưa chép gì).
- **K23 (nhẹ, đỏ oan).** Bản thiết kế có file dữ liệu tên `sources.json` (ở bất kỳ thư mục nào) thì `import` từ chối
  cả lượt - chép tay file đó vào `design/`. Một `sources.json` khác của dự án có khoá `sources` nằm trên đường đi lên
  của file thiết kế thì bảng NHẮC "sai khuôn" oan.
- **K24 (nhẹ).** Ba skill dặn sửa bảng bằng Edit nhưng `allowed-tools` không miễn hỏi Edit: chạy không tương tác cần
  cho phép Edit (vd `acceptEdits`).
- **K25 (nhẹ).** Hook link: chỉ tắt khi biến đúng bằng `0`; vẫn chèn chỉ dẫn khi link nằm trong khối code; bỏ qua link
  có host viết hoa (`Claude.ai`) hay stdin có BOM - hook chỉ là gợi ý.
- **K26 (nhẹ).** Dòng `| Quy trình | đủ / nhẹ |` (người duyệt chưa chọn, để nguyên hai chữ) được đọc là `đủ` theo chữ
  đầu, không báo - đi theo hướng soát nhiều hơn, không phải xanh giả (kiểm độc lập v0.4).
- **K27 (vừa).** `scan-design` chỉ nhận khoá bảng nhánh có dạng tên biến: bảng tra cứu khoá dạng chuỗi
  (`{ "full-time": …, "part-time": … }`) mất khoá, còn dưới 2 khoá thì cả bảng nhánh biến mất khỏi bảng kiểm kê, không báo.
  *Cách tránh:* soát bảng nhánh trong thiết kế bằng mắt, thêm dòng tay.
- **K28 (nhẹ).** `scan-design` gắn "bắt buộc" cho trường có `aria-required="false"` (dò chữ `required` trên cả chuỗi
  thuộc tính). *Cách tránh:* sửa tay dòng đó trong bảng.
- **K29 (nhẹ).** `scan-design --exit-zero` vẫn đưa lỗi "cờ cần một giá trị" ra stderr, trái phần trợ giúp ("đưa MỌI
  thông báo ra stdout"). Mã thoát vẫn đúng.
- **K30 (nhẹ, hook).** Một dòng không có `|` nằm LIỀN dưới một dòng của bảng dòng (vd `<pre>`, hay một câu ghi chú
  không cách dòng trống) làm hook coi bảng đã hết, nên dòng `TODO` ngay sau đó không được hook đếm; `check-parity` vẫn
  đếm và vẫn ĐỎ. Hai bên duyệt dòng chung (`blockWalker`) nhưng nhận đầu / cuối bảng khác nhau. Hướng hỏng là hook nhắc
  THIẾU, cổng không xanh giả. *Cách tránh:* để một dòng trống giữa bảng và khối phía sau.
- **K31 (giới hạn có chủ ý).** Chữ ký `Người duyệt` và dấu `Chạy kiểm` là **lời khai**, không phải bằng chứng.
  `check-parity` không hiển thị Markdown như GitHub. Ai **xoá** dòng thật mà `scan` và bảng mẫu luôn sinh, rồi đặt một dòng
  ở chỗ GitHub giấu đi (khối HTML như `<details>` / `<div>` / `<script>`, chú thích mở giữa dòng, alt của ảnh, định nghĩa
  liên kết) hoặc hiện như ví dụ (khối code trong gạch đầu dòng, thụt lề bằng tab, code nội dòng kéo nhiều dòng, dòng nối
  lười, trích dẫn, mục `###` / H1 thứ hai / H2 kiểu gạch dưới trước `##` đầu tiên), thì `--require-review` /
  `--require-done` vẫn thoát 0. Một lượt tấn công độc lập (2026-12-24) dựng được 39 ca như vậy. Còn dòng thật thì phép đếm
  nhãn trên chữ thô bắt được bản giấu (LỖI "đứng trước dấu | 2 lần"). Người duyệt đọc file mới là chỗ chặn; muốn chặn bằng
  máy thì phải đọc bảng bằng chính bộ hiển thị GitHub dùng - một phụ thuộc mà gói không thêm. Danh sách chữ báo hỏng của
  `Chạy kiểm` cũng vậy: chữ chưa có trong danh sách thì lọt.

K27-K31 tìm ra trong bài thi bug nội bộ, lúc sửa bộ đọc dòng thông tin và trong lượt tấn công độc lập (2026-12-24); các
lỗi nặng cùng đợt đã sửa - xem CHANGELOG.

- **K32 (nhẹ).** Dòng `Hợp đồng | parity-table v1` không mở bằng `|` chỉ được NHẮC "thêm `| Hợp đồng | … |`"; làm đúng
  vậy thì nhãn đứng trước `|` hai lần và ĐỎ (câu đỏ đó nói rõ). Đúng ra là sửa dòng có sẵn, không thêm dòng mới.
- **K33 (nhẹ).** Bảng chưa có dòng DONE mà còn TODO: `check-parity` in cùng lúc "NHẮC … bảng không có lỗ" và "LỖI còn N
  dòng TODO" - hai câu ngược nhau.
- **K34 (nhẹ).** `scan-design` từ chối ghi đè bảng đã điền (đúng) nhưng vẫn in "Câu này đã ghi vào đầu bảng" cho câu NHẮC
  về nguồn thiết kế - thật ra chưa ghi gì.
- **K35 (vừa, `design-source.mjs`).** Sửa tay file thiết kế CÓ CHỦ Ý thì không cập nhật được sổ nguồn mà vẫn giữ chỗ
  sửa: `verify` khuyên chạy lại `import`, `import` đòi `--force`, `--force` chép đè mất chỗ sửa. *Cách tránh:* giữ
  bản sửa trong git, `import --force` rồi chép lại chỗ sửa.
- **K36 (nhẹ).** Câu báo "mã có ở hơn một bảng" khuyên sinh bảng với `--id-prefix`; bảng đã điền thì `scan` từ chối ghi
  (đúng), nên phải đổi mã bằng tay trong bảng và trong code - câu báo chưa nói điều đó (mẫu CI đã nói).
- **K37 (nhẹ).** CHANGELOG 0.4.0 nói chữ khác `đủ` / `nhẹ` ở dòng `Quy trình` là LỖI; thật ra ô trống là `đủ`, và `du`,
  `nhe` (không dấu) được nhận - đúng như `docs/interop.md` ghi, câu CHANGELOG nói chưa đủ.
- **K38 (nhẹ, `design-source.mjs`).** `import --expect` lệch mã băm chỉ báo "lệch mã băm: <file>", không in mã mong đợi
  và mã thật - không biết là gõ nhầm mã hay file hỏng.
- **K39 (nhẹ).** README.vi, mục Cấu trúc: thiếu `design-source.mjs`, `read-doc.mjs`, `trio-hint.mjs`,
  `design-link-hint.mjs`; số trang `references/` và số mẫu `templates/` đã cũ.

K32-K39 tìm ra trong vòng "người ngoài" trước v0.4.0 (2026-12-25).

- **K40 (nhẹ, tài liệu dùng chung).** `docs/roadmap.md` (mục nguồn link) và chú thích của bài kiểm "không link artifact"
  trong `tests/lib/skill-suite.mjs` còn câu "link chỉ mở được bởi người cùng tổ chức đã được chia sẻ" - sai với link có
  khóa chia sẻ. Hai file này giống hệt ở cả ba repo của bộ, phải sửa đồng bộ cả ba trong một lượt; bản vá 0.4.1 chỉ sửa
  `html-to-code-handoff` nên để lượt sau. Kết luận của cả hai chỗ (không link artifact nào trong repo) vẫn đúng.
- **K41 (vừa, `design-source.mjs`).** Chỉ link `claude.ai` được bỏ phần `?…` / `#…`. Link của dịch vụ khác truyền vào
  `--source` ghi nguyên văn - link có chữ ký hay khóa trong phần `?…` sẽ vào sổ. *Cách tránh:* với nguồn khác, truyền một
  nhãn (tên bản xuất, ngày) thay cho link.

K40-K41 ghi lúc vá 0.4.1 (2026-12-25).

K15-K18 tìm ra ở lượt kiểm độc lập của bản nhận link thiết kế; hai lỗi nặng cùng lượt (sổ ghi "đã đối
chiếu" cho cả nguồn khi `--expect` chỉ phủ một phần; `SOURCES.JSON` khác hoa / thường chép đè sổ nguồn)
đã sửa trước khi gộp.

K2, K4, K11, K12, K13 và nửa sau của K14 (`DIFF-<màn>.md` đã có thì không chép đè) đã sửa - xem CHANGELOG.

## Giới hạn có chủ ý

- **Dòng `| Chạy kiểm |` là lời khai.** Nó ghi lệnh, kết quả, người, ngày - kiểm lại được, nhưng
  không nối với một lần chạy CI thật, và có thể cũ nếu code đổi sau đó. Xem
  [decisions/0002](decisions/0002-done-can-dau-chay-kiem.md).
- **`--require-done` không kiểm state đã xem tận mắt hay người duyệt** - hai thứ đó chỉ được NHẮC.
  Cổng nghĩa là "mọi dòng DONE, có dấu đã chạy kiểm", không phải "đã mở màn và bấm thử".
- **`--require-done --allow-diff` qua cổng khi mọi dòng là `DIFF`** (0 `DONE`, không có dòng `Chạy kiểm`):
  đúng chữ thiết kế - không có `DONE` thì không có gì cần dấu đã chạy kiểm - nhưng "màn xong" ở đây không
  có gì được chạy kiểm. Công cụ vẫn in NHẮC "chưa có dòng nào DONE".
- **`--allow-diff` tin cả lô.** Bật nó là dự án nói mọi `DIFF` đã có người quyết; công cụ không kiểm
  từng dòng có tên người quyết. Bước kế tiếp đã cân nhắc: mỗi mục `DIFF` mang `Người quyết: <tên> - <ngày>`.
  Xem [decisions/0003](decisions/0003-diff-khong-tu-dong-la-xong.md).
