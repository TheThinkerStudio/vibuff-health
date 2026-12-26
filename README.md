# Vibuff

App nhật ký tập gym, ăn uống và số đo cơ thể. Trước đây tên là VitalFit (kho `vitalfit-health`).

Các tên nội bộ như `VITALFIT_CONFIG`, khóa localStorage `vitalfit…` và project Supabase `vitalfit-neon` được giữ nguyên để không mất dữ liệu và phiên đăng nhập.

## Bản 8.1

Chức năng và bố cục giữ như bản 7.9; đổi giao diện, phần cơ thể 3D và thêm ảnh món.

- `ui.css`, `training.svg`, `fonts/`: giao diện và font lưu sẵn, nạp sau `styles.css`.
- `anatomy/`: mô hình cơ 3D, app chỉ tải khi mở trang Cơ thể. `co-the.bin` là hình khối ôm theo cơ thật (nửa người, nửa kia lật gương), `viewer.js` là mã nguồn của `viewer.bundle.js`. Nguồn dữ liệu và giấy phép nằm trong `anatomy/LICENSE.txt`, phải giữ dòng ghi nguồn trong app.
- Sửa `viewer.js` xong: `npm i three@0.170.0 esbuild` ở thư mục khác, rồi `NODE_PATH=<thư mục đó>/node_modules esbuild anatomy/viewer.js --bundle --target=es2020 --minify --outfile=anatomy/viewer.bundle.js`.
- Ảnh món trong phần tự nhập nằm ở IndexedDB `vibuff_anh_mon` trên máy người dùng, không gửi lên máy chủ. Nút AI chỉ hiện khi Edge Function `nhan-mon` báo sẵn sàng.

## Bản 8.2

Giáo án và thực đơn tính theo số đo của từng người (lớp `V82` ở cuối `app.js`).

- `v82focus()` chọn nhóm cơ ưu tiên: so từng vòng đo với mốc theo chiều cao rồi so với mức trung bình của chính người đó. Người dùng có thể tự chọn, lưu trên máy.
- `v82build()` trả về hiệp, rep, giờ nghỉ cho từng bài trong `day.rx`. V-Taper, đã tập quen, 4–6 buổi dùng khung `V82day`; các trường hợp khác dùng `V74day` với liều tập `v82dose()`.
- `v82next()` gợi ý tạ và rep hôm nay từ lần tập trước.
- `v82kcal()`, `v82protein()`, `v82menu()` tính calo, đạm và chia thực đơn 5 bữa.
- Đổi giáo án thì kiểm tra lại `v82cover()` ở mọi số buổi, mục tiêu, trình độ, số đo và khai báo đau: mỗi nhóm cơ phải còn ít nhất 2 buổi mỗi tuần.
