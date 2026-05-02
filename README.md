# Todolist App

Aplikasi manajemen tugas berbasis web yang berjalan sepenuhnya di sisi klien (client-side). Dibangun dengan HTML, CSS, dan JavaScript murni tanpa framework atau build tool. Data tugas tersimpan secara otomatis menggunakan `localStorage` sehingga tetap ada meski halaman di-refresh.

---

## Fitur Utama

- Tambah tugas baru melalui input teks (minimal 3, maksimal 50 karakter)
- Tandai tugas sebagai selesai atau aktif kembali via checkbox
- Edit judul tugas secara inline dengan mode simpan dan batal
- Hapus tugas satu per satu
- Filter tampilan tugas: Semua, Aktif, atau Selesai
- Hapus semua tugas selesai sekaligus dengan satu tombol
- Tampilan jumlah tugas aktif yang diperbarui secara real-time
- Animasi slide-in saat tugas baru ditambahkan
- Pesan kontekstual saat daftar tugas kosong
- Notifikasi peringatan apabila `localStorage` tidak tersedia di browser
- Desain responsif, mendukung tampilan mobile dan desktop
- Perlindungan XSS melalui fungsi `escapeHtml()` pada setiap input pengguna

---

## Instalasi dan Menjalankan Proyek

Tidak diperlukan instalasi dependensi atau proses build. Ada dua cara untuk menjalankan aplikasi:

**Cara 1 — Buka langsung di browser**

Buka file `todolist-app/index.html` langsung menggunakan browser.

**Cara 2 — Jalankan dengan static file server**

Menggunakan Node.js:
```bash
npx serve todolist-app
```

Menggunakan Python:
```bash
python -m http.server --directory todolist-app
```

Setelah server berjalan, buka `http://localhost:3000` (atau port yang ditampilkan di terminal) di browser.

---

## Struktur Folder

```
todolist-app/
├── index.html   # Shell aplikasi — struktur DOM, menghubungkan style.css dan app.js
├── style.css    # Seluruh gaya tampilan — CSS variables, layout, komponen, responsif
└── app.js       # Seluruh logika — state, storage, rendering, event handler
```

### Arsitektur app.js

Kode JavaScript diorganisasi dalam seksi-seksi yang diberi penanda komentar `// ===`:

| Seksi | Tanggung Jawab |
|---|---|
| Konstanta | Konstanta level modul, seperti `STORAGE_KEY`, batas panjang karakter |
| State | Satu objek `state`: `{ todos[], filter }` |
| Storage | Baca/tulis `localStorage` dengan pengecekan ketersediaan |
| Manajemen Todo | Fungsi mutasi state murni: `addTodo`, `toggleTodo`, `updateTodo`, `deleteTodo`, `clearCompleted` |
| Filter & Derived State | `getFilteredTodos()`, `getActiveCount()`, `getCompletedCount()` |
| Rendering | Konstruksi DOM: `renderTodoItem()`, `renderTodos()`, `updateSummary()`, `updateFilterButtons()`, `updateEmptyMessage()` |
| Event Handlers | Fungsi `handle*` — jembatan antara event DOM dan state/render |
| Utilitas | `escapeHtml()`, `showError()`, `hideError()`, `showNotification()` |
| Inisialisasi | `init()` — bootstrap aplikasi saat `DOMContentLoaded` |

---

## Teknologi yang Digunakan

| Teknologi | Keterangan |
|---|---|
| HTML5 | Markup semantik dengan atribut `lang="id"` untuk Bahasa Indonesia |
| CSS3 | Custom properties (CSS variables), desain Neobrutalism, tanpa preprocessor |
| JavaScript ES6+ | Vanilla JS dengan `'use strict'`, tanpa framework atau bundler |
| localStorage API | Persistensi data tugas di browser |
| crypto.randomUUID() | Pembuatan ID unik untuk setiap tugas, dengan fallback ke `Date.now() + Math.random()` |

Tidak ada package manager, bundler, transpiler, atau dependensi eksternal. Semua file dijalankan langsung di browser.
