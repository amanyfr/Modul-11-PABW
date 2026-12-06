# Prompt vibecoding frontend (Modul 11, bagian 1.4.5)

Saya punya REST API inventaris dengan Express 5 di http://localhost:3000.
Buatkan frontend React 19 dengan Vite 8 di folder frontend/. Jangan memakai
pustaka tambahan selain react dan react-dom; pemanggilan API memakai fetch.

Kontrak API (semua respons JSON):
  sukses : { success: true, message, data, meta? }
  gagal  : { success: false, message, code, errors? }

  POST /api/auth/login    body { email, password }
         -> data { access_token, refresh_token, token_type, expires_in,
                   pengguna { id, nama, email, role } }
  POST /api/auth/refresh  body { refresh_token } -> data { access_token, refresh_token }
                          refresh token hanya boleh dipakai SEKALI (rotasi)
  POST /api/auth/logout   body { refresh_token }
  GET  /api/auth/profil   butuh Bearer token -> data { id, name, email, role }
  GET  /api/barang        butuh Bearer token, query: cari, kategori_id, halaman, batas
                          -> data [ { id, kode_barang, nama_barang, kategori_id,
                                      kategori, satuan, harga, stok } ],
                             meta { halaman, batas, total, total_halaman }
  POST   /api/barang      khusus admin, body { kode_barang, nama_barang,
                          kategori_id, satuan, harga, stok }
  PATCH  /api/barang/:id  khusus admin, body sebagian kolom
  DELETE /api/barang/:id  khusus admin
  Kode galat penting: TOKEN_EXPIRED (access token habis), VALIDATION_ERROR
  (errors berisi { field, message }), FORBIDDEN_ROLE, DUPLICATE_ENTRY.
  Kategori: 1 Elektronik, 2 Alat Tulis Kantor, 3 Perabot Kantor.

Fitur yang diminta:
  1. Halaman login.
  2. Halaman daftar barang: tabel, pencarian nama, filter kategori, pagination.
  3. Admin dapat menambah, mengubah, dan menghapus barang lewat formulir.
     Staf hanya dapat melihat. Tombol yang tidak berhak tidak ditampilkan.
  4. Pesan galat validasi ditampilkan per kolom.
  5. Logout.

Aturan teknis:
  - Alamat API dibaca dari import.meta.env.VITE_API_URL.
  - Access token disimpan di memori, refresh token di localStorage.
  - Bila API menjawab 401 dengan code TOKEN_EXPIRED, panggil /api/auth/refresh
    secara otomatis lalu ulangi permintaan sekali. Bila refresh gagal, logout.

Bentuk keluaran: daftar berkas lengkap (src/api.js, src/AuthContext.jsx,
src/pages/*.jsx, src/components/*.jsx, src/App.jsx, src/index.css) siap jalan.
