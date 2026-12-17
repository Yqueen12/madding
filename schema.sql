-- Skema Database Cloudflare D1 untuk HSI Garden of Hopes
-- PT Haeng Nam Sejahtera Indonesia (HSI)

CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    department TEXT NOT NULL CHECK(length(trim(department)) >= 2),
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_wishes_department ON wishes(department);
CREATE INDEX IF NOT EXISTS idx_wishes_created_at ON wishes(created_at DESC);

-- Data Awal (Seed Data) agar Pohon Harapan langsung hidup saat pertama dibuka
INSERT INTO wishes (name, department, message, created_at) VALUES
('Andi Pratama', 'IT', 'Semoga sistem digitalisasi pabrik dan ERP HSI semakin terintegrasi, cepat, dan andal di tahun ini.', '2026-11-18T08:15:00Z'),
('Siti Rahmawati', 'Produksi', 'Harapan saya seluruh lini kiln dan glazing tetap beroperasi aman, zero-accident, dengan kualitas porselen ekspor terbaik.', '2026-11-19T09:30:00Z'),
('Budi Santoso', 'Marketing', 'Semoga koleksi keramik HSI semakin dikenal di pasar internasional dan menembus lebih banyak hotel berbintang.', '2026-11-20T10:45:00Z'),
('Dewi Lestari', 'HR', 'Semoga budaya kerja kolaboratif, kesejahteraan karyawan, dan semangat kekeluargaan di HSI terus bertumbuh.', '2026-11-21T13:10:00Z'),
('Rizky Hidayat', 'Finance', 'Semoga pertumbuhan finansial HSI tahun ini melampaui target dengan efisiensi dan transparansi yang kuat.', '2026-11-22T14:25:00Z'),
('Nadia Kusuma', 'Marketing', 'Saya berharap bazar keramik HSI selalu ramai dan membawa kebahagiaan bagi setiap keluarga yang membeli produk kita.', '2026-11-24T09:05:00Z'),
('Fajar Nugroho', 'Produksi', 'Terus jaga presisi desain tableware kita agar setiap piring dan cangkir HSI menjadi kebanggaan Indonesia.', '2026-11-25T11:20:00Z'),
('Tari Anggraini', 'IT', 'Semoga otomasi monitoring suhu pembakaran berbasis IoT berjalan lancar dan membantu tim produksi.', '2026-11-27T15:40:00Z'),
('Hendra Wijaya', 'Finance', 'Semoga investasi mesin baru dan pengembangan produk ramah lingkungan membawa berkah jangka panjang bagi perusahaan.', '2026-11-29T08:50:00Z'),
('Maya Putri', 'HR', 'Semoga program pelatihan talenta muda HSI mencetak lebih banyak pemimpin hebat dari internal.', '2026-12-01T10:15:00Z'),
('Dimas Saputra', 'Produksi', 'Semangat pagi untuk seluruh rekan shift! Semoga target ekspor kuartal ini tercapai 100% dengan kualitas prima.', '2026-12-02T07:45:00Z'),
('Clarissa Tan', 'Marketing', 'Semoga desain tableware biru-putih terbaru menjadi ikon baru keramahan meja makan di Asia Tenggara.', '2026-12-03T16:10:00Z'),
('Bagas Kurniawan', 'IT', 'Semoga keamanan siber dan infrastruktur cloud HSI selalu tangguh mendukung seluruh divisi.', '2026-12-04T11:30:00Z'),
('Ratna Sari', 'HR', 'Kesehatan dan keselamatan kerja adalah prioritas utama. Mari saling menjaga dan mendukung setiap hari!', '2026-12-05T09:20:00Z'),
('Yoga Permana', 'Finance', 'Semoga kolaborasi lintas divisi semakin solid sehingga setiap rencana strategis berjalan tepat waktu dan tepat anggaran.', '2026-12-06T14:00:00Z');
