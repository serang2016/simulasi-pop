# Panduan Admin – Simulasi Ujian POP

## Masuk ke menu admin
1. Buka `SIMULASI_UJIAN_POP.html`.
2. Di bagian bawah beranda, ketuk **Masuk sebagai admin**.
3. Masukkan PIN. PIN bawaan **1234**. Segera ganti di tab **Simpan & atur**.

PIN hanya mencegah peserta membuka menu admin tanpa sengaja. PIN tidak mengunci isi file, jadi simpan file induk di tempat yang hanya bisa diakses admin.

## Menambah, mengubah, dan menghapus soal
- Tab **PG**, **Esai**, dan **Wawancara** menampilkan daftar soal. Saring per modul atau cari kata dalam soal.
- **Tambah soal**: isi modul, pertanyaan, dan jawaban, lalu ketuk **Simpan**.
  - **PG**: jawaban benar, 3 pilihan salah, dan pembahasan. Urutan pilihan diacak otomatis saat ujian.
  - **Esai/Wawancara**: contoh jawaban dan poin kunci penilaian, satu poin per baris dengan format
    `Nama poin: kata kunci 1, kata kunci 2`.
    Contoh: `APD: apd, alat pelindung diri`.
    Isi juga **jumlah poin untuk nilai 100**. Gunakan **Uji penilaian** untuk mencoba nilai sebuah jawaban sebelum menyimpan.
  - Esai bisa ditandai sebagai **soal ujian POP 2023**. Wawancara bisa diatur sebagai pertanyaan **pembuka** (selalu pertama) atau **penutup** (selalu terakhir).
- **Ubah / Hapus**: tombol di setiap baris soal.
- Bila soal baru **mirip** dengan soal yang sudah ada, aplikasi memberi peringatan. Anda bisa membuka soal itu atau tetap menyimpan.

## Menyimpan perubahan (penting)
Perubahan langsung berlaku di layar yang sedang dibuka, tetapi **belum tersimpan ke file**.

1. Buka tab **Simpan & atur** dan ketuk **Unduh aplikasi terbaru (HTML)**. Bisa juga lewat tombol di banner kuning.
2. File baru `SIMULASI_UJIAN_POP_tanggal-jam.html` terunduh. File inilah yang dibagikan ke peserta dan dipakai untuk mengedit berikutnya.
3. Simpan juga cadangan lewat **Cadangkan bank soal (JSON)**. Bila perlu kembali ke versi lama, gunakan **Pulihkan dari JSON**.

## Menambah banyak soal PG lewat Excel
1. Ketuk **Unduh soal PG (CSV)** lalu buka filenya di Excel.
2. Tambahkan baris baru dengan kolom: `modul` (nomor 1–8), `pertanyaan`, `jawaban_benar`, `salah_1`, `salah_2`, `salah_3`, `pembahasan`.
3. Simpan sebagai **CSV**, lalu ketuk **Impor soal PG (CSV)**.

Soal yang sudah ada otomatis dilewati. Baris yang tidak lengkap atau nomor modulnya salah juga dilewati, dan aplikasi menyebutkan nomor barisnya.

## Pengaturan ujian
Di tab **Simpan & atur** Anda bisa mengatur:
- jumlah soal PG per modul;
- waktu PG dan waktu esai;
- jumlah esai, termasuk berapa yang diambil dari soal POP 2023;
- jumlah pertanyaan wawancara;
- bobot nilai (totalnya harus 100%);
- nilai minimal lulus;
- nama penyelenggara yang tercetak di sertifikat.

Bila sebuah modul punya lebih sedikit soal daripada pengaturan, ujian otomatis mengambil soal yang tersedia dan aplikasi menampilkan peringatan.
