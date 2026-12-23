# Panduan Pemasangan My Work Dashboard AEI

Pasang sekali lewat **laptop**. Setelah itu dashboard bisa dibuka dari HP dan laptop.

Gunakan akun Google yang akan menjadi pemilik data. Email pengingat dikirim dari akun ini, dan database serta dokumen tersimpan di Drive akun ini. Kalau memakai akun kantor, pastikan kebijakan perusahaan mengizinkan.

## 1. Masukkan kode

1. Buka https://script.google.com, lalu klik **New project**. Beri nama `My Work Dashboard AEI`.
2. Buka `Code.gs` di editor, hapus isinya, lalu tempel seluruh isi file `Code.gs`.
3. Klik **+** di samping Files, pilih **HTML**, dan beri nama persis `Index` (huruf I besar, tanpa `.html`). Hapus isinya, lalu tempel seluruh isi file `Index.html`.
4. Buka **Project Settings** (ikon gerigi) dan centang **Show "appsscript.json" manifest file in editor**.
5. Kembali ke Editor, buka `appsscript.json`, lalu ganti isinya dengan isi file `appsscript.json`.
6. Simpan (Ctrl+S).

## 2. Jalankan setup

1. Pilih fungsi **setup** di bagian atas editor, lalu klik **Run**.
2. Google meminta izin untuk Sheets, Drive, Calendar, dan email. Klik **Review permissions** dan pilih akun Anda.
3. Kalau muncul "Google hasn't verified this app", itu karena aplikasinya baru Anda buat sendiri. Klik **Advanced**, lalu **Go to My Work Dashboard AEI**, lalu **Allow**.
4. Tunggu sampai **Execution log** menampilkan "Selesai". Di log itu ada **email login** dan **password sementara**. Keduanya juga dikirim ke email Anda.

Setup membuat database, folder Drive, 16 pekerjaan rutin, dan jadwal otomatis setiap 15 menit.

## 3. Terbitkan

1. Klik **Deploy**, lalu **New deployment**. Klik ikon gerigi dan pilih **Web app**.
2. **Execute as**: Me. **Who has access**: Anyone.
3. Klik **Deploy**, lalu salin **Web app URL** yang berakhiran `/exec`.

"Anyone" berarti halaman login bisa dibuka siapa saja yang punya link. Data tetap hanya bisa dilihat setelah login. Pada akun kantor, pilihan ini bisa ditutup oleh admin; kalau tidak muncul, tanyakan ke admin Google Workspace.

## 4. Buka di laptop dan HP

1. Buka URL tadi, login dengan password sementara, lalu buat password baru.
2. Di HP Android: buka di Chrome, menu titik tiga, **Tambahkan ke layar utama**.
3. Di iPhone: buka di Safari, tombol Bagikan, **Tambah ke Layar Utama**.

### Supaya pengingat muncul di HP

1. Pasang aplikasi **Google Calendar** dan login dengan akun Google yang sama.
2. Di pengaturannya, pastikan kalender **My Work Dashboard AEI** dicentang dan notifikasinya aktif. Kalender ini muncul setelah proses otomatis pertama, paling lambat sekitar 15 menit setelah setup.
3. Izinkan notifikasi Google Calendar dan Gmail di pengaturan HP.

## 5. Atur sebelum dipakai

| Menu | Yang perlu diisi |
|---|---|
| Pekerjaan Rutin | Periksa 16 pekerjaan bawaan. Ubah jam, hari, atau matikan yang tidak sesuai. |
| Pengaturan | Penerima email, jam pengingat, dan daftar cabang. |
| Pengaturan > Matriks kewenangan anggaran | Role yang boleh menyetujui dan batas nominalnya. Sebelum diisi, tidak ada anggaran yang bisa disetujui. |
| Pengguna & Akses | Tambah COO atau Admin IT, dan atur hak akses tiap role. |
| Integrasi Sheets | Hubungkan spreadsheet laporan yang sudah ada, cocokkan kolom, tes, lalu sinkronkan. |

Sinkronisasi spreadsheet laporan berjalan **satu arah**, dari spreadsheet ke dashboard. File laporan asli tidak diubah.

## 6. Yang berjalan otomatis

Jam mengikuti WIB dan bisa meleset sampai sekitar 15 menit.

| Waktu | Yang dilakukan |
|---|---|
| Mulai 05.00 | Membuat tugas rutin hari itu. Hari yang terlewat ikut disusulkan, maksimal 31 hari. |
| 07.00 dan 15.00 | Email pengingat tugas dan deadline |
| 08.00 | Ringkasan harian di Google Calendar |
| 17.30 | Rekap harian |
| Sabtu | Rekap mingguan |
| Tanggal 1 | Rekap bulanan |
| Setiap minggu | Backup database ke Drive |

Hasil sukses dan gagal tercatat di menu **Log & Audit**.

## 7. Asisten AI (opsional, berbayar)

1. Buat API key di https://platform.claude.com dan isi saldonya. Ini terpisah dari langganan aplikasi Claude.
2. Buka **Pengaturan > Asisten AI**, masukkan key, lalu klik **Tes koneksi**.

Selama AI aktif, nama tugas, kendala, dan agenda dikirim ke Anthropic untuk diproses. Pastikan ini diizinkan perusahaan. Tanpa AI, semua fitur lain tetap berjalan.

## 8. Coba dulu setelah dipasang

- [ ] Login dari laptop dan dari HP
- [ ] Tambah satu tugas di HP, lalu cek di laptop
- [ ] Setelah 15 sampai 30 menit, cek Log & Audit: proses otomatis berstatus sukses
- [ ] Email pengingat masuk (cek juga folder Spam)
- [ ] Notifikasi Google Calendar muncul di HP
- [ ] Upload satu dokumen dan export satu laporan ke PDF dan Excel

## Kalau ada masalah

| Masalah | Solusi |
|---|---|
| Lupa password | Klik **Lupa password?** di halaman login. |
| Login terkunci | Tunggu 15 menit. Akun terkunci setelah 6 kali salah. |
| Email tidak masuk | Cek Spam dan Log & Audit. Akun Gmail pribadi punya batas sekitar 100 penerima per hari. |
| Tugas harian tidak muncul | Cek Log & Audit. Pastikan jadwal `jobTick` ada di menu Triggers Apps Script. Kalau tidak ada, jalankan `setup` lagi; data tidak terhapus. |
| Kode diperbarui tapi tampilan tetap lama | **Deploy > Manage deployments > Edit > Version: New version > Deploy**. URL tidak berubah. |
| Data terhapus tidak sengaja | Buka spreadsheet database, cari barisnya, lalu kosongkan kolom `DELETED_AT`. |

Jangan bagikan spreadsheet database ke orang lain. Siapa pun yang bisa membukanya melihat semua data tanpa melewati hak akses dashboard.
