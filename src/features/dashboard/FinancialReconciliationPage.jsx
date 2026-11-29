import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Form, Input, InputNumber, Modal, Row, Select, Statistic, Table, Tabs, Tag, Typography, message } from 'antd';
import { api } from '../../services/api';
import StatusTag from '../../components/StatusTag';

const { Title, Text } = Typography;
const errorText = (e) => e.response?.data?.message || e.message || 'Thao tác thất bại.';
const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`;

export default function FinancialReconciliationPage() {
  const [form] = Form.useForm();
  const [data, setData] = useState({ phieuNhap: [], hoaDonRa: [], bangCong: [], tongHop: {}, tongSo: {} });
  const [pages, setPages] = useState({ incoming: 1, outgoing: 1, pay: 1 });
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.getDoiSoatTaiChinhV3({ phieuNhapPage: pages.incoming,
        hoaDonRaPage: pages.outgoing, bangCongPage: pages.pay, pageSize: 10 });
      setData(result.data || { phieuNhap: [], hoaDonRa: [], bangCong: [], tongHop: {}, tongSo: {} });
      setSummaryError('');
    } catch (error) {
      setData({ phieuNhap: [], hoaDonRa: [], bangCong: [], tongHop: {}, tongSo: {} });
      setSummaryError(`Không cập nhật được số liệu đối soát: ${errorText(error)}`);
    } finally { setLoading(false); }
  }, [pages]);
  useEffect(() => { Promise.resolve().then(load); }, [load]);

  const open = (kind, job) => {
    setAction({ kind, job });
    form.resetFields();
    if (kind === 'approve') form.setFieldsValue({ soTien: job.congDeXuat });
  };
  const submit = async (values) => {
    setBusy(true);
    try {
      if (action.kind === 'approve') await api.duyetCongV3(action.job.id, values);
      else await api.chiTraCongV3(action.job.id, values);
      message.success('Đã cập nhật bảng công.');
      setAction(null); await load();
    } catch (e) { message.error(errorText(e)); }
    finally { setBusy(false); }
  };
  const receipts = data.phieuNhap || [];
  const invoices = data.hoaDonRa || [];
  const jobs = data.bangCong || [];
  const totals = data.tongHop || {};
  const rowCounts = data.tongSo || {};
  const pageSize = 10;

  return <div>
    <div className="page-heading">
      <div><Title level={3} style={{ margin: 0 }}>Đối soát tài chính</Title>
        <span>Hóa đơn, công nợ và bảng công thợ</span></div>
      <Button onClick={load} loading={loading}>Làm mới</Button>
    </div>
    <Alert type="info" showIcon style={{ marginBottom: 12 }}
      message="Đối soát nội bộ trên toàn bộ dữ liệu"
      description="Số liệu tổng hợp lấy từ toàn bộ hồ sơ; các bảng bên dưới hiển thị từng trang. Chứng từ điện tử, chi trả thực tế và khoản thu thanh lý vật tư vẫn cần đối chiếu với đơn vị phát hành, ngân hàng hoặc chứng từ tiền mặt." />
    {summaryError && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={summaryError} />}
    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
      <Col xs={12} md={6}><Card><Statistic title="Phiếu nhập thiếu hóa đơn" value={summaryError ? '—' : totals.phieuNhapThieuHoaDon || 0} /></Card></Col>
      <Col xs={12} md={6}><Card><Statistic title="Hóa đơn đầu vào lệch" value={summaryError ? '—' : totals.hoaDonDauVaoLech || 0} /></Card></Col>
      <Col xs={12} md={6}><Card><Statistic title="Hóa đơn ra thiếu chứng từ" value={summaryError ? '—' : totals.hoaDonRaThieuChungTu || 0} /></Card></Col>
      <Col xs={12} md={6}><Card><Statistic title="Công đã duyệt chưa chi" value={summaryError ? '—' : totals.congDaDuyetChuaChi || 0} /></Card></Col>
    </Row>
    <Tabs items={[
      { key: 'incoming', label: 'Nhập kho · hóa đơn vào', children: <Table size="small" loading={loading}
        dataSource={receipts} rowKey="id" pagination={{ current: pages.incoming, pageSize, showSizeChanger: false,
          total: rowCounts.phieuNhap || 0,
          onChange: (page) => setPages((p) => ({ ...p, incoming: page })) }} columns={[
          { title: 'Phiếu nhập', dataIndex: 'maPn' },
          { title: 'Số hóa đơn', render: (_, x) => x.hoaDon?.soHoaDon || 'Chưa ghi' },
          { title: 'Trạng thái', render: (_, x) => <StatusTag value={x.hoaDon?.trangThai || 'THIEU_HOA_DON'} /> },
          { title: 'Chênh lệch tiền hàng', render: (_, x) => x.hoaDon ? money(x.hoaDon.chenhLech) : '—' },
        ]} /> },
      { key: 'outgoing', label: 'Bán ra · công nợ', children: <Table size="small" loading={loading}
        dataSource={invoices} rowKey="id" pagination={{ current: pages.outgoing, pageSize, showSizeChanger: false,
          total: rowCounts.hoaDonRa || 0,
          onChange: (page) => setPages((p) => ({ ...p, outgoing: page })) }} columns={[
          { title: 'Hóa đơn nội bộ', dataIndex: 'maHd' },
          { title: 'Tổng', dataIndex: 'tongThanhToan', render: money },
          { title: 'Đã thu', dataIndex: 'daThu', render: money },
          { title: 'Còn nợ', dataIndex: 'conNo', render: money },
          { title: 'Chứng từ điện tử', render: (_, x) => x.chungTu?.soHoaDon || <Tag color="orange">Chưa ghi</Tag> },
          { title: 'Lệch chứng từ', dataIndex: 'chenhLechChungTu', render: (v) => v == null
            ? '—' : <Tag color={v === 0 ? 'green' : 'red'}>{money(v)}</Tag> },
        ]} /> },
      { key: 'pay', label: `Bảng công (${summaryError ? '—' : (totals.congChoDuyet || 0) + (totals.congDaDuyetChuaChi || 0)} cần xử lý)`, children: <Table size="small" loading={loading}
        dataSource={jobs} rowKey="id" pagination={{ current: pages.pay, pageSize, showSizeChanger: false,
          total: rowCounts.bangCong || 0,
          onChange: (page) => setPages((p) => ({ ...p, pay: page })) }} columns={[
          { title: 'Việc / phiếu', render: (_, x) => `#${x.id} / #${x.phieuId}` },
          { title: 'Thợ', dataIndex: 'kyThuatVienId', render: (id) => `#${id}` },
          { title: 'Nội dung', dataIndex: 'moTa' },
          { title: 'Đề xuất', dataIndex: 'congDeXuat', render: (v) => v == null ? '—' : money(v) },
          { title: 'Được duyệt', dataIndex: 'congDuyet', render: (v) => v == null ? '—' : money(v) },
          { title: 'Chi trả', dataIndex: 'chiTraLuc', render: (v) => v ? <Tag color="green">Đã chi</Tag> : '—' },
          { title: '', render: (_, x) => <>
            {x.congDeXuat != null && x.congDuyet == null &&
              <Button size="small" disabled={!!summaryError} onClick={() => open('approve', x)}>Duyệt công</Button>}
            {x.congDuyet != null && !x.chiTraLuc &&
              <Button size="small" disabled={!!summaryError} onClick={() => open('pay', x)}>Ghi chi trả</Button>}
          </> },
        ]} /> },
    ]} />
    <Modal open={!!action} title={action?.kind === 'approve' ? 'Duyệt tiền công' : 'Ghi chi trả tiền công'}
      onCancel={() => setAction(null)} footer={null} destroyOnHidden>
      {action?.kind === 'pay' && <Text type="secondary">Thao tác này ghi nhận chứng từ; hệ thống không tự chuyển tiền.</Text>}
      <Form form={form} layout="vertical" onFinish={submit}>
        {action?.kind === 'approve' ? <>
          <Form.Item name="soTien" label="Số tiền được duyệt" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="lyDo" label="Lý do" rules={[{ required: true, whitespace: true }]}>
            <Input.TextArea maxLength={500} rows={2} /></Form.Item>
        </> : <>
          <Form.Item name="phuongThuc" label="Phương thức" rules={[{ required: true }]}>
            <Select placeholder="Chọn phương thức đã chi" options={[{ value: 'CHUYEN_KHOAN', label: 'Chuyển khoản' },
              { value: 'TIEN_MAT', label: 'Tiền mặt' }]} /></Form.Item>
          <Form.Item name="maThamChieu" label="Mã chứng từ chi" rules={[{ required: true, whitespace: true }]}>
            <Input maxLength={100} /></Form.Item>
        </>}
        <Button type="primary" htmlType="submit" loading={busy}>Lưu</Button>
      </Form>
    </Modal>
  </div>;
}
