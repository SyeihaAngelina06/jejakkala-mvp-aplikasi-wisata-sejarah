# JejakKala: konteks proyek untuk Claude

@AGENTS.md

## Tentang proyek

JejakKala (*Petualangan Sejarah Yogyakarta*) adalah MVP aplikasi peta wisata sejarah dengan gamifikasi
bergaya RPG dunia nyata. Pemain mendatangi titik bersejarah, mengobrol dengan NPC berbasis AI (Gemini),
menjawab teka-teki, lalu mengumpulkan poin dan lencana.

Ini proyek **ujian responsi** mata kuliah Pemrograman Geospasial Perangkat Bergerak Lanjut (PGPBL).
Aplikasi harus tetap memakai pola dari modul praktikum supaya bisa dijelaskan ke penguji:

| Materi praktikum | Dipakai di |
|---|---|
| Firebase Auth email/password (Acara 3–4) | `src/lib/auth-context.tsx`, `src/app/login.tsx`, `register.tsx` |
| Bottom tab, `(tabs)/_layout.tsx` + `components/app-tabs.tsx` (Acara 9, 12) | `src/app/(tabs)/` |
| `expo-location`, form input + Firebase `push` (Acara 10) | `src/components/jurnal-form.tsx`, `src/hooks/use-location.ts` |
| Delete dengan Alert, Leaflet di WebView (Acara 11) | `src/app/(tabs)/jurnal.tsx`, `src/components/leaflet-map.tsx` |
| Update lewat `router.push` + params (Acara 12) | `src/app/formeditjurnal.tsx` |

Jangan mengganti stack (misalnya ke React web, Tailwind, Firestore, atau react-native-maps) tanpa
bertanya dulu: penguji mengharapkan teknologi yang diajarkan di praktikum.

## Stack & versi

- Expo SDK 58, React Native 0.88, React 19.3, Expo Router (`src/app`), TypeScript strict
- Firebase JS SDK 13: Authentication + Realtime Database (bukan Firestore)
- LeafletJS 1.9.4 dari unpkg di dalam `react-native-webview`, basemap OpenStreetMap + ESRI World Imagery
- Gemini REST `generateContent` lewat `fetch`, model dari `EXPO_PUBLIC_GEMINI_MODEL` (default `gemini-3.5-flash-lite`),
  cadangan dari `EXPO_PUBLIC_GEMINI_FALLBACK_MODEL` (default `gemini-3.8-flash`), timeout 8 detik per percobaan
- Ikon: `@expo/vector-icons/FontAwesome6`. Font: Marcellus (judul) + Plus Jakarta Sans (teks)
- Konfigurasi di `.env` (lihat `.env.example`). `.env` tidak boleh di-commit.

## Halaman

- `login.tsx`, `register.tsx`: dilindungi `Stack.Protected` di `src/app/_layout.tsx`
- `(tabs)/index.tsx` Beranda: chapter sebagai jalur perjalanan; Chapter 1 aktif, 2–3 "Coming Soon"
- `(tabs)/peta.tsx` Peta Quest Kotagede: jarak Haversine dari GPS, Mulai Misi aktif jika < 100 m,
  sakelar **Mode Demo** (posisi disimulasikan di Kotagede, semua titik terbuka), tombol Navigasi Google Maps
- `misi/[questId].tsx` Chat NPC: Gemini + dialog cadangan offline, teka-teki, simpan progres
- `(tabs)/profil.tsx`: nama, total poin, koleksi lencana kepeng
- `(tabs)/jurnal.tsx`, `forminputjurnal.tsx`, `formeditjurnal.tsx`: **Buku Jejak**, yaitu CRUD Acara 10–12
  (syarat CRUD praktikum) yang dibungkus tema petualangan. Tiap catatan disebut "jejak". Nama file, logika CRUD,
  dan path database tetap `jurnal/{uid}`. Kartu menampilkan "Dekat <nama misi>" bila jejak < 150 m dari titik
  quest (dihitung saat tampil, tidak disimpan). Di peta, jejak berupa belah ketupat dengan popup judul + catatan,
  dan ada legenda misi/jejak. Membuat jejak **tidak memberi poin** (poin hanya dari misi, mencegah spam).

## Data (Realtime Database)

Skema lengkap ada di `firebase/database-seed.json`; rules di `firebase/database.rules.json`.

