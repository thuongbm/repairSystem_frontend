import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Col, Divider, Form, Input, InputNumber, Modal, Popconfirm,
  Row, Select, Space, Statistic, Table, Tabs, Tag, Tooltip, Typography, message,
} from 'antd';
import {
  CheckCircleOutlined, DeleteOutlined, DollarOutlined, EditOutlined, EyeOutlined,
  PlusOutlined, ReloadOutlined, SettingOutlined, SyncOutlined, UnlockOutlined,
} from '@ant-design/icons';
import { api } from '../../services/api';
import StatusTag from '../../components/StatusTag';
import SalaryConfigModal from './SalaryConfigModal';
import PayslipDetailModal from './PayslipDetailModal';

const { Title, Text } = Typography;
const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`;
const errorText = (e) => e.response?.data?.message || e.message || 'Thao tác thất bại.';
const formatVnd = (value) => (value == null ? '' : `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
const parseVnd = (value) => (value ? value.replace(/[^\d]/g, '') : '');

const ROLE_META = {
  ADMIN: { label: 'Quản trị viên', color: 'red' },
  LE_TAN: { label: 'Lễ tân', color: 'blue' },
  THU_KHO: { label: 'Thủ kho', color: 'gold' },
  KY_THUAT_VIEN: { label: 'Kỹ thuật viên', color: 'green' },
};

