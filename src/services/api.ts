import axios from 'axios';
import { Producto, Entrada, Salida } from '../types';

const API_URL = 'http://localhost:3001';

const api = axios.create({
  baseURL: API_URL,
});

// Productos
export const getProductos = () => api.get<Producto[]>('/productos');
export const getProducto = (id: number) => api.get<Producto>(`/productos/${id}`);
export const createProducto = (producto: Omit<Producto, 'id'>) => api.post<Producto>('/productos', producto);
export const updateProducto = (id: number, producto: Partial<Producto>) => api.patch<Producto>(`/productos/${id}`, producto);
export const deleteProducto = (id: number) => api.delete(`/productos/${id}`);

// Entradas
export const getEntradas = () => api.get<Entrada[]>('/entradas');
export const createEntrada = (entrada: Omit<Entrada, 'id'>) => api.post<Entrada>('/entradas', entrada);

// Salidas
export const getSalidas = () => api.get<Salida[]>('/salidas');
export const createSalida = (salida: Omit<Salida, 'id'>) => api.post<Salida>('/salidas', salida);

export default api;
