# Bản cũ còn hơn bản mới chỗ nào

Tệp này do `node tools/phet/compare.mjs` viết ra từ `compare.json`. 81 bản cũ có một bản HTML5 cùng chủ đề:

- 72 bản được thay thế trọn các chức năng chính.
- 9 bản có chức năng chính mà PhET bỏ đi. Sổ Toán viết riêng phần đó.
- 0 bản còn thiếu chức năng chính.

Dưới đây là các khác biệt nhỏ còn lại. Mỗi dòng là một việc riêng, làm lúc nào cũng được.

## J1 Bong bóng và tĩnh điện

So với H155 Bong bóng và tĩnh điện.

- Không có tùy chọn bỏ qua điện tích ban đầu của bong bóng (Ignore Initial Balloon Charge).

## J6 Trạng thái liên kết lượng tử

So với H1279 Trạng thái liên kết lượng tử.

- Hộp thoại cấu hình thế năng bằng số (Configure Potential...) chỉ nằm trong thư mục debug chứ không hiện trên giao diện người dùng bình thường (bản HTML5 chủ yếu chỉnh bằng tay nắm kéo).
- Không có nút thu phóng trục năng lượng (ZoomControl) để thu nhỏ khung nhìn khi mức năng lượng nằm ngoài thang đo.

## J5 Giếng kép và liên kết cộng hoá trị

So với H1279 Trạng thái liên kết lượng tử, J6 Trạng thái liên kết lượng tử.

- Không có tay nắm hay điều khiển dịch mức năng lượng (offset) riêng cho màn Hai giếng (EnergyOffsetControl chỉ nằm ở màn One Well).
- Hộp thoại cấu hình thế năng bằng số (Configure Potential...) chỉ có trong thư mục debug chứ không hiện trên giao diện người dùng bình thường.
- Không có nút thu phóng trục năng lượng (ZoomControl) để thu nhỏ khung nhìn khi mức năng lượng ra ngoài thang đo.

## J109 Tụ điện

So với H207 Tụ điện: phần cơ bản.

- Không có đơn vị cường độ điện trường V/m, và các biểu đồ cột chỉ dùng đơn vị cố định pF, pC, pJ thay vì F, C, J kèm lũy thừa cơ số 10.
- Không có nút thu phóng thang đo (Zoom) trên đồng hồ biểu đồ cột và đầu dò điện trường.

## J13 Điện trường

So với H188 Điện tích và điện trường.

- Bật hoặc tắt hiển thị đóng góp điện trường của riêng từng hạt
- Thanh trượt chỉnh độ mịn (mật độ lưới) của các vectơ điện trường

## J21 Tổng hợp sóng

So với H245 Fourier: Tổng hợp sóng.

- Tùy chọn tự động co giãn trục tung (Auto scale) trên đồ thị sóng tổng ở màn Rời rạc
- Chế độ chọn bài thử thách định sẵn (Preset) trong màn Wave Game thay vì chỉ sinh ngẫu nhiên
- Hệ thống gợi ý từng bước trong Wave Game (cho biết số họa âm và tên họa âm cần khớp trước khi xem đáp án)

## J23 Hiệu ứng nhà kính

So với H244 Hiệu ứng Nhà kính.

- Bộ điều chỉnh số lượng nhiều đám mây thay vì chỉ hộp chọn bật/tắt một đám mây duy nhất
- Hiển thị độ ẩm tương đối của hơi nước (H2O - rel. humidity) trong bảng thành phần khí nhà kính
- Thanh trượt điều chỉnh tốc độ chuyển động của photon (Photon Speed)

## J24 Mô hình Nguyên tử Hydrogen

So với H271 Mô hình nguyên tử Hydrogen, H187 Tán xạ Rutherford.

- Biểu đồ mức năng lượng riêng cho mô hình Hệ Mặt Trời cổ điển (bản HTML5 chỉ có biểu đồ năng lượng cho Bohr, de Broglie, Schrödinger và Thí nghiệm).
- Nhãn đơn vị (eV) ghi trực tiếp trên trục tung của biểu đồ mức năng lượng (bản HTML5 chỉ hiển thị chữ Energy, dù mô hình vẫn tính theo eV).

## F67 Quả cân và lò xo

So với H217 Con lắc lò xo, H226 Con lắc lò xo: Phần cơ bản.

- Treo và so sánh đồng thời 3 lò xo trên cùng một màn hình (bản HTML5 chỉ có màn hình 1 lò xo và 2 lò xo: OneSpringScreenView, TwoSpringScreenView).
- Hai mức tua chậm rõ rệt 1/4 time và 1/16 time (bản HTML5 chỉ có cơ chế SimSpeed chung, không có chuỗi chọn riêng mức 1/4 hay 1/16 thời gian).

## J113 Các kênh trên màng tế bào

So với H275 Vận chuyển qua màng tế bào.

- Nút bật/tắt thủ công Open/Close trực tiếp cho kênh có cổng chung (bản HTML5 đóng/mở kênh có cổng thông qua cơ chế sinh học là gắn/bỏ phối tử hoặc thay đổi điện thế màng mV).
- Nút Clear Particles xóa sạch tất cả hạt ion trong một lần bấm mà vẫn giữ nguyên các kênh đang gắn trên màng (bản HTML5 điều chỉnh thêm/bớt từng loại chất tan qua SoluteControl).

