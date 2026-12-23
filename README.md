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
3. Chuyển sang **Bút** để viết lời giải. Trong **Cài đặt bút**, chỉnh độ mượt từ 0 đến 100% hoặc bật **Giữ góc nhọn** trong phần ổn định nét nâng cao.
4. Cuộn xuống cuối sổ để tự thêm một trang cùng kiểu giấy. Nhấn **+** nếu muốn chèn trang ngay sau trang đang viết. Mở **Đồ thị** và nhập `x^2 - 2x - 3; x + 1` để vẽ hai hàm trên cùng hệ trục. Dùng **Công thức** để chèn LaTeX, ví dụ `\frac{-b\pm\sqrt{b^2-4ac}}{2a}`.

Để giải đề có sẵn, chọn **Mở tệp** rồi chọn PDF. Sổ Toán tạo một sổ mới và giữ nguyên tệp gốc. Bạn có thể viết, tô sáng, chèn ảnh và dùng bút laser khi trình chiếu.

## Ghi chú cạnh tài liệu

Nhấn **Chia đôi** cạnh dấu **+** trên hàng tab, hoặc dùng `Ctrl + \` trên Windows và `⌘ + \` trên Mac. Nhấn lại để về một khung. Nút này có trong cả giao diện đầy đủ và đơn giản.

- Khi có hai sổ thường đang mở, ứng dụng đặt chúng cạnh nhau. Nếu có nhiều sổ để chọn, bạn chọn sổ bên phải.
- Nếu chỉ mở một sổ thường, bạn có thể chọn PDF để đọc cạnh trang viết. Trong sổ PDF, nút này mở ghi chú của tài liệu.

![Sổ Toán mở đề hình học bên trái, bên phải đang chèn bốn dòng vào bài giải](Ghi-chu.png)

- Kéo một tệp PDF từ máy thả vào trang để mở PDF và vùng viết cạnh nhau. Trên màn hình hẹp, PDF nằm phía trên. Nếu đang đọc một sổ PDF, chọn **Tùy chọn trang → Sổ ghi chú cho PDF này** để mở một sổ **Ghi chú** riêng, giữ nguyên các nét trên sổ gốc.
- Kéo một tab xuống nửa trang để đặt hai sổ cạnh nhau, viết ở cả hai bên. Nhấn tab khác để xem riêng, nhấn lại tab đôi để trở về hai bên.
- Kéo vạch giữa để chỉnh tỉ lệ. Hai bên cuộn riêng theo mặc định. Chỉ bật **Đồng bộ** khi muốn chuyển trang cùng nhau. Dùng nút mở rộng để xem riêng tài liệu, hoặc **×** để dành toàn bộ chỗ cho trang viết. Chọn **Tùy chọn trang → Hiện PDF đi kèm** để hiện lại PDF.
- Chọn **Cắt vùng**, kéo khoanh phần đề bài hoặc hình minh họa, rồi kéo vùng vừa chọn lên giấy. Bạn cũng có thể nhấn **Chèn**. Ảnh có thể di chuyển, đổi cỡ và xóa như ảnh thường.
- Dùng **Xuất → Tệp sổ có thể sửa** để mang cả PDF tham chiếu và ghi chú sang máy khác. Xuất PDF từ sổ ghi chú chỉ lấy các trang viết và các ảnh đã chèn.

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

### macOS

```sh
npm ci
npm run build
open SoToan.app
```

Có thể kéo `SoToan.app` vào **Applications**. Để gửi cho người khác, chạy `npm run zip` để tạo `SoToan-Mac.zip`. Máy nhận sẽ chặn ứng dụng tải về ở lần mở đầu, cách mở có trong [hướng dẫn dành cho Mac](HUONG-DAN-MAC.txt) kèm trong tệp zip.

### Windows

Cần PowerShell và trình biên dịch C# của .NET Framework 4.x trên Windows x64.

```powershell
npm ci
.\build.ps1
.\SoToan.exe
```

Để gửi bản Windows cho người khác, nén `SoToan.exe`, thư mục `app` và `HUONG-DAN.txt` cùng nhau.

### Chạy trong trình duyệt

Sau khi cài các thư viện bằng `npm ci`, chạy `npm run build` rồi mở `app/index.html` bằng Chrome hoặc Edge. Không cần khởi động máy chủ.

## Kiểm thử

Các bài kiểm thử giao diện dùng Playwright và Microsoft Edge. Sau `npm ci`, chạy các lệnh sau trong thư mục dự án.

```sh
npm install --no-save playwright
npm run zip
npm test
node mac.test.cjs
```

`npm test` kiểm tra hình học, đồ thị, xử lý nét bút, lưu sổ và quy trình nhập xuất tệp. `node mac.test.cjs` kiểm tra cấu trúc gói Mac và mô phỏng phím tắt macOS trong Edge. Việc mở ứng dụng trên máy Mac thật cần được kiểm tra riêng.

Xem thêm [hướng dẫn sử dụng và phím tắt](HUONG-DAN.txt) · [hướng dẫn macOS](HUONG-DAN-MAC.txt).