```
chapters/{chapterId}                 status 'active' | 'soon', questCount, center, zoom
quests/kotagede/{questId}            lat, lng, npc, facts, intro, riddle{question, keywords, hint, answer}, badge, points
users/{uid}                          displayName, email, points, badges/{badgeId}, progress/{chapterId}/{questId}
jurnal/{uid}/{id}                    title, note, coordinates "lat,lng", accuration, createdAt, updatedAt  (Buku Jejak)
```

- `chapters` dan `quests` hanya bisa dibaca dari aplikasi; diisi lewat Import JSON di Firebase Console.
- Firebase menyimpan array sebagai objek `{"0": .., "1": ..}`. Pakai `toArray` / `parseQuest` di `src/lib/types.ts`.
- `completeQuest` (`src/lib/progress.ts`) mengecek progres dulu lalu menulis progres, lencana, dan
  `increment(points)` dalam satu `update` multi-path, supaya poin tidak dobel.
- Field `accuration` sengaja dieja begitu agar sama dengan modul praktikum.

## Keputusan penting (jangan dibalik tanpa alasan)

- **Jawaban teka-teki diperiksa di aplikasi** (`src/lib/riddle.ts`, pencocokan kata utuh), bukan oleh AI.
  AI hanya diberi catatan `[Sistem: ...]` benar/salah lewat `CORRECT_NOTE` / `WRONG_NOTE`.
- **Mode offline NPC**: jika kunci Gemini kosong atau panggilan gagal, NPC memakai `intro`, `riddle`,
  dan `hint` dari database, jadi misi tetap bisa diselesaikan saat demo.
- System prompt NPC (`src/lib/gemini.ts`) membatasi AI hanya pada `facts` dari database agar tidak mengarang sejarah.
- Mode Demo disimpan di AsyncStorage (`src/hooks/use-demo-mode.ts`).

## Gotcha teknis

- `react-native-webview` 14 bentrok tipe dengan RN 0.88 (props menjadi `never`), jadi `WebView` diberi tipe
  ulang di `leaflet-map.tsx`. Jangan "memperbaikinya" dengan menghapus cast itu.
- `getReactNativePersistence` tidak ada di tipe `firebase/auth`; ditambahkan lewat `src/types/firebase-rn.d.ts`.
- Komunikasi peta: RN → WebView lewat `injectJavaScript('window.jk.update(state)')`;
  WebView → RN lewat `window.ReactNativeWebView.postMessage`. Teks dari user dimasukkan ke peta dengan
  `textContent`, bukan HTML.
- `MapState.padding` memberi tahu peta area yang tertutup header & lembar detail agar `fitBounds` pas.
- Ref `ScrollView` di RN 0.88 bertipe `ScrollViewInstance`.

## Desain

Tema *dark heritage* dari batik sogan dan prada. Semua token ada di `src/constants/theme.ts`; jangan
menulis warna hex langsung di layar. Komponen dasar (`Txt`, `Button`, `Field`, `Notice`, `Kepeng`) ada di
`src/components/ui.tsx`.

- Satu elemen menonjol per layar; sisanya tenang. Hindari kartu identik berbayang dan label ALL CAPS.
- Penomoran hanya untuk hal yang memang berurutan (chapter Romawi, urutan titik misi).
- Teks UI berbahasa Indonesia, kalimat biasa (sentence case), kata kerja jelas.
- Animasi besar hanya satu: koin kepeng di notifikasi misi selesai (`mission-complete.tsx`).

## Perintah

```bash
npm install
npx expo start          # tambah --tunnel jika HP tidak tersambung lewat Wi-Fi
npx tsc --noEmit        # wajib lolos sebelum commit
npx expo lint
```

Pasang library dengan `npx expo install <paket>` agar versinya cocok dengan SDK 58.

## Kebiasaan kerja

- Commit bertahap per fitur, pesan commit berbahasa Indonesia.
- Jalankan typecheck sebelum commit.
- Uji alur utama di HP (Expo Go): daftar, Mode Demo, Mulai Misi, jawab teka-teki, cek Profil, CRUD Buku Jejak.

## Belum dikerjakan

- Ikon aplikasi dan splash screen masih bawaan Expo.
- Fakta sejarah di `database-seed.json` perlu dicek ulang dengan sumber pustaka sebelum responsi.
- Kunci Gemini `EXPO_PUBLIC_...` ikut terbawa di aplikasi; untuk produksi, panggilan sebaiknya lewat server.
