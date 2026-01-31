import { useState, useMemo } from 'react';
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  message,
  Row,
  Col,
  Statistic,
  Space,
  Tag,
  Badge,
  Timeline,
  Typography,
  Divider,
  Tooltip,
  Drawer,
  Descriptions,
  Alert
} from 'antd';
import {
  PlusOutlined,
  ArrowUpOutlined,
  ShoppingCartOutlined,
  CalendarOutlined,
  SearchOutlined,
  EyeOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  HistoryOutlined,
  DollarOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useProductos } from '../hooks/useProductos';
import { useMovimientos } from '../hooks/useMovimientos';
import { createSalida, updateProducto } from '../services/api';

const { Option } = Select;
const { Text, Title, Paragraph } = Typography;
const { TextArea } = Input;

const Salidas: React.FC = () => {
  const { productos, refreshProductos } = useProductos();
  const { salidas, refreshMovimientos } = useMovimientos();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedSalida, setSelectedSalida] = useState<any>(null);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [dateRange, setDateRange] = useState<any>(null);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [stockWarning, setStockWarning] = useState<string | null>(null);

  const totalSalidas = useMemo(() =>
    salidas.reduce((acc, s) => acc + s.cantidad, 0),
    [salidas]
  );

  const salidasMes = useMemo(() =>
    salidas
      .filter(s => dayjs(s.fecha).isSame(dayjs(), 'month'))
      .reduce((acc, s) => acc + s.cantidad, 0),
    [salidas]
  );

  const valorVentas = useMemo(() =>
    salidas
      .filter(s => s.motivo === 'Venta')
      .reduce((acc, s) => {
        const producto = productos.find(p => p.id === s.productoId);
        return acc + (s.cantidad * (producto?.precio || 0));
      }, 0),
    [salidas, productos]
  );

  const filteredSalidas = useMemo(() =>
    salidas.filter(s => {
      const producto = productos.find(p => p.id === s.productoId);
      const matchesSearch = !searchText ||
        producto?.nombre.toLowerCase().includes(searchText.toLowerCase()) ||
        s.motivo?.toLowerCase().includes(searchText.toLowerCase()) ||
        s.cliente?.toLowerCase().includes(searchText.toLowerCase());
      const matchesDate = !dateRange ||
        (dayjs(s.fecha).isAfter(dateRange[0]) && dayjs(s.fecha).isBefore(dateRange[1]));
      return matchesSearch && matchesDate;
    }).sort((a, b) => dayjs(b.fecha).unix() - dayjs(a.fecha).unix()),
    [salidas, productos, searchText, dateRange]
  );

  const motivos = ['Venta', 'Desperdicio', 'Donación', 'Merma', 'Otro'];

  const motivosStats = useMemo(() => {
    const stats: Record<string, number> = {};
    salidas.forEach(s => {
      stats[s.motivo] = (stats[s.motivo] || 0) + s.cantidad;
    });
    return Object.entries(stats).sort((a, b) => b[1] - a[1]);
  }, [salidas]);

  const handleProductChange = (productoId: number) => {
    setSelectedProduct(productoId);
    const producto = productos.find(p => p.id === productoId);
    if (producto) {
      if (producto.stock === 0) {
        setStockWarning(`ATENCIÓN: "${producto.nombre}" tiene stock en 0`);
      } else if (producto.stock < 10) {
        setStockWarning(`Stock bajo: "${producto.nombre}" tiene ${producto.stock} ${producto.unidad}`);
      } else {
        setStockWarning(null);
      }
    }
  };

  const validateStock = (_: any, value: number) => {
    if (!selectedProduct || !value) return Promise.resolve();
    const producto = productos.find(p => p.id === selectedProduct);
    if (!producto) return Promise.resolve();
    if (value > producto.stock) {
      return Promise.reject(new Error(`Stock insuficiente. Disponible: ${producto.stock} ${producto.unidad}`));
    }
    return Promise.resolve();
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const producto = productos.find(p => p.id === values.productoId);
      if (!producto) {
        message.error({ content: 'Producto no encontrado', key: 'error' });
        return;
      }

      if (values.cantidad > producto.stock) {
        message.error({ content: 'No hay suficiente stock', key: 'error' });
        return;
      }

      await createSalida({
        productoId: values.productoId,
        cantidad: values.cantidad,
        fecha: values.fecha.format('YYYY-MM-DD'),
        motivo: values.motivo,
        cliente: values.cliente
      });

      const nuevoStock = producto.stock - values.cantidad;
      await updateProducto(values.productoId, { stock: nuevoStock });

      message.success({ content: 'Salida registrada correctamente', key: 'success' });
      refreshMovimientos();
      refreshProductos();
      setIsModalOpen(false);
      form.resetFields();
      setSelectedProduct(null);
      setStockWarning(null);
    } catch {
      message.error({ content: 'Error al registrar la salida', key: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleView = (record: any) => {
    setSelectedSalida(record);
    setDrawerOpen(true);
  };

  const getMotivoColor = (motivo: string) => {
    const colors: Record<string, string> = {
      'Venta': 'green',
      'Desperdicio': 'red',
      'Donación': 'blue',
      'Merma': 'orange',
      'Otro': 'default'
    };
    return colors[motivo] || 'default';
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 70,
    },
    {
      title: 'Producto',
      key: 'producto',
      render: (_: any, record: any) => {
        const producto = productos.find(p => p.id === record.productoId);
        return (
          <div>
            <Text strong>{producto?.nombre || `Producto ${record.productoId}`}</Text>
            <br />
            <Tag style={{ marginTop: 4 }} color={getMotivoColor(record.motivo)}>
              {record.motivo}
            </Tag>
          </div>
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
        return (
          <Badge
            count={`${cantidad} ${producto?.unidad || ''}`}
            style={{ backgroundColor: '#f5222d' }}
            showZero
          />
        );
      },
      sorter: (a: any, b: any) => a.cantidad - b.cantidad,
    },
    {
      title: 'Cliente',
      dataIndex: 'cliente',
      key: 'cliente',
      render: (cliente: string) => cliente || '-',
    },
    {
      title: 'Fecha',
      dataIndex: 'fecha',
      key: 'fecha',
      width: 120,
      render: (fecha: string) => (
        <Space>
          <CalendarOutlined />
          {dayjs(fecha).format('DD/MM/YYYY')}
        </Space>
      ),
      sorter: (a: any, b: any) => dayjs(a.fecha).unix() - dayjs(b.fecha).unix(),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 80,
      render: (_: any, record: any) => (
        <Tooltip title="Ver detalles">
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => handleView(record)}
            aria-label="Ver detalles de salida"
          />
        </Tooltip>
      ),
    },
  ];

  return (
    <div>
      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card tabIndex={0} aria-label="Total de salidas">
            <Statistic
              title="Total Salidas"
              value={totalSalidas}
              suffix="kg"
              prefix={<ArrowUpOutlined />}
              valueStyle={{ color: '#f5222d', fontWeight: 600 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card tabIndex={0} aria-label="Salidas este mes">
            <Statistic
              title="Este Mes"
              value={salidasMes}
              suffix="kg"
              prefix={<BarChartOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card tabIndex={0} aria-label="Valor de ventas">
            <Statistic
              title="Valor Ventas"
              value={valorVentas.toFixed(2)}
              prefix="$"
              prefixIcon={<DollarOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters & Actions */}
      <Card style={{ marginBottom: 16 }} bodyStyle={{ padding: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={10}>
            <Input
              placeholder="Buscar por producto, motivo o cliente..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              size="large"
              aria-label="Buscar salidas"
            />
          </Col>
          <Col xs={24} md={6}>
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              placeholder={['Desde', 'Hasta']}
              onChange={setDateRange}
              size="large"
              allowClear
            />
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={refreshMovimientos}
              >
                Actualizar
              </Button>
              <Button
                type="primary"
                danger
                icon={<PlusOutlined />}
                onClick={() => {
                  form.resetFields();
                  form.setFieldsValue({ fecha: dayjs(), motivo: 'Venta' });
                  setIsModalOpen(true);
                }}
                size="large"
              >
                Nueva Salida
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Main Content */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card
            title={
              <Space>
                <ArrowUpOutlined style={{ color: '#f5222d' }} />
                <span>Historial de Salidas ({filteredSalidas.length})</span>
              </Space>
            }
            tabIndex={0}
            aria-label="Tabla de salidas"
          >
            <Table
              dataSource={filteredSalidas}
              columns={columns}
              rowKey="id"
              pagination={{
                pageSize: 10,
                showTotal: (total) => `Total ${total} salidas`
              }}
              scroll={{ x: 700 }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          {/* Motivos Stats */}
          <Card
            title={
              <Space>
                <BarChartOutlined />
                Por Motivo
              </Space>
            }
            style={{ marginBottom: 16 }}
            tabIndex={0}
            aria-label="Estadísticas por motivo"
          >
            {motivosStats.map(([motivo, cantidad], index) => (
              <div
                key={motivo}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 0',
                  borderBottom: index < motivosStats.length - 1 ? '1px solid #f0f0f0' : 'none'
                }}
              >
                <Space>
                  <Tag color={getMotivoColor(motivo)}>{motivo}</Tag>
                </Space>
                <Text strong>{cantidad} kg</Text>
              </div>
            ))}
          </Card>

          {/* Timeline */}
          <Card
            title="Últimas 5 Salidas"
            tabIndex={0}
            aria-label="Timeline de salidas recientes"
          >
            <Timeline
              items={salidas.slice(0, 5).map((salida) => ({
                color: 'red',
                children: (
                  <div>
                    <Text strong>
                      {productos.find(p => p.id === salida.productoId)?.nombre}
                    </Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {salida.cantidad} kg - {dayjs(salida.fecha).format('DD/MM')} - {salida.motivo}
                    </Text>
                  </div>
                ),
              }))}
            />
          </Card>
        </Col>
      </Row>

      {/* Modal de nueva salida */}
      <Modal
        title={
          <Space>
            <ArrowUpOutlined style={{ color: '#f5222d' }} />
            Nueva Salida de Mercancía
          </Space>
        }
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          setSelectedProduct(null);
          setStockWarning(null);
        }}
        footer={null}
        width={550}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          autoComplete="off"
          size="large"
        >
          {stockWarning && (
            <Alert
              message="Advertencia de Stock"
              description={stockWarning}
              type="warning"
              showIcon
              icon={<WarningOutlined />}
              style={{ marginBottom: 16 }}
              closable
              onClose={() => setStockWarning(null)}
            />
          )}

          <Form.Item
            label="Producto"
            name="productoId"
            rules={[{ required: true, message: 'Selecciona un producto' }]}
          >
            <Select
              placeholder="Selecciona un producto (con stock)"
              showSearch
              optionFilterProp="children"
              onChange={handleProductChange}
              disabled={loading}
            >
              {productos.filter(p => p.stock > 0).map(p => (
                <Option key={p.id} value={p.id}>
                  {p.nombre} ({p.stock} {p.unidad})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Cantidad"
                name="cantidad"
                rules={[
                  { required: true, message: 'Ingresa la cantidad' },
                  { type: 'number', min: 1, message: 'La cantidad debe ser mayor a 0' },
                  { validator: validateStock }
                ]}
              >
                <InputNumber
                  min={1}
                  style={{ width: '100%' }}
                  placeholder={`Max: ${productos.find(p => p.id === selectedProduct)?.stock || 0}`}
                  disabled={!selectedProduct}
                  addonAfter="kg"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Fecha de Salida"
                name="fecha"
                rules={[{ required: true, message: 'Selecciona la fecha' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Motivo de Salida"
            name="motivo"
            rules={[{ required: true, message: 'Selecciona el motivo' }]}
          >
            <Select placeholder="Selecciona el motivo">
              {motivos.map(m => (
                <Option key={m} value={m}>{m}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="Cliente/Destinatario (opcional)" name="cliente">
            <Input
              placeholder="Nombre del cliente o destinatario"
              prefix={<ShoppingCartOutlined />}
            />
          </Form.Item>

          <Form.Item label="Notas (opcional)" name="notas">
            <TextArea
              rows={2}
              placeholder="Notas adicionales..."
              maxLength={500}
            />
          </Form.Item>

          <Divider />
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsModalOpen(false)} disabled={loading}>
                Cancelar
              </Button>
              <Button
                type="primary"
                danger
                htmlType="submit"
                loading={loading}
                icon={<CheckCircleOutlined />}
              >
                Registrar Salida
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* Drawer de detalles */}
      <Drawer
        title="Detalles de la Salida"
        placement="right"
        width={400}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        destroyOnClose
      >
        {selectedSalida && (
          <div>
            <Card style={{ marginBottom: 16, textAlign: 'center' }}>
              <div style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: '#fff1f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
                fontSize: 24
              }}>
                <ArrowUpOutlined style={{ color: '#f5222d' }} />
              </div>
              <Title level={5} style={{ margin: 0 }}>
                Salida #{selectedSalida.id}
              </Title>
              <Tag color={getMotivoColor(selectedSalida.motivo)} style={{ marginTop: 8 }}>
                {selectedSalida.motivo}
              </Tag>
            </Card>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Producto">
                {productos.find(p => p.id === selectedSalida.productoId)?.nombre}
              </Descriptions.Item>
              <Descriptions.Item label="Cantidad">
                <Text strong style={{ color: '#f5222d', fontSize: 16 }}>
                  {selectedSalida.cantidad} kg
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Fecha">
                <Space>
                  <CalendarOutlined />
                  {dayjs(selectedSalida.fecha).format('DD/MM/YYYY')}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Cliente">
                {selectedSalida.cliente || 'No especificado'}
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <Button
              type="primary"
              danger
              icon={<PlusOutlined />}
              block
              onClick={() => {
                setDrawerOpen(false);
                form.setFieldsValue({
                  productoId: selectedSalida.productoId,
                  motivo: selectedSalida.motivo,
                  cliente: selectedSalida.cliente
                });
                handleProductChange(selectedSalida.productoId);
                setIsModalOpen(true);
              }}
            >
              Registrar Similar
            </Button>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default Salidas;