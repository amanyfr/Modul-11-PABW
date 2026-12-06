-- database/inventaris.sql
-- Struktur dan data awal proyek inventaris (keadaan akhir Modul 10).
-- Dipakai untuk basis data aplikasi, basis data uji, CI, dan impor ke hosting.
-- Akun uji: admin@inventaris.test dan staf@inventaris.test, kata sandi password123.

DROP TABLE IF EXISTS barang;
DROP TABLE IF EXISTS kategori;
DROP TABLE IF EXISTS users;

CREATE TABLE kategori (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nama       VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE barang (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  kode_barang VARCHAR(30)  NOT NULL,
  nama_barang VARCHAR(150) NOT NULL,
  kategori_id INT          NOT NULL,
  satuan      VARCHAR(30)  NOT NULL DEFAULT 'unit',
  harga       INT          NOT NULL DEFAULT 0,
  stok        INT          NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NULL DEFAULT NULL,
  UNIQUE KEY barang_kode_barang_unique (kode_barang),
  CONSTRAINT barang_kategori_fk FOREIGN KEY (kategori_id) REFERENCES kategori(id)
);

CREATE TABLE users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL,
  password   VARCHAR(255) NOT NULL,
  role       ENUM('admin','staf') NOT NULL DEFAULT 'staf',
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY users_email_unique (email)
);

INSERT INTO kategori (nama) VALUES ('Elektronik'), ('Alat Tulis Kantor'), ('Perabot Kantor');

INSERT INTO barang (kode_barang, nama_barang, kategori_id, satuan, harga, stok) VALUES
('BRG-001', 'Laptop Lenovo ThinkPad E14', 1, 'unit',  12500000, 12),
('BRG-002', 'Monitor LG 24 inci',         1, 'unit',   1850000, 20),
('BRG-003', 'Printer Epson L3210',        1, 'unit',   2350000,  6),
('BRG-004', 'Mouse Logitech M331',        1, 'unit',    185000, 35),
('BRG-005', 'Keyboard Rexus K9',          1, 'unit',    250000, 25),
('BRG-006', 'Proyektor Epson EB-X51',     1, 'unit',   6800000,  3),
('BRG-007', 'Flashdisk Sandisk 64 GB',    1, 'pcs',      95000, 40),
('BRG-008', 'Router TP-Link Archer C6',   1, 'unit',    450000,  9),
('BRG-009', 'Kertas HVS A4 80 gsm',       2, 'rim',      58000, 60),
('BRG-010', 'Pulpen Pilot BPT-P',         2, 'pcs',       4500, 80),
('BRG-011', 'Map Plastik Kancing',        2, 'pcs',       3500, 45),
('BRG-012', 'Stapler Kenko HD-10',        2, 'pcs',      18000, 15),
('BRG-013', 'Spidol Snowman Whiteboard',  2, 'pcs',       9000, 30),
('BRG-014', 'Tinta Printer Epson 003',    2, 'botol',    85000, 18),
('BRG-015', 'Meja Kerja 120 cm',          3, 'unit',   1350000,  8),
('BRG-016', 'Kursi Kantor Ergonomis',     3, 'unit',   1750000, 10),
('BRG-017', 'Lemari Arsip 4 Laci',        3, 'unit',   2600000,  4),
('BRG-018', 'Rak Buku Kayu',              3, 'unit',    650000,  7),
('BRG-019', 'Papan Tulis 90x120',         3, 'unit',    425000, 11);

-- Kata sandi semua akun: password123 (hash bcrypt cost 10)
INSERT INTO users (name, email, password, role) VALUES
('Admin Inventaris', 'admin@inventaris.test', '$2b$10$jdboHo3x65FGhZuh7k9MVeWHBbBGOdii.wsLUiBVU8RWfoJCyF46C', 'admin'),
('Staf Gudang',      'staf@inventaris.test',  '$2b$10$jdboHo3x65FGhZuh7k9MVeWHBbBGOdii.wsLUiBVU8RWfoJCyF46C', 'staf'),
('Rina Pengadaan',   'rina@inventaris.test',  '$2b$10$jdboHo3x65FGhZuh7k9MVeWHBbBGOdii.wsLUiBVU8RWfoJCyF46C', 'staf'),
('Budi Keuangan',    'budi@inventaris.test',  '$2b$10$jdboHo3x65FGhZuh7k9MVeWHBbBGOdii.wsLUiBVU8RWfoJCyF46C', 'staf');
