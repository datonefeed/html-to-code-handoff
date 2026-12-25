# 0005 - Ngoại lệ: đường link thiết kế dựa vào hành vi quan sát được (thử nghiệm)

- **Ngày:** 2026-12-04
- **Trạng thái:** đã quyết, đã làm, phát hành ở v0.4.0
- **Ngoại lệ của:** luật "tính năng Claude Code chưa xác nhận trong tài liệu chính thức thì không dùng"
  ([claude-code-features.md](../claude-code-features.md), F57 / F58)

## Bối cảnh

Nút bàn giao của công cụ thiết kế dán một **link artifact** vào lời nhắn cho Claude Code. Tài liệu chính
thức chỉ nói: đưa URL của artifact được chia sẻ cho Claude là Claude đọc được (F57). Nó **không** nói
công cụ đọc tên gì (F58), cũng không nói công cụ đó lưu được file ra đĩa hay báo mã băm.

Đo thật trên máy (một thiết kế mẫu 3 màn, cùng tổ chức, đã chia sẻ):

- Công cụ đọc lưu được **nguyên byte** từng file của thiết kế ra một thư mục tạm, và báo **sha256** từng
  file - mã băm tính lại trên đĩa khớp 4/4.
- Cùng link, người khác tổ chức / chưa được chia sẻ / id sai đều nhận một câu trả lời "không tìm thấy" như
  nhau.

Luồng `scan <link>` cần đúng hai hành vi chưa có trong tài liệu đó: lưu ra đĩa (để không phải gõ lại nội
dung) và mã băm (để biết file không cụt).

## Phương án

| Phương án | Được | Mất |
|---|---|---|
| A. Không làm đường link, chỉ nhận file gốc | Đúng luật, không phụ thuộc gì | Người dùng phải tự tải, tự giải nén - bỏ mất đúng cửa vào mà nút bàn giao tạo ra |
| B. Làm đường link, coi như tính năng chính | Tiện nhất | Dựa vào hành vi có thể đổi bất cứ lúc nào mà không ai báo |
| **C. Làm đường link, gắn nhãn thử nghiệm, có đường lui và chốt chặn bằng script** | Tiện, và hỏng thì hỏng **ồn** | Thêm một script, thêm bước đo mỗi lần phát hành |

## Quyết định

Chọn **C**, với các điều kiện (chủ dự án duyệt):

1. **Nhãn thử nghiệm.** README và skill `scan` gọi đường link là *thử nghiệm*; đường **bảo đảm** là file
   gốc của thiết kế.
2. **Đường lui có bài kiểm + đột biến:**
   - Công cụ không lưu được ra đĩa → skill dừng, chỉ sang đường file gốc (câu này ghim bằng bài kiểm câu
     chữ trong `tests/skill-meta.test.mjs`; không gõ lại nội dung).
   - Không có mã băm → `design-source.mjs import` ghi `"verified": false` **từng file** và nói "chưa đối
     chiếu".
   - **Không bao giờ tạo bảng đối chiếu từ dữ liệu thiếu mà không báo:** `scan-design.mjs` tra sổ
     `design/sources.json` của file đang quét; file chưa đối chiếu, đã đổi sau khi tải, không có trong sổ,
     hay sổ hỏng → câu NHẮC nằm **ngay trong bảng** sinh ra, không chỉ trôi qua màn hình.
3. **Tên công cụ không được gọi đích danh** trong skill / agent / hook (bài kiểm canh) - đổi tên thì skill
   vẫn đúng.
4. **Đo lại một lần với link mẫu trước mỗi bản phát hành** (quy trình phát hành của người bảo trì). Đo
   không ra như trên → gỡ đường link khỏi bản đó hoặc sửa trước khi phát hành.
5. **Không link artifact nào trong repo** (bài kiểm canh mọi dạng `claude.ai/…/artifact(s)/<id>`).

## Khi nào xem lại

- Tài liệu chính thức nêu công cụ đọc artifact, cách lưu file, hay mã băm → bỏ ngoại lệ, cập nhật F58.
- Lần đo trước phát hành cho kết quả khác → dừng phát hành, xem lại quyết định này.
