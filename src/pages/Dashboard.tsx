import { useEffect, useState, useMemo } from 'react';
import {
  Row,
  Col,
  Card,
  Statistic,
  Table,
  Tag,
  Typography,
  List,
  Avatar,
  Progress,
  Badge,
  Button,
  Space,
  Tooltip,
  Spin
} from 'antd';
import {
  ShoppingOutlined,
  WarningOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  RiseOutlined,
  ClockCircleOutlined,
  SyncOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useProductos } from '../hooks/useProductos';
import { useMovimientos } from '../hooks/useMovimientos';
import { Producto } from '../types';

const { Title, Text, Paragraph } = Typography;

// Componente de tarjeta de estadística mejorada
interface StatCardProps {
  title: string;
  value: number | string;
  suffix?: string;
  prefix?: React.ReactNode;
  valueStyle?: React.CSSProperties;
  trend?: number;
  icon?: React.ReactNode;
  color?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  suffix,
  prefix,
  valueStyle,
  trend,
  icon,
  color
}) => (
  <Card
    hoverable
    style={{ height: '100%' }}
    styles={{ body: { padding: 20 } }}
    tabIndex={0}
    aria-label={title}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div>
        <Text type="secondary" style={{ fontSize: 13, marginBottom: 4, display: 'block' }}>
          {title}
        </Text>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          {icon && (
            <span style={{ color: color || '#52c41a', fontSize: 24 }}>
              {icon}
            </span>
          )}
          <Statistic
            value={value}
            valueStyle={{ fontSize: 28, fontWeight: 600, ...valueStyle }}
            prefix={prefix}
            suffix={suffix}
          />
        </div>
        {trend !== undefined && (
          <div style={{ marginTop: 8 }}>
            <Text type={trend >= 0 ? 'success' : 'danger'} style={{ fontSize: 12 }}>
              {trend >= 0 ? '+' : ''}{trend}% vs semana anterior
            </Text>
          </div>
        )}
      </div>
      {trend !== undefined && (
        <Progress
          type="circle"
          percent={Math.min(Math.abs(trend), 100)}
          width={50}
          format={(percent) => (
            <span style={{ fontSize: 12, fontWeight: 600 }}>
              {trend >= 0 ? <RiseOutlined /> : <ArrowDownOutlined />}
            </span>
          )}
          strokeColor={trend >= 0 ? '#52c41a' : '#f5222d'}
          trailColor="#f0f0f0"
          showInfo={false}
        />
      )}
    </div>
  </Card>
);

