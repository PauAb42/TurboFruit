import { useState, useEffect } from 'react';
import { Producto } from '../types';
import { getProductos, createProducto, updateProducto, deleteProducto } from '../services/api';

export const useProductos = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProductos = async () => {
    try {
      setLoading(true);
      const response = await getProductos();
      setProductos(response.data);
      setError(null);
    } catch (err) {
      setError('Error al cargar productos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addProducto = async (producto: Omit<Producto, 'id'>) => {
    try {
      const response = await createProducto(producto);
      setProductos([...productos, response.data]);
      return response.data;
    } catch (err) {
      setError('Error al crear producto');
      throw err;
    }
  };

  const editProducto = async (id: number, producto: Partial<Producto>) => {
    try {
      const response = await updateProducto(id, producto);
      setProductos(productos.map(p => p.id === id ? response.data : p));
      return response.data;
    } catch (err) {
      setError('Error al actualizar producto');
      throw err;
    }
  };

  const removeProducto = async (id: number) => {
    try {
      await deleteProducto(id);
      setProductos(productos.filter(p => p.id !== id));
    } catch (err) {
      setError('Error al eliminar producto');
      throw err;
    }
  };

  useEffect(() => {
    fetchProductos();
  }, []);

  return {
    productos,
    loading,
    error,
    refreshProductos: fetchProductos,
    addProducto,
    editProducto,
    removeProducto
  };
};
