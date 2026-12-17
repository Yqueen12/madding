const ALLOWED_DEPARTMENTS = ['IT', 'Marketing', 'Produksi', 'Finance', 'HR'];

const FALLBACK_SEED_WISHES = [
    { id: 1, name: 'Andi Pratama', department: 'IT', message: 'Semoga sistem digitalisasi pabrik dan ERP HSI semakin terintegrasi, cepat, dan andal di tahun ini.', created_at: '2026-11-18T08:15:00Z' },
    { id: 2, name: 'Siti Rahmawati', department: 'Produksi', message: 'Harapan saya seluruh lini kiln dan glazing tetap beroperasi aman, zero-accident, dengan kualitas porselen ekspor terbaik.', created_at: '2026-11-19T09:30:00Z' },
    { id: 3, name: 'Budi Santoso', department: 'Marketing', message: 'Semoga koleksi keramik HSI semakin dikenal di pasar internasional dan menembus lebih banyak hotel berbintang.', created_at: '2026-11-20T10:45:00Z' },
    { id: 4, name: 'Dewi Lestari', department: 'HR', message: 'Semoga budaya kerja kolaboratif, kesejahteraan karyawan, dan semangat kekeluargaan di HSI terus bertumbuh.', created_at: '2026-11-21T13:10:00Z' },
    { id: 5, name: 'Rizky Hidayat', department: 'Finance', message: 'Semoga pertumbuhan finansial HSI tahun ini melampaui target dengan efisiensi dan transparansi yang kuat.', created_at: '2026-11-22T14:25:00Z' },
    { id: 6, name: 'Nadia Kusuma', department: 'Marketing', message: 'Saya berharap bazar keramik HSI selalu ramai dan membawa kebahagiaan bagi setiap keluarga yang membeli produk kita.', created_at: '2026-11-24T09:05:00Z' },
    { id: 7, name: 'Fajar Nugroho', department: 'Produksi', message: 'Terus jaga presisi desain tableware kita agar setiap piring dan cangkir HSI menjadi kebahagiaan Indonesia.', created_at: '2026-11-25T11:20:00Z' },
    { id: 8, name: 'Tari Anggraini', department: 'IT', message: 'Semoga otomasi monitoring suhu pembakaran berbasis IoT berjalan lancar dan membantu tim produksi.', created_at: '2026-11-27T15:40:00Z' },
    { id: 9, name: 'Hendra Wijaya', department: 'Finance', message: 'Semoga investasi mesin baru dan pengembangan produk ramah lingkungan membawa berkah jangka panjang bagi perusahaan.', created_at: '2026-11-29T08:50:00Z' },
    { id: 10, name: 'Maya Putri', department: 'HR', message: 'Semoga program pelatihan talenta muda HSI mencetak lebih banyak pemimpin hebat dari internal.', created_at: '2026-12-01T10:15:00Z' },
    { id: 11, name: 'Dimas Saputra', department: 'Produksi', message: 'Semangat pagi untuk seluruh rekan shift! Semoga target ekspor kuartal ini tercapai 100% dengan kualitas prima.', created_at: '2026-12-02T07:45:00Z' },
    { id: 12, name: 'Clarissa Tan', department: 'Marketing', message: 'Semoga desain tableware biru-putih terbaru menjadi ikon baru keramahan meja makan di Asia Tenggara.', created_at: '2026-12-03T16:10:00Z' },
    { id: 13, name: 'Bagas Kurniawan', department: 'IT', message: 'Semoga keamanan siber dan infrastruktur cloud HSI selalu tangguh mendukung seluruh divisi.', created_at: '2026-12-04T11:30:00Z' },
    { id: 14, name: 'Ratna Sari', department: 'HR', message: 'Kesehatan dan keselamatan kerja adalah prioritas utama. Mari saling menjaga dan mendukung setiap hari!', created_at: '2026-12-05T09:20:00Z' },
    { id: 15, name: 'Yoga Permana', department: 'Finance', message: 'Semoga kolaborasi lintas divisi semakin solid sehingga setiap rencana strategis berjalan tepat waktu dan tepat anggaran.', created_at: '2026-12-06T14:00:00Z' }
];

function sanitizeText(input, maxLen) {
    if (typeof input !== 'string') return '';
    return input
        .replace(/<[^>]*>/g, '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .slice(0, maxLen);
}

function buildStats(wishes) {
    const byDepartment = {
        IT: 0,
        Marketing: 0,
        Produksi: 0,
        Finance: 0,
        HR: 0
    };
    for (const w of wishes) {
        if (Object.prototype.hasOwnProperty.call(byDepartment, w.department)) {
            byDepartment[w.department]++;
        }
    }
    return {
        total: wishes.length,
        byDepartment
    };
}

function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
        }
    });
}

export async function onRequestGet(context) {
    const { env } = context;

    try {
        if (env && env.DB) {
            const { results } = await env.DB
                .prepare('SELECT id, name, department, message, created_at FROM wishes ORDER BY datetime(created_at) DESC, id DESC LIMIT 500')
                .all();

            const wishes = Array.isArray(results) ? results : [];
            return jsonResponse({
                source: 'd1',
                wishes,
                stats: buildStats(wishes)
            });
        }

        return jsonResponse({
            source: 'fallback',
            wishes: FALLBACK_SEED_WISHES,
            stats: buildStats(FALLBACK_SEED_WISHES)
        });
    } catch (err) {
        return jsonResponse({
            error: 'Gagal mengambil data harapan.',
            detail: err.message
        }, 500);
    }
}

export async function onRequestPost(context) {
    const { request, env } = context;

    let body;
    try {
        body = await request.json();
    } catch {
        return jsonResponse({ error: 'Format JSON tidak valid.' }, 400);
    }

    const name = sanitizeText(body?.name, 50);
    const department = sanitizeText(body?.department, 20);
    const message = sanitizeText(body?.message, 280);

    if (name.length < 2) {
        return jsonResponse({ error: 'Nama minimal 2 karakter.' }, 400);
    }
    if (department.length < 2) {
        return jsonResponse({ error: 'Divisi minimal 2 karakter.' }, 400);
    }
    if (message.length < 5) {
        return jsonResponse({ error: 'Harapan minimal 5 karakter.' }, 400);
    }

    const createdAt = new Date().toISOString();

    try {
        if (env && env.DB) {
            const result = await env.DB
                .prepare('INSERT INTO wishes (name, department, message, created_at) VALUES (?, ?, ?, ?)')
                .bind(name, department, message, createdAt)
                .run();

            const newId = result?.meta?.last_row_id || Date.now();
            const newWish = {
                id: newId,
                name,
                department,
                message,
                created_at: createdAt
            };

            return jsonResponse({
                source: 'd1',
                wish: newWish
            }, 201);
        }

        const fallbackWish = {
            id: Date.now(),
            name,
            department,
            message,
            created_at: createdAt
        };
        return jsonResponse({
            source: 'fallback',
            wish: fallbackWish
        }, 201);
    } catch (err) {
        return jsonResponse({
            error: 'Gagal menyimpan harapan ke database.',
            detail: err.message
        }, 500);
    }
}
