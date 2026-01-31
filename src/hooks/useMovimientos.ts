import { useState, useEffect } from 'react';
import { Entrada, Salida, Producto } from '../types';
import { getEntradas, createEntrada, getSalidas, createSalida } from '../services/api';

export const useMovimientos = () => {
  const [entradas, setEntradas] = useState<Entrada[]>([]);
  const [salidas, setSalidas] = useState<Salida[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMovimientos = async () => {
    try {
      setLoading(true);
      const [entradasRes, salidasRes] = await Promise.all([
        getEntradas(),
        getSalidas()
      ]);
      setEntradas(entradasRes.data);
      setSalidas(salidasRes.data);
    } catch (err) {
      console.error('Error al cargar movimientos:', err);
    } finally {
      setLoading(false);
    }
  };

  const addEntrada = async (entrada: Omit<Entrada, 'id'>) => {
    try {
      const response = await createEntrada(entrada);
      setEntradas([response.data, ...entradas]);
      return response.data;
    } catch (err) {
      console.error('Error al crear entrada:', err);
      throw err;
    }
  };

  const addSalida = async (salida: Omit<Salida, 'id'>) => {
    try {
      const response = await createSalida(salida);
      setSalidas([response.data, ...salidas]);
      return response.data;
    } catch (err) {
      console.error('Error al crear salida:', err);
      throw err;
    }
  };

  useEffect(() => {
    fetchMovimientos();
  }, []);

  return {
    entradas,
    salidas,
    loading,
    refreshMovimientos: fetchMovimientos,
    addEntrada,
    addSalida
  };
};
