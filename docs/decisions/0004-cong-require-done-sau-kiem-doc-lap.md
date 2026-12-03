# 0004 - Cổng `--require-done` sau lượt kiểm độc lập: khuôn `Chạy kiểm`, dòng lạc bảng, `review` không đụng `DIFF`

- **Ngày:** 2026-12-03
- **Trạng thái:** đã quyết, đã làm (v0.3.0)
- **Bổ sung cho:** [0002](0002-done-can-dau-chay-kiem.md), [0003](0003-diff-khong-tu-dong-la-xong.md)

## Bối cảnh

Sau 0002 và 0003, một người kiểm độc lập (agent mới, không biết quá trình trước) thử phá cổng
`check-parity --require-done` và đọc lại hai skill như một model sẽ đọc. Những gì dựng lại được:

1. **Dòng `Chạy kiểm` nhận mọi chuỗi không phải chỗ giữ chỗ:** cổng thoát 0 với chính chuỗi mẫu
   `<lệnh> · <kết quả> · <tên> - <YYYY-MM-DD>`, với `N/A`, `TBD`, `...`, và với lời ghi tự nói là hỏng -
   `npm test · 3/48 ĐỎ`, `không chạy được (bị từ chối quyền)`. Xanh giả theo đúng chữ định nghĩa.
2. Dòng thông tin được đọc ở **bất cứ đâu** trong file: trong khối ví dụ, trong `<!-- -->`, trong Danh
   sách lệch.
3. **Dòng bị bỏ qua im lặng** (có từ trước): một dòng trống giữa bảng, hoặc bảng thứ hai đặt cột là
   `Status`, và một dòng `TODO` không ai đếm - cổng xanh. Khối code chứa `## Danh sách lệch` cũng làm
   bộ đọc đổi mục.
4. `review/SKILL.md` còn bảo "đổi thành `DIFF` khi hoá ra là cố ý" (trái với luật mới đòi người dùng
   xác nhận), và luật bằng chứng không che dòng `DIFF` người dùng đã ghi: với `DIFF`, cặp dòng "code làm
   khác thiết kế" luôn có sẵn, nên một model đọc đúng chữ có thể đổi `DIFF` đã duyệt thành `MISSING` -
   lại là ghi đè dữ liệu người dùng.

## Quyết định

1. `testRunProblem`: dòng `Chạy kiểm` chỉ được tính khi đủ ba phần ngăn bằng `·`, phần cuối có ngày,
   không còn `<…>`, và kết quả theo **khuôn xác định** (xem phần bổ sung). Câu NHẮC / LỖI nói rõ vì sao
   chưa được tính.
2. Dòng thông tin chỉ đọc ở phần đầu file (trước `##` đầu tiên), không trong khối code hay `<!-- -->`.
3. Bộ đọc bỏ qua nội dung khối code. Dòng có mã + ô trạng thái mà không thuộc bảng nào có cột
   `Trạng thái` là **LỖI** ("không được đếm").
4. `review`: không tự đổi sang `DIFF` (đề xuất, hỏi người dùng); **không đổi trạng thái dòng `DIFF` /
   `BLOCKED` đã có** - phát hiện trên chúng ghi vào báo cáo; **không nâng dòng nào lên `DONE`** - phiên
   chạy được bộ kiểm và xanh thì đề xuất cho người dùng ba việc giống lời dặn của `convert`.
5. Trợ giúp của `--require-done` nói rõ cờ này KHÔNG kiểm state đã xem hay người duyệt (chỉ NHẮC).

## Lý do, theo thứ tự tiêu chí

1. **Không xanh giả, không ghi đè dữ liệu:** (1) và (3) là xanh giả dựng lại được; (4) là đường ghi
   đè đúng loại lỗi 0002 sửa. Chặt hơn chỉ có thể làm cổng đỏ oan (một lời ghi kết quả lạ) - người
   dùng thấy lý do ngay trong câu báo và viết lại.
2. **Có số đo:** mỗi ca của người kiểm thành một bài kiểm (16 giá trị `Chạy kiểm` hỏng phải đỏ, 3 giá
   trị lành phải qua; ba vị trí dòng thông tin; hai kiểu dòng lạc bảng; khối code). Lượt kiểm lần 2 chỉ
   ra phép kiểm ngược đợt đầu bỏ sót nhánh khối code; sau phần bổ sung, 11/11 phép làm sai trên
   `check-parity` và hook đều làm bài kiểm đỏ.
3. **Giá trị / công sức:** khoảng 70 dòng, không cơ chế mới.
4. **Đơn giản hơn thắng:** không tách một trường "kết quả" riêng (đổi khuôn bảng); đọc từ dòng đang có.
5. **Rút lại được:** chỉ thêm điều kiện; không đổi version hợp đồng.

## Bất đồng còn lại

Không họp hội đồng cho đợt này - mọi điểm là xanh giả hoặc ghi đè đã dựng lại được, hướng sửa đi
thẳng từ 0002 / 0003. Hành vi thật của `review` đã được đo bằng hai lượt `claude -p` trên trạng thái
lượt dùng thử 5 sau bước 3b (13 dòng `DONE`, không cấp quyền chạy bài kiểm): có và không có dòng
`Chạy kiểm`, **không dòng có sẵn nào bị đổi**; lượt có dòng `Chạy kiểm` dẫn lại đúng lần chạy đó.

## Bổ sung sau lượt kiểm lần 2 (cùng ngày)

Một người kiểm độc lập khác phá được bản đầu - hai lỗ do chính bản đầu sinh ra:

