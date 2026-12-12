import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Descriptions, Row, Statistic, Table, Tag, Typography, message } from 'antd';
import { EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import { api } from '../../services/api';
import StatusTag from '../../components/StatusTag';
import PayslipDetailModal from './PayslipDetailModal';

const { Title, Text } = Typography;
const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`;

export default function MyPayrollPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewSlip, setViewSlip] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getLuongCuaToiV3();
      setData(res?.data || null);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải thông tin lương.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  const cfg = data?.cauHinh;
  const slips = data?.phieuLuongs || [];
  const latest = slips[0];

  const columns = [
    {
      title: 'Kỳ lương',
      render: (_, r) => <strong>Tháng {String(r.thang).padStart(2, '0')}/{r.nam}</strong>,
    },
    {
      title: 'Ngày công',
      align: 'center',
      render: (_, r) => `${r.ngayCongThucTe} / ${r.ngayCongChuan}`,
    },
    {
      title: 'Lương công',
      dataIndex: 'luongTheoNgayCong',
      align: 'right',
      render: money,
    },
    {
      title: 'Phụ cấp',
      align: 'right',
      render: (_, r) => money((r.phuCapChucVu || 0) + (r.phuCapKhac || 0)),
    },
    {
      title: 'Công sửa chữa',
      dataIndex: 'tienCongSuaChua',
      align: 'right',
      render: (v, r) => (v > 0 ? `${money(v)} (${r.soViecSuaChua})` : '—'),
    },
    {
      title: 'Thưởng',
      dataIndex: 'thuong',
      align: 'right',
      render: (v) => (v > 0 ? money(v) : '—'),
    },
    {
      title: 'Khấu trừ & Ứng',
      align: 'right',
      render: (_, r) => {
        const ded =
          Number(r.khauTruBaoHiem || 0) +
          Number(r.thueTncn || 0) +
          Number(r.phatKhauTru || 0) +
          Number(r.tamUng || 0);
        return ded > 0 ? <Text type="danger">- {money(ded)}</Text> : '—';
      },
    },
    {
      title: 'Thực lĩnh',
      dataIndex: 'thucLinh',
      align: 'right',
      render: (v) => <Text strong style={{ color: '#15803d' }}>{money(v)}</Text>,
    },
    {
      title: 'Chi trả',
      dataIndex: 'trangThaiChiTra',
      render: (v) => <StatusTag value={v} />,
    },
    {
      title: '',
      width: 110,
      render: (_, r) => (
        <Button
          size="small"
          icon={<EyeOutlined />}
          onClick={() =>
            setViewSlip({
              ...r,
              hoTen: data?.nhanVien?.hoTen,
              maNv: data?.nhanVien?.maNv,
              soTaiKhoan: cfg?.soTaiKhoan,
              tenNganHang: cfg?.tenNganHang,
            })
          }
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>Lương của tôi</Title>
          <Text type="secondary">Xem chế độ lương hiện tại và lịch sử phiếu lương hàng tháng đã được duyệt.</Text>
        </div>
        <Button icon={<ReloadOutlined />} loading={loading} onClick={load}>
          Làm mới
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={8}>
          <Card variant="borderless">
            <Statistic title="Lương cơ bản hiện tại" value={cfg?.luongCoBan || 0} suffix="₫" />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card variant="borderless">
            <Statistic
              title="Tổng phụ cấp / tháng"
              value={(cfg?.phuCapChucVu || 0) + (cfg?.phuCapKhac || 0)}
              suffix="₫"
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card variant="borderless">
            <Statistic
              title={latest ? `Thực lĩnh gần nhất (T${String(latest.thang).padStart(2, '0')}/${latest.nam})` : 'Thực lĩnh gần nhất'}
              value={latest?.thucLinh || 0}
              suffix="₫"
              valueStyle={{ color: '#15803d' }}
            />
          </Card>
        </Col>
      </Row>

      {cfg ? (
        <Card variant="borderless" title="Thông tin chế độ lương hiện tại" style={{ marginBottom: 16, borderRadius: 10 }}>
          <Descriptions size="small" column={{ xs: 1, sm: 2, md: 3 }}>
            <Descriptions.Item label="Ngày công chuẩn">{cfg.ngayCongChuan} ngày / tháng</Descriptions.Item>
            <Descriptions.Item label="Đóng BHXH (10.5%)">
              {cfg.coDongBaoHiem ? <Tag color="blue">Có ({money(cfg.mucLuongDongBh)})</Tag> : <Tag>Không</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="Thuế TNCN">
              {cfg.tuTinhThueTncn ? <Tag color="purple">Tự tính ({cfg.soNguoiPhuThuoc} NPT)</Tag> : <Tag>Không áp dụng</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="Ngân hàng nhận lương">
              {cfg.tenNganHang ? `${cfg.tenNganHang} · ${cfg.soTaiKhoan || '—'}` : 'Chưa cập nhật'}
            </Descriptions.Item>
          </Descriptions>
        </Card>
      ) : (
        !loading && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="Chưa có cấu hình lương"
            description="Quản trị viên chưa thiết lập mức lương cơ bản cho tài khoản của bạn."
          />
        )
      )}

      <Card variant="borderless" title="Lịch sử phiếu lương" style={{ borderRadius: 10 }}>
        <Table
          size="small"
          rowKey="id"
          loading={loading}
          dataSource={slips}
          columns={columns}
          pagination={{ pageSize: 12 }}
          locale={{ emptyText: 'Chưa có phiếu lương nào được duyệt' }}
        />
      </Card>

      <PayslipDetailModal
        open={!!viewSlip}
        payslip={viewSlip}
        onCancel={() => setViewSlip(null)}
      />
    </div>
  );
}