const Dashboard: React.FC = () => {
  const { productos, loading: loadingProductos, refreshProductos } = useProductos();
  const { entradas, salidas, loading: loadingMovimientos, refreshMovimientos } = useMovimientos();
  const [refreshing, setRefreshing] = useState(false);

  const stats = useMemo(() => {
    const hoy = dayjs();
    const enUnaSemana = hoy.add(7, 'day');
    const haceUnaSemana = hoy.subtract(7, 'day');

    const stockTotal = productos.reduce((acc, p) => acc + p.stock, 0);
    const valorInventario = productos.reduce((acc, p) => acc + (p.stock * p.precio), 0);
    const porCaducar = productos.filter(p => {
      const fecha = dayjs(p.fechaCaducidad);
      return fecha.isAfter(hoy) && fecha.isBefore(enUnaSemana);
    }).length;
    const caducados = productos.filter(p => dayjs(p.fechaCaducidad).isBefore(hoy)).length;
    const productosConStock = productos.filter(p => p.stock > 0).length;

    const entradasSemana = entradas
      .filter(e => dayjs(e.fecha).isAfter(haceUnaSemana))
      .reduce((acc, e) => acc + e.cantidad, 0);
    const salidasSemana = salidas
      .filter(s => dayjs(s.fecha).isAfter(haceUnaSemana))
      .reduce((acc, s) => acc + s.cantidad, 0);

    return {
      stockTotal,
      valorInventario,
      porCaducar,
      caducados,
      productosConStock,
      entradasSemana,
      salidasSemana,
      totalEntradas: entradas.reduce((acc, e) => acc + e.cantidad, 0),
      totalSalidas: salidas.reduce((acc, s) => acc + s.cantidad, 0)
    };
  }, [productos, entradas, salidas]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshProductos(), refreshMovimientos()]);
    setRefreshing(false);
  };

  const getEstadoCaducidad = (fechaCaducidad: string) => {
    const fecha = dayjs(fechaCaducidad);
    const hoy = dayjs();
    const enUnaSemana = hoy.add(7, 'day');

    if (fecha.isBefore(hoy)) return { color: 'red', text: 'Caducado', icon: <CloseCircleOutlined /> };
    if (fecha.isBefore(enUnaSemana)) return { color: 'orange', text: 'Por caducar', icon: <WarningOutlined /> };
    return { color: 'green', text: 'Vigente', icon: <CheckCircleOutlined /> };
  };

  const productosRecientes = useMemo(() =>
    productos.slice(0, 6).map(p => ({
      ...p,
      estado: getEstadoCaducidad(p.fechaCaducidad),
      diasRestantes: dayjs(p.fechaCaducidad).diff(dayjs(), 'day')
    })),
    [productos]
  );

  const movimientosRecientes = useMemo(() =>
    [...entradas, ...salidas]
      .sort((a, b) => dayjs(b.fecha).unix() - dayjs(a.fecha).unix())
      .slice(0, 5),
    [entradas, salidas]
  );

  const movimientosColumns = [
    {
      title: 'Tipo',
      key: 'tipo',
      width: 80,
      render: (_: any, record: any) => {
        const isEntrada = 'proveedor' in record;
        return (
          <Badge
            color={isEntrada ? '#52c41a' : '#f5222d'}
            text={isEntrada ? 'Entrada' : 'Salida'}
          />
        );
      },
    },
    {
      title: 'Cantidad',
      dataIndex: 'cantidad',
      key: 'cantidad',
      width: 100,
      render: (cantidad: number, record: any) => {
        const producto = productos.find(p => p.id === record.productoId);
        return `${cantidad} ${producto?.unidad || ''}`;
      },
    },
    {
      title: 'Fecha',
      dataIndex: 'fecha',
      key: 'fecha',
      render: (fecha: string) => dayjs(fecha).format('DD/MM'),
    },
  ];

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-in-out' }}>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Panel de Control
          </Title>
          <Text type="secondary">
            Resumen de tu frutería - {dayjs().format('dddd, D [de] MMMM [de] YYYY')}
          </Text>
        </div>
        <Button
          icon={<SyncOutlined spin={refreshing} />}
          onClick={handleRefresh}
          loading={refreshing}
        >
          Actualizar
        </Button>
      </div>

      {/* Stats Grid */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Stock Total"
            value={stats.stockTotal}
            suffix="kg"
            prefix={<ShoppingOutlined />}
            icon={<ShoppingOutlined />}
            color="#52c41a"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Valor Inventario"
            value={stats.valorInventario.toFixed(2)}
            prefix="$"
            icon={<RiseOutlined />}
            color="#1890ff"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Por Caducar"
            value={stats.porCaducar}
            icon={<WarningOutlined />}
            color={stats.porCaducar > 0 ? '#fa8c16' : '#52c41a'}
            trend={stats.porCaducar > 0 ? 10 : 0}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Productos Activos"
            value={`${stats.productosConStock}/${productos.length}`}
            icon={<CheckCircleOutlined />}
            color="#722ed1"
          />
        </Col>
      </Row>

      {/* Entradas/Salidas */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12}>
          <Card
            hoverable
            style={{ height: '100%' }}
            tabIndex={0}
            aria-label="Resumen de entradas"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <Avatar style={{ backgroundColor: '#52c41a' }} icon={<ArrowDownOutlined />} />
              <div>
                <Text type="secondary" style={{ fontSize: 13 }}>Entradas (esta semana)</Text>
                <Statistic
                  value={stats.entradasSemana}
                  suffix="kg"
                  valueStyle={{ fontSize: 24, fontWeight: 600, color: '#52c41a' }}
                />
              </div>
            </div>
            <Progress
              percent={Math.min((stats.entradasSemana / Math.max(stats.stockTotal, 1)) * 100, 100)}
              strokeColor="#52c41a"
              showInfo={false}
              size="small"
            />
            <div style={{ marginTop: 8 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Total histórico: {stats.totalEntradas} kg
              </Text>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12}>
          <Card
            hoverable
            style={{ height: '100%' }}
            tabIndex={0}
            aria-label="Resumen de salidas"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <Avatar style={{ backgroundColor: '#f5222d' }} icon={<ArrowUpOutlined />} />
              <div>
                <Text type="secondary" style={{ fontSize: 13 }}>Salidas (esta semana)</Text>
                <Statistic
                  value={stats.salidasSemana}
                  suffix="kg"
                  valueStyle={{ fontSize: 24, fontWeight: 600, color: '#f5222d' }}
                />
              </div>
            </div>
            <Progress
              percent={Math.min((stats.salidasSemana / Math.max(stats.stockTotal, 1)) * 100, 100)}
              strokeColor="#f5222d"
              showInfo={false}
              size="small"
            />
            <div style={{ marginTop: 8 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Total histórico: {stats.totalSalidas} kg
              </Text>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Alerts */}
      {stats.caducados > 0 && (
        <Card
          style={{
            marginBottom: 24,
            borderLeft: '4px solid #f5222d',
            background: '#fff2f0'
          }}
          bodyStyle={{ padding: 16 }}
        >
          <Space>
            <Badge color="#f5222d" />
            <Text strong style={{ color: '#f5222d' }}>
              Atención: {stats.caducados} producto(s) caducado(s) necesita(n) ser removido(s)
            </Text>
            <Button type="link" size="small" href="/caducidad">
              Ver detalles
            </Button>
          </Space>
        </Card>
      )}

      {/* Tables */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            title={
              <Space>
                <ShoppingOutlined />
                <span>Estado de Productos</span>
              </Space>
            }
            extra={
              <Button type="link" href="/productos">
                Ver todos
              </Button>
            }
            tabIndex={0}
            aria-label="Tabla de productos recientes"
          >
            <Table
              dataSource={productosRecientes}
              columns={[
                {
                  title: 'Producto',
                  dataIndex: 'nombre',
                  key: 'nombre',
                  render: (nombre: string, record: any) => (
                    <div>
                      <Text strong>{nombre}</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {record.categoria}
                      </Text>
                    </div>
                  ),
                },
                {
                  title: 'Stock',
                  dataIndex: 'stock',
                  key: 'stock',
                  render: (stock: number, record: any) => (
                    <Text strong>{stock} {record.unidad}</Text>
                  ),
                },
                {
                  title: 'Días',
                  dataIndex: 'diasRestantes',
                  key: 'diasRestantes',
                  render: (dias: number) => (
                    <Tag color={dias < 0 ? 'red' : dias < 7 ? 'orange' : 'green'}>
                      {dias < 0 ? `${Math.abs(dias)} días` : `${dias} días`}
                    </Tag>
                  ),
                },
                {
                  title: 'Estado',
                  dataIndex: 'estado',
                  key: 'estado',
                  render: (estado: any) => (
                    <Tag icon={estado.icon} color={estado.color}>
                      {estado.text}
                    </Tag>
                  ),
                },
              ]}
              rowKey="id"
              pagination={false}
              size="small"
              loading={loadingProductos || refreshing}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card
            title={
              <Space>
                <ClockCircleOutlined />
                <span>Movimientos Recientes</span>
              </Space>
            }
            tabIndex={0}
            aria-label="Lista de movimientos recientes"
            loading={loadingMovimientos || refreshing}
          >
            <List
              dataSource={movimientosRecientes}
              renderItem={(item: any) => {
                const isEntrada = 'proveedor' in item;
                const producto = productos.find(p => p.id === item.productoId);
                return (
                  <List.Item>
                    <List.Item.Meta
                      avatar={
                        <Avatar
                          icon={isEntrada ? <ArrowDownOutlined /> : <ArrowUpOutlined />}
                          style={{
                            backgroundColor: isEntrada ? '#52c41a' : '#f5222d',
                            animation: 'pulse 2s infinite'
                          }}
                        />
                      }
                      title={
                        <Space>
                          <Badge
                            color={isEntrada ? '#52c41a' : '#f5222d'}
                            text={isEntrada ? 'Entrada' : 'Salida'}
                          />
                        </Space>
                      }
                      description={
                        <div>
                          <Text>{producto?.nombre || 'Producto'}</Text>
                          <br />
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {item.cantidad} {producto?.unidad} - {dayjs(item.fecha).format('DD/MM/YYYY')}
                          </Text>
                        </div>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
