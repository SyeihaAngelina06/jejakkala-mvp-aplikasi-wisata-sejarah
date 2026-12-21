# JejakKala: Petualangan Sejarah Yogyakarta

Aplikasi peta wisata sejarah Yogyakarta dengan gamifikasi bergaya RPG dunia nyata.
Pemain mendatangi titik bersejarah, mengobrol dengan NPC berbasis AI (Gemini),
menjawab teka-teki, lalu mengumpulkan poin dan lencana kepeng.

Dibangun dari materi praktikum Pemrograman Geospasial Perangkat Bergerak Lanjut
(React Native Expo, Firebase Authentication, Firebase Realtime Database, LeafletJS, expo-location).

## Fitur

| Halaman | Isi | Materi praktikum |
|---|---|---|
| Login & Register | Firebase Auth email/password | Acara 3–4 |
| Beranda | Daftar chapter dan progres misi | Acara 8–9 (komponen, tab) |
| Peta Quest | Leaflet (OSM + ESRI World Imagery) di WebView, jarak Haversine dari GPS, Mode Demo, Navigasi Google Maps | Acara 4, 10, 11 |
| Chat NPC | Roleplay NPC dengan Gemini API, teka-teki, simpan poin & lencana | Pengembangan |
| Buku Jejak | CRUD Acara 10–12 dengan tema petualangan: catat temuan ("jejak") di tempat bersejarah beserta koordinat GPS, tampil di peta sebagai belah ketupat. Data tetap di `jurnal/{uid}`; membuat jejak tidak memberi poin | Acara 10–12 |
| Profil | Nama, total poin, koleksi lencana | Acara 9 |

## Struktur folder

```
jejakkala/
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
