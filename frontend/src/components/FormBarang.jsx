// src/components/FormBarang.jsx
import { useState } from 'react';

export const KATEGORI = [
  { id: 1, nama: 'Elektronik' },
  { id: 2, nama: 'Alat Tulis Kantor' },
  { id: 3, nama: 'Perabot Kantor' },
];

const KOSONG = { kode_barang: '', nama_barang: '', kategori_id: 1, satuan: 'unit', harga: 0, stok: 0 };

export default function FormBarang({ awal, onSimpan, onBatal }) {
  const [isi, setIsi] = useState(awal || KOSONG);
  const [galatKolom, setGalatKolom] = useState({});
  const [galatUmum, setGalatUmum] = useState('');

  function ubah(kolom, nilai) {
    setIsi({ ...isi, [kolom]: nilai });
  }

  async function kirim(e) {
    e.preventDefault();
    setGalatKolom({});
    setGalatUmum('');
    try {
      await onSimpan({
        kode_barang: isi.kode_barang,
        nama_barang: isi.nama_barang,
        kategori_id: Number(isi.kategori_id),
        satuan: isi.satuan,
        harga: Number(isi.harga),
        stok: Number(isi.stok),
      });
    } catch (err) {
      if (err.errors) {
        const peta = {};
        err.errors.forEach((x) => { peta[x.field] = peta[x.field] || x.message; });
        setGalatKolom(peta);
      }
      setGalatUmum(err.message);
    }
  }

  const kolom = (nama, label, tipe = 'text') => (
    <label>
      {label}
      <input type={tipe} value={isi[nama]} onChange={(e) => ubah(nama, e.target.value)} />
      {galatKolom[nama] && <span className="galat">{galatKolom[nama]}</span>}
    </label>
  );

  return (
    <div className="latar-modal">
      <form className="kartu modal" onSubmit={kirim}>
        <h2>{awal ? 'Ubah Barang' : 'Tambah Barang'}</h2>
        {kolom('kode_barang', 'Kode barang')}
        {kolom('nama_barang', 'Nama barang')}
        <label>
          Kategori
          <select value={isi.kategori_id} onChange={(e) => ubah('kategori_id', e.target.value)}>
            {KATEGORI.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
          </select>
        </label>
        {kolom('satuan', 'Satuan')}
        {kolom('harga', 'Harga', 'number')}
        {kolom('stok', 'Stok', 'number')}
        {galatUmum && <p className="galat">{galatUmum}</p>}
        <div className="aksi">
          <button type="button" className="sekunder" onClick={onBatal}>Batal</button>
          <button type="submit">Simpan</button>
        </div>
      </form>
    </div>
  );
}
