# Sổ Toán

Sổ tay Toán học ngoại tuyến cho Windows và macOS. Bạn có thể mở đề PDF, viết lời giải bằng bút, dựng hình không gian và vẽ đồ thị ngay trên cùng một trang. Sổ tự lưu trên máy, không cần tài khoản.

![Trang bài tập về đường trung bình trong hình chóp với thanh công cụ viết và danh sách trang](Giao-dien.png)

## Bắt đầu

**Đã có bản đóng gói?** Bạn không cần cài Node.js.

| Hệ điều hành | Cách mở |
| --- | --- |
| [Windows x64](HUONG-DAN.txt) | Giải nén toàn bộ `SoToan-Windows.zip`, giữ `SoToan.exe` cạnh thư mục `app` rồi chạy `SoToan.exe`. Cần Microsoft Edge. |
| [macOS 11 trở lên](HUONG-DAN-MAC.txt) | Giải nén `SoToan-Mac.zip`, kéo `SoToan.app` vào **Applications** rồi mở ứng dụng. Cần Chrome, Edge, Brave hoặc Chromium. Safari chưa được hỗ trợ. |

**Vừa tải bằng Code → Download ZIP trên GitHub?** Đây là mã nguồn. Hãy giải nén rồi làm theo [hướng dẫn dựng ứng dụng](#build) để tạo bản chạy trên máy của bạn.

## Thử với một bài toán

1. Mở sổ mẫu, chọn **Chọn** rồi nhấn vào hình chóp ở trang đầu. Bật **Xoay** và kéo hình để quan sát các cạnh khuất.
2. Tắt **Xoay**, kéo đỉnh S và xem hai trung điểm M, N di chuyển theo. Để dựng thêm một điểm, chọn **Dựng → Trung điểm** rồi chạm vào hai đỉnh.
3. Chuyển sang **Bút** để viết lời giải. Trong **Cài đặt → Bút**, chỉnh độ mượt từ 0 đến 100% hoặc bật **Giữ góc nhọn** trong mục **Ổn định nét**.
4. Cuộn xuống cuối sổ để tự thêm một trang cùng kiểu giấy, hoặc nhấn **+** để chèn trang ngay sau trang đang viết. Mở **Đồ thị** và nhập `x^2 - 2x - 3; x + 1` để vẽ hai hàm trên cùng hệ trục. Dùng **Công thức** để chèn LaTeX, ví dụ `\frac{-b\pm\sqrt{b^2-4ac}}{2a}`.

Để giải đề có sẵn, chọn **Mở tệp** rồi chọn PDF. Sổ Toán tạo một sổ mới và giữ nguyên tệp gốc. Bạn có thể viết, tô sáng, chèn ảnh và dùng bút laser khi trình chiếu.

## Ghi chú cạnh tài liệu

Nhấn **Chia đôi** cạnh dấu **+** trên hàng tab, hoặc dùng `Ctrl + \` trên Windows và `⌘ + \` trên Mac. Nhấn lại để về một khung. Nút này có trong cả giao diện đầy đủ và đơn giản.

- Khi có hai sổ thường đang mở, ứng dụng đặt chúng cạnh nhau. Nếu có nhiều sổ để chọn, bạn chọn sổ bên phải.
- Nếu chỉ mở một sổ thường, bạn có thể chọn PDF để đọc cạnh trang viết. Trong sổ PDF, nút này mở ghi chú của tài liệu. Bảng vô hạn cũng mở được PDF bên cạnh như vậy.

![Sổ Toán mở đề hình học bên trái, bên phải đang chèn bốn dòng vào bài giải](Ghi-chu.png)

- Kéo một tệp PDF từ máy thả vào trang để mở PDF và vùng viết cạnh nhau. Trên màn hình hẹp, PDF nằm phía trên. Nếu đang đọc một sổ PDF, chọn **Tùy chọn trang → Sổ ghi chú cho PDF này** để mở một sổ **Ghi chú** riêng, giữ nguyên các nét trên sổ gốc.
- Khi chia đôi, kéo bằng ngón tay, bút hoặc chuột trên trang PDF để di chuyển tài liệu. Không cần chọn công cụ bàn tay. Bên ghi chú vẫn dùng bút đang chọn. Muốn viết trực tiếp lên PDF, hãy mở riêng sổ PDF.
- Kéo một tab xuống nửa trang để đặt hai sổ cạnh nhau. Các trang giấy thường ở cả hai bên đều viết được. Nhấn tab khác để xem riêng, nhấn lại tab đôi để trở về hai bên.
- Kéo vạch giữa để chỉnh tỉ lệ. Hai bên cuộn riêng theo mặc định. Chỉ bật **Đồng bộ** khi muốn chuyển trang cùng nhau. Dùng nút mở rộng để xem riêng tài liệu, hoặc **×** để dành toàn bộ chỗ cho trang viết. Chọn **Tùy chọn trang → Hiện PDF đi kèm** để hiện lại PDF.
- Chọn **Cắt vùng**, kéo khoanh phần đề bài hoặc hình minh họa, rồi kéo vùng vừa chọn lên giấy. Bạn cũng có thể nhấn **Chèn**. Ảnh có thể di chuyển, đổi cỡ và xóa như ảnh thường.
- Dùng **Xuất → Tệp sổ có thể sửa** để mang cả PDF tham chiếu và ghi chú sang máy khác. Xuất PDF từ sổ ghi chú chỉ lấy các trang viết và các ảnh đã chèn.

## Phòng thí nghiệm

Nhấn **Thí nghiệm** để mở một mô phỏng cạnh trang viết, chạy hoàn toàn ngoại tuyến. Bạn ghi số liệu, chèn hình hoặc bảng vào trang, viết lên hình đang đứng yên, rồi mở lại đúng thí nghiệm với các thông số cũ từ hình đã chèn.

Có 184 mô phỏng. 131 bài dựng từ mã nguồn mở của [PhET Interactive Simulations](https://phet.colorado.edu), University of Colorado Boulder, và đã được sửa đổi cho Sổ Toán. 53 bài còn lại (`labs/own`) viết riêng cho Sổ Toán, thay các bản Java và Flash cũ của PhET không còn chạy được hoặc bù chức năng mà bản mới bỏ đi. PhET không bảo trợ hay xác nhận ứng dụng này. Phần lớn theo GPL-3.0, một số theo MIT. Tệp `app/labs/LICENSES.txt` ghi commit nguồn và giấy phép của từng bài.

## Máy tính khoa học

Nhấn **Máy tính** để mở một máy tính khoa học nổi trên trang, phím nằm đúng vị trí như loại máy học sinh trung học ở Việt Nam hay dùng. Phân số, căn và tích phân hiện như trong sách, kết quả giữ dạng phân số hoặc căn. **MENU** có phương trình, hệ phương trình, bất phương trình, bảng giá trị, số phức, thống kê, ma trận và véc-tơ.

Các phím vừa bấm hiện thành hàng bên dưới. Nhấn ▶ để máy bấm lại từng phím thật chậm cho cả lớp theo dõi, hoặc chèn hàng phím và phép tính vào trang viết. Máy tính này viết riêng cho Sổ Toán để dạy và tự học, không phải sản phẩm của hãng sản xuất máy tính nào.

## Chèn chỗ trống giữa hai dòng

Chọn **Giãn dòng** rồi kéo xuống giữa hai dòng để viết thêm, hoặc kéo lên để thu khoảng trống. Trên màn hình cảm ứng, bạn có thể tách hoặc chụm hai ngón trong chế độ này. Quan sát phần tô màu rồi thả để áp dụng. **Esc** hủy khi đang kéo. Sau khi thả, dùng **Ctrl + Z** trên Windows hoặc **⌘ Z** trên Mac để hoàn tác.

Ứng dụng di chuyển cả cụm nét, chữ, công thức và hình nằm cùng hàng. Phần dư sang trang tiếp theo, tự thêm trang nếu cần. Trang mới vẫn gắn với cùng slide. Nền PDF đứng yên. Hai công cụ này dành cho sổ có trang, không áp dụng cho bảng vô hạn.

## Chia sẻ giữa Windows và Mac

| Bạn muốn | Chọn trong menu **Xuất** |
| --- | --- |
| Gửi cho bạn bè để viết tiếp hoặc sao lưu | **Tệp sổ có thể sửa** (`.sotoan`) |
| Gửi toàn bộ bài giải để đọc hoặc in | **PDF toàn bộ sổ** |
| Chia sẻ riêng trang đang xem | **Ảnh PNG trang này** |

Người nhận chọn **Mở tệp** và chọn tệp `.sotoan`. Mỗi lần nhập tạo một bản riêng. Nếu hai người cùng làm một bài, hãy lần lượt gửi lại bản mới nhất vì ứng dụng chưa đồng bộ hoặc hợp nhất thay đổi theo thời gian thực.

**Nên xuất bản sao `.sotoan` trước khi chuyển máy hoặc xóa dữ liệu trình duyệt.** PDF xuất ra chứa ảnh của từng trang, không giữ các đối tượng để chỉnh sửa, lớp văn bản tìm kiếm hay liên kết của PDF gốc.

<details>
<summary>Sổ tự lưu ở đâu?</summary>

Ứng dụng lưu sổ bằng IndexedDB trong hồ sơ trình duyệt riêng của trình khởi chạy.

- Windows — `%LOCALAPPDATA%\SoToan\DuLieu`
- macOS — `~/Library/Application Support/SoToan/DuLieu`

Mở trực tiếp `app/index.html` trong một hồ sơ trình duyệt khác có thể hiện danh sách sổ khác. Hãy mở lại bằng trình khởi chạy quen dùng trước khi kết luận sổ bị mất.

</details>

<a id="build"></a>
## Dựng ứng dụng từ mã nguồn

Cài [Node.js](https://nodejs.org/) kèm npm. Nên dùng Node.js 22.3 trở lên. Mở Terminal hoặc PowerShell trong thư mục chứa `package.json`.

Nếu dùng Git, bạn có thể tải mã nguồn bằng hai lệnh sau. Bỏ qua bước này nếu đã giải nén mã nguồn.

```sh
git clone https://github.com/phucl1547-web/SoToan.git
cd SoToan
```

Sau khi tải mã nguồn, chạy `npm ci` một lần. Trên Mac, chạy thêm `npm install --prefix chromium` một lần để tải Chromium cho ứng dụng (khoảng vài trăm MB).

| Nền tảng | Lệnh | Kết quả |
|---|---|---|
| Windows x64 | `npm run build` hoặc `.\build.ps1` | `SoToan.exe` và thư mục `app` |
| macOS | `npm run build` | `chromium/Sổ Toán.app`, có Chromium riêng |
| macOS, chỉ để ghi chép | `npm run build -- --notes` | `chromium/Sổ Toán Ghi chép.app`, không có Phòng thí nghiệm |
| macOS, mở bằng Chrome hoặc Edge | `npm run build -- --browser` | `SoToan.app` |
| macOS, hồ sơ trình duyệt riêng | `npm run build -- --beside` | `SoToan Nhanh.app` |
| Chỉ dựng phần web | `npm run build:web` | `app/index.html` |

### macOS

Mở `chromium/Sổ Toán.app` hoặc kéo ứng dụng vào **Applications**. Ứng dụng có biểu tượng và cửa sổ riêng, không cần Chrome. `SoToan.app` nhẹ hơn nhưng cần Chrome, Edge hoặc Brave. Mỗi bản có kho sổ riêng, trừ Sổ Toán và Sổ Toán Ghi chép: hai bản này dùng chung sổ và cài đặt, nên mỗi lúc chỉ mở được một bản. Muốn chuyển sổ giữa các bản, hãy xuất tệp `.sotoan` rồi mở tệp đó trong bản đích.

Chạy `npm run zip` để tạo `SoToan-Mac.zip`, chứa bản dùng trình duyệt. Xem [hướng dẫn dành cho Mac](HUONG-DAN-MAC.txt) về lần mở đầu tiên.

### Windows

Cần trình biên dịch C# của .NET Framework 4.x trên Windows x64 và trình duyệt Microsoft Edge. Chạy `.\SoToan.exe` sau khi dựng. Giữ thư mục `app` cạnh tệp này.

Chạy `npm run zip` để tạo `SoToan-Windows.zip` có cả chương trình, thư mục `app` và hướng dẫn. Lệnh `npm run zip:mac` vẫn tạo được gói trình duyệt cho Mac trên Windows.

### Chạy trong trình duyệt

Sau khi chạy `npm run build:web`, mở `app/index.html` bằng Chrome hoặc Edge. Không cần khởi động máy chủ.

### Dựng Phòng thí nghiệm

Các gói mô phỏng đã dựng nằm sẵn trong `app/labs`, tải mã về và dựng ứng dụng là dùng được ngay. Chỉ cần dựng lại khi sửa mô phỏng, và khi đó cần Git, mạng, Edge và khoảng 6 GB trống cho lần đầu.

```sh
npm ci
npm install --no-save playwright
npm run labs
```

Lệnh tải mã PhET đúng các commit trong `labs/sources.lock.json` vào `labs/.work`, dựng gói vào `app/labs`, mở thử từng mô phỏng rồi kiểm danh mục. Chạy lại thì làm tiếp từ phần đã có. Thêm tên để chỉ dựng vài bài, ví dụ `npm run labs -- ohms-law`. Trạng thái từng bài nằm trong `labs/progress.json`. `labs/compare.json` ghi bản cũ nào được bản nào thay, và `labs/CON-THIEU.md` liệt kê các khác biệt nhỏ còn lại.

Sửa nhỏ thì không cần dựng lại tất cả, cũng không cần 6 GB:

- Sửa `src/labs/adapter.js`, mô phỏng trong `labs/own`, danh mục hay cấp học (`labs/levels.json`): `node tools/phet/repack.mjs`.
- Sửa mã của PhET trong `labs/patches.mjs`, số liệu trong `labs/fields.json` hay chữ trong `labs/vi.json`: `npm install --no-save @swc/core@1.10.1`, `node tools/phet/mend.mjs`, rồi `node tools/phet/repack.mjs`.
- Bấm và kéo thử từng màn hình rồi xem hình có bị nhoè, sót hay lỗi không: chép `app/labs` ra chỗ khác, chạy `node tools/phet/repack.mjs <bản chép> --keep`, rồi `node tools/phet/play.cjs <bản chép> <thư mục kết quả> 1/1 <tên>`.

## Kiểm thử

Các bài kiểm thử giao diện dùng Playwright và Microsoft Edge. Sau `npm ci`, chạy trong thư mục dự án:

```sh
npm install --no-save playwright
npm run build:web
npm test
```

`npm test` kiểm tra mã nguồn, hình học, đồ thị, xử lý nét bút, lưu sổ và giao diện trong tối đa năm phút. Trên Mac, sau `npm run build`, chạy thêm `npm run test:chromium` để thử ứng dụng trong kho dữ liệu riêng. `npm run test:mac-zip` kiểm tra gói `SoToan-Mac.zip` sau `npm run zip:mac`. Việc mở ứng dụng trên máy thật cần được kiểm tra riêng.

Cấu trúc mã nguồn, cách tìm lỗi và cách thêm tính năng: [DEVELOP.md](DEVELOP.md) (tiếng Anh).

Xem thêm [hướng dẫn sử dụng và phím tắt](HUONG-DAN.txt) · [hướng dẫn macOS](HUONG-DAN-MAC.txt).
