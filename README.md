# Parhan's 18th Birthday Project 🎉

Website buku tamu digital untuk merayakan ulang tahun Parhan yang ke-18. Tamu bisa menulis doa dan ucapan, lalu membuka kembali kartu ucapan mereka sendiri. Pemilik acara bisa memantau semua ucapan lewat dashboard admin.

## Fitur

**Halaman tamu (`index.html`)**

- Layar pembuka (loader amplop + modal sambutan) sebelum formulir muncul.
- Judul berjalan (typing effect) dengan beberapa kalimat bergantian.
- Formulir ucapan: nama, pesan (maks. 500 karakter dengan penghitung), dan tombol "Siap Story 📸" untuk mengizinkan ucapannya diposting ke Story.
- Kuota pengiriman 2 ucapan per perangkat, disimpan di `localStorage`.
- Konfeti dan modal "Surat Terkirim" setelah ucapan berhasil disimpan.
- Tautan ke kartu ucapan terakhir milik tamu.
- Musik latar (`audio/birthday.mp3`) yang bisa dinyalakan/dimatikan dari tombol pojok.

**Halaman kartu (`view.html`)**

- Kartu 3D yang bisa dibalik untuk membaca ucapan terakhir yang dikirim dari perangkat tersebut.
- Menampilkan nama pengirim, isi ucapan, waktu kirim, dan badge izin Story (`Siap Story 📸` / `Privasi Saja 🔒`).

**Dashboard admin (`auth/admin.html`)**

- Login memakai Supabase Auth (email + password).
- Tabel semua ucapan, terurut dari yang terbaru, dengan update realtime.
- Pencarian berdasarkan nama pengirim.
- Dua filter terpisah: **Status** (semua / belum dibaca / sudah dibaca) dan **Izin** (semua / siap story / privasi).
- Modal detail surat; membuka detail otomatis menandai ucapan sebagai sudah dibaca.
- Unduh isi surat sebagai gambar PNG (html2canvas).
- Hapus ucapan dengan konfirmasi.

## Teknologi

- HTML + Tailwind CSS (CDN) dan Font Awesome 6 (CDN)
- JavaScript vanilla, tanpa build step
- [Supabase](https://supabase.com) (database `wishes` + Auth) via `@supabase/supabase-js` v2 (CDN)
- canvas-confetti (CDN) untuk efek konfeti
- html2canvas (CDN, hanya di halaman admin) untuk menyimpan surat sebagai gambar

## Struktur Proyek

```
ulang-tahun/
├── index.html            # Halaman utama: sambutan + formulir ucapan
├── view.html             # Halaman kartu ucapan terakhir milik tamu
├── auth/
│   └── admin.html        # Login + dashboard admin
├── js/
│   ├── config.js         # Klien Supabase, prefix path, kontrol musik
│   ├── user.js           # Logika formulir tamu (simpan ucapan, kuota, konfeti)
│   ├── view.js           # Logika halaman kartu (ambil ucapan, balik kartu)
│   └── admin.js          # Logika admin (login, realtime, filter, detail, hapus)
├── css/
│   └── responsive.css    # Penyesuaian responsif bersama
└── audio/
    └── birthday.mp3      # Musik latar
```

## Menjalankan Secara Lokal

Proyek ini statis, tapi Supabase Auth dan penyimpanan sesi lebih aman dijalankan lewat server lokal (bukan `file://`).

Pilih salah satu:

```bash
# Python 3
python -m http.server 5500

# atau Node.js
npx serve -l 5500
```

Lalu buka `http://localhost:5500/index.html`.

Alternatif: ekstensi **Live Server** di VS Code, atau konfigurasi Chrome yang sudah tersedia di `.vscode/launch.json` (membuka `index.html` langsung).

Halaman-halaman:

| Halaman | URL |
| --- | --- |
| Formulir ucapan | `/index.html` |
| Kartu ucapan tamu | `/view.html` |
| Admin | `/auth/admin.html` |

## Konfigurasi Supabase

Semua kredensial ada di `js/config.js`:

```js
const SUPABASE_URL = 'https://<project-ref>.supabase.co';
const SUPABASE_ANON_KEY = '<anon / publishable key>';
```

Ganti dengan URL dan anon key dari project Supabase kamu (Dashboard → Project Settings → API). Anon key memang aman dipakai di sisi browser **selama Row Level Security (RLS) aktif**; jangan pernah menaruh `service_role` key di file ini.

### Skema Tabel `wishes`

```sql
create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  message text not null,
  allow_story boolean not null default true,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
```

Kolom yang dipakai aplikasi:

| Kolom | Keterangan |
| --- | --- |
| `id` | UUID ucapan, disimpan di `localStorage.lastWishId` pada perangkat tamu |
| `name` | Nama pengirim |
| `message` | Isi ucapan (maks. 500 karakter dari form) |
| `allow_story` | `false` = privasi, selain itu (`true`/`null`) dianggap siap story |
| `is_read` | Diubah otomatis ke `true` saat admin membuka detail |
| `created_at` | Waktu kirim, ditampilkan dengan format `id-ID` |

### RLS (wajib)

Aktifkan RLS di tabel `wishes`, lalu buat policy kira-kira seperti ini:

```sql
alter table public.wishes enable row level security;

-- Tamu boleh mengirim ucapan
create policy "tamu boleh insert" on public.wishes
  for insert to anon with check (true);

-- Tamu boleh membaca satu ucapan miliknya (dipakai view.html)
create policy "tamu boleh baca" on public.wishes
  for select to anon using (true);

-- Hanya user login (admin) yang boleh update & delete
create policy "admin boleh update" on public.wishes
  for update to authenticated using (true) with check (true);

create policy "admin boleh delete" on public.wishes
  for delete to authenticated using (true);
```

Untuk realtime di dashboard, aktifkan replikasi tabel `wishes` (Database → Replication).

### Akun admin

Buat user admin di Supabase Dashboard → Authentication → Users (email + password). Tidak ada halaman registrasi; login admin memakai akun tersebut di `/auth/admin.html`.

## Catatan

- Kuota 2 ucapan per perangkat hanya berbasis `localStorage`, jadi bisa direset dengan menghapus data browser; bukan pengaman server.
- Data yang disimpan di `localStorage`: `wishSendCount` (jumlah kiriman) dan `lastWishId` (id ucapan terakhir).
- Semua halaman sudah punya footer yang sama (kredit + copyright).
