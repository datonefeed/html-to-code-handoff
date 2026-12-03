# Lỗi đã biết - html-to-code-handoff

Những chỗ đã biết là chưa đúng ở v0.3.0, đều tìm ra bằng các lượt dùng thử độc lập và hội đồng soát.
Không chỗ nào thuộc loại **nặng** - báo xanh trên thứ hỏng, mất hoặc ghi đè dữ liệu người dùng, hay
lệnh chính không chạy được. Lỗi nặng thì được sửa trước khi phát hành, không ghi vào đây.

Mỗi mục: chuyện gì xảy ra · vì sao chưa sửa · cách tránh cho tới khi sửa.

## Dự kiến sửa ở 0.3.1

### Vừa

**K1. `review` nói không đưa Danh sách lệch cho vai soát, nhưng vai soát vẫn đọc được nó.**
`skills/review/SKILL.md` ghi "Không đưa cho nó: lý lẽ của Builder, Danh sách lệch…", trong khi vai
soát nhận nguyên `parity-<màn>.md`, mà file đó chứa Danh sách lệch. `templates/prompt-auditor.md` còn
bảo soát "chỗ bị cắt mà không có mặt ở Danh sách lệch".
*Vì sao chưa sửa:* hội đồng đo xem điều này có làm vai soát cho qua dòng thiếu không - 14 lượt soát
độc lập trên một màn có `DIFF` ngụy biện, mọi lượt vẫn báo dòng đó là nặng (vai soát được dặn "trông
như cố ý thì cứ báo"). Không gây xanh giả, nên là sửa chữ, không phải sửa lỗi nặng.
*Cách tránh:* không cần làm gì; đọc báo cáo vai soát như bình thường.

**K2. `--trace` in "khớp hai chiều" trên một bảng 0 `DONE` và code 0 mã.** Đúng về mặt lô-gíc (không
có gì để lệch), nhưng đọc như thể đã đối chiếu xong.
*Cách tránh:* đọc dòng số đếm phía trên - `DONE 0` nghĩa là chưa đối chiếu gì.

**K3. Chạy `claude -p`, mã `@parity` gần như không được gắn.** `convert` chỉ gắn mã cho dòng `DONE`,
mà dưới `-p` bài kiểm của dự án mặc định bị từ chối nên dòng thường dừng ở `BLOCKED`. Đổi sang `DONE`
sau khi tự chạy bài kiểm thì `--trace` nhắc từng dòng chưa có mã, và phải gắn tay.
*Cách tránh:* cấp quyền chạy bài kiểm khi gọi `-p` (`--allowedTools "Bash(npm test *)"`).

### Nhẹ

- **K4.** Cột `Mục` do `scan` sinh có thể mất dấu đóng ngoặc khi tên lời gọi dài (`!this.canSubmitPerm(`).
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
- **K11 (vừa).** Hook `parity-reminder` im lặng khi khối code hay khối `<!--` mở mà không đóng, trong khi
  `check-parity` báo LỖI. Hook chỉ nhắc, không chặn; chạy `check-parity` để thấy lỗi.
- **K12 (nhẹ).** Dòng `Chạy kiểm`: chưa kiểm phần tên người, chưa kiểm ngày có hợp lệ không
  (`2026-99-99`); có hai dòng thì dòng đầu thắng.
- **K13 (nhẹ).** Bảng nằm trong trích dẫn `>` (GFM vẫn hiện) bị cả script lẫn hook bỏ qua.
- **K14 (nhẹ).** Luật đổi trạng thái của `review` (không TODO, không đụng DIFF / BLOCKED) chưa có bài kiểm
  tự động - chỉ đo bằng hai lượt `claude -p`. Bước xuất `DIFF-<màn>.md` chưa dặn "đã có thì đừng ghi đè".

## Giới hạn có chủ ý (không định sửa ở 0.3.1)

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
