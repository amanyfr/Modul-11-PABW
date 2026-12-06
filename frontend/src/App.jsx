// src/App.jsx
import { AuthProvider, useAuth } from './AuthContext';
import Login from './pages/Login';
import Barang from './pages/Barang';

function Isi() {
  const { pengguna, memuat } = useAuth();
  if (memuat) return <p className="memuat">Memuat...</p>;
  return pengguna ? <Barang /> : <Login />;
}

export default function App() {
  return (
    <AuthProvider>
      <Isi />
    </AuthProvider>
  );
}
