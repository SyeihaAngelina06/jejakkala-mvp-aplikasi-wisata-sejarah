# JejakKala: Aplikasi Perangkat Bergerak Wisata Sejarah Interaktif Berbasis AI Agent dan Gamifikasi di Kawasan Cagar Budaya Kota Yogyakarta

**Nama produk:** JejakKala (*Petualangan Sejarah Yogyakarta*)

Produk akhir responsi praktikum Pemrograman Geospasial Perangkat Bergerak Lanjut (PGPBL).

## Deskripsi produk

JejakKala adalah aplikasi perangkat bergerak berbasis geospasial untuk wisata sejarah di Yogyakarta.
Kunjungan ke cagar budaya dibuat seperti permainan peran di dunia nyata: pemain berjalan ke titik
bersejarah, mengobrol dengan NPC berbasis AI (Gemini) yang berperan sebagai tokoh lokasi tersebut,
menjawab satu teka-teki, lalu mendapat poin dan lencana kepeng.

Chapter 1, *Misteri Kotagede*, sudah dapat dimainkan dengan 4 titik misi. Chapter 2 (Kotabaru) dan
Chapter 3 (Sumbu Filosofis) ditandai Coming Soon.

**Masalah yang dijawab:** informasi sejarah di lokasi wisata sering hanya berupa papan teks yang jarang dibaca.
Gamifikasi dan percakapan dengan NPC membuat pengunjung mau mencari, membaca, lalu mengingat cerita lokasinya.
AI dibatasi pada fakta yang tersimpan di database agar NPC tidak mengarang sejarah.

**Titik misi Chapter 1:**

| No | Lokasi | NPC | Koordinat |
|---|---|---|---|
| 1 | Masjid Gedhe Mataram | Ki Ageng Penjaga Gapura | -7.8294, 110.3982 |
| 2 | Pasar Legi Kotagede | Mbok Bakul Rempah 1920 | -7.8286, 110.4000 |
| 3 | Between Two Gates | Arsitek Lorong Waktu | -7.8299, 110.3991 |
| 4 | Situs Warungboto | Prajurit Taman Raja | -7.8103, 110.3932 |

## Komponen pembangun

| Komponen | Teknologi | Peran di aplikasi | Materi praktikum |
|---|---|---|---|
| Kerangka aplikasi | React Native 0.88, Expo SDK 58, TypeScript, Expo Router | Halaman, navigasi, bottom tab | Bottom tab (Acara 9 dan 12) |
| Autentikasi | Firebase Authentication (email/password) | Daftar, masuk, sesi tetap tersimpan | Acara 3 dan 4 |
| Basis data | Firebase Realtime Database | Chapter, quest, progres, poin, lencana, Buku Jejak | Acara 10 sampai 12 |
| Peta | LeafletJS 1.9.4 di `react-native-webview`, basemap OpenStreetMap dan ESRI World Imagery | Titik misi, jejak, lokasi pemain | Acara 11 |
| Lokasi | `expo-location`, rumus Haversine | Jarak ke titik misi, misi terbuka jika kurang dari 100 m | Acara 10 |
| AI Agent | Gemini API (`generateContent` lewat `fetch`) | NPC yang bercerita dan memberi teka-teki | Pengembangan lanjutan |
| CRUD | Buku Jejak (`jurnal/{uid}`) | Tambah, lihat, ubah, hapus catatan berkoordinat | Acara 10 sampai 12 |

Kaitan dengan syarat responsi: Create lewat form dan tombol *Ambil lokasi sekarang* (`push`), Read lewat daftar
dan peta (`onValue`), Update lewat tombol pensil (`router.push` dengan parameter, lalu `update`), Delete lewat
konfirmasi `Alert` (`remove`).

## Sumber data

| Data | Sumber |
|---|---|
| Peta dasar | OpenStreetMap contributors dan ESRI World Imagery, dimuat lewat Leaflet |
| Titik misi, NPC, fakta sejarah, teka-teki, lencana | Disusun penulis dari informasi sejarah publik tentang masing-masing lokasi, disimpan di `firebase/database-seed.json` lalu diimpor ke Realtime Database |
| Posisi pemain | GPS perangkat lewat `expo-location` (atau posisi simulasi saat Mode Demo) |
| Akun, progres, poin, lencana, Buku Jejak | Firebase Authentication dan Realtime Database, dibuat saat pengguna memakai aplikasi |
| Dialog NPC | Gemini API, dibatasi hanya pada fakta di database |
| Rute Navigasi | Google Maps (dibuka lewat tautan dari tombol Navigasi) |

## Tangkapan layar

