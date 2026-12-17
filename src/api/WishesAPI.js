const STORAGE_KEY = 'hsi_garden_wishes_v1';

export const DEPARTMENTS = [
    { id: 'IT', label: 'IT', color: '#38bdf8' },
    { id: 'Marketing', label: 'Marketing', color: '#f472b6' },
    { id: 'Produksi', label: 'Produksi', color: '#fbbf24' },
    { id: 'Finance', label: 'Finance', color: '#34d399' },
    { id: 'HR', label: 'HR', color: '#a78bfa' }
];

const departmentColor = (department) => DEPARTMENTS.find(d => d.id === department)?.color || '#2563eb';

const INITIAL_SEED_WISHES = [
    { id: 1, name: 'Andi Pratama', department: 'IT', message: 'Semoga sistem digitalisasi pabrik dan ERP HSI semakin terintegrasi, cepat, dan andal di tahun ini.', created_at: '2026-11-18T08:15:00Z' },
    { id: 2, name: 'Siti Rahmawati', department: 'Produksi', message: 'Harapan saya seluruh lini kiln dan glazing tetap beroperasi aman, zero-accident, dengan kualitas porselen ekspor terbaik.', created_at: '2026-11-19T09:30:00Z' },
    { id: 3, name: 'Budi Santoso', department: 'Marketing', message: 'Semoga koleksi keramik HSI semakin dikenal di pasar internasional dan menembus lebih banyak hotel berbintang.', created_at: '2026-11-20T10:45:00Z' },
    { id: 4, name: 'Dewi Lestari', department: 'HR', message: 'Semoga budaya kerja kolaboratif, kesejahteraan karyawan, dan semangat kekeluargaan di HSI terus bertumbuh.', created_at: '2026-11-21T13:10:00Z' },
    { id: 5, name: 'Rizky Hidayat', department: 'Finance', message: 'Semoga pertumbuhan finansial HSI tahun ini melampaui target dengan efisiensi dan transparansi yang kuat.', created_at: '2026-11-22T14:25:00Z' },
    { id: 6, name: 'Nadia Kusuma', department: 'Marketing', message: 'Saya berharap bazar keramik HSI selalu ramai dan membawa kebahagiaan bagi setiap keluarga yang membeli produk kita.', created_at: '2026-11-24T09:05:00Z' },
    { id: 7, name: 'Fajar Nugroho', department: 'Produksi', message: 'Terus jaga presisi desain tableware kita agar setiap piring dan cangkir HSI menjadi kebanggaan Indonesia.', created_at: '2026-11-25T11:20:00Z' },
    { id: 8, name: 'Tari Anggraini', department: 'IT', message: 'Semoga otomasi monitoring suhu pembakaran berbasis IoT berjalan lancar dan membantu tim produksi.', created_at: '2026-11-27T15:40:00Z' },
    { id: 9, name: 'Hendra Wijaya', department: 'Finance', message: 'Semoga investasi mesin baru dan pengembangan produk ramah lingkungan membawa berkah jangka panjang bagi perusahaan.', created_at: '2026-11-29T08:50:00Z' },
    { id: 10, name: 'Maya Putri', department: 'HR', message: 'Semoga program pelatihan talenta muda HSI mencetak lebih banyak pemimpin hebat dari internal.', created_at: '2026-12-01T10:15:00Z' },
    { id: 11, name: 'Dimas Saputra', department: 'Produksi', message: 'Semangat pagi untuk seluruh rekan shift! Semoga target ekspor kuartal ini tercapai 100% dengan kualitas prima.', created_at: '2026-12-02T07:45:00Z' },
    { id: 12, name: 'Clarissa Tan', department: 'Marketing', message: 'Semoga desain tableware biru-putih terbaru menjadi ikon baru keramahan meja makan di Asia Tenggara.', created_at: '2026-12-03T16:10:00Z' },
    { id: 13, name: 'Bagas Kurniawan', department: 'IT', message: 'Semoga keamanan siber dan infrastruktur cloud HSI selalu tangguh mendukung seluruh divisi.', created_at: '2026-12-04T11:30:00Z' },
    { id: 14, name: 'Ratna Sari', department: 'HR', message: 'Kesehatan dan keselamatan kerja adalah prioritas utama. Mari saling menjaga dan mendukung setiap hari!', created_at: '2026-12-05T09:20:00Z' },
    { id: 15, name: 'Yoga Permana', department: 'Finance', message: 'Semoga kolaborasi lintas divisi semakin solid sehingga setiap rencana strategis berjalan tepat waktu dan tepat anggaran.', created_at: '2026-12-06T14:00:00Z' }
];

