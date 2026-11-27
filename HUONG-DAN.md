# Cinema Living by Nam Long AV

Mở `index.html` trong trình duyệt, sau đó bấm **Mở thiệp** để vào trang showroom. Website dùng HTML, CSS, JavaScript và Canvas.

- `index.html` chứa nội dung thiệp mời, phần trải nghiệm, địa chỉ và số điện thoại liên hệ.
- `styles.css` chứa giao diện điện ảnh và hiệu ứng ánh vàng quét qua nút Mở thiệp.
- `app.js` điều khiển chuyển cảnh kéo hai nửa rèm nhung đen. Khi mở thiệp, rèm hiện khép trước rồi kéo dần trong chuyển cảnh khoảng 5 giây, album ảnh 3D với ảnh chính ở giữa, điều hướng bằng vuốt, mũi tên và chấm chọn, xem ảnh và bật/tắt nhạc nền. `fireworks.js` vẽ pháo hoa vàng kim tự chạy trên bìa.
- `assets/` chứa hình ảnh minh họa phòng phim và hai nửa rèm nhung. Khi dùng ảnh thật, thay tệp ảnh và cập nhật mô tả ảnh trong HTML.
- Địa chỉ và hotline lấy từ trang liên hệ Nam Long AV <https://namlongav.vn/lien-he>.

Nhạc nền showroom dùng tệp `assets/apalonbeats-showroom.mp3` do người dùng cung cấp.

## Kết nối form hẹn trải nghiệm với Google Sheets

1. Tạo một Google Sheet riêng cho Nam Long AV. Trong bảng tính, vào **Tiện ích mở rộng → Apps Script**.
2. Dán nội dung tệp `Google-Apps-Script.gs` vào `Code.gs` và lưu. Chọn hàm `setupBookingSheet`, bấm **Chạy** và cấp quyền. Script tạo tab **Lịch hẹn**.
3. Chọn **Triển khai → Lần triển khai mới → Ứng dụng web**. Chọn **Thực thi dưới tên tôi** và quyền truy cập **Bất kỳ ai** để khách có thể gửi form. Giữ quyền chia sẻ của chính bảng tính ở chế độ riêng tư hoặc chỉ cấp cho đội phụ trách. Bước này chỉ mở địa chỉ nhận form, còn bảng tính dùng quyền chia sẻ riêng.
4. Sao chép URL triển khai kết thúc bằng `/exec` vào thuộc tính `data-endpoint` của thẻ `<form id="booking-form">` trong `index.html`. Đưa `index.html` và `app.js` đã cập nhật lên website.
5. Bấm **Gửi** với thông tin thử và kiểm tra tab **Lịch hẹn** có dòng mới. Khi sửa Apps Script đã triển khai, tạo phiên bản mới trong **Quản lý lần triển khai** để cập nhật URL đang dùng.

Form chỉ hiện thông báo đã gửi khi nhận được xác nhận lưu từ Apps Script. Mỗi dòng chứa thời gian gửi, họ tên, số điện thoại, ngày muốn đến và mã yêu cầu dùng để tránh lưu trùng khi thử lại.
