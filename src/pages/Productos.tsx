import { useState, useMemo } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  message,
  Popconfirm,
  Space,
  Tag,
  Card,
  Row,
  Col,
  Tooltip,
  Badge,
  Statistic,
  Drawer,
  Descriptions,
  Divider,
  Typography
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  FilterOutlined,
  EyeOutlined,
  SyncOutlined,
  ShoppingOutlined,
  DollarOutlined,
  InboxOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useProductos } from '../hooks/useProductos';
import { Producto } from '../types';

const { Option } = Select;
const { RangePicker } = DatePicker;
const { Text, Title } = Typography;

const Productos: React.FC = () => {
  const { productos, loading, refreshProductos, addProducto, editProducto, removeProducto } = useProductos();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Producto | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Producto | null>(null);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');
  const [categoriaFilter, setCategoriaFilter] = useState<string | null>(null);
  const [stockFilter, setStockFilter] = useState<string | null>(null);

  const categorias = ['Frutas', 'Verduras', 'Frutos Secos', 'Otros'];
  const unidades = ['kg', 'g', 'lb', 'unidad', 'caja'];

  // Estadísticas en tiempo real
  const stats = useMemo(() => {
    const total = productos.length;
    const conStock = productos.filter(p => p.stock > 0).length;
    const sinStock = total - conStock;
    const valorTotal = productos.reduce((acc, p) => acc + (p.stock * p.precio), 0);
    const porCaducar = productos.filter(p => {
      const dias = dayjs(p.fechaCaducidad).diff(dayjs(), 'day');
      return dias >= 0 && dias <= 7;
    }).length;

    return { total, conStock, sinStock, valorTotal, porCaducar };
  }, [productos]);

  const filteredProducts = useMemo(() => {
    return productos.filter(p => {
      const matchesSearch = p.nombre.toLowerCase().includes(searchText.toLowerCase());
      const matchesCategoria = !categoriaFilter || p.categoria === categoriaFilter;
      const matchesStock = !stockFilter ||
        (stockFilter === 'alto' && p.stock > 50) ||
        (stockFilter === 'medio' && p.stock > 20 && p.stock <= 50) ||
        (stockFilter === 'bajo' && p.stock > 0 && p.stock <= 20) ||
        (stockFilter === 'agotado' && p.stock === 0);
      return matchesSearch && matchesCategoria && matchesStock;
    });
  }, [productos, searchText, categoriaFilter, stockFilter]);

  const handleAdd = () => {
    setEditingProduct(null);
    form.resetFields();
    form.setFieldsValue({ fechaCaducidad: dayjs().add(7, 'day') });
    setIsModalOpen(true);
  };

  const handleEdit = (record: Producto) => {
    setEditingProduct(record);
    form.setFieldsValue({
      ...record,
      fechaCaducidad: dayjs(record.fechaCaducidad)
    });
    setIsModalOpen(true);
  };

  const handleView = (record: Producto) => {
    setSelectedProduct(record);
    setDrawerOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await removeProducto(id);
      message.success({ content: 'Producto eliminado correctamente', key: 'delete' });
    } catch {
      message.error({ content: 'Error al eliminar el producto', key: 'delete' });
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      const productoData = {
        ...values,
        fechaCaducidad: values.fechaCaducidad.format('YYYY-MM-DD')
      };

      if (editingProduct) {
        await editProducto(editingProduct.id, productoData);
        message.success({ content: 'Producto actualizado correctamente', key: 'update' });
      } else {
        await addProducto(productoData);
        message.success({ content: 'Producto creado correctamente', key: 'create' });
      }
      setIsModalOpen(false);
      form.resetFields();
    } catch {
      message.error({ content: 'Error al guardar el producto', key: 'save' });
    }
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 70,
      sorter: (a: Producto, b: Producto) => a.id - b.id,
    },
    {
      title: 'Producto',
      dataIndex: 'nombre',
      key: 'nombre',
      sorter: (a: Producto, b: Producto) => a.nombre.localeCompare(b.nombre),
      render: (nombre: string, record: Producto) => (
        <div>
          <Text strong style={{ fontSize: 14 }}>{nombre}</Text>
          <br />
          <Tag style={{ marginTop: 4 }}>{record.categoria}</Tag>
        </div>
      ),
    },
    {
      title: 'Precio',
      dataIndex: 'precio',
      key: 'precio',
      width: 100,
      sorter: (a: Producto, b: Producto) => a.precio - b.precio,
      render: (precio: number) => (
        <Text strong style={{ color: '#52c41a' }}>
          ${precio.toFixed(2)}
        </Text>
      ),
    },
    {
      title: 'Stock',
      dataIndex: 'stock',
      key: 'stock',
      width: 120,
      sorter: (a: Producto, b: Producto) => a.stock - b.stock,
      render: (stock: number, record: Producto) => (
        <Badge
          count={stock}
          style={{
            backgroundColor: stock === 0 ? '#ff4d4f' : stock < 20 ? '#faad14' : '#52c41a',
            fontSize: 12
          }}
          showZero
        />
      ),
    },
    {
      title: 'Caducidad',
      dataIndex: 'fechaCaducidad',
      key: 'fechaCaducidad',
      width: 130,
      sorter: (a: Producto, b: Producto) =>
        dayjs(a.fechaCaducidad).unix() - dayjs(b.fechaCaducidad).unix(),
      render: (fecha: string) => {
        const dias = dayjs(fecha).diff(dayjs(), 'day');
        let color = 'green';
        let icon = null;
        if (dias < 0) {
          color = 'red';
        } else if (dias <= 7) {
          color = 'orange';
        }
        return (
          <Tag color={color}>
            {dayjs(fecha).format('DD/MM/YYYY')}
          </Tag>
        );
      },
    },
    {
      title: 'Acciones',
      key: 'acciones',
      width: 140,
      fixed: 'right',
      render: (_: any, record: Producto) => (
        <Space size="small">
          <Tooltip title="Ver detalles">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => handleView(record)}
              aria-label={`Ver detalles de ${record.nombre}`}
            />
          </Tooltip>
          <Tooltip title="Editar">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              aria-label={`Editar ${record.nombre}`}
            />
          </Tooltip>
          <Popconfirm
            title="¿Eliminar producto?"
            description={`¿Estás seguro de eliminar ${record.nombre}?`}
            onConfirm={() => handleDelete(record.id)}
            okText="Sí"
            cancelText="No"
          >
            <Tooltip title="Eliminar">
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                aria-label={`Eliminar ${record.nombre}`}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card size="small" tabIndex={0} aria-label="Total de productos">
            <Statistic
              title="Total"
              value={stats.total}
              prefix={<ShoppingOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" tabIndex={0} aria-label="Productos con stock">
            <Statistic
              title="Con Stock"
              value={stats.conStock}
              prefix={<InboxOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" tabIndex={0} aria-label="Valor del inventario">
            <Statistic
              title="Valor"
              value={stats.valorTotal.toFixed(2)}
              prefix="$"
              valueStyle={{ color: '#722ed1', fontSize: 20 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" tabIndex={0} aria-label="Por caducar">
            <Statistic
              title="Por Caducar"
              value={stats.porCaducar}
              prefix={<FilterOutlined />}
              valueStyle={{ color: stats.porCaducar > 0 ? '#fa8c16' : '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card style={{ marginBottom: 16 }} bodyStyle={{ padding: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={8}>
            <Input
              placeholder="Buscar producto..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              size="large"
              aria-label="Buscar producto"
            />
          </Col>
          <Col xs={12} md={4}>
            <Select
              placeholder="Categoría"
              style={{ width: '100%' }}
              value={categoriaFilter}
              onChange={setCategoriaFilter}
              allowClear
              size="large"
              aria-label="Filtrar por categoría"
            >
              {categorias.map(cat => (
                <Option key={cat} value={cat}>{cat}</Option>
              ))}
            </Select>
          </Col>
          <Col xs={12} md={4}>
            <Select
              placeholder="Stock"
              style={{ width: '100%' }}
              value={stockFilter}
              onChange={setStockFilter}
              allowClear
              size="large"
              aria-label="Filtrar por stock"
            >
              <Option value="alto">Alto (&gt;50kg)</Option>
              <Option value="medio">Medio (20-50kg)</Option>
              <Option value="bajo">Bajo (1-20kg)</Option>
              <Option value="agotado">Agotado</Option>
            </Select>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Space>
              <Button
                icon={<SyncOutlined />}
                onClick={refreshProductos}
                loading={loading}
              >
                Actualizar
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAdd}
                size="large"
              >
                Nuevo Producto
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Table */}
      <Card
        tabIndex={0}
        aria-label="Tabla de productos"
        title={`Productos (${filteredProducts.length})`}
      >
        <Table
          dataSource={filteredProducts}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} productos`,
            pageSizeOptions: ['10', '20', '50', '100']
          }}
          scroll={{ x: 800 }}
          rowClassName={(record) =>
            record.stock === 0 ? 'table-row-empty' : ''
          }
        />
      </Card>

      {/* Modal de formulario */}
      <Modal
        title={
          <Space>
            {editingProduct ? <EditOutlined /> : <PlusOutlined />}
            {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
          </Space>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={600}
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
            label="Nombre del Producto"
            name="nombre"
            rules={[
              { required: true, message: 'Ingresa el nombre del producto' },
              { min: 2, message: 'Mínimo 2 caracteres' }
            ]}
          >
            <Input placeholder="Ej: Manzana Roja" prefix={<ShoppingOutlined />} />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Categoría"
                name="categoria"
                rules={[{ required: true, message: 'Selecciona una categoría' }]}
              >
                <Select placeholder="Selecciona categoría">
                  {categorias.map(cat => (
                    <Option key={cat} value={cat}>{cat}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Unidad"
                name="unidad"
                rules={[{ required: true, message: 'Selecciona la unidad' }]}
              >
                <Select placeholder="Unidad">
                  {unidades.map(u => (
                    <Option key={u} value={u}>{u}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="Precio por kg/unidad"
                name="precio"
                rules={[
                  { required: true, message: 'Ingresa el precio' },
                  { type: 'number', min: 0.01, message: 'El precio debe ser mayor a 0' }
                ]}
              >
                <InputNumber
                  prefix="$"
                  min={0.01}
                  step={0.01}
                  style={{ width: '100%' }}
                  precision={2}
                  placeholder="0.00"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="Stock Inicial"
                name="stock"
                rules={[
                  { required: true, message: 'Ingresa el stock' },
                  { type: 'number', min: 0, message: 'El stock no puede ser negativo' }
                ]}
              >
                <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Fecha de Caducidad"
            name="fechaCaducidad"
            rules={[{ required: true, message: 'Selecciona la fecha de caducidad' }]}
          >
            <DatePicker
              style={{ width: '100%' }}
              disabledDate={(current) => current && current < dayjs().startOf('day')}
            />
          </Form.Item>

          <Divider style={{ margin: '16px 0' }} />
          <div style={{ textAlign: 'right', marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setIsModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="primary" htmlType="submit" icon={editingProduct ? <EditOutlined /> : <PlusOutlined />}>
                {editingProduct ? 'Actualizar' : 'Crear Producto'}
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>

      {/* Drawer de detalles */}
      <Drawer
        title="Detalles del Producto"
        placement="right"
        width={400}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        destroyOnClose
      >
        {selectedProduct && (
          <div>
            <Card style={{ marginBottom: 16, textAlign: 'center' }}>
              <div style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: '#f0f0f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontSize: 32
              }}>
                🍎
              </div>
              <Title level={4} style={{ margin: 0 }}>{selectedProduct.nombre}</Title>
              <Tag color="blue" style={{ marginTop: 8 }}>{selectedProduct.categoria}</Tag>
            </Card>

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="ID">{selectedProduct.id}</Descriptions.Item>
              <Descriptions.Item label="Precio">
                <Text strong style={{ color: '#52c41a' }}>
                  ${selectedProduct.precio.toFixed(2)} / {selectedProduct.unidad}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Stock">
                <Badge
                  count={selectedProduct.stock}
                  style={{
                    backgroundColor: selectedProduct.stock === 0 ? '#ff4d4f' :
                      selectedProduct.stock < 20 ? '#faad14' : '#52c41a'
                  }}
                />
                {' '}{selectedProduct.unidad}
              </Descriptions.Item>
              <Descriptions.Item label="Fecha Caducidad">
                {dayjs(selectedProduct.fechaCaducidad).format('DD/MM/YYYY')}
                <br />
                <Text type="secondary">
                  ({dayjs(selectedProduct.fechaCaducidad).diff(dayjs(), 'days')} días)
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Valor en Stock">
                <Text strong>
                  ${(selectedProduct.stock * selectedProduct.precio).toFixed(2)}
                </Text>
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <Space direction="vertical" style={{ width: '100%' }}>
              <Button
                type="primary"
                icon={<EditOutlined />}
                block
                onClick={() => {
                  setDrawerOpen(false);
                  handleEdit(selectedProduct);
                }}
              >
                Editar Producto
              </Button>
              <Popconfirm
                title="¿Eliminar producto?"
                description="Esta acción no se puede deshacer"
                onConfirm={() => {
                  handleDelete(selectedProduct.id);
                  setDrawerOpen(false);
                }}
                okText="Sí, eliminar"
                cancelText="No"
              >
                <Button danger icon={<DeleteOutlined />} block>
                  Eliminar Producto
                </Button>
              </Popconfirm>
            </Space>
          </div>
        )}
      </Drawer>

      <style>{`
        .table-row-empty {
          background-color: #fff1f0;
          opacity: 0.7;
        }
        .table-row-empty:hover > td {
          background-color: #ffccc7 !important;
        }
      `}</style>
    </div>
  );
};

export default Productos;