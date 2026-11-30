import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Form, Input, Modal, Select, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import VatTuTab from './VatTuTab';
import WorkItemsPanel from './WorkItemsPanel';
import TicketPhotos from '../../components/TicketPhotos';
import { api } from '../../services/api';
import { useAuth } from '../../context/useAuth';
import { useLocation } from 'react-router-dom';
import StatusTag from '../../components/StatusTag';
import { statusLabel } from '../../utils/status';

const { Title, Text } = Typography;
const transitions = {
  TIEP_NHAN: ['DANG_SUA'], DANG_SUA: ['CHO_LINH_KIEN', 'HOAN_THANH'],
  CHO_LINH_KIEN: ['DANG_SUA'],
};
const errorText = (e) => e.response?.data?.message || e.message || 'Thao tác thất bại.';
const parseChecklist = (value) => {
  try { return JSON.parse(value || 'null'); }
  catch { return null; }
};

export default function TechnicianPage() {
  const { user } = useAuth();
  const location = useLocation();
  const openedRoute = useRef('');
  const [form] = Form.useForm();
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [issued, setIssued] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [loading, setLoading] = useState(false);
  const [ticketLoadError, setTicketLoadError] = useState('');
  const [openingTicketId, setOpeningTicketId] = useState(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setTickets((await api.getPhieuSuaChua()).data || []);
      setTicketLoadError('');
    }
    catch (e) { setTicketLoadError(`Không cập nhật được danh sách phiếu: ${errorText(e)}`); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let active = true;
    api.getPhieuSuaChua().then((r) => {
      if (active) { setTickets(r.data || []); setTicketLoadError(''); }
    }).catch((e) => { if (active) setTicketLoadError(`Không tải được danh sách phiếu: ${errorText(e)}`); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    api.getKyThuatVienPhanCong().then((r) => setTechnicians(r.data || []))
      .catch((e) => message.error(errorText(e)));
  }, [user?.role]);

  const open = useCallback(async (ticket) => {
    setOpeningTicketId(ticket.id);
    try {
      const [detail, parts] = await Promise.all([
        api.getChiTietPhieuSuaChua(ticket.id), api.getXuatKhoPhieu(ticket.id),
      ]);
      form.resetFields();
      setSelected(detail.data);
      setDiagnosis(detail.data.ketQuaKiemTra || '');
      setIssued(parts.data || []);
    }
    catch (e) { message.error(`Không mở được phiếu: ${errorText(e)}`); }
    finally { setOpeningTicketId(null); }
  }, [form]);

  useEffect(() => {
    const id = Number(new URLSearchParams(location.search).get('ticket'));
    if (!Number.isSafeInteger(id) || id <= 0) return;
    const routeKey = `${location.key}:${id}`;
    if (openedRoute.current === routeKey) return;
    const ticket = tickets.find((item) => item.id === id);
    if (!ticket) return;
    const timer = window.setTimeout(() => {
      openedRoute.current = routeKey;
      open(ticket);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.key, location.search, tickets, open]);

  const refreshSelected = async () => {
    const detail = (await api.getChiTietPhieuSuaChua(selected.id)).data;
    form.resetFields();
    setSelected(detail);
    setDiagnosis(detail.ketQuaKiemTra || '');
    await reload();
  };

  const receive = async () => {
    setBusy(true);
    try {
      await api.xacNhanNhanMay(selected.id);
      await refreshSelected();
      message.success('Đã xác nhận nhận máy.');
    } catch (e) { message.error(errorText(e)); }
    finally { setBusy(false); }
  };

  const saveDiagnosis = async () => {
    if (!diagnosis.trim()) { message.warning('Vui lòng nhập kết quả kiểm tra.'); return; }
    setBusy(true);
    try {
      await api.luuKetQuaKiemTra(selected.id, diagnosis.trim());
      await refreshSelected();
      message.success('Đã lưu kết quả kiểm tra.');
    } catch (e) { message.error(errorText(e)); }
    finally { setBusy(false); }
  };

  const submit = async (v) => {
    setBusy(true);
    try {
      const result = await api.capNhatTrangThaiPhieu(selected.id, {
        trangThai: v.trangThai, ghiChu: v.ghiChu || null,
        ketQuaSuaChua: v.trangThai === 'HOAN_THANH' ? v.ketQuaSuaChua : null,
      });
      message.success(result.data?.congViecDaBatDau
        ? 'Đã bắt đầu sửa và ghi thời điểm bắt đầu công việc.'
        : selected.trangThai === 'TIEP_NHAN' && v.trangThai === 'DANG_SUA'
          ? 'Phiếu đã chuyển sang đang sửa. Các thợ được giao bắt đầu việc của mình.'
          : 'Đã cập nhật phiếu sửa chữa.');
      if (selected.trangThai === 'TIEP_NHAN' && v.trangThai === 'DANG_SUA')
        await refreshSelected();
      else { setSelected(null); await reload(); }
    } catch (e) { message.error(errorText(e)); }
    finally { setBusy(false); }
  };

  const activeTicket = ['TIEP_NHAN', 'DANG_SUA', 'CHO_LINH_KIEN'].includes(selected?.trangThai);
  const canDiagnose = user?.role === 'technician' && selected?.laKtvChinh && activeTicket;
  const intakeChecklist = parseChecklist(selected?.checklistTiepNhanJson);

  return <Space direction="vertical" size="middle" style={{ width: '100%' }}>
    <Title level={3}>Bàn làm việc kỹ thuật viên</Title>
    <Tabs items={[
      { key: 'jobs', label: 'Phiếu sửa chữa', children: <>
        <Button onClick={reload} style={{ marginBottom: 12 }}>Làm mới</Button>
        {ticketLoadError && <Alert type="error" showIcon style={{ marginBottom: 12 }}
          message={ticketLoadError} action={<Button size="small" onClick={reload}>Thử lại</Button>} />}
        <Table dataSource={tickets} loading={loading} rowKey="id" pagination={{ pageSize: 10 }}
          scroll={{ x: 850 }} columns={[
            { title: 'Mã phiếu', dataIndex: 'maPhieu' },
            { title: 'Thiết bị', dataIndex: 'tenThietBi' },
            { title: 'Lỗi khách báo', dataIndex: 'tinhTrangLoi' },
            { title: 'Ngày nhận', dataIndex: 'ngayNhan', render: (v) => dayjs(v).format('DD/MM/YYYY HH:mm') },
            { title: 'Trạng thái', dataIndex: 'trangThai', render: (v) => <StatusTag value={v} /> },
            { title: 'Nhận máy', dataIndex: 'ktvNhanLuc', render: (v, row) => v
              ? <Tag color="green">Đã nhận</Tag>
              : ['HOAN_THANH', 'DA_TRA', 'HUY'].includes(row.trangThai)
                ? <Tag>Không ghi nhận</Tag> : <Tag>Chưa xác nhận</Tag> },
            { title: '', render: (_, row) => <Button loading={openingTicketId === row.id}
              onClick={() => open(row)}>Xử lý</Button> },
          ]} />
      </> },
      { key: 'materials', label: 'Yêu cầu vật tư', children: <VatTuTab /> },
    ]} />
    <Modal open={!!selected} title={selected?.maPhieu} onCancel={() => setSelected(null)}
      centered width={960}
      styles={{
        content: { maxHeight: 'calc(100dvh - 32px)', display: 'flex', flexDirection: 'column' },
        header: { flexShrink: 0 },
        body: { minHeight: 0, overflowY: 'auto' },
        footer: { flexShrink: 0 },
      }}
      onOk={() => selected?.trangThai === 'TIEP_NHAN'
        ? submit({ trangThai: 'DANG_SUA' }) : form.submit()}
      okText={selected?.trangThai === 'TIEP_NHAN' ? 'Bắt đầu sửa' : 'Lưu trạng thái'}
      confirmLoading={busy}
      okButtonProps={{ disabled: (user?.role === 'technician' && !selected?.laKtvChinh)
        || !(transitions[selected?.trangThai] || []).length ||
        (selected?.trangThai === 'TIEP_NHAN' &&
          (!selected?.ktvNhanLuc || !selected?.ketQuaKiemTra || selected?.baoGiaMoiNhatTrangThai !== 'DA_DUYET')) }}>
      {selected && <Space direction="vertical" style={{ width: '100%' }}>
        <Card size="small">
          <Text strong>{selected.tenThietBi}</Text><br />
          <Text>Serial/IMEI: {selected.soSerialThietBi || 'Không có'}</Text><br />
          {selected.lyDoKhongSerial && <><Text>Lý do thiếu serial: {selected.lyDoKhongSerial}</Text><br /></>}
          <Text>Lỗi: {selected.tinhTrangLoi}</Text><br />
          <Text>Ngoại quan: {selected.tinhTrangNgoaiQuan || '—'}</Text><br />
          <Text>Phụ kiện gửi kèm: {selected.phuKienKemTheo === 'KHONG_CO'
            ? 'Không có' : selected.phuKienKemTheo || '—'}</Text>
          {selected.apDungKiemSoatTiepNhan && <><br /><Text>Checklist: màn hình {intakeChecklist?.manHinh || '—'},
            vỏ {intakeChecklist?.voMay || '—'}, nguồn {intakeChecklist?.nguon || '—'},
            tem/ốc {intakeChecklist?.temOc || '—'}, nước {intakeChecklist?.dauHieuNuoc || '—'}</Text></>}
        </Card>
        <Card size="small" title="Nhận máy và kiểm tra ban đầu"
          extra={<Button size="small" onClick={() => refreshSelected().catch((e) => message.error(errorText(e)))}>Làm mới</Button>}>
          {selected.apDungKiemSoatTiepNhan && !selected.ktvNhanLuc &&
            <Alert type="info" showIcon style={{ marginBottom: 12 }}
              message="Lễ tân cần hoàn tất ảnh và biên nhận đã ký trước khi KTV nhận máy." />}
          {selected.ktvNhanLuc
            ? <Text type="success">Đã xác nhận nhận máy lúc {dayjs(selected.ktvNhanLuc).format('DD/MM/YYYY HH:mm')}</Text>
            : canDiagnose
              ? <Button type="primary" onClick={receive} loading={busy}>Xác nhận đã nhận máy</Button>
              : <Text type="secondary">Phiếu đã kết thúc; không thể xác nhận nhận máy.</Text>}
          <Input.TextArea rows={3} maxLength={1000} style={{ marginTop: 12 }}
            placeholder="Kết quả kiểm tra, nguyên nhân dự kiến và hạng mục cần sửa"
            value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)}
            disabled={!selected.ktvNhanLuc || busy || !canDiagnose} />
          <Button style={{ marginTop: 8 }} onClick={saveDiagnosis} loading={busy}
            disabled={!selected.ktvNhanLuc || !diagnosis.trim() || !canDiagnose}>
            Lưu kết quả kiểm tra
          </Button>
          {selected.trangThai === 'TIEP_NHAN' && <Alert style={{ marginTop: 12 }}
            type={selected.ktvNhanLuc && selected.ketQuaKiemTra && selected.baoGiaMoiNhatTrangThai === 'DA_DUYET' ? 'success' : 'info'}
            showIcon message={`Báo giá mới nhất: ${selected.baoGiaMoiNhatTrangThai || 'Chưa có'}`}
            description="KTV xác nhận nhận máy và ghi kết quả kiểm tra. Sau khi khách đồng ý báo giá, bấm Bắt đầu sửa; hệ thống tự ghi công việc nếu chưa có." />}
        </Card>
        <Card size="small" title="Linh kiện đã xuất">
          <Table dataSource={issued} rowKey="chiTietXuatKhoId" size="small" pagination={false} columns={[
            { title: 'Linh kiện', dataIndex: 'tenLinhKien' },
            { title: 'Số lượng', dataIndex: 'soLuongXuat' },
            { title: 'Serial', dataIndex: 'soSerial', render: (v) => v || '—' },
          ]} />
        </Card>
        <WorkItemsPanel key={`${selected.id}-${selected.trangThai}`}
          ticketId={selected.id} ticketStatus={selected.trangThai}
          allowSelfCreate={!!selected.laKtvChinh} technicians={technicians} issued={issued} />
        <TicketPhotos key={selected.id} ticketId={selected.id} role={user?.role} ticketStatus={selected.trangThai} />
        {selected.trangThai !== 'TIEP_NHAN' && <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="trangThai" label="Chuyển sang" rules={[{ required: true }]}>
            <Select options={(transitions[selected.trangThai] || []).map((x) => ({ value: x, label: statusLabel(x) }))} />
          </Form.Item>
          <Form.Item name="ghiChu" label="Ghi chú xử lý"><Input.TextArea rows={2} maxLength={500} /></Form.Item>
          <Form.Item noStyle shouldUpdate={(p, c) => p.trangThai !== c.trangThai}>{({ getFieldValue }) =>
            getFieldValue('trangThai') === 'HOAN_THANH' && <Form.Item name="ketQuaSuaChua" label="Kết quả sửa chữa" rules={[{ required: true }]}>
              <Input.TextArea rows={3} maxLength={1000} />
            </Form.Item>}
          </Form.Item>
        </Form>}
      </Space>}
    </Modal>
  </Space>;
}