| Login | Beranda | Peta Quest |
|:---:|:---:|:---:|
| <img src="docs/screenshots/01-login.png" width="220"> | <img src="docs/screenshots/02-beranda.png" width="220"> | <img src="docs/screenshots/03-peta.png" width="220"> |
| Masuk dengan email dan kata sandi | Chapter dengan progres misi | Titik misi, Mode Demo, Mulai Misi dan Navigasi |

| Navigasi | Chat NPC | Profil |
|:---:|:---:|:---:|
| <img src="docs/screenshots/04-navigasi.png" width="220"> | <img src="docs/screenshots/05-chat-npc.png" width="220"> | <img src="docs/screenshots/08-profil.png" width="220"> |
| Rute ke lokasi lewat Google Maps | NPC bercerita dan memberi teka-teki | Total poin dan koleksi lencana kepeng |

| Catat jejak baru (Create) | Buku Jejak (Read, Update, Delete) |
|:---:|:---:|
| <img src="docs/screenshots/06-form-jejak.png" width="220"> | <img src="docs/screenshots/07-buku-jejak.png" width="220"> |
| Form dengan tombol Ambil lokasi sekarang | Daftar jejak dengan tombol ubah dan hapus |

## Fitur

| Halaman | Isi |
|---|---|
| Login & Register | Autentikasi Firebase email/password. Halaman utama hanya bisa dibuka setelah login. |
| Beranda | Daftar chapter dengan progres misi. Chapter 1 (Misteri Kotagede) aktif, Chapter 2 dan 3 Coming Soon. |
| Peta Quest | Peta Leaflet (OpenStreetMap dan ESRI World Imagery) dengan 4 titik misi. Jarak dihitung dari GPS dengan rumus Haversine, dan tombol Mulai Misi aktif jika jarak kurang dari 100 m. Ada Mode Demo untuk presentasi dan tombol Navigasi ke Google Maps. |
| Chat NPC | Mengobrol dengan NPC bertenaga Gemini yang menceritakan sejarah lokasi dan memberi teka-teki. Jawaban benar memberi +100 poin dan satu lencana, tersimpan di Firebase. |
| Buku Jejak | Catatan temuan di tempat bersejarah beserta koordinat GPS: tambah, lihat, ubah, dan hapus. Jejak tampil di peta sebagai belah ketupat. Data tersimpan di `jurnal/{uid}`, dan membuat jejak tidak memberi poin. |
| Profil | Nama, total poin, dan koleksi lencana. |

## Struktur folder

```
jejakkala-mvp-aplikasi-wisata-sejarah/
├── docs/screenshots/          # tangkapan layar untuk README
├── firebase/
│   ├── database-seed.json     # data chapter & 4 quest Kotagede (import ke Realtime Database)
│   └── database.rules.json    # security rules
├── src/
│   ├── app/                   # halaman (Expo Router)
│   │   ├── _layout.tsx        # root: font, tema, guard login
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   ├── (tabs)/            # bottom tab: beranda, peta, jurnal (Buku Jejak), profil
│   │   ├── misi/[questId].tsx # chat NPC
│   │   ├── forminputjurnal.tsx
│   │   └── formeditjurnal.tsx
│   ├── components/            # komponen UI & peta Leaflet
│   ├── constants/theme.ts     # warna, font, ukuran
│   ├── hooks/                 # baca data Firebase & GPS
│   └── lib/                   # firebase, haversine, gemini, validasi jawaban
└── .env.example
```

## Menjalankan

1. Install dependensi:
   ```bash
   npm install
   ```
2. Buat project di [Firebase Console](https://console.firebase.google.com):
   - Authentication: aktifkan **Email/Password**.
   - Realtime Database: buat database, lalu menu titik tiga, **Import JSON**, pilih `firebase/database-seed.json`.
   - Tab **Rules**: tempel isi `firebase/database.rules.json`, lalu **Publish**.
   - Project settings, Your apps, tambahkan **Web app**, salin konfigurasinya.
3. Salin `.env.example` menjadi `.env`, isi konfigurasi Firebase dan (opsional) kunci Gemini dari [Google AI Studio](https://aistudio.google.com/apikey).
4. Jalankan:
   ```bash
   npx expo start
   ```
   Pindai QR dengan Expo Go di HP, atau tekan `a` untuk emulator Android.

## Catatan

- **Mode Demo** di pojok peta membuka semua titik tanpa harus berada di Kotagede (untuk presentasi).
- Jika kunci Gemini kosong atau internet bermasalah, NPC memakai dialog cadangan dari database, sehingga misi tetap bisa diselesaikan.
- Jawaban teka-teki diperiksa di aplikasi dengan kata kunci, bukan oleh AI.
- Kunci API di `EXPO_PUBLIC_...` tetap ikut terbawa di aplikasi. Untuk produksi, panggilan Gemini sebaiknya lewat server.
