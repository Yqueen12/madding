# HSI Garden of Hopes

Aplikasi web 3D interaktif untuk PT Haeng Nam Sejahtera Indonesia (HSI).

## Fitur Utama
- **3D World**: Taman HSI dengan pencahayaan *golden hour*, Pohon Harapan raksasa, dan bazar keramik PBR.
- **Interaksi**: Tanam harapan real-time yang muncul sebagai daun emas di Pohon Harapan.
- **Karakter**: Third-person view, fisika pijakan *zero-floating* (raycast), animasi prosedural/FBX, kontrol desktop & mobile.
- **Backend**: Cloudflare Pages + Cloudflare D1 (SQLite) dengan fallback *localStorage*.
- **UI/UX**: Glassmorphism HUD & Modal statistik interaktif.

## Instalasi & Deployment

### 1. Kloning & Pengembangan Lokal
```bash
# Kloning repositori
git clone https://github.com/Yqueen12/madding.git
cd madding

# Pasang dependensi
npm install

# Jalankan server pengembangan lokal
npm run dev
```

### 2. Deployment ke Cloudflare Pages
1. Pastikan memiliki akun Cloudflare dan Wrangler CLI terinstal.
2. Buat database D1:
   ```bash
   npx wrangler d1 create hsi-garden-db
   ```
3. Salin `database_id` hasil perintah di atas ke `wrangler.toml`.
4. Jalankan skema database:
   ```bash
   npx wrangler d1 execute hsi-garden-db --local --file=schema.sql
   ```
5. Deploy:
   ```bash
   npm run build
   npx wrangler pages deploy dist
   ```

## Struktur Proyek
- `/src`: Kode sumber modular (Core, World, Character, UI, API).
- `/public`: Aset model (GLB, FBX) dan tekstur.
- `/functions/api`: Backend API serverless.
- `schema.sql`: Skema database D1.
- `wrangler.toml`: Konfigurasi deployment Cloudflare.
