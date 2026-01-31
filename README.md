# Dashboard de Frutería

Aplicación web para la gestión de productos de una frutería, controlando inventario, entradas, salidas y caducidad.

## Requisitos

- Node.js versión 18 o superior
- npm o yarn

## Tecnologías

- React 18
- TypeScript
- Vite
- Ant Design v5
- React Router v6
- JSON Server (base de datos mock)

## Instalación

1. Clonar o descargar el proyecto
2. Instalar las dependencias:

```bash
npm install
```

## Ejecutar el proyecto

Se necesitan dos terminal simultáneas:

**Terminal 1 - Base de datos:**
```bash
npm run server
```

**Terminal 2 - Aplicación:**
```bash
npm run dev
```

## Acceder a la aplicación

Abrir el navegador en: http://localhost:5173

## Estructura del proyecto

```
fruteria-dashboard/
├── src/
│   ├── components/
│   │   └── Layout.tsx         # Layout principal con menú
│   ├── pages/
│   │   ├── Dashboard.tsx      # Panel principal
│   │   ├── Productos.tsx      # Gestión de productos
│   │   ├── Entradas.tsx       # Registro de entradas
│   │   ├── Salidas.tsx        # Registro de salidas
│   │   └── Caducidad.tsx      # Control de caducidad
│   ├── types/
│   │   └── index.ts           # Definición de tipos TypeScript
│   ├── services/
│   │   └── api.ts             # Servicios API
│   ├── hooks/
│   │   ├── useProductos.ts    # Hook para productos
│   │   └── useMovimientos.ts  # Hook para movimientos
│   ├── App.tsx                # Configuración de rutas
│   ├── main.tsx               # Punto de entrada
│   └── index.css              # Estilos globales
├── db.json                    # Base de datos mock
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Funcionalidades

### Dashboard
- Visualización de stock total
- Productos por caducar (próximos 7 días)
- Resumen de entradas y salidas recientes

### Gestión de Productos
- Listado de productos con tabla
- Alta, edición y eliminación de productos
- Mínimo 20 productos de ejemplo

### Entradas
- Registro de entradas de mercancía
- Actualización automática del stock
- Historial de entradas

### Salidas
- Registro de salidas de mercancía
- Validación para evitar stock negativo
- Historial de salidas

### Caducidad
- Vista de productos vigentes
- Vista de productos por caducar (próximos 7 días)
- Vista de productos caducados
- Indicadores visuales de estado

## Accesibilidad

- Labels y validaciones en formularios
- Navegación por teclado
- Mensajes claros de feedback (éxito, error, advertencia)
- Contraste adecuado en colores

## Base de datos

La aplicación usa JSON Server como base de datos mock. Los datos se guardan en `db.json` y se sincronizan automáticamente.

## Licencia

Este proyecto es para fines educativos.
