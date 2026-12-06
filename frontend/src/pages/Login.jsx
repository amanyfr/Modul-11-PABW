// src/pages/Login.jsx
import { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [galat, setGalat] = useState('');
  const [proses, setProses] = useState(false);

  async function kirim(e) {
    e.preventDefault();
    setGalat('');
    setProses(true);
    try {
      await login(email, password);
    } catch (err) {
      setGalat(err.message);
    } finally {
      setProses(false);
    }
  }

  return (
    <main className="halaman-login">
      <form className="kartu" onSubmit={kirim}>
        <h1>Inventaris Barang</h1>
        <p className="redup">Masuk dengan akun praktikum</p>
        <label>
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Kata sandi
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {galat && <p className="galat">{galat}</p>}
        <button type="submit" disabled={proses}>{proses ? 'Memproses...' : 'Masuk'}</button>
      </form>
    </main>
  );
}
