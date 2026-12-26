const vi={
  Calculate:'Tính toán',Complex:'Số phức','Base-N':'Hệ cơ số',Matrix:'Ma trận',Vector:'Véc-tơ',Statistics:'Thống kê',
  Distribution:'Phân phối',Table:'Bảng giá trị','Equation/Func':'Phương trình/Hàm',Inequality:'Bất phương trình',
  Verify:'Kiểm chứng',Ratio:'Tỉ lệ','Input/Output':'Nhập/Xuất','Angle Unit':'Đơn vị góc','Number Format':'Dạng số',
  'Engineer Symbol':'Ký hiệu kĩ thuật','Fraction Result':'Kết quả phân số','Recurring Dec':'Số tuần hoàn',
  'Decimal Mark':'Dấu thập phân','Digit Separator':'Tách chữ số',Language:'Ngôn ngữ',Contrast:'Độ tương phản',
  Degree:'Bậc',Radian:'Radian',Gradian:'Gradian',On:'Bật',Off:'Tắt',Dot:'Chấm',Comma:'Phẩy',
  'Degree?':'Bậc mấy?','Number of':'Bao nhiêu','Unknowns?':'ẩn?','    Unknowns?':'ẩn?','Select 2~4':'Chọn 2~4','Local Max of':'Cực đại của','Local Min of':'Cực tiểu của',
  'Max of y=':'GTLN: y=','Min of y=':'GTNN: y=','Simul Equation':'Hệ phương trình',Polynomial:'Đa thức',Unknowns:'Số ẩn','Select Type':'Chọn loại',
  'No Solution':'Vô nghiệm','Infinite Solution':'Vô số nghiệm','No Real Roots':'Không có nghiệm thực',
  'All Real Numbers':'Mọi số thực','Table Range':'Phạm vi bảng',' Start:':' Từ  :',' End  :':' Đến :',' Step :':' Bước:',
  'Hyperbolic Func':'Hàm hyperbol','Real Part':'Phần thực','Imaginary Part':'Phần ảo',Conjugate:'Liên hợp',Argument:'Đối số',
  Reset:'Đặt lại','Setup Data':'Dữ liệu cài đặt',Memory:'Bộ nhớ','Initialize All':'Khởi tạo tất cả',Complete:'Hoàn tất',
  '[AC] Cancel':'[AC] Hủy','[=] Yes':'[=] Có','[AC]  :Cancel':'[AC]  :Hủy','[◀][▶]:Goto':'[◀][▶]:Đến',
  'Math ERROR':'Lỗi toán học','Syntax ERROR':'Lỗi cú pháp','Stack ERROR':'Lỗi ngăn xếp','Argument ERROR':'Lỗi đối số',
  'Dimension ERROR':'Lỗi kích thước','Variable ERROR':'Lỗi biến','Range ERROR':'Lỗi phạm vi','Time Out':'Hết thời gian',
  'Cannot Solve':'Không giải được','Define Matrix':'Tạo ma trận','Edit Matrix':'Sửa ma trận','Matrix Calc':'Tính ma trận',
  'Define Vector':'Tạo véc-tơ','Edit Vector':'Sửa véc-tơ','Vector Calc':'Tính véc-tơ',Rows:'Số hàng',Columns:'Số cột',
  Dimension:'Số chiều',Determinant:'Định thức',Transposition:'Chuyển vị',Identity:'Ma trận đơn vị',
  'Dot Product':'Tích vô hướng',Angle:'Góc','Unit Vector':'Véc-tơ đơn vị',Data:'Dữ liệu',Editor:'Soạn thảo',
  '1-Variable':'Một biến','1-Variable Calc':'Tính một biến','2-Variable Calc':'Tính hai biến','Regression Calc':'Tính hồi quy',
  'Statistics Calc':'Tính thống kê','Insert Row':'Chèn hàng','Delete All':'Xóa hết',Summation:'Tổng',Variable:'Biến',
  Regression:'Hồi quy',List:'Danh sách',True:'Đúng',False:'Sai',Length:'Độ dài',Area:'Diện tích',Volume:'Thể tích',
  Mass:'Khối lượng',Velocity:'Vận tốc',Pressure:'Áp suất',Energy:'Năng lượng',Power:'Công suất',Temperature:'Nhiệt độ'
}
export function translate(data) {
  const label=k=>Object.hasOwn(vi,k)?vi[k]:k
  if (data.kind==='icons') for (const item of data.items) item.name=label(item.name)
  if (data.kind==='list') {
    for (const item of data.items) item[1]=data.title==='Angle Unit' && item[1]==='Degree'?'Độ':label(item[1])
    data.title=label(data.title)
  }
  if (data.kind==='lines') for (const line of data.lines) line.row=line.row.map(label)
  if (data.kind==='calc' && data.result) data.result=data.result.map(label)
  return data
}
