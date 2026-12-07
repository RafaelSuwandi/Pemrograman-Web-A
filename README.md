This is a repository for my campus homework

Lecturer : Mr. Kartono Pinaryanto

===========================================================================================================================================
Soal dari minggu 6 Topik : Validasi Form

1. Jelaskan mengapa validasi client-side tidak boleh menjadi satu-satunya lapisan validasi pada aplikasi web!
Jawaban : 
Validasi di sisi client (browser) sangat berguna untuk memberikan pengalaman pengguna (UX) yang baik dan umpan balik yang instan. Namun, validasi ini sangat mudah ditembus, dimanipulasi melalui Inspect Element, atau dilewati jika pengguna mematikan fitur JavaScript. Oleh karena itu, validasi di sisi server wajib dilakukan sebagai lapisan keamanan utama untuk memastikan data benar-benar aman sebelum disimpan.

2. Sebutkan minimal tiga atribut validasi bawaan HTML5 beserta fungsinya masing-masing!
Jawaban : 
 Memastikan bahwa sebuah kolom (field) wajib diisi sebelum form dapat dikirim.   type (contoh: email, number): Memvalidasi otomatis format teks yang dimasukkan agar sesuai dengan aturan spesifik tipe tersebut (misalnya, memastikan ada simbol "@" pada email).   minlength / maxlength: Membatasi jumlah karakter paling sedikit dan paling banyak yang boleh diketik oleh pengguna pada sebuah kolom. 

3. Jelaskan perbedaan antara input.checkValidity() dan input.reportValidity()!
Jawaban : 
 Hanya bertugas mengecek status apakah input sudah valid atau belum dan mengembalikan nilai true atau false di dalam logika kode. Tidak ada pesan error yang muncul secara otomatis di layar.   reportValidity(): Selain mengecek status validitas, method ini juga akan langsung memerintahkan browser untuk memunculkan pesan peringatan bawaan (pop-up) ke layar pengguna jika input tersebut tidak valid.

4.Apa fungsi setCustomValidity("") (string kosong), dan mengapa penting memanggilnya kembali setelah error diperbaiki?
Jawaban : 
Memberikan nilai string kosong ("") ke dalam fungsi ini bertujuan untuk me-reset pesan error kustom, sehingga browser kembali menganggap input tersebut valid. Langkah ini sangat krusial karena jika tidak dikosongkan setelah pengguna memperbaiki kesalahannya, browser akan terus menahan input tersebut dalam status error dan form selamanya tidak akan bisa dikirim.

5. Rancang aturan validasi (beserta pseudocode) agar field “Tanggal Lahir” tidak boleh berada di masa depan.
Jawaban : 
const inputTanggal = document.querySelector("#tanggal-lahir");

inputTanggal.addEventListener("input", () => {
    // Tangkap nilai tanggal yang dimasukkan pengguna
    const tanggalUser = new Date(inputTanggal.value);
    
    // Ambil waktu hari ini
    const hariIni = new Date();

    // Reset status error terlebih dahulu
    inputTanggal.setCustomValidity("");

    // Cek apakah tanggal user berada di masa depan
    if (tanggalUser > hariIni) {
        inputTanggal.setCustomValidity("Tanggal lahir tidak boleh melewati hari ini.");
    }
});

==============================================================================================================================================

# TaskKu — To-Do List dengan Autentikasi Client-Side
project kelompok · Pemrograman Berbasis Web 

## Struktur
```
todo-app/
├── index.html          Halaman Masuk + Daftar (tab)
├── dashboard.html      Dashboard To-Do (hanya untuk yang sudah login)
├── css/style.css       Gaya: mobile-first, Flexbox + Grid, dark mode
└── js/
    ├── auth.js         Pustaka bersama: localStorage, hash, register, login, sesi, to-do
    ├── halaman-auth.js Logika form login/register + validasi
    └── dashboard.js    Logika to-do: tambah, centang, hapus, filter, logout
```

## Alur
1. **Daftar** → validasi → akun disimpan di `localStorage["users"]` (password di-hash SHA-256 + salt).
2. **Masuk** (username atau email) → sesi dibuat di `localStorage["session"]` (berlaku 2 jam).
3. **Dashboard** → penjaga sesi; tanpa sesi valid otomatis kembali ke login.
4. **Keluar** → sesi dihapus. Logout di tab lain, atau sesi habis, ikut mengeluarkan halaman yang terbuka.

## Skema localStorage
| Kunci | Isi |
|---|---|
| `users` | `[{ id, username, email, salt, passwordHash, dibuat }]` |
| `session` | `{ userId, username, masukPada, berakhirPada }` |
| `todos_<userId>` | `[{ id, teks, selesai, dibuat }]` (terpisah per akun) |
| `tema` | `"dark"` / `"light"` |

## Pemetaan ke modul
| Modul | yang Dipakai  |
|---|---|
| 2 HTML Semantik | `header/main/section/aside/footer`, `form`, `dl`, `progress` |
| 3 CSS Responsif | Grid dashboard 1→2 kolom (768px), Flexbox header/form, variabel CSS |
| 4 JS & DOM | `createElement`, `replaceChildren`, `classList`, `textContent` |
| 5 Event Handling | `submit` + `preventDefault`, **event delegation** pada daftar to-do |
| 6 Validasi Form | atribut HTML5, Constraint Validation API, `setCustomValidity`, konfirmasi password, error per field di DOM |
| 7 Client-side State | `localStorage` + `JSON.stringify/parse`, fungsi inisialisasi |

