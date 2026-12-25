# Vibuff

App nhật ký tập gym, ăn uống và số đo cơ thể. Trước đây tên là VitalFit (kho `vitalfit-health`).

Các tên nội bộ như `VITALFIT_CONFIG`, khóa localStorage `vitalfit…` và project Supabase `vitalfit-neon` được giữ nguyên để không mất dữ liệu và phiên đăng nhập.

## Bản 8.1

- `ui.css`, `training.svg`, `fonts/`: giao diện 8.x và font lưu sẵn, nạp sau `styles.css`.
- `anatomy/`: mô hình cơ thể 3D. `viewer.js` là mã nguồn, app chỉ tải `viewer.bundle.js` khi mở trang Cơ thể. Sửa `viewer.js` xong chạy: `esbuild anatomy/viewer.js --bundle --target=es2020 --minify --outfile=anatomy/viewer.bundle.js`.
- `extraMeasurements: true` trong `config.js` bật ô vòng vai, đùi, bắp chân. Chỉ bật khi bảng `body_measurements` có đủ ba cột đó.
