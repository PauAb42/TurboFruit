export interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  precio: number;
  stock: number;
  unidad: string;
  fechaCaducidad: string;
  imagen?: string;
}

export interface Entrada {
  id: number;
  productoId: number;
  cantidad: number;
  fecha: string;
  proveedor?: string;
  observaciones?: string;
}

export interface Salida {
  id: number;
  productoId: number;
  cantidad: number;
  fecha: string;
  motivo: string;
  cliente?: string;
}

export interface Movimiento {
  id: number;
  tipo: 'entrada' | 'salida';
  productoId: number;
  cantidad: number;
  fecha: string;
  motivo?: string;
  cliente?: string;
  proveedor?: string;
}