## J52 Sóng âm

So với J52 Sóng âm.

- Bản cũ có ô Octave thêm một âm cao gấp đôi; bản HTML5 không có.

## F57 Số học

So với H179 Số học.

- Không thấy mục đếm riêng số câu trả lời sai (number wrong) trên giao diện điểm số.
- Không thấy chỉ số tốc độ làm bài theo đơn vị điểm trên phút (score/minute) khi tổng kết.
- Không thấy nút End để chủ động kết thúc lượt chơi giữa chừng và xem bảng điểm tổng kết ngay.

## J115 Khúc xạ ánh sáng

So với H180 Khúc xạ ánh sáng.

- Nút phóng to/thu nhỏ thước đo góc trong màn More Tools.

## F58 Quang phổ của vật đen

So với H227 Quang phổ của thể đen.

- Công cụ thước đo (ruler) bật/tắt để đo trực tiếp trên đồ thị (bản HTML5 thay bằng hiển thị giá trị đỉnh Graph Values).
- Mốc nhiệt độ tham chiếu của lò nướng (oven) trên nhiệt kế (bản HTML5 giữ Trái Đất, Bóng đèn, Mặt Trời và thêm sao Sirius A).

## J4 Cấu trúc vùng năng lượng

So với H1279 Trạng thái liên kết lượng tử, J6 Trạng thái liên kết lượng tử.

- Lựa chọn riêng giếng thế 3D Coulomb (L=0) tách biệt với 1D Coulomb (bản HTML5 chỉ có một mục Coulomb).
- Hộp thoại Configure Potential để nhập trực tiếp thông số giếng thế (bản HTML5 chỉ để hộp thoại này trong thư mục debug).
- Nút phóng to/thu nhỏ thang trục năng lượng (ZoomControl) để xem các mức năng lượng vượt khung đồ thị.

## F59 Điện tích và điện trường

So với H188 Điện tích và điện trường.

- Thước dây ở bản cũ đo trực tiếp theo đơn vị mét (m), trong khi bản HTML5 hiển thị theo xentimét (cm).

## F108 Va chạm

So với H237 Va chạm.

- Không có tùy chọn bật/tắt âm thanh khi các quả bóng va chạm.
- Ở chế độ 2D không thể vừa chỉnh độ đàn hồi về 0% (va chạm hoàn toàn không đàn hồi) vừa tự do thêm/bớt số bóng như bản cũ vì màn Explore 2D tắt mức 0% còn màn Inelastic không có bộ chọn số bóng.

## F60 Vẽ đồ thị theo thực nghiệm

So với H235 Vẽ đường cong thực nghiệm.

- Hộp giải thích thống kê chi-bình phương rút gọn không còn các nhãn đánh giá định tính theo vùng màu (poor fit / good fit / fit too good).

## J15 Công viên trượt ván.

So với H238 Công viên ván trượt.

