// src/pages/Barang.jsx
import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import FormBarang, { KATEGORI } from '../components/FormBarang';

const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');

export default function Barang() {
  const { pengguna, logout } = useAuth();
  const admin = pengguna?.role === 'admin';

  const [data, setData] = useState([]);
  const [meta, setMeta] = useState(null);
  const [cari, setCari] = useState('');
  const [kategori, setKategori] = useState('');
  const [halaman, setHalaman] = useState(1);
  const [form, setForm] = useState(null);
  const [pesan, setPesan] = useState('');

  async function muat() {
    const q = new URLSearchParams({ halaman, batas: 5 });
    if (cari) q.set('cari', cari);
    if (kategori) q.set('kategori_id', kategori);
    try {
      const res = await api(`/api/barang?${q}`);
      setData(res.data);
      setMeta(res.meta);
    } catch (err) {
      setPesan(err.message);
    }
  }

  useEffect(() => { muat(); }, [halaman, kategori]);

  async function simpan(isi) {
    if (form.id) await api(`/api/barang/${form.id}`, { method: 'PATCH', body: isi });
    else await api('/api/barang', { method: 'POST', body: isi });
    setForm(null);
    setPesan(form.id ? 'Barang berhasil diubah' : 'Barang berhasil ditambahkan');
    muat();
  }

  async function hapus(b) {
    if (!confirm(`Hapus ${b.nama_barang}?`)) return;
    await api(`/api/barang/${b.id}`, { method: 'DELETE' });
    setPesan('Barang berhasil dihapus');
    muat();
  }

  return (
    <main className="halaman">
      <header className="kepala">
        <div>
          <h1>Inventaris Barang</h1>
          <p className="redup">{pengguna.name} · {pengguna.role}</p>
        </div>
        <button className="sekunder" onClick={logout}>Keluar</button>
      </header>

      <section className="alat">
        <form onSubmit={(e) => { e.preventDefault(); setHalaman(1); muat(); }}>
          <input placeholder="Cari nama barang" value={cari} onChange={(e) => setCari(e.target.value)} />
          <button type="submit">Cari</button>
        </form>
        <select value={kategori} onChange={(e) => { setKategori(e.target.value); setHalaman(1); }}>
          <option value="">Semua kategori</option>
          {KATEGORI.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
        </select>
        {admin && <button onClick={() => setForm({})}>+ Tambah Barang</button>}
      </section>

      {pesan && <p className="info">{pesan}</p>}

      <table>
        <thead>
          <tr><th>Kode</th><th>Nama</th><th>Kategori</th><th>Harga</th><th>Stok</th>{admin && <th>Aksi</th>}</tr>
        </thead>
        <tbody>
          {data.map((b) => (
            <tr key={b.id}>
              <td>{b.kode_barang}</td>
              <td>{b.nama_barang}</td>
              <td>{b.kategori}</td>
              <td className="angka">{rupiah(b.harga)}</td>
              <td className="angka">{b.stok} {b.satuan}</td>
              {admin && (
                <td className="aksi">
                  <button className="kecil" onClick={() => setForm(b)}>Ubah</button>
                  <button className="kecil bahaya" onClick={() => hapus(b)}>Hapus</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {meta && (
        <nav className="halaman-nav">
          <button disabled={halaman <= 1} onClick={() => setHalaman(halaman - 1)}>Sebelumnya</button>
          <span>Halaman {meta.halaman} dari {meta.total_halaman} · {meta.total} barang</span>
          <button disabled={halaman >= meta.total_halaman} onClick={() => setHalaman(halaman + 1)}>Berikutnya</button>
        </nav>
      )}

      {form && <FormBarang awal={form.id ? form : null} onSimpan={simpan} onBatal={() => setForm(null)} />}
    </main>
  );
}
