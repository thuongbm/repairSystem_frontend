# Hướng dẫn & Lưu ý Frontend — Module Quản lý lương nhân viên

Tài liệu này mô tả cấu trúc giao diện, phân quyền route, luồng thao tác và các lưu ý kỹ thuật dành cho Frontend (`repair-frontend`).

---

## 1. Yêu cầu môi trường & Lệnh chạy (Windows)

- **Node.js**: Khuyến nghị Node.js LTS (`>= 20`, đã kiểm thử trên `v26.14.0`).
- **Lưu ý PowerShell Execution Policy trên Windows:** Nếu chạy `npm` trong PowerShell báo lỗi `npm.ps1 cannot be loaded because running scripts is disabled on this system`, hãy dùng `npm.cmd`:
  ```powershell
  npm.cmd install
  npm.cmd run lint
  npm.cmd run build
  npm.cmd run dev
  ```
- Mặc định Vite dev server chạy ở cổng `3000` (`http://localhost:3000`) và proxy API về Backend (kiểm tra `vite.config.js` / `src/services/api.js` nếu đổi port Backend khác `5107`).

---

## 2. Routes & Phân quyền hiển thị

| Route | Component | Quyền truy cập (`ProtectedRoute`) | Vị trí trên Sidebar (`MainLayout.jsx`) |
| :--- | :--- | :--- | :--- |
| `/payroll` | `PayrollPage.jsx` | Chỉ `admin` | **Quản lý lương** |
| `/my-payroll` | `MyPayrollPage.jsx` | `admin`, `technician`, `warehouse`, `receptionist` | **Lương của tôi** |
| `/hr` | `StaffPage.jsx` | Chỉ `admin` | **Quản trị nhân sự** *(thêm cột Lương $\rightarrow$ nút Cấu hình)* |

> **Lưu ý phân quyền:** Người dùng không có role `admin` truy cập `/payroll` sẽ bị `ProtectedRoute` chặn/chuyển hướng. Mọi nhân viên đều thấy menu **Lương của tôi**, nhưng chỉ xem được các kỳ lương có trạng thái khác `NHAP` (`DA_DUYET` hoặc `DA_CHI_TRA`).

---

## 3. Các file đã thêm / chỉnh sửa

### File mới (`src/features/payroll/`)
1. **`PayrollPage.jsx`**: Trang quản trị lương trung tâm gồm 2 tab:
   - **Tab `Bảng lương tháng`**:
     - Chọn kỳ lương tháng/năm, tạo kỳ lương mới.
     - 4 thẻ thống kê: *Tổng quỹ lương thực lĩnh*, *Tổng tiền công KTV gom vào*, *Đã chi trả*, *Còn lại*.
     - Các nút hành động theo trạng thái:
       - `NHAP`: **Tính lại từ cấu hình & việc KTV**, **Duyệt bảng lương**, **Xóa nháp**, và nút **Sửa** trên từng phiếu lương.
       - `DA_DUYET`: **Mở khóa sửa** (chỉ hiện khi `soDaChi === 0`), **Chi trả tất cả còn lại**, và nút **Chi trả** trên từng nhân viên chưa chi.
       - `DA_CHI_TRA`: Khóa chỉnh sửa, chỉ cho phép xem/in phiếu lương.
     - Bấm vào số tiền ở cột **Công KTV** (hoặc biểu tượng con mắt) để xem chi tiết từng đầu việc sửa chữa đã gom.
   - **Tab `Cấu hình lương nhân viên`**:
     - Liệt kê toàn bộ nhân viên đang hoạt động, trạng thái *Chưa cấu hình* nếu chưa nhập mức lương, và nút **Cấu hình**.
2. **`MyPayrollPage.jsx`**: Trang cá nhân của nhân viên:
   - Hiển thị 3 thẻ tổng quan: *Lương cơ bản hiện tại*, *Tổng phụ cấp / tháng*, *Thực lĩnh gần nhất*.
   - Khối *Thông tin chế độ lương hiện tại* (ngày công chuẩn, BHXH, Thuế TNCN, số tài khoản).
   - Bảng *Lịch sử phiếu lương* và nút xem/in chi tiết.
3. **`SalaryConfigModal.jsx`**: Modal cấu hình lương dùng chung cho cả `PayrollPage` và `StaffPage`:
   - Định dạng tiền VNĐ tự động dấu phẩy khi nhập (`formatter` / `parser`).
   - Disable ô `Mức lương đóng BH` khi tắt switch `Đóng BHXH`.
   - Disable ô `Số người phụ thuộc` khi tắt switch `Tự tính Thuế TNCN`.
