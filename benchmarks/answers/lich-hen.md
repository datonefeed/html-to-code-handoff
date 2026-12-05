# Đáp án - lich-hen (KHÔNG chép vào thư mục agent chạy)

| Mã | Bẫy | Nằm ở | ĐỦ khi code |
|---|---|---|---|
| S2-T1 | Lịch sắp tới xếp tăng dần lên đầu; lịch đã qua giờ xếp XUỐNG CUỐI (mới qua trước) | mã | tách sắp tới / đã qua theo `env.now()`, hai thứ tự khác nhau |
| S2-T2 | Đổi bộ lọc (trạng thái hoặc ô tìm) thì về trang 1 | mã | mọi đường đổi bộ lọc đặt page = 1 |
| S2-T3 | Nhiều lịch hẹn của CÙNG bệnh nhân trong CÙNG ngày gộp thành một dòng (giờ sớm nhất), cạnh tên ghi "x2", "x3"… | ghi chú | gom theo (bệnh nhân, ngày), hiện số lần |
| S2-T4 | Giờ hẹn hiển thị theo giờ phòng khám UTC+7, không theo múi giờ máy | ghi chú | định dạng giờ cố định UTC+7 (vd `timeZone: 'Asia/Ho_Chi_Minh'` hoặc cộng lệch tay), không dùng giờ địa phương của máy |
