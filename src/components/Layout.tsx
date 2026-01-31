import { useState } from 'react';
import { Layout, Menu, Typography, theme } from 'antd';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  DashboardOutlined,
  ShoppingOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: '/productos',
      icon: <ShoppingOutlined />,
      label: 'Productos',
    },
    {
      key: '/entradas',
      icon: <ArrowDownOutlined />,
      label: 'Entradas',
    },
    {
      key: '/salidas',
      icon: <ArrowUpOutlined />,
      label: 'Salidas',
    },
    {
      key: '/caducidad',
      icon: <ClockCircleOutlined />,
      label: 'Caducidad',
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        breakpoint="lg"
        theme="dark"
        width={240}
        collapsedWidth={80}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
        }}
      >
        {/* Logo Header */}
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(255, 255, 255, 0.05)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            padding: collapsed ? '0' : '0 16px',
            transition: 'all 0.2s',
          }}
        >
          <img
            src="/logo.png"
            alt="Logo Frutería"
            style={{
              width: 40,
              height: 40,
              flexShrink: 0,
            }}
          />
          {!collapsed && (
            <Title
              level={4}
              style={{
                color: '#fff',
                margin: '0 0 0 12px',
                whiteSpace: 'nowrap',
                fontSize: 18,
              }}
            >
              TurboFruit
            </Title>
          )}
        </div>

        {/* Menú */}
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          aria-label="Menú de navegación principal"
          style={{
            marginTop: 8,
          }}
        />
      </Sider>

      {/* Layout principal con margen izquierdo según estado del menú */}
      <Layout style={{ marginLeft: collapsed ? 80 : 240, transition: 'margin-left 0.2s' }}>
        <Header
          style={{
            padding: '0 24px',
            background: colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
            position: 'sticky',
            top: 0,
            zIndex: 1,
          }}
        >
          <Title level={4} style={{ margin: 0 }}>
            Dashboard de Frutería
          </Title>
        </Header>
        <Content
          style={{
            margin: '24px 16px',
            padding: 24,
            minHeight: 280,
            background: colorBgContainer,
            borderRadius: borderRadiusLG,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;