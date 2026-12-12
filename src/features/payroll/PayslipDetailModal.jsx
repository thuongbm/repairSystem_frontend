import { Button, Descriptions, Divider, Modal, Table, Tag, Typography } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import StatusTag from '../../components/StatusTag';

const { Text, Title } = Typography;

const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`;

const ROLE_LABELS = {
  ADMIN: 'Quản trị viên',
  LE_TAN: 'Lễ tân',
  THU_KHO: 'Thủ kho',
  KY_THUAT_VIEN: 'Kỹ thuật viên',
};

export default function PayslipDetailModal({ open, payslip, periodLabel, onCancel }) {
  if (!payslip) return null;

  const tongThuNhap =
    Number(payslip.luongTheoNgayCong || 0) +
    Number(payslip.phuCapChucVu || 0) +
    Number(payslip.phuCapKhac || 0) +
    Number(payslip.tienCongSuaChua || 0) +
    Number(payslip.thuong || 0);

  const tongKhauTru =
    Number(payslip.khauTruBaoHiem || 0) +
    Number(payslip.thueTncn || 0) +
    Number(payslip.phatKhauTru || 0) +
    Number(payslip.tamUng || 0);

  const jobs = payslip.congViecLienKet || [];

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      width={720}
      title={`Phiếu lương ${periodLabel || (payslip.thang ? `Tháng ${String(payslip.thang).padStart(2, '0')}/${payslip.nam}` : '')}`}
      footer={[
        <Button key="print" icon={<PrinterOutlined />} onClick={() => window.print()}>
          In phiếu lương
        </Button>,
        <Button key="close" type="primary" onClick={onCancel}>
          Đóng
        </Button>,
      ]}
      destroyOnHidden
    >
      <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
        <Descriptions.Item label="Nhân viên">
          <strong>{payslip.hoTen}</strong> {payslip.maNv ? `(${payslip.maNv})` : ''}
        </Descriptions.Item>
        <Descriptions.Item label="Chức vụ">
          {ROLE_LABELS[payslip.chucVu || payslip.chucVuSnapshot] || payslip.chucVu || payslip.chucVuSnapshot}
        </Descriptions.Item>
        <Descriptions.Item label="Ngày công">
          {payslip.ngayCongThucTe} / {payslip.ngayCongChuan} ngày
        </Descriptions.Item>
        <Descriptions.Item label="Trạng thái chi trả">
          <StatusTag value={payslip.trangThaiChiTra} />
        </Descriptions.Item>
        {payslip.tenNganHang && (
          <Descriptions.Item label="Tài khoản nhận lương" span={2}>
            {payslip.tenNganHang} · {payslip.soTaiKhoan || '—'}
          </Descriptions.Item>
        )}
        {payslip.chiTraLuc && (
          <Descriptions.Item label="Chứng từ chi trả" span={2}>
            <Tag color="green">{payslip.phuongThucChiTra === 'CHUYEN_KHOAN' ? 'Chuyển khoản' : 'Tiền mặt'}</Tag>
            Mã: <strong>{payslip.maThamChieuChiTra || '—'}</strong> · Lúc:{' '}
            {new Date(payslip.chiTraLuc).toLocaleString('vi-VN')}
          </Descriptions.Item>
        )}
      </Descriptions>

      <Descriptions bordered size="small" column={2} title="1. Các khoản thu nhập">
        <Descriptions.Item label="Lương cơ bản">{money(payslip.luongCoBan)}</Descriptions.Item>
        <Descriptions.Item label="Lương theo ngày công">{money(payslip.luongTheoNgayCong)}</Descriptions.Item>
        <Descriptions.Item label="Phụ cấp chức vụ">{money(payslip.phuCapChucVu)}</Descriptions.Item>
        <Descriptions.Item label="Phụ cấp khác">{money(payslip.phuCapKhac)}</Descriptions.Item>
        <Descriptions.Item label={`Tiền công sửa chữa (${payslip.soViecSuaChua || 0} việc)`}>
          {money(payslip.tienCongSuaChua)}
        </Descriptions.Item>
        <Descriptions.Item label="Thưởng">{money(payslip.thuong)}</Descriptions.Item>
        <Descriptions.Item label="Tổng thu nhập" span={2}>
          <Text strong style={{ color: '#059669' }}>{money(tongThuNhap)}</Text>
        </Descriptions.Item>
      </Descriptions>

      <Divider style={{ margin: '12px 0' }} />

      <Descriptions bordered size="small" column={2} title="2. Các khoản khấu trừ & Tạm ứng">
        <Descriptions.Item label="BHXH / BHYT / BHTN (10.5%)">{money(payslip.khauTruBaoHiem)}</Descriptions.Item>
        <Descriptions.Item label="Thuế TNCN">{money(payslip.thueTncn)}</Descriptions.Item>
        <Descriptions.Item label="Phạt / Khấu trừ khác">{money(payslip.phatKhauTru)}</Descriptions.Item>
        <Descriptions.Item label="Tạm ứng">{money(payslip.tamUng)}</Descriptions.Item>
        <Descriptions.Item label="Tổng khấu trừ" span={2}>
          <Text strong style={{ color: '#dc2626' }}>- {money(tongKhauTru)}</Text>
        </Descriptions.Item>
      </Descriptions>

      <div
        style={{
          marginTop: 16,
          padding: '12px 16px',
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: 8,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Text strong style={{ fontSize: 15 }}>THỰC LĨNH</Text>
        <Title level={4} style={{ margin: 0, color: '#15803d' }}>
          {money(payslip.thucLinh)}
        </Title>
      </div>

      {payslip.ghiChu && (
        <div style={{ marginTop: 12 }}>
          <Text type="secondary">Ghi chú: {payslip.ghiChu}</Text>
        </div>
      )}

      {jobs.length > 0 && (
        <>
          <Divider style={{ margin: '16px 0 8px' }}>Chi tiết công việc sửa chữa KTV ({jobs.length} việc)</Divider>
          <Table
            size="small"
            rowKey="id"
            pagination={false}
            dataSource={jobs}
            columns={[
              { title: 'Việc / Phiếu', render: (_, j) => `#${j.id} / Phiếu #${j.phieuId}`, width: 140 },
              { title: 'Nội dung công việc', dataIndex: 'moTa' },
              { title: 'Công duyệt', dataIndex: 'congDuyet', align: 'right', render: money, width: 130 },
            ]}
          />
        </>
      )}
    </Modal>
  );
}
