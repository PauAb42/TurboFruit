import { useMemo, useState } from 'react';
import {
  Card,
  Table,
  Tag,
  Tabs,
  Statistic,
  Row,
  Col,
  Progress,
  Space,
  Typography,
  Badge,
  Button,
  Tooltip,
  Timeline,
  Alert,
  List,
  Avatar,
  Divider
} from 'antd';
import {
  CheckCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  InboxOutlined,
  ReloadOutlined,
  BellOutlined,
  SyncOutlined,
  AlertOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useProductos } from '../hooks/useProductos';
import { useMovimientos } from '../hooks/useMovimientos';
import { Producto } from '../types';

const { Title, Text, Paragraph } = Typography;

const Caducidad: React.FC = () => {
  const { productos, loading: loadingProductos, refreshProductos } = useProductos();
  const { entradas, salidas, refreshMovimientos } = useMovimientos();

  const stats = useMemo(() => {
    const hoy = dayjs();
    const enUnaSemana = hoy.add(7, 'day');
    const enDosSemanas = hoy.add(14, 'day');

    const vigentes = productos.filter(p => dayjs(p.fechaCaducidad).isAfter(enUnaSemana));
    const porCaducar7 = productos.filter(p => {
      const fecha = dayjs(p.fechaCaducidad);
      return fecha.isAfter(hoy) && fecha.isBefore(enUnaSemana);
    });
    const porCaducar14 = productos.filter(p => {
      const fecha = dayjs(p.fechaCaducidad);
      return fecha.isAfter(enUnaSemana) && fecha.isBefore(enDosSemanas);
    });
    const caducados = productos.filter(p => dayjs(p.fechaCaducidad).isBefore(hoy));

    const stockVigente = vigentes.reduce((acc, p) => acc + p.stock, 0);
    const stockEnRiesgo = porCaducar7.reduce((acc, p) => acc + p.stock, 0);
    const stockProximo = porCaducar14.reduce((acc, p) => acc + p.stock, 0);
    const stockPerdido = caducados.reduce((acc, p) => acc + p.stock, 0);
    const valorPerdido = caducados.reduce((acc, p) => acc + (p.stock * p.precio), 0);

    return {
      vigentes,
      porCaducar7,
      porCaducar14,
      caducados,
      stockVigente,
      stockEnRiesgo,
      stockProximo,
      stockPerdido,
      valorPerdido,
      totalStock: productos.reduce((acc, p) => acc + p.stock, 0)
    };
  }, [productos]);

  const getDiasRestantes = (fecha: string) => {
    return dayjs(fecha).diff(dayjs(), 'day');
  };

  const getColorPorDias = (dias: number) => {
    if (dias < 0) return 'red';
    if (dias <= 3) return 'red';
    if (dias <= 7) return 'orange';
    if (dias <= 14) return 'gold';
    return 'green';
  };

  const getIconoPorDias = (dias: number) => {
    if (dias < 0) return <CloseCircleOutlined />;
    if (dias <= 3) return <CloseCircleOutlined />;
    if (dias <= 7) return <WarningOutlined />;
    return <CheckCircleOutlined />;
  };

  const getTagPorDias = (dias: number) => {
    if (dias < 0) return { color: 'red', text: 'CADUCADO' };
    if (dias <= 3) return { color: 'red', text: 'CRÍTICO' };
    if (dias <= 7) return { color: 'orange', text: 'URGENTE' };
    if (dias <= 14) return { color: 'gold', text: 'PRONTO' };
    return { color: 'green', text: 'OK' };
  };

  const columns = (mostrarAcciones: boolean = true) => [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 60,
    },
    {
      title: 'Producto',
      dataIndex: 'nombre',
      key: 'nombre',
      render: (nombre: string, record: Producto) => (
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
      width: 100,
      render: (stock: number, record: Producto) => (
        <Badge
          count={`${stock} ${record.unidad}`}
          style={{ backgroundColor: '#1890ff' }}
          showZero
        />
      ),
      sorter: (a: Producto, b: Producto) => a.stock - b.stock,
    },
    {
      title: 'Fecha',
      dataIndex: 'fechaCaducidad',
      key: 'fechaCaducidad',
      width: 120,
      render: (fecha: string) => dayjs(fecha).format('DD/MM/YYYY'),
      sorter: (a: Producto, b: Producto) =>
        dayjs(a.fechaCaducidad).unix() - dayjs(b.fechaCaducidad).unix(),
    },
    {
      title: 'Días',
      key: 'dias',
      width: 100,
      render: (_: any, record: Producto) => {
        const dias = getDiasRestantes(record.fechaCaducidad);
        const tag = getTagPorDias(dias);
        return (
          <Tag color={tag.color} icon={getIconoPorDias(dias)}>
            {dias < 0 ? `${Math.abs(dias)} días` : `${dias} días`}
          </Tag>
        );
      },
      sorter: (a: Producto, b: Producto) =>
        getDiasRestantes(a.fechaCaducidad) - getDiasRestantes(b.fechaCaducidad),
    },
    {
      title: 'Estado',
      key: 'estado',
      width: 140,
      render: (_: any, record: Producto) => {
        const dias = getDiasRestantes(record.fechaCaducidad);
        const tag = getTagPorDias(dias);
        return <Tag color={tag.color}>{tag.text}</Tag>;
      },
    },
  ];

  const productosCriticos = useMemo(() =>
    [...stats.porCaducar7, ...stats.caducados]
      .sort((a, b) => getDiasRestantes(a.fechaCaducidad) - getDiasRestantes(b.fechaCaducidad)),
    [stats.porCaducar7, stats.caducados]
  );

  const tabItems = [
    {
      key: '1',
      label: (
        <span>
          <CheckCircleOutlined />
          Vigentes ({stats.vigentes.length})
        </span>
      ),
      children: (
        <Table
          dataSource={stats.vigentes}
          columns={columns()}
          rowKey="id"
          loading={loadingProductos}
          pagination={{ pageSize: 10 }}
          locale={{
            emptyText: (
              <div style={{ padding: 40 }}>
                <InboxOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />
                <Paragraph type="secondary" style={{ marginTop: 16 }}>
                  No hay productos vigentes
                </Paragraph>
              </div>
            )
          }}
        />
      ),
    },
    {
      key: '2',
      label: (
        <span>
          <ExclamationCircleOutlined />
          Esta Semana ({stats.porCaducar7.length})
        </span>
      ),
      children: (
        <Table
          dataSource={stats.porCaducar7}
          columns={columns()}
          rowKey="id"
          loading={loadingProductos}
          pagination={{ pageSize: 10 }}
          locale={{
            emptyText: (
              <div style={{ padding: 40 }}>
                <CheckCircleOutlined style={{ fontSize: 48, color: '#52c41a' }} />
                <Paragraph type="secondary" style={{ marginTop: 16 }}>
                  ¡Ningún producto caduca esta semana!
                </Paragraph>
              </div>
            )
          }}
          rowClassName={(record) => {
            const dias = getDiasRestantes(record.fechaCaducidad);
            return dias <= 3 ? 'row-critico' : '';
          }}
        />
      ),
    },
    {
      key: '3',
      label: (
        <span>
          <CalendarOutlined />
          Próxima Semana ({stats.porCaducar14.length})
        </span>
      ),
      children: (
        <Table
          dataSource={stats.porCaducar14}
          columns={columns()}
          rowKey="id"
          loading={loadingProductos}
          pagination={{ pageSize: 10 }}
          locale={{
            emptyText: (
              <div style={{ padding: 40 }}>
                <InboxOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />
                <Paragraph type="secondary" style={{ marginTop: 16 }}>
                  No hay productos para la próxima semana
                </Paragraph>
              </div>
            )
          }}
        />
      ),
    },
    {
      key: '4',
      label: (
        <span>
          <CloseCircleOutlined />
          Caducados ({stats.caducados.length})
        </span>
      ),
      children: (
        <Table
          dataSource={stats.caducados}
          columns={columns()}
          rowKey="id"
          loading={loadingProductos}
          pagination={{ pageSize: 10 }}
          locale={{
            emptyText: (
              <div style={{ padding: 40 }}>
                <CheckCircleOutlined style={{ fontSize: 48, color: '#52c41a' }} />
                <Paragraph type="secondary" style={{ marginTop: 16 }}>
                  No hay productos caducados
                </Paragraph>
              </div>
            )
          }}
          rowClassName="row-caducado"
        />
      ),
    },
  ];

  const porcentajePerdida = stats.totalStock > 0
    ? (stats.stockPerdido / stats.totalStock) * 100
    : 0;

  const handleRefresh = async () => {
    await Promise.all([refreshProductos(), refreshMovimientos()]);
  };

  return (
    <div>
      {/* Alert de productos caducados al inicio */}
      {stats.caducados.length > 0 && (
        <Alert
          message={`${stats.caducados.length} productos caducados`}
          description={
            <Text strong style={{ color: '#f5222d', fontSize: 16 }}>
              El valor perdido por productos caducados es de: ${stats.valorPerdido.toFixed(2)}
            </Text>
          }
          type="error"
          showIcon
          style={{ marginBottom: 24 }}
        />
      )}

      {/* Stats Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card tabIndex={0} aria-label="Stock vigente">
            <Statistic
              title="Vigente"
              value={stats.stockVigente}
              suffix="kg"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card tabIndex={0} aria-label="Stock en riesgo">
            <Statistic
              title="En Riesgo (7d)"
              value={stats.stockEnRiesgo}
              suffix="kg"
              prefix={<WarningOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card tabIndex={0} aria-label="Stock próximo a caducar">
            <Statistic
              title="Próximo (14d)"
              value={stats.stockProximo}
              suffix="kg"
              prefix={<CalendarOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card tabIndex={0} aria-label="Stock perdido">
            <Statistic
              title="Stock Perdido"
              value={stats.stockPerdido}
              suffix="kg"
              prefix={<CloseCircleOutlined />}
              valueStyle={{ color: '#f5222d' }}
            />
            <Progress
              percent={porcentajePerdida}
              status="exception"
              size="small"
              style={{ marginTop: 8 }}
              format={() => `${porcentajePerdida.toFixed(1)}%`}
            />
          </Card>
        </Col>
      </Row>

      {/* Resumen Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <ClockCircleOutlined />
                Resumen de Caducidad
              </Space>
            }
            tabIndex={0}
          >
            <Row gutter={[16, 16]}>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    background: '#f6ffed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 8px'
                  }}>
                    <CheckCircleOutlined style={{ fontSize: 28, color: '#52c41a' }} />
                  </div>
                  <Text strong>{stats.vigentes.length}</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: 12 }}>Vigentes</Text>
                </div>
              </Col>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    background: '#fff7e6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 8px'
                  }}>
                    <WarningOutlined style={{ fontSize: 28, color: '#fa8c16' }} />
                  </div>
                  <Text strong>{stats.porCaducar7.length}</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: 12 }}>Esta Semana</Text>
                </div>
              </Col>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    background: '#fff2f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 8px'
                  }}>
                    <CloseCircleOutlined style={{ fontSize: 28, color: '#f5222d' }} />
                  </div>
                  <Text strong>{stats.caducados.length}</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: 12 }}>Caducados</Text>
                </div>
              </Col>
            </Row>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <BellOutlined />
                Productos Críticos
              </Space>
            }
            tabIndex={0}
          >
            {productosCriticos.length > 0 ? (
              <List
                size="small"
                dataSource={productosCriticos.slice(0, 4)}
                renderItem={(producto) => {
                  const dias = getDiasRestantes(producto.fechaCaducidad);
                  return (
                    <List.Item>
                      <List.Item.Meta
                        avatar={
                          <Avatar
                            style={{
                              backgroundColor: dias < 0 ? '#ff4d4f' : '#fa8c16'
                            }}
                            icon={getIconoPorDias(dias)}
                          />
                        }
                        title={producto.nombre}
                        description={
                          <Space>
                            <Tag color={getColorPorDias(dias)}>
                              {dias < 0 ? `${Math.abs(dias)} días` : `${dias} días`}
                            </Tag>
                            <Text type="secondary">
                              {producto.stock} {producto.unidad}
                            </Text>
                          </Space>
                        }
                      />
                    </List.Item>
                  );
                }}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: 20 }}>
                <CheckCircleOutlined style={{ fontSize: 32, color: '#52c41a' }} />
                <Paragraph type="secondary" style={{ marginTop: 8 }}>
                  ¡No hay productos en riesgo!
                </Paragraph>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Main Tabs */}
      <Card
        title={
          <Space>
            <InboxOutlined />
            Control de Caducidad
          </Space>
        }
        extra={
          <Button icon={<ReloadOutlined />} onClick={handleRefresh} loading={loadingProductos}>
            Actualizar
          </Button>
        }
        tabIndex={0}
        aria-label="Control de caducidad"
      >
        <Tabs items={tabItems} />
      </Card>

      <style>{`
        .row-critico {
          background-color: #fff2f0;
        }
        .row-critico:hover > td {
          background-color: #ffccc7 !important;
        }
        .row-caducado {
          background-color: #ffeded;
          text-decoration: line-through;
          opacity: 0.7;
        }
        .row-caducado:hover > td {
          background-color: #ffb1b1 !important;
        }
      `}</style>
    </div>
  );
};

export default Caducidad;