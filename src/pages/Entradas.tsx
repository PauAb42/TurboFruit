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
  Descriptions
} from 'antd';
import {
  PlusOutlined,
  ArrowDownOutlined,
  InboxOutlined,
  TruckOutlined,
  CalendarOutlined,
  SearchOutlined,
  EyeOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  HistoryOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useProductos } from '../hooks/useProductos';
import { useMovimientos } from '../hooks/useMovimientos';
import { createEntrada, updateProducto } from '../services/api';

const { Option } = Select;
const { Text, Title } = Typography;

const Entradas: React.FC = () => {
  const { productos, refreshProductos } = useProductos();
  const { entradas, refreshMovimientos } = useMovimientos();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedEntrada, setSelectedEntrada] = useState<any>(null);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [dateRange, setDateRange] = useState<any>(null);

  const totalEntradas = useMemo(() =>
    entradas.reduce((acc, e) => acc + e.cantidad, 0),
    [entradas]
  );

  const entradasMes = useMemo(() =>
    entradas
      .filter(e => dayjs(e.fecha).isSame(dayjs(), 'month'))
      .reduce((acc, e) => acc + e.cantidad, 0),
    [entradas]
  );

  const filteredEntradas = useMemo(() =>
    entradas.filter(e => {
      const producto = productos.find(p => p.id === e.productoId);
      const matchesSearch = !searchText ||
        producto?.nombre.toLowerCase().includes(searchText.toLowerCase()) ||
        e.proveedor?.toLowerCase().includes(searchText.toLowerCase());
      const matchesDate = !dateRange ||
        (dayjs(e.fecha).isAfter(dateRange[0]) && dayjs(e.fecha).isBefore(dateRange[1]));
      return matchesSearch && matchesDate;
    }).sort((a, b) => dayjs(b.fecha).unix() - dayjs(a.fecha).unix()),
    [entradas, productos, searchText, dateRange]
  );

  const topProveedores = useMemo(() => {
    const proveedores: Record<string, number> = {};
    entradas.forEach(e => {
      proveedores[e.proveedor] = (proveedores[e.proveedor] || 0) + e.cantidad;
    });
    return Object.entries(proveedores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [entradas]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const producto = productos.find(p => p.id === values.productoId);
      if (!producto) {
        message.error({ content: 'Producto no encontrado', key: 'error' });
        return;
      }

      // Crear la entrada
      await createEntrada({
        productoId: values.productoId,
        cantidad: values.cantidad,
        fecha: values.fecha.format('YYYY-MM-DD'),
        proveedor: values.proveedor,
        observaciones: values.observaciones
      });

      // Actualizar el stock del producto
      const nuevoStock = producto.stock + values.cantidad;
      await updateProducto(values.productoId, { stock: nuevoStock });

      message.success({ content: 'Entrada registrada correctamente', key: 'success' });
      refreshMovimientos();
      refreshProductos();
      setIsModalOpen(false);
      form.resetFields();
    } catch {
      message.error({ content: 'Error al registrar la entrada', key: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleView = (record: any) => {
    setSelectedEntrada(record);
    setDrawerOpen(true);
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
            <Tag style={{ marginTop: 4 }}>{producto?.categoria}</Tag>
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
            style={{ backgroundColor: '#52c41a' }}
            showZero
          />
        );
      },
      sorter: (a: any, b: any) => a.cantidad - b.cantidad,
    },
    {
      title: 'Proveedor',
      dataIndex: 'proveedor',
      key: 'proveedor',
      render: (proveedor: string) => (
        <Space>
          <TruckOutlined />
          <Text>{proveedor}</Text>
        </Space>
      ),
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
            aria-label="Ver detalles de entrada"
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
          <Card tabIndex={0} aria-label="Total de entradas">
            <Statistic
              title="Total Entradas"
              value={totalEntradas}
              suffix="kg"
              prefix={<ArrowDownOutlined />}
              valueStyle={{ color: '#52c41a', fontWeight: 600 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card tabIndex={0} aria-label="Entradas este mes">
            <Statistic
              title="Este Mes"
              value={entradasMes}
              suffix="kg"
              prefix={<InboxOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card tabIndex={0} aria-label="Total de registros">
            <Statistic
              title="Registros"
              value={entradas.length}
              suffix="entradas"
              prefix={<HistoryOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters & Actions */}
      <Card style={{ marginBottom: 16 }} bodyStyle={{ padding: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={10}>
            <Input
              placeholder="Buscar por producto o proveedor..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              size="large"
              aria-label="Buscar entradas"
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
                icon={<PlusOutlined />}
                onClick={() => {
                  form.resetFields();
                  form.setFieldsValue({ fecha: dayjs() });
                  setIsModalOpen(true);
                }}
                size="large"
              >
                Nueva Entrada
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
                <ArrowDownOutlined style={{ color: '#52c41a' }} />
                <span>Historial de Entradas ({filteredEntradas.length})</span>
              </Space>
            }
            tabIndex={0}
            aria-label="Tabla de entradas"
          >
            <Table
              dataSource={filteredEntradas}
              columns={columns}
              rowKey="id"
              pagination={{
                pageSize: 10,
                showTotal: (total) => `Total ${total} entradas`
              }}
              scroll={{ x: 700 }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          {/* Top Proveedores */}
          <Card
            title={
              <Space>
                <TruckOutlined />
                Top Proveedores
              </Space>
            }
            style={{ marginBottom: 16 }}
            tabIndex={0}
            aria-label="Top proveedores"
          >
            {topProveedores.map(([proveedor, cantidad], index) => (
              <div
                key={proveedor}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 0',
                  borderBottom: index < topProveedores.length - 1 ? '1px solid #f0f0f0' : 'none'
                }}
              >
                <Space>
                  <Badge count={index + 1} style={{ backgroundColor: index === 0 ? '#52c41a' : '#1890ff' }} />
                  <Text>{proveedor}</Text>
                </Space>
                <Text strong>{cantidad} kg</Text>
              </div>
            ))}
          </Card>

          {/* Timeline */}
          <Card
            title="Últimas 5 Entradas"
            tabIndex={0}
            aria-label="Timeline de entradas recientes"
          >
            <Timeline
              items={entradas.slice(0, 5).map((entrada) => ({
                color: 'green',
                children: (
                  <div>
                    <Text strong>
                      {productos.find(p => p.id === entrada.productoId)?.nombre}
                    </Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {entrada.cantidad} kg - {dayjs(entrada.fecha).format('DD/MM')}
                    </Text>
                  </div>
                ),
              }))}
            />
          </Card>
        </Col>
      </Row>

      {/* Modal de nueva entrada */}
      <Modal
        title={
          <Space>
            <ArrowDownOutlined style={{ color: '#52c41a' }} />
            Nueva Entrada de Mercancía
          </Space>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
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
          <Form.Item
            label="Producto"
            name="productoId"
            rules={[{ required: true, message: 'Selecciona un producto' }]}
          >
            <Select
              placeholder="Selecciona un producto"
              showSearch
              optionFilterProp="children"
              disabled={loading}
            >
              {productos.map(p => (
                <Option key={p.id} value={p.id}>
                  {p.nombre} (Stock: {p.stock} {p.unidad})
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
                  { type: 'number', min: 1, message: 'La cantidad debe ser mayor a 0' }
                ]}
              >
                <InputNumber
                  min={1}
                  style={{ width: '100%' }}
                  placeholder="Cantidad"
                  addonAfter="kg"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Fecha de Recepción"
                name="fecha"
                rules={[{ required: true, message: 'Selecciona la fecha' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Proveedor"
            name="proveedor"
            rules={[{ required: true, message: 'Ingresa el nombre del proveedor' }]}
          >
            <Input
              placeholder="Nombre del proveedor"
              prefix={<TruckOutlined />}
            />
          </Form.Item>

          <Form.Item label="Observaciones (opcional)" name="observaciones">
            <Input.TextArea
              rows={3}
              placeholder="Notas adicionales sobre la entrada..."
              maxLength={500}
              showCount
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
                htmlType="submit"
                loading={loading}
                icon={<CheckCircleOutlined />}
              >
                Registrar Entrada
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* Drawer de detalles */}
      <Drawer
        title="Detalles de la Entrada"
        placement="right"
        width={400}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        destroyOnClose
      >
        {selectedEntrada && (
          <div>
            <Card style={{ marginBottom: 16, textAlign: 'center' }}>
              <div style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: '#f6ffed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
                fontSize: 24
              }}>
                <ArrowDownOutlined style={{ color: '#52c41a' }} />
              </div>
              <Title level={5} style={{ margin: 0 }}>
                Entrada #{selectedEntrada.id}
              </Title>
              <Badge status="success" text="Completada" />
            </Card>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Producto">
                {productos.find(p => p.id === selectedEntrada.productoId)?.nombre}
              </Descriptions.Item>
              <Descriptions.Item label="Cantidad">
                <Text strong style={{ color: '#52c41a', fontSize: 16 }}>
                  {selectedEntrada.cantidad} kg
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Proveedor">
                <Space>
                  <TruckOutlined />
                  {selectedEntrada.proveedor}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Fecha">
                <Space>
                  <CalendarOutlined />
                  {dayjs(selectedEntrada.fecha).format('DD/MM/YYYY')}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Observaciones">
                {selectedEntrada.observaciones || 'Sin observaciones'}
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <Button
              type="primary"
              icon={<PlusOutlined />}
              block
              onClick={() => {
                setDrawerOpen(false);
                form.setFieldsValue({
                  productoId: selectedEntrada.productoId,
                  proveedor: selectedEntrada.proveedor
                });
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

export default Entradas;