export function sanitizeInput(text, maxLength = 280) {
    if (typeof text !== 'string') return '';
    return text
        .replace(/<[^>]*>/g, '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .slice(0, maxLength);
}

export class WishesAPI {
    constructor() {
        this.wishes = [];
        this.mode = 'local'; // 'd1' or 'local'
    }

    _readLocal() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_WISHES));
                return [...INITIAL_SEED_WISHES];
            }
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...INITIAL_SEED_WISHES];
        } catch {
            return [...INITIAL_SEED_WISHES];
        }
    }

    _writeLocal(list) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        } catch {
            // Ignore quota errors in restricted modes
        }
    }

    async fetchWishes() {
        try {
            const res = await fetch('/api/wishes', { method: 'GET' });
            if (res.ok) {
                const contentType = res.headers.get('content-type') || '';
                if (contentType.includes('application/json')) {
                    const data = await res.json();
                    if (Array.isArray(data.wishes)) {
                        if (data.source === 'd1') {
                            this.mode = 'd1';
                            this.wishes = data.wishes;
                            return this.getSnapshot();
                        }
                    }
                }
            }
        } catch {
            // Fallback seamlessly to local storage when /api/wishes is unavailable (e.g., plain Vite dev)
        }

        this.mode = 'local';
        this.wishes = this._readLocal();
        return this.getSnapshot();
    }

    async createWish({ name, department, message }) {
        const cleanName = sanitizeInput(name, 50);
        const cleanDept = sanitizeInput(department, 20);
        const cleanMsg = sanitizeInput(message, 280);

        if (cleanName.length < 2) {
            throw new Error('Nama minimal 2 karakter.');
        }
        if (cleanDept.length < 2) {
            throw new Error('Divisi minimal 2 karakter.');
        }
        if (cleanMsg.length < 5) {
            throw new Error('Harapan minimal 5 karakter.');
        }

        let createdWish = null;

        try {
            const res = await fetch('/api/wishes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: cleanName,
                    department: cleanDept,
                    message: cleanMsg
                })
            });

            if (res.ok) {
                const contentType = res.headers.get('content-type') || '';
                if (contentType.includes('application/json')) {
                    const data = await res.json();
                    if (data.wish && data.source === 'd1') {
                        this.mode = 'd1';
                        createdWish = data.wish;
                    }
                }
            } else if (res.status === 400) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.error || 'Data tidak valid.');
            }
        } catch (err) {
            if (err.message && (err.message.includes('karakter') || err.message.includes('valid'))) {
                throw err;
            }
            // Otherwise network/no-functions environment: use local storage fallback
        }

        if (!createdWish) {
            this.mode = 'local';
            createdWish = {
                id: Date.now(),
                name: cleanName,
                department: cleanDept,
                message: cleanMsg,
                created_at: new Date().toISOString()
            };
            const current = this._readLocal();
            current.unshift(createdWish);
            this._writeLocal(current);
            this.wishes = current;
        } else {
            this.wishes = [createdWish, ...this.wishes];
        }

        return {
            wish: createdWish,
            snapshot: this.getSnapshot()
        };
    }

    getSnapshot() {
        const byDepartment = {};
        for (const w of this.wishes) byDepartment[w.department] = (byDepartment[w.department] || 0) + 1;
        return {
            mode: this.mode,
            total: this.wishes.length,
            byDepartment,
            wishes: [...this.wishes]
        };
    }
}
