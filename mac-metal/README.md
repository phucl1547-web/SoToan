# Sổ Toán Metal

Bản dành cho Mac Apple Silicon chạy macOS 26. Mở SoToan Metal.app. Khi dùng **Bút** với **Nét liền**, bấm **Metal** hoặc **Canvas** ở đầu cửa sổ. Cửa sổ hẹp có thể ẩn hai nút. Khi đó, chọn **Cài đặt bút → Bút nét liền** để chuyển qua lại. Lựa chọn được lưu riêng trên máy. Lần mở đầu tiên dùng Metal nếu khả dụng.

## So sánh nét viết

Giữ nguyên màu, độ dày, mức thu phóng và cài đặt ổn định nét. Viết cùng một công thức hai lần, thử một góc nhọn, một vòng nhỏ và một nét dài. So sánh độ bám đầu bút khi đang viết. Khi nhấc bút, cả hai chế độ đều lưu qua cùng một hàm và hiển thị bằng Canvas. Đổi chế độ không sửa nét cũ.

Chế độ Metal nhận chuyển động kéo từ AppKit khi có dữ liệu phù hợp và dùng sự kiện WebKit cho các trường hợp khác. Hai chế độ cùng dùng mã xử lý độ rung, quán tính, áp lực, giữ góc nhọn và dự đoán. Dự đoán chỉ có tác dụng trong lúc viết. Bút đánh dấu, nét đứt, tẩy, hình học và các công cụ khác vẫn dùng đường vẽ ban đầu. Nếu khởi tạo Metal thất bại, ứng dụng dùng Canvas.

## Dữ liệu

Sổ Toán Metal có kho lưu riêng với mã ứng dụng local.sotoan.metal. Từ bản cũ, chọn **Xuất → Tệp sổ có thể sửa** rồi dùng **Mở tệp** trong bản này để nhập bản sao .sotoan. Các bản không đồng bộ. Nên giữ bản sao tệp cho các sổ quan trọng. Bản này ký cục bộ, chưa được Apple công chứng.

## Build and test

This folder is an add-on for the existing SoToan checkout. It needs macOS 26, Command Line Tools, Node.js and the dependencies already installed in that checkout. It builds in a temporary copy. The original web sources and launcher are untouched.

Run from this directory. The first argument is the checkout root and the optional second argument is the output directory.

```sh
bash build.sh "$HOME/Documents/phucl/SoToan"
bash test.sh "$HOME/Documents/phucl/SoToan"
```

The smoke test also needs Python 3. It opens an isolated QA app, reads back Metal pixels, compares recorded points from a deterministic pen trace, and exercises AppKit drag input, undo, redo, board storage, fast consecutive strokes and cancellation. Its temporary bundle is removed after the test. The production build excludes the test driver.

The patch targets the current src/main.js. If that file changes, review handwriting.patch before rebuilding. Ink.mm owns the transparent view, the native drag bridge and the geometry cache. Ink.metal shades antialiased round-ended segments. metal.js sends only changed curves and provisional predictions. The original position and pressure filters stay in JavaScript. This build does not guarantee lower latency on every device.