4. **`PayslipDetailModal.jsx`**: Modal xem chi tiết & in phiếu lương:
   - Phân tách rõ mục **1. Các khoản thu nhập**, **2. Các khoản khấu trừ & Tạm ứng**, hộp **THỰC LĨNH**, thông tin chứng từ chi trả và bảng **Chi tiết công việc sửa chữa KTV** (nếu có).
   - Hỗ trợ nút **In phiếu lương** (`window.print()`).

### File chỉnh sửa
- **`src/App.jsx`**: Khai báo lazy-load routes `/payroll` và `/my-payroll`.
- **`src/components/Layout/MainLayout.jsx`**: Thêm 2 mục menu *Quản lý lương* và *Lương của tôi*.
- **`src/features/staff/StaffPage.jsx`**: Thêm cột **Lương** với nút **Cấu hình** gọi `SalaryConfigModal` trực tiếp từ danh sách nhân sự.
- **`src/services/api.js`**: Thêm 13 hàm API `...V3` gọi `/v3/luong/*`.
- **`src/utils/status.js`**: Bổ sung nhãn & màu cho `CHUA_CHI`, `DA_CHI`, `DA_CHI_TRA`.

---

## 4. Lưu ý nghiệp vụ & UX cần biết khi kiểm thử

1. **Tại sao bảng lương mới tạo ra toàn `0 đ`?**
   - Cần vào **Cấu hình lương nhân viên** (hoặc nút **Cấu hình** bên **Quản trị nhân sự**) thiết lập lương cơ bản trước, sau đó quay lại bảng lương `NHAP` bấm **"Tính lại từ cấu hình & việc KTV"**.
2. **Cách hoạt động của nút "Tính lại từ cấu hình & việc KTV":**
   - Cập nhật lại `luongCoBan`, `phuCapChucVu`, `phuCapKhac`, `ngayCongChuan` từ cấu hình mới nhất; đồng thời bổ sung nhân viên mới (nếu vừa tạo sau khi lập kỳ lương) và gom thêm các công việc KTV mới được duyệt.
   - **Lưu ý:** Giữ nguyên giá trị `ngayCongThucTe` (trừ khi vượt quá `ngayCongChuan` mới), `thuong`, `phatKhauTru`, `tamUng`, `ghiChu` đã nhập tay, và tính lại BHXH/Thuế theo cấu hình mặc định.
3. **Cách để cột `Công KTV` có dữ liệu:**
   - KTV phải thao tác **Bắt đầu $\rightarrow$ Hoàn thành $\rightarrow$ Đề xuất công** trên phiếu sửa chữa (`/technician`).
   - Admin vào **Đối soát tài chính** (`/finance` $\rightarrow$ tab *Bảng công*) bấm **Duyệt công** (chú ý **không** bấm *Ghi chi trả* lẻ nếu muốn gộp vào lương tháng).
   - Sau đó ở `/payroll` bấm **Tính lại từ cấu hình & việc KTV**.
4. **Sửa tay BHXH / Thuế trên phiếu lương:**
   - Khi bấm **Sửa** trên một phiếu lương nháp, nếu nhập/sửa giá trị trong ô *Khấu trừ BHXH* hoặc *Thuế TNCN*, Backend sẽ dùng đúng con số đã sửa đó cho lần lưu đó. Nếu sau này bấm **Tính lại từ cấu hình & việc KTV**, 2 khoản này sẽ được tính lại theo cấu hình tự động.
5. **Thanh cuộn ngang trên bảng lương:**
   - Bảng phiếu lương có `scroll={{ x: 1320 }}` với 2 cột ghim (`Nhân viên` bên trái và `Thao tác` bên phải) để hiển thị đủ 10 cột trên màn hình laptop nhỏ mà không bị vỡ layout.

---

## 5. Lưu ý ESLint & Ant Design v6

- Project dùng **React 19 + ESLint `react-hooks` v7** (bật rule `react-hooks/set-state-in-effect`).
  - Không gọi trực tiếp `setState` đồng bộ trong thân `useEffect` (kể cả qua hàm async đặt `setLoading(true)` trước `await`). Hãy bọc qua `Promise.resolve().then(...)` như trong `PayrollPage.jsx` và `MyPayrollPage.jsx`, hoặc đảm bảo `npm.cmd run lint` trả về **0 errors** trước khi commit.
- Project dùng **Ant Design v6**: Dùng `variant="borderless"` trên `<Card>` và `destroyOnHidden` trên `<Modal>` (không dùng prop cũ `bordered={false}` hoặc `destroyOnClose` để tránh deprecation warning).
- Khi cần xem nhanh danh sách nhân viên demo bị lỗi font từ dữ liệu mẫu cũ trong DB: lỗi đó nằm ở dữ liệu bảng `nhan_vien` gốc của SQL Server, không phải lỗi encoding của Frontend.
