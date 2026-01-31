import { Routes, Route } from 'react-router-dom';
import AppLayout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Productos from './pages/Productos';
import Entradas from './pages/Entradas';
import Salidas from './pages/Salidas';
import Caducidad from './pages/Caducidad';

function App() {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="productos" element={<Productos />} />
        <Route path="entradas" element={<Entradas />} />
        <Route path="salidas" element={<Salidas />} />
        <Route path="caducidad" element={<Caducidad />} />
      </Route>
    </Routes>
  );
}

export default App;