export default function PayrollPage() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState('periods');

  // Kỳ lương
  const [periods, setPeriods] = useState([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState(null);
  const [periodDetail, setPeriodDetail] = useState(null);
  const [loadingPeriods, setLoadingPeriods] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busy, setBusy] = useState(false);

  // Cấu hình lương
  const [configs, setConfigs] = useState([]);
  const [loadingConfigs, setLoadingConfigs] = useState(false);
  const [configTarget, setConfigTarget] = useState(null);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [editSlip, setEditSlip] = useState(null);
  const [viewSlip, setViewSlip] = useState(null);
  const [payAction, setPayAction] = useState(null); // { mode: 'single' | 'all', slip? }

  const [createForm] = Form.useForm();
  const [editForm] = Form.useForm();
  const [payForm] = Form.useForm();

  const loadConfigs = useCallback(async () => {
    setLoadingConfigs(true);
    try {
      const res = await api.getCauHinhLuongV3();
      setConfigs(res?.data || []);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setLoadingConfigs(false);
    }
  }, []);

  const loadPeriodDetail = useCallback(async (id) => {
    if (!id) {
      setPeriodDetail(null);
      return;
    }
    setLoadingDetail(true);
    try {
      const res = await api.getChiTietKyLuongV3(id);
      setPeriodDetail(res?.data || null);
    } catch (e) {
      message.error(errorText(e));
      setPeriodDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const loadPeriods = useCallback(async (preferredId = null) => {
    setLoadingPeriods(true);
    try {
      const res = await api.getKyLuongV3();
      const list = res?.data || [];
      setPeriods(list);
      const nextId = preferredId ?? (list.some((x) => x.id === selectedPeriodId) ? selectedPeriodId : list[0]?.id ?? null);
      setSelectedPeriodId(nextId);
      if (nextId) await loadPeriodDetail(nextId);
      else setPeriodDetail(null);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setLoadingPeriods(false);
    }
  }, [selectedPeriodId, loadPeriodDetail]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadPeriods();
      loadConfigs();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectPeriod = (id) => {
    setSelectedPeriodId(id);
    loadPeriodDetail(id);
  };

  const handleCreatePeriod = async (values) => {
    setBusy(true);
    try {
      const res = await api.taoKyLuongV3({
        thang: Number(values.thang),
        nam: Number(values.nam),
        ghiChu: values.ghiChu?.trim() || null,
      });
      message.success(res?.message || 'Đã tạo bảng lương tháng.');
      setCreateOpen(false);
      createForm.resetFields();
      await loadPeriods(res?.data?.id ?? null);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const handleRecalculate = async () => {
    if (!selectedPeriodId) return;
    setBusy(true);
    try {
      const res = await api.tinhLaiKyLuongV3(selectedPeriodId);
      message.success(res?.message || 'Đã tính lại bảng lương.');
      await loadPeriods(selectedPeriodId);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedPeriodId) return;
    setBusy(true);
    try {
      const res = await api.duyetKyLuongV3(selectedPeriodId);
      message.success(res?.message || 'Đã duyệt bảng lương.');
      await loadPeriods(selectedPeriodId);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const handleReopen = async () => {
    if (!selectedPeriodId) return;
    setBusy(true);
    try {
      const res = await api.moKhoaKyLuongV3(selectedPeriodId);
      message.success(res?.message || 'Đã mở khóa về Nháp.');
      await loadPeriods(selectedPeriodId);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePeriod = async () => {
    if (!selectedPeriodId) return;
    setBusy(true);
    try {
      await api.xoaKyLuongV3(selectedPeriodId);
      message.success('Đã xóa kỳ lương nháp.');
      setSelectedPeriodId(null);
      await loadPeriods(null);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const openEditSlip = (slip) => {
    setEditSlip(slip);
    editForm.setFieldsValue({
      ngayCongThucTe: slip.ngayCongThucTe,
      thuong: slip.thuong,
      phatKhauTru: slip.phatKhauTru,
      tamUng: slip.tamUng,
      khauTruBaoHiem: slip.khauTruBaoHiem,
      thueTncn: slip.thueTncn,
      ghiChu: slip.ghiChu || '',
    });
  };

  const handleUpdateSlip = async (values) => {
    if (!editSlip) return;
    setBusy(true);
    try {
      await api.capNhatPhieuLuongV3(editSlip.id, {
        ngayCongThucTe: Number(values.ngayCongThucTe ?? 0),
        thuong: Number(values.thuong ?? 0),
        phatKhauTru: Number(values.phatKhauTru ?? 0),
        tamUng: Number(values.tamUng ?? 0),
        khauTruBaoHiem: values.khauTruBaoHiem != null ? Number(values.khauTruBaoHiem) : null,
        thueTncn: values.thueTncn != null ? Number(values.thueTncn) : null,
        ghiChu: values.ghiChu?.trim() || null,
      });
      message.success(`Đã cập nhật phiếu lương cho ${editSlip.hoTen}.`);
      setEditSlip(null);
      await loadPeriods(selectedPeriodId);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const openPayModal = (mode, slip = null) => {
    setPayAction({ mode, slip });
    payForm.setFieldsValue({
      phuongThuc: 'CHUYEN_KHOAN',
      maThamChieu: '',
    });
  };

  const handlePaySubmit = async (values) => {
    if (!payAction) return;
    setBusy(true);
    try {
      if (payAction.mode === 'single') {
        await api.chiTraPhieuLuongV3(payAction.slip.id, values);
        message.success(`Đã ghi nhận chi trả lương cho ${payAction.slip.hoTen}.`);
      } else {
        const res = await api.chiTraTatCaLuongV3(selectedPeriodId, values);
        message.success(res?.message || 'Đã ghi nhận chi trả toàn bộ kỳ lương.');
      }
      setPayAction(null);
      await loadPeriods(selectedPeriodId);
    } catch (e) {
      message.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const kyLuong = periodDetail?.kyLuong;
  const payslips = periodDetail?.phieuLuongs || [];
  const isDraft = kyLuong?.trangThai === 'NHAP';
  const isApproved = kyLuong?.trangThai === 'DA_DUYET';
  const periodLabel = kyLuong ? `Tháng ${String(kyLuong.thang).padStart(2, '0')}/${kyLuong.nam}` : '';

  const payslipColumns = [
    {
      title: 'Nhân viên',
      fixed: 'left',
      width: 200,
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.hoTen}</div>
          <Space size={4}>
            <Text type="secondary" style={{ fontSize: 12 }}>{r.maNv}</Text>
            <Tag color={ROLE_META[r.chucVu]?.color || 'default'} style={{ margin: 0, fontSize: 11 }}>
              {ROLE_META[r.chucVu]?.label || r.chucVu}
            </Tag>
          </Space>
        </div>
      ),
    },
    {
      title: 'Ngày công',
      align: 'center',
      width: 95,
      render: (_, r) => `${r.ngayCongThucTe} / ${r.ngayCongChuan}`,
    },
    {
      title: 'Lương công',
      dataIndex: 'luongTheoNgayCong',
      align: 'right',
      width: 120,
      render: money,
    },
    {
      title: 'Phụ cấp',
      align: 'right',
      width: 110,
      render: (_, r) => money((r.phuCapChucVu || 0) + (r.phuCapKhac || 0)),
    },
    {
      title: 'Công KTV',
      align: 'right',
      width: 125,
      render: (_, r) =>
        r.tienCongSuaChua > 0 ? (
          <Tooltip title={`Gồm ${r.soViecSuaChua} công việc sửa chữa đã duyệt`}>
            <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setViewSlip(r)}>
              {money(r.tienCongSuaChua)} ({r.soViecSuaChua})
            </Button>
          </Tooltip>
        ) : (
          '—'
        ),
    },
    {
      title: 'Thưởng',
      dataIndex: 'thuong',
      align: 'right',
      width: 110,
      render: (v) => (v > 0 ? <Text style={{ color: '#059669' }}>{money(v)}</Text> : '—'),
    },
    {
      title: 'Khấu trừ & Ứng',
      align: 'right',
      width: 135,
      render: (_, r) => {
        const totalDed =
          Number(r.khauTruBaoHiem || 0) +
          Number(r.thueTncn || 0) +
          Number(r.phatKhauTru || 0) +
          Number(r.tamUng || 0);
        if (totalDed <= 0) return '—';
        return (
          <Tooltip
            title={`BHXH: ${money(r.khauTruBaoHiem)} | Thuế: ${money(r.thueTncn)} | Phạt: ${money(r.phatKhauTru)} | Ứng: ${money(r.tamUng)}`}
          >
            <Text type="danger">- {money(totalDed)}</Text>
          </Tooltip>
        );
      },
    },
    {
      title: 'Thực lĩnh',
      dataIndex: 'thucLinh',
      align: 'right',
      width: 135,
      render: (v) => <Text strong style={{ color: '#15803d' }}>{money(v)}</Text>,
    },
    {
      title: 'Chi trả',
      dataIndex: 'trangThaiChiTra',
      width: 120,
      render: (v) => <StatusTag value={v} />,
    },
    {
      title: 'Thao tác',
      fixed: 'right',
      width: 170,
      render: (_, r) => (
        <Space size={4}>
          <Tooltip title="Xem / In phiếu lương">
            <Button size="small" icon={<EyeOutlined />} onClick={() => setViewSlip(r)} />
          </Tooltip>
          {isDraft && (
            <Tooltip title="Sửa ngày công, thưởng, phạt, tạm ứng">
              <Button size="small" icon={<EditOutlined />} onClick={() => openEditSlip(r)}>
                Sửa
              </Button>
            </Tooltip>
          )}
          {!isDraft && r.trangThaiChiTra !== 'DA_CHI' && (
            <Button size="small" type="primary" icon={<DollarOutlined />} onClick={() => openPayModal('single', r)}>
              Chi trả
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const configColumns = [
    {
      title: 'Nhân viên',
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.hoTen}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>{r.maNv} · {r.soDienThoai}</Text>
        </div>
      ),
    },
    {
      title: 'Vai trò',
      dataIndex: 'chucVu',
      render: (v) => <Tag color={ROLE_META[v]?.color || 'default'}>{ROLE_META[v]?.label || v}</Tag>,
    },
    {
      title: 'Lương cơ bản',
      dataIndex: 'luongCoBan',
      align: 'right',
      render: (v, r) => (r.daCauHinh ? money(v) : <Tag color="orange">Chưa cấu hình</Tag>),
    },
    {
      title: 'Phụ cấp',
      align: 'right',
      render: (_, r) => money((r.phuCapChucVu || 0) + (r.phuCapKhac || 0)),
    },
    {
      title: 'Công chuẩn',
      dataIndex: 'ngayCongChuan',
      align: 'center',
      render: (v) => `${v} ngày`,
    },
    {
      title: 'BHXH (10.5%)',
      render: (_, r) =>
        r.coDongBaoHiem ? (
          <Tag color="blue">Có ({money(r.mucLuongDongBh)})</Tag>
        ) : (
          <Tag>Không</Tag>
        ),
    },
    {
      title: 'Thuế TNCN',
      render: (_, r) =>
        r.tuTinhThueTncn ? (
          <Tag color="purple">Tự tính ({r.soNguoiPhuThuoc} NPT)</Tag>
        ) : (
          <Tag>Tắt</Tag>
        ),
    },
    {
      title: 'Ngân hàng',
      render: (_, r) => (r.soTaiKhoan ? `${r.tenNganHang || ''} · ${r.soTaiKhoan}` : '—'),
    },
    {
      title: '',
      width: 110,
      render: (_, r) => (
        <Button size="small" icon={<SettingOutlined />} onClick={() => setConfigTarget(r)}>
          Cấu hình
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>Quản lý lương nhân viên</Title>
          <Text type="secondary">
            Cấu hình lương cơ bản, tự động gom tiền công KTV đã duyệt, tính khấu trừ và chi trả bảng lương tháng.
          </Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => { loadPeriods(selectedPeriodId); loadConfigs(); }}>
            Làm mới
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              createForm.setFieldsValue({ thang: now.getMonth() + 1, nam: now.getFullYear(), ghiChu: '' });
              setCreateOpen(true);
            }}
          >
            Tạo bảng lương tháng
          </Button>
        </Space>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'periods',
            label: `Bảng lương tháng (${periods.length})`,
            children: (
              <>
                <Card variant="borderless" style={{ marginBottom: 16, borderRadius: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <Space wrap>
                      <Text strong>Chọn kỳ lương:</Text>
                      <Select
                        style={{ width: 280 }}
                        loading={loadingPeriods}
                        placeholder="Chưa có kỳ lương nào"
                        value={selectedPeriodId}
                        onChange={handleSelectPeriod}
                        options={periods.map((p) => ({
                          value: p.id,
                          label: `Tháng ${String(p.thang).padStart(2, '0')}/${p.nam} — ${
                            p.trangThai === 'NHAP' ? 'Nháp' : p.trangThai === 'DA_DUYET' ? 'Đã duyệt' : 'Đã chi trả hết'
                          } (${p.soDaChi}/${p.soNhanVien})`,
                        }))}
                      />
                      {kyLuong && <StatusTag value={kyLuong.trangThai} />}
                    </Space>

                    {kyLuong && (
                      <Space wrap>
                        {isDraft && (
                          <>
                            <Button icon={<SyncOutlined />} loading={busy} onClick={handleRecalculate}>
                              Tính lại từ cấu hình & việc KTV
                            </Button>
                            <Popconfirm
                              title={`Duyệt bảng lương ${periodLabel}?`}
                              description="Sau khi duyệt sẽ khóa chỉnh sửa và cho phép ghi nhận chi trả."
                              onConfirm={handleApprove}
                            >
                              <Button type="primary" icon={<CheckCircleOutlined />} loading={busy}>
                                Duyệt bảng lương
                              </Button>
                            </Popconfirm>
                            <Popconfirm
                              title={`Xóa bảng lương nháp ${periodLabel}?`}
                              description="Các công việc KTV đã gắn sẽ được gỡ liên kết."
                              onConfirm={handleDeletePeriod}
                            >
                              <Button danger icon={<DeleteOutlined />} loading={busy}>
                                Xóa nháp
                              </Button>
                            </Popconfirm>
                          </>
                        )}
                        {isApproved && (
                          <>
                            {kyLuong.soDaChi === 0 && (
                              <Popconfirm
                                title="Mở khóa bảng lương về Nháp?"
                                onConfirm={handleReopen}
                              >
                                <Button icon={<UnlockOutlined />} loading={busy}>
                                  Mở khóa sửa
                                </Button>
                              </Popconfirm>
                            )}
                            <Button type="primary" icon={<DollarOutlined />} loading={busy} onClick={() => openPayModal('all')}>
                              Chi trả tất cả còn lại ({kyLuong.soNhanVien - kyLuong.soDaChi})
                            </Button>
                          </>
                        )}
                      </Space>
                    )}
                  </div>
                </Card>

                {kyLuong ? (
                  <>
                    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                      <Col xs={12} md={6}>
                        <Card variant="borderless">
                          <Statistic title="Tổng quỹ lương thực lĩnh" value={kyLuong.tongQuyLuong} suffix="₫" />
                        </Card>
                      </Col>
                      <Col xs={12} md={6}>
                        <Card variant="borderless">
                          <Statistic title="Tổng tiền công KTV gom vào" value={kyLuong.tongTienCongKtv} suffix="₫" />
                        </Card>
                      </Col>
                      <Col xs={12} md={6}>
                        <Card variant="borderless">
                          <Statistic
                            title="Đã chi trả"
                            value={kyLuong.tongDaChi}
                            suffix="₫"
                            valueStyle={{ color: '#15803d' }}
                          />
                        </Card>
                      </Col>
                      <Col xs={12} md={6}>
                        <Card variant="borderless">
                          <Statistic
                            title={`Còn lại (${kyLuong.soNhanVien - kyLuong.soDaChi}/${kyLuong.soNhanVien} NV)`}
                            value={kyLuong.tongConLai}
                            suffix="₫"
                            valueStyle={{ color: kyLuong.tongConLai > 0 ? '#d97706' : '#15803d' }}
                          />
                        </Card>
                      </Col>
                    </Row>

                    <Alert
                      type="info"
                      showIcon
                      style={{ marginBottom: 12 }}
                      message="Cơ chế liên kết tiền công KTV"
                      description="Các đầu việc sửa chữa đã duyệt công (chưa chi trả lẻ ở Đối soát tài chính) được tự động cộng vào phiếu lương tháng của KTV. Khi ghi nhận chi trả phiếu lương, các đầu việc đó sẽ tự động đánh dấu đã chi để tránh trả trùng."
                    />

                    <Card variant="borderless" style={{ borderRadius: 10 }}>
                      <Table
                        size="small"
                        rowKey="id"
                        loading={loadingDetail}
                        dataSource={payslips}
                        columns={payslipColumns}
                        scroll={{ x: 1320 }}
                        pagination={false}
                      />
                    </Card>
                  </>
                ) : (
                  <Card variant="borderless">
                    <Alert
                      type="info"
                      showIcon
                      message="Chưa có bảng lương tháng nào"
                      description='Hãy vào tab "Cấu hình lương nhân viên" để thiết lập lương cơ bản, sau đó bấm "Tạo bảng lương tháng".'
                    />
                  </Card>
                )}
              </>
            ),
          },
          {
            key: 'configs',
            label: `Cấu hình lương nhân viên (${configs.length})`,
            children: (
              <Card variant="borderless" style={{ borderRadius: 10 }}>
                <Table
                  size="small"
                  rowKey="nhanVienId"
                  loading={loadingConfigs}
                  dataSource={configs}
                  columns={configColumns}
                  pagination={{ pageSize: 15 }}
                />
              </Card>
            ),
          },
        ]}
      />

      {/* Modal tạo kỳ lương */}
      <Modal
        open={createOpen}
        title="Tạo bảng lương tháng mới"
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        okText="Tạo bảng lương"
        cancelText="Hủy"
        confirmLoading={busy}
        destroyOnHidden
      >
        <Form form={createForm} layout="vertical" onFinish={handleCreatePeriod}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="thang" label="Tháng" rules={[{ required: true }]}>
                <Select
                  options={Array.from({ length: 12 }, (_, i) => ({
                    value: i + 1,
                    label: `Tháng ${String(i + 1).padStart(2, '0')}`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="nam" label="Năm" rules={[{ required: true }]}>
                <InputNumber min={2020} max={2100} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="ghiChu" label="Ghi chú kỳ lương">
            <Input.TextArea rows={2} maxLength={500} placeholder="VD: Bảng lương chính thức..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal chỉnh sửa phiếu lương nháp */}
      <Modal
        open={!!editSlip}
        title={`Chỉnh sửa phiếu lương · ${editSlip?.hoTen || ''}`}
        onCancel={() => setEditSlip(null)}
        onOk={() => editForm.submit()}
        okText="Lưu thay đổi"
        cancelText="Hủy"
        confirmLoading={busy}
        width={560}
        destroyOnHidden
      >
        {editSlip && (
          <Form form={editForm} layout="vertical" onFinish={handleUpdateSlip}>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item
                  name="ngayCongThucTe"
                  label={`Ngày công thực tế (Chuẩn: ${editSlip.ngayCongChuan})`}
                  rules={[{ required: true }]}
                >
                  <InputNumber min={0} max={31} step={0.5} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="thuong" label="Thưởng (VNĐ)">
                  <InputNumber min={0} step={100000} style={{ width: '100%' }} formatter={formatVnd} parser={parseVnd} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="phatKhauTru" label="Phạt / Khấu trừ khác (VNĐ)">
                  <InputNumber min={0} step={50000} style={{ width: '100%' }} formatter={formatVnd} parser={parseVnd} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="tamUng" label="Tạm ứng trong tháng (VNĐ)">
                  <InputNumber min={0} step={100000} style={{ width: '100%' }} formatter={formatVnd} parser={parseVnd} />
                </Form.Item>
              </Col>
            </Row>
            <Divider style={{ margin: '6px 0 12px' }}>Điều chỉnh thủ công BHXH / Thuế (nếu cần)</Divider>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="khauTruBaoHiem" label="Khấu trừ BHXH (VNĐ)">
                  <InputNumber min={0} step={50000} style={{ width: '100%' }} formatter={formatVnd} parser={parseVnd} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="thueTncn" label="Thuế TNCN (VNĐ)">
                  <InputNumber min={0} step={50000} style={{ width: '100%' }} formatter={formatVnd} parser={parseVnd} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="ghiChu" label="Ghi chú (lý do thưởng/phạt/tạm ứng)">
              <Input.TextArea rows={2} maxLength={500} />
            </Form.Item>
          </Form>
        )}
      </Modal>

      {/* Modal ghi nhận chi trả */}
      <Modal
        open={!!payAction}
        title={
          payAction?.mode === 'single'
            ? `Ghi chi trả lương · ${payAction.slip?.hoTen}`
            : `Chi trả tất cả phiếu lương còn lại (${periodLabel})`
        }
        onCancel={() => setPayAction(null)}
        onOk={() => payForm.submit()}
        okText="Xác nhận đã chi"
        cancelText="Hủy"
        confirmLoading={busy}
        destroyOnHidden
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          Thao tác này ghi nhận chứng từ chi trả lương vào hệ thống (không tự động chuyển khoản ngân hàng).
        </Text>
        <Form form={payForm} layout="vertical" onFinish={handlePaySubmit}>
          <Form.Item name="phuongThuc" label="Phương thức chi trả" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'CHUYEN_KHOAN', label: 'Chuyển khoản ngân hàng' },
                { value: 'TIEN_MAT', label: 'Tiền mặt' },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="maThamChieu"
            label="Mã chứng từ / Số lệnh chuyển khoản"
            rules={[{ required: true, whitespace: true, message: 'Nhập mã chứng từ chi trả' }]}
          >
            <Input maxLength={100} placeholder="VD: UNC-202612-001 hoặc PC-012" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal cấu hình lương */}
      <SalaryConfigModal
        open={!!configTarget}
        employee={configTarget}
        onCancel={() => setConfigTarget(null)}
        onSaved={() => {
          setConfigTarget(null);
          loadConfigs();
        }}
      />

      {/* Modal xem / in chi tiết phiếu lương */}
      <PayslipDetailModal
        open={!!viewSlip}
        payslip={viewSlip}
        periodLabel={periodLabel}
        onCancel={() => setViewSlip(null)}
      />
    </div>
  );
}
