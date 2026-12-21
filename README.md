# JejakKala: Petualangan Sejarah Yogyakarta

Aplikasi peta wisata sejarah Yogyakarta dengan gamifikasi bergaya RPG dunia nyata.
Pemain mendatangi titik bersejarah, mengobrol dengan NPC berbasis AI (Gemini),
menjawab teka-teki, lalu mengumpulkan poin dan lencana kepeng.

Dibangun dari materi praktikum Pemrograman Geospasial Perangkat Bergerak Lanjut
(React Native Expo, Firebase Authentication, Firebase Realtime Database, LeafletJS, expo-location).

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