- Không có chức năng sao chép/lưu ảnh chụp nhiều đồ thị Năng lượng theo Vị trí (Copy / save #) để so sánh các lần chạy.
- Không có hộp chọn bật/tắt riêng phần nhiệt năng trong biểu đồ tròn (with Thermal).
- Không có thanh chỉnh liên tục mức độ bám đường trượt (Stickiness), bản HTML5 chỉ có nút bật/tắt Stick to Track.

## F65 Quang hình

So với H246 Quang hình.

- Không thể kéo di chuyển thấu kính; bản HTML5 cố định quang cụ tại gốc tọa độ (0,0) nên chỉ kéo được vật, màn chắn và thước đo.
- Không dùng đơn vị mét (m) cho bán kính cong và đường kính thấu kính; bản HTML5 chuyển toàn bộ sang đơn vị xăng-ti-mét (cm).

## J111 Lực hấp dẫn và quỹ đạo

So với H191 Lực hấp dẫn và quỹ đạo.

- Đơn vị khoảng cách theo nghìn dặm (thousand miles) không còn, bản HTML5 chỉ dùng đơn vị kilômét.

## J25 Tính chất của chất khí

So với H228 Tính chất của chất khí.

- Thước đo kéo tự do (Ruler) không còn; bản HTML5 thay bằng mũi tên hiển thị chiều rộng buồng (Width theo nm) và vạch chia (Scale ở màn Diffusion).
- Tùy chọn chỉnh thời gian lấy trung bình (Averaging Time) không còn; bản HTML5 cố định chu kỳ cập nhật áp suất (0,75 ps) và biểu đồ (1 ps), chỉ cho chỉnh Sample Period cho bộ đếm va chạm.

## J119 Hình dạng phân tử

So với H170 Hình dạng phân tử.

- Bản cũ ghi góc lớn hơn hoặc nhỏ hơn một số khi cặp electron tự do ép góc liên kết; bản HTML5 không có chữ này.

## J125 Hình dạng phân tử: Những điều cơ bản

So với H171 Hình dạng phân tử: phần cơ bản, H170 Hình dạng phân tử.

- Bản cũ ghi góc lớn hơn hoặc nhỏ hơn một số khi cặp electron tự do ép góc liên kết; bản HTML5 không có chữ này.

## F68 Thái Dương Hệ của tôi

So với H256 Thái dương hệ.

- Không còn dùng hệ đơn vị tùy ý tự đặt (bản HTML5 cố định đơn vị vật lý AU, năm, km/s, 10^28 kg và giới hạn dải khối lượng người dùng nhập nên không nhập y nguyên số liệu bài tập Flash cũ).

## J88 Chọn lọc tự nhiên

So với H239 Chọn lọc tự nhiên.

- Tính trạng chiều dài đuôi (đuôi ngắn / đuôi dài) không còn trong bản HTML5 mà được thay bằng tính trạng tai (tai thẳng / tai cụp) với cùng vai trò tính trạng trung tính.

## F70 Phòng thí nghiệm Con lắc đơn

So với H204 Con lắc.

- Mức làm chậm thời gian thứ hai (1/16 tốc độ thực) ngoài một chế độ Slow duy nhất

## J38 Thang đo pH

So với H173 Thang đo pH.

- Mẫu dung dịch bia (beer) không còn trong danh sách dung dịch có sẵn (bản mới thay bằng Chicken Soup và Orange Juice)

## F71 Xác suất Plinko

So với H190 Xác suất Plinko.

- Không có nút bật/tắt chế độ tự động chia tỉ lệ trục tung (auto-scale) cho biểu đồ tần suất.

## F72 Chuyển động của đạn tử

So với H203 Chuyển động của đạn tử.

- Không có vật mẫu bóng bowling (bowlingball) trong danh sách đạn có sẵn.
- Không có thông báo hoặc cơ chế hiển thị va chạm (Collision!) giữa các vật bắn.
- Không có tùy chọn bật/tắt âm thanh bắn trong bản HTML5 này.

## J42 Giao thoa sóng lượng tử

So với H1276 Giao thoa sóng lượng tử.

- Thiếu chế độ hiển thị phần ảo (Imaginary Part) của hàm sóng; bản HTML5 chỉ có biên độ và phần thực.
- Thiếu tùy chọn khe nghịch đảo (Anti-Slits / vật cản thay cho khe hở).
- Thiếu tùy chọn bật/tắt rào chắn khe dạng hấp thụ (Absorbing Barriers).
- Không chỉnh được vị trí dọc của tấm khe ngay trong vùng sóng ở màn High Intensity và Single Particles (chỉ có chỉnh khoảng cách màn trên màn Experiment).
- Thiếu chế độ tự động phát hiện (Autodetect) và lặp phát hiện (Repeat Detect) cho đầu dò; bản HTML5 chỉ cho bấm phát hiện thủ công.
- Thiếu tùy chọn làm mờ dần (Fade) các vết va chạm trên màn hứng theo thời gian.
- Thiếu tùy chọn hiển thị giá trị kỳ vọng vị trí của hàm sóng.

## J89 Chất phản ứng, Sản phẩm và Chất dư

So với H174 Chất phản ứng, Sản phẩm và Chất dư.

- Không còn thanh biểu đồ cột nhỏ (HistogramBarNode) hiển thị trực quan số lượng bên cạnh các ô số.

## J47 Tán xạ Rutherford

So với H187 Tán xạ Rutherford.

- Đơn vị picômét (pm) cho thang đo nguyên tử, bản HTML5 hiển thị theo mét ({0} m)
- Đơn vị femtômét (fm) cho thang đo hạt nhân, bản HTML5 hiển thị theo mét ({0} m)

## J81 Tương tác nguyên tử

So với H189 Tương tác nguyên tử.

- Nút dừng nguyên tử tại chỗ (Stop Atom) riêng biệt; bản HTML5 chỉ giữ nút đưa nguyên tử về (Return Atom) cùng điều khiển tạm dừng chung

## J82 Các trạng thái của vật chất

So với H193 Trạng thái của vật chất.

- Nút dừng nguyên tử tại chỗ (Stop Atom) riêng trên màn hình tương tác; bản HTML5 chỉ giữ nút Return Atom

## J56 Giao thoa sóng

So với H225 Giao thoa sóng.

- Hiển thị mũi tên vectơ điện trường (Vectors) thay cho đường cong (Curve) trên đồ thị sóng ánh sáng.
- Điều khiển xoay góc nhìn 3D liên tục cho mặt nước (Rotate View) thay vì chỉ chuyển đổi hai góc nhìn cố định trên xuống và nhìn ngang.
- Tùy chọn phóng to các hạt không khí trong chế độ hiển thị hạt sóng âm.
- Hiển thị giá trị độ lớn dạng số trên đầu dò sóng (Display Readout / Magnitude) và thêm/xóa nhiều đầu dò độc lập thay vì máy đo 2 đầu dò cố định.
- Nút xóa sóng hiện tại trên mặt phẳng (Clear Wave) mà không đặt lại toàn bộ thiết lập.
- Đơn vị mét (m) cho thang đo khoảng cách (bản HTML5 chỉ dùng cm, mm, nm).
