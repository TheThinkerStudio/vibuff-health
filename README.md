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

## Bản 8.4

Mỗi bài ít hiệp hơn, mỗi tuần nhiều bài hơn (phần `V84` nằm trong lớp `V82`).

- Mỗi bài tối đa 3 hiệp. Ngoại lệ: bài chính nặng của mục tiêu sức mạnh (4–6 rep) giữ 4 hiệp.
- Khung V-Taper `V82day` có 6–7 bài mỗi buổi. Số hiệp cắt khỏi một bài chuyển sang bài khác.
- `v84add()`: nhóm cơ ưu tiên đã đủ 3 hiệp mỗi bài thì thêm bài mới 2 hiệp, mỗi buổi tối đa 7 bài tạ.
- `v84vary()`: người đã tập quen, bài đã có trong tuần thì buổi sau đổi sang bài cùng nhóm cơ. Người mới giữ bài cũ để quen động tác.
- `v84clash()`: hai bài cùng buổi không nên trùng bài thay thế, vì tích bài này sẽ tính luôn bài kia. Khung cũ `V74day` còn cặp Hip Thrust Machine / Back Extension.

## Bản 8.5

Dễ đọc, dễ bấm hơn (lớp `V85` ở cuối `app.js`, phần `V8.5` ở cuối `ui.css`). Màu, font và bố cục giữ nguyên.

- Chữ trong app từ 12px, vùng bấm của nút từ 44px. Thêm nút mới thì giữ hai mức này.
- Nút Quay lại: `v85sync()` ghi mỗi màn hình thành một mốc lịch sử, `popstate` mở lại màn hình trước và vị trí cuộn. Đang tập mà lùi thì buổi tập tạm dừng, không mất.
- Trang mới phải đổi `state.page` rồi gọi `render()` để nút Quay lại hoạt động.
- Biểu đồ số đo vẽ bằng khung 360 đơn vị trên điện thoại và 640 trên máy tính, để chữ trục không bị thu nhỏ.
