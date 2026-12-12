import { useEffect, useState } from 'react';
import { Col, Divider, Form, Input, InputNumber, Modal, Row, Switch, Typography, message } from 'antd';
import { api } from '../../services/api';

const { Text } = Typography;

const formatVnd = (value) => (value == null ? '' : `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
const parseVnd = (value) => (value ? value.replace(/[^\d]/g, '') : '');

export default function SalaryConfigModal({ open, employee, onCancel, onSaved }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const coDongBaoHiem = Form.useWatch('coDongBaoHiem', form);
  const tuTinhThueTncn = Form.useWatch('tuTinhThueTncn', form);

  useEffect(() => {
    if (!open || !employee) return;
    form.setFieldsValue({
      luongCoBan: employee.luongCoBan ?? 0,
      phuCapChucVu: employee.phuCapChucVu ?? 0,
      phuCapKhac: employee.phuCapKhac ?? 0,
      ngayCongChuan: employee.ngayCongChuan ?? 26,
      coDongBaoHiem: Boolean(employee.coDongBaoHiem),
      mucLuongDongBh: employee.mucLuongDongBh ?? 0,
      tuTinhThueTncn: Boolean(employee.tuTinhThueTncn),
      soNguoiPhuThuoc: employee.soNguoiPhuThuoc ?? 0,
      soTaiKhoan: employee.soTaiKhoan || '',
      tenNganHang: employee.tenNganHang || '',
      ghiChu: employee.ghiChu || '',
    });
  }, [open, employee, form]);

  const handleFinish = async (values) => {
    const nvId = employee?.nhanVienId ?? employee?.id;
    if (!nvId) return;
    setSaving(true);
    try {
      await api.luuCauHinhLuongV3(nvId, {
        luongCoBan: Number(values.luongCoBan || 0),
        phuCapChucVu: Number(values.phuCapChucVu || 0),
        phuCapKhac: Number(values.phuCapKhac || 0),
        ngayCongChuan: Number(values.ngayCongChuan || 26),
        coDongBaoHiem: Boolean(values.coDongBaoHiem),
        mucLuongDongBh: values.coDongBaoHiem ? Number(values.mucLuongDongBh || 0) : 0,
        tuTinhThueTncn: Boolean(values.tuTinhThueTncn),
        soNguoiPhuThuoc: Number(values.soNguoiPhuThuoc || 0),
        soTaiKhoan: values.soTaiKhoan?.trim() || null,
        tenNganHang: values.tenNganHang?.trim() || null,
        ghiChu: values.ghiChu?.trim() || null,
      });
      message.success(`Đã lưu cấu hình lương cho ${employee.hoTen}.`);
      onSaved?.();
    } catch (err) {
      message.error(err.response?.data?.message || 'Lưu cấu hình lương thất bại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={`Cấu hình lương · ${employee?.hoTen || ''} ${employee?.maNv ? `(${employee.maNv})` : ''}`}
      onCancel={onCancel}
      onOk={() => form.submit()}
      okText="Lưu cấu hình"
      cancelText="Hủy"
      confirmLoading={saving}
      width={640}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={handleFinish}>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="luongCoBan"
              label="Lương cơ bản (VNĐ / tháng)"
              rules={[{ required: true, message: 'Nhập lương cơ bản' }]}
            >
              <InputNumber min={0} step={500000} style={{ width: '100%' }} formatter={formatVnd} parser={parseVnd} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="ngayCongChuan"
              label="Ngày công chuẩn / tháng"
              rules={[{ required: true, message: 'Nhập ngày công chuẩn' }]}
            >
              <InputNumber min={1} max={31} step={0.5} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="phuCapChucVu" label="Phụ cấp chức vụ / trách nhiệm">
              <InputNumber min={0} step={100000} style={{ width: '100%' }} formatter={formatVnd} parser={parseVnd} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="phuCapKhac" label="Phụ cấp khác (ăn trưa, đi lại...)">
              <InputNumber min={0} step={100000} style={{ width: '100%' }} formatter={formatVnd} parser={parseVnd} />
            </Form.Item>
          </Col>
        </Row>

        <Divider style={{ margin: '8px 0 12px' }}>Khấu trừ tự động (tùy chọn)</Divider>
        <Row gutter={12} align="middle">
          <Col xs={24} sm={10}>
            <Form.Item name="coDongBaoHiem" label="Đóng BHXH / BHYT / BHTN (10.5%)" valuePropName="checked">
              <Switch checkedChildren="Có" unCheckedChildren="Không" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={14}>
            <Form.Item
              name="mucLuongDongBh"
              label="Mức lương đóng BH (để 0 sẽ lấy theo lương cơ bản)"
              tooltip="NLĐ đóng 10.5% (8% BHXH + 1.5% BHYT + 1% BHTN) trên mức này."
            >
              <InputNumber
                min={0}
                step={500000}
                disabled={!coDongBaoHiem}
                style={{ width: '100%' }}
                formatter={formatVnd}
                parser={parseVnd}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12} align="middle">
          <Col xs={24} sm={10}>
            <Form.Item name="tuTinhThueTncn" label="Tự tính Thuế TNCN lũy tiến" valuePropName="checked">
              <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={14}>
            <Form.Item
              name="soNguoiPhuThuoc"
              label="Số người phụ thuộc (4,4tr / người)"
              tooltip="Giảm trừ bản thân 11 triệu + 4,4 triệu cho mỗi người phụ thuộc."
            >
              <InputNumber min={0} max={20} disabled={!tuTinhThueTncn} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>

        <Divider style={{ margin: '8px 0 12px' }}>Thông tin nhận lương</Divider>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="tenNganHang" label="Ngân hàng">
              <Input placeholder="VD: Vietcombank, Techcombank..." maxLength={150} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="soTaiKhoan" label="Số tài khoản">
              <Input placeholder="Nhập số tài khoản" maxLength={50} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="ghiChu" label="Ghi chú" style={{ marginBottom: 4 }}>
          <Input.TextArea rows={2} maxLength={500} placeholder="Ghi chú hợp đồng / chế độ lương..." />
        </Form.Item>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Kỹ thuật viên được tự động cộng thêm tiền công sửa chữa đã duyệt (chưa chi lẻ) khi lập bảng lương tháng.
        </Text>
      </Form>
    </Modal>
  );
}