- **Bộ nhận khối code bật / tắt ở mọi dòng bắt đầu bằng ``` hay ~~~**: một `~~~` trong khối ```, khối
  4 backtick chứa 3 backtick, hay ```` ```npm test``` ```` đầu dòng làm lệch nhịp và giấu dòng `TODO`
  phía sau - bản cha còn báo đỏ đúng. Nay `fenceStep` theo luật CommonMark (cùng ký tự, đủ độ dài,
  info string của fence backtick không chứa backtick); hook giữ bản chép y hệt, có bài kiểm canh.
- **Đoán chữ trong lời ghi chạy kiểm hỏng cả hai chiều**: nhận `45 qua, 3 hỏng`, `exit 1`,
  `xanh · 3/48 ĐỎ` (chỉ soát phần thứ hai); từ chối 13/29 lời ghi xanh thật, kể cả `pass 48, fail 0`
  đúng dạng `node --test` in ra. Nay khuôn xác định: soát MỌI phần giữa; phải có dấu xanh (chữ xanh /
  đạt / pass / ok / success, hoặc một số đếm lỗi bằng 0); không có số đếm lỗi nào > 0; không có lời phủ
  định ("không pass", "chưa xanh"), "không chạy", "từ chối", `exit 1`; `a/b` thì `a = b`. Đo lại: 0/29
  lời ghi xanh bị từ chối, mọi lời ghi hỏng của người kiểm bị từ chối.
- Dòng bị bỏ qua không đếm (có từ trước): dòng bảng thiếu `|` ở đầu (GFM vẫn hiện), tiêu đề chỉ NHẮC
  tới "Danh sách lệch", tiêu đề nằm trong `<!-- -->`, bảng có hai cột "Trạng thái…", `\|` trong ô làm
  lệch cột. Nay đều được đếm đúng hoặc báo LỖI.
- `review` không nâng dòng nào lên `DONE`, và câu "bài kiểm đỏ thì dòng liên quan là `MISSING`" nói rõ
  chỉ áp cho dòng `TODO` / `DONE`.

## Bổ sung 2: so với bản cũ (cùng ngày)

Một người kiểm so bản mới với bản trước loạt sửa trên 88 ca × 7 bộ cờ, chỉ tìm chỗ bản mới XANH hơn.
Hồi quy thật do chính các lần sửa trên sinh ra:

- **Bỏ mọi dòng có `<!--` ở bất kỳ đâu**: một ô có chú thích nội dòng, hay `<!--` trong mô tả HTML của
  bản thiết kế, làm cả dòng TODO biến mất - và khi không có `-->` thì mọi dòng sau đó. Nay khối chú thích
  chỉ mở khi `<!--` đứng đầu dòng (`commentStep`, theo khối HTML loại 2 của CommonMark); hook giữ bản
  chép y hệt.
- **Khối code mở mà không đóng** (quên đóng, mở 4 đóng 3, dòng gạch `~~~~~~~~`) giấu im lặng mọi dòng
  sau đó - đúng CommonMark nhưng im. Nay là **LỖI** (khối code hoặc khối `<!--` không đóng tới hết
  file), và dòng giống dòng bảng nằm trong khối thì **NHẮC**.
- Tiêu đề `## **Danh sách lệch**`, `## Phụ lục: Danh sách lệch` được nhận lại (hướng hỏng trước đó là
  đỏ oan).

Chạy lại bộ so sánh: các ca bản mới còn xanh hơn bản cũ chỉ còn những ca cố ý (bảng ví dụ trong khối
code, dòng trong khối `<!-- -->` nhiều dòng - nay có NHẮC) và ca sửa đúng (`\|` trong ô). 15/15 phép làm
sai của đợt này làm bài kiểm đỏ.

## Bổ sung 3: lượt kiểm cuối trước phát hành (2026-12-04)

Một agent kiểm mới so cả khoảng sửa với bản đầu khoảng (190 ca × 7 bộ cờ, 102 ca riêng của nó). Hai lỗi
nặng trong phạm vi:

- **N2 (có từ trước):** bảng có cột "Trạng thái" đặt DƯỚI mục `## Danh sách lệch` - một bảng dòng thứ
  hai, hay `MISSING` ghi thẳng vào bảng lệch - bị coi là "mục lệch": không đếm, không báo, cổng thoát 0;
  hook lại đếm. **Sửa:** dòng trong bảng có cột "Trạng thái" ở mục đó được đếm như dòng bảng, khi ô trạng
  thái là một trong năm giá trị và mã chưa có ở bảng chính (bảng lệch ghi chữ tự do "chờ khách" không
  thành lỗi oan).
- **N3:** dòng `Chạy kiểm` nhận 44/57 lời ghi tự nói là không xanh - `bỏ qua` ("qua" được tính là dấu
  xanh), `pass 0, fail 0` (không bài nào chạy), `0/0 xanh`, `didn't pass`, `không hề xanh`,
  `46 of 48 passed`, `3 bài trượt`, `crashed, ok`, `1 passed, 47 not run`, cả `bypass` / `hook`. **Sửa:**
  bỏ "qua"; chữ báo xanh phải đứng thành từ; "0 bài chạy" là hỏng; thêm phủ định tiếng Việt / Anh, `a of
  b`, "trượt", "crash". Đo lại: 0/29 lời ghi xanh thật bị từ chối; mọi ca người kiểm nêu bị từ chối.

8 phép làm sai (N2: hai; N3: sáu) đều làm bài kiểm đỏ.

## Cách kiểm quyết định này

`node --test tests/check-parity.test.mjs tests/scan-design.test.mjs`: "--require-done: dòng Chạy kiểm
phải ĐÚNG khuôn…", "dòng Chạy kiểm chỉ được đọc ở bảng thông tin đầu file…", "dòng có mã + trạng thái
mà không thuộc bảng nào…", "nội dung khối code là ví dụ…", "bảng xuất ra có sẵn hai dòng chờ người ghi…".
