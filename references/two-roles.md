# Vì sao phải có hai vai

Quan sát lặp lại đủ nhiều để coi là luật: **ai làm xong việc thì cũng thấy việc mình đủ** - người
cũng thế, agent càng thế.

Với agent, có thêm một lý do cụ thể: phiên vừa viết code mang theo toàn bộ lý lẽ của lúc viết. Chỗ
nó cắt, nó cắt có lý do; lúc tự rà, nó gặp lại chính lý do đó và thấy hợp lý. Nó không thiếu năng
lực - nó thiếu khoảng cách.

## Hai vai

| | Builder | Auditor |
|---|---|---|
| Làm gì | kiểm kê, dựng code, ghi Danh sách lệch | đối chiếu thiết kế ↔ bảng ↔ code |
| Được sửa code không | có | **không** |
| Đọc gì | thiết kế, bảng, code của mình | thiết kế, bảng, code - **không đọc lý lẽ của Builder** |
| Trả về gì | code + bảng đã điền | danh sách chỗ hở kèm bằng chứng từng cặp dòng |

Auditor **không được** nhận câu "tôi đã làm xong, kiểm giúp". Câu đó gài sẵn kết luận. Giao bằng
[templates/prompt-auditor.md](../templates/prompt-auditor.md), nêu nhiệm vụ chứ không nêu kỳ vọng.

## Cách tạo khoảng cách khi chỉ có một người

Không cần hai người. Cần hai **ngữ cảnh**:

- phiên mới, không mang theo lịch sử phiên dựng;
- hoặc một agent khác, một mô hình khác;
- hoặc chính bạn, nhưng ngày hôm sau và đọc từ bảng đối chiếu chứ không đọc từ trí nhớ.

Rẻ nhất mà vẫn hiệu quả: mở phiên mới, dán bản mẫu Auditor, chỉ đưa đường dẫn thiết kế và đường dẫn
code.

## Auditor trả về gì mới dùng được

Mỗi phát hiện phải có **bằng chứng theo cặp**:

> M12 - thiết kế `expense-claim.html` dòng 69: `rowKindConfig` có 4 khoá, khoá `REJECTED` bắt buộc
> ghi lý do và khoá ô số tiền. Code `expense-claim.js` dòng 12: bảng chỉ có 3 khoá, `REJECTED` rơi
> vào nhánh mặc định `needsReason: false`. Hậu quả: khoản bị loại gửi duyệt được mà không cần lý do.

Phát hiện không có cặp dòng thì chưa đủ để sửa, và cũng chưa đủ để bác bỏ.

## Khi hai vai bất đồng

Builder nói "đã xử lý rồi", Auditor nói "thiếu". Không ai thắng bằng lời. Mở đúng trạng thái đó ở
Pha 4 và nhìn. Một lần nhìn kết thúc tranh luận, và thường cho thấy cả hai đều đúng một nửa: hành vi
có tồn tại, nhưng chỉ ở một trong bốn biến thể.
