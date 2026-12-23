# Sổ Toán Metal

Bản dành cho Mac Apple Silicon chạy macOS 26. Mở SoToan Metal.app. Khi dùng **Bút** với **Nét liền**, bấm **Metal** hoặc **Canvas** ở đầu cửa sổ. Cửa sổ hẹp có thể ẩn hai nút. Khi đó, chọn **Cài đặt bút → Bút nét liền** để chuyển qua lại. Lựa chọn được lưu riêng trên máy. Lần mở đầu tiên dùng Metal nếu khả dụng.

## So sánh nét viết

Giữ nguyên màu, độ dày, mức thu phóng và cài đặt ổn định nét. Viết cùng một công thức hai lần, thử một góc nhọn, một vòng nhỏ và một nét dài. So sánh độ bám đầu bút khi đang viết. Khi nhấc bút, cả hai chế độ đều lưu qua cùng một hàm và hiển thị bằng Canvas. Đổi chế độ không sửa nét cũ.

Chế độ Metal nhận chuyển động kéo từ AppKit khi có dữ liệu phù hợp và dùng sự kiện WebKit cho các trường hợp khác. Hai chế độ cùng dùng mã xử lý độ rung, quán tính, áp lực, giữ góc nhọn và dự đoán. Dự đoán chỉ có tác dụng trong lúc viết. Bút đánh dấu, nét đứt, tẩy, hình học và các công cụ khác vẫn dùng đường vẽ ban đầu. Nếu khởi tạo Metal thất bại, ứng dụng dùng Canvas.

## Dữ liệu

Sổ Toán Metal có kho lưu riêng với mã ứng dụng local.sotoan.metal. Từ bản cũ, chọn **Xuất → Tệp sổ có thể sửa** rồi dùng **Mở tệp** trong bản này để nhập bản sao .sotoan. Các bản không đồng bộ. Nên giữ bản sao tệp cho các sổ quan trọng. Bản này ký cục bộ, chưa được Apple công chứng.

## Build and test

From the repository root on an Apple Silicon Mac with macOS 26, Command Line Tools and Node.js installed, run the following commands.

```sh
npm ci
npm run build -- --metal
open "mac-metal/SoToan Metal.app"
npm run test:metal
```

The build patches a temporary copy of the browser sources. Plain `npm run build` continues to build the browser app. Use `npm run zip -- --metal` for a locally signed `SoToan-Metal.zip`.

From `mac-metal/`, `bash build.sh` and `bash test.sh` use the enclosing checkout. An optional first argument selects a different checkout. The build script also accepts an output directory as its second argument.

The smoke test also needs Python 3. It opens an isolated QA app, reads back Metal pixels, compares recorded points from a deterministic pen trace, and exercises AppKit drag input, undo, redo, board storage, fast consecutive strokes and cancellation. Its temporary bundle is removed after the test. The production build excludes the test driver.

WebKit shows a new picture of the page only about 30 times a second while macOS saves power. Glide.mm therefore moves the paper itself while the hand tool or, on a board, the trackpad moves it, by the difference between the hand and the last picture. src/ferry.js tells it how far the page has come. It finds WebKit's layers by name. If a macOS update renames them, panning falls back to the rate of the page, and the smoke test reports it.

The patch targets the current src/main.js. If that file changes, review handwriting.patch before rebuilding. Ink.mm owns the transparent view, the native drag bridge and the geometry cache. Ink.metal shades antialiased round-ended segments. metal.js sends only changed curves and provisional predictions. The original position and pressure filters stay in JavaScript. This build does not guarantee lower latency on every device.
