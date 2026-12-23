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

WebKit draws nothing for a `backdrop-filter` with an SVG lens, which is how Chromium bends the rim of the liquid glass. Glass.mm finds the backdrop layers that WebKit makes for the panes and puts Core Animation's own lens (`displacementMap`) and a blur that spares the rim in them, with the map from `src/gear.js`. The window server then bends the light by itself, and the page draws nothing. These filters and the names of the layers are not public. If they are not found, `src/glass.js` draws the rim on a canvas, as it does in Safari. The smoke test checks both ways.

The patch targets the current src/main.js. If that file changes, review handwriting.patch before rebuilding. Ink.mm owns the transparent view, the native drag bridge and the geometry cache. Ink.metal shades antialiased round-ended segments. metal.js sends only changed curves and provisional predictions. The original position and pressure filters stay in JavaScript. This build does not guarantee lower latency on every device.

`npm run test:split` puts a PDF, a notebook and a board side by side in every order in the real app, with the frame on either side, and works in each half with AppKit mouse, trackpad and key events. It prints a matrix. It takes about 15 minutes. The window may stay in the background, and the real mouse does not reach it. `split.sh .. '[["pair","pdf","board","right"]]'` does a part. The steps are in `split-audit/scenario.js`, which `panes.test.cjs` also runs in Edge.

While two books stand side by side, live ink is drawn by the Metal layer in both halves. The main window numbers the strokes, knows which half each belongs to and clips it to that half. `split.sh .. hard` tests what may go wrong while a stroke is being written.

WebKit reports a drawing tablet as a mouse without any force. Ink.mm therefore tells the page how hard the pen is pressed, for every pen and with Metal or Canvas. `split.sh .. force` tests it with simulated tablet events. No physical tablet is part of the tests.

On a board the finished picture is moved and enlarged by its layer. It is drawn again only when its margin is used up or the zoom rests. The smoke test compares it with a full redraw.

`npm run test:quit` quits the app right after a stroke in either half and checks that it is on the disk after the next start.
