"use strict";

/* =====================================================================
   halaman-auth.js — logika index.html (login + register)
   Materi: DOM & event (Modul 4–5), validasi form (Modul 6), state (Modul 7)
   ===================================================================== */

/* Sudah login? Langsung ke dashboard. */
if (ambilSesi()) {
  location.replace("dashboard.html");
}

/* ---------- Elemen ---------- */
const tabLogin = document.querySelector("#tab-login");
const tabDaftar = document.querySelector("#tab-daftar");
const formLogin = document.querySelector("#form-login");
const formDaftar = document.querySelector("#form-daftar");
const notif = document.querySelector("#notif");

pasangTombolTema(document.querySelector("#btn-tema"));

/* ---------- Notifikasi ---------- */
function tampilkanNotif(teks, jenis = "info") {
  notif.textContent = teks;
  notif.className = "notif notif-" + jenis;
  notif.hidden = false;
}
function sembunyikanNotif() {
  notif.hidden = true;
}

/* Pesan dari halaman lain lewat query string (?pesan=logout) */
(function tampilkanPesanDariUrl() {
  const pesan = new URLSearchParams(location.search).get("pesan");
  const daftarPesan = {
    logout: ["Kamu sudah keluar. Sampai jumpa!", "sukses"],
    "sesi-habis": ["Sesi login telah berakhir, silakan masuk lagi.", "peringatan"],
  };
  if (pesan && daftarPesan[pesan]) {
    tampilkanNotif(...daftarPesan[pesan]);
    history.replaceState(null, "", location.pathname); // bersihkan URL
  }
})();

/* ---------- Tab Masuk / Daftar ---------- */
function pilihTab(nama) {
  const login = nama === "login";
  tabLogin.setAttribute("aria-selected", String(login));
  tabDaftar.setAttribute("aria-selected", String(!login));
  formLogin.hidden = !login;
  formDaftar.hidden = login;
  document.querySelector("#judul-auth").textContent = login ? "Selamat datang" : "Buat akun baru";
}
tabLogin.addEventListener("click", () => { pilihTab("login"); sembunyikanNotif(); });
tabDaftar.addEventListener("click", () => { pilihTab("daftar"); sembunyikanNotif(); });

/* ---------- Tombol lihat/sembunyikan password (event delegation) ---------- */
document.addEventListener("click", (e) => {
  const tombol = e.target.closest(".btn-lihat");
  if (!tombol) return;
  const input = document.getElementById(tombol.dataset.target);
  const tampil = input.type === "password";
  input.type = tampil ? "text" : "password";
  tombol.textContent = tampil ? "Sembunyi" : "Lihat";
  tombol.setAttribute("aria-label", tampil ? "Sembunyikan password" : "Tampilkan password");
});

/* =====================================================================
   VALIDASI (Constraint Validation API + aturan kustom)
   - Atribut HTML5 (required, minlength, pattern, type=email) tetap dipakai.
   - Pesan error berbahasa Indonesia, tampil di <span> per field (bukan alert).
   - Error baru ditampilkan setelah field "disentuh" (blur) atau saat submit.
   ===================================================================== */
const ATURAN = {
  password(input) {
    if (!/[A-Za-z]/.test(input.value) || !/\d/.test(input.value)) {
      return "Password harus mengandung huruf dan angka";
    }
    return "";
  },
  konfirmasi(input) {
    const password = document.querySelector("#reg-password").value;
    return input.value !== password
      ? "Konfirmasi password tidak sama dengan password"
      : "";
  },
};

/** Memeriksa satu input; mengembalikan true bila valid. */
function validasiInput(input) {
  input.setCustomValidity(""); // reset dulu agar validity bawaan terbaca bersih
  const label = input.dataset.label || "Kolom ini";
  const v = input.validity;
  let pesan = "";

  if (v.valueMissing) pesan = `${label} wajib diisi`;
  else if (v.tooShort) pesan = `${label} minimal ${input.minLength} karakter`;
  else if (v.typeMismatch) pesan = "Format email tidak valid, contoh: nama@email.com";
  else if (v.patternMismatch) pesan = input.title || `Format ${label} tidak sesuai`;
  else if (input.dataset.aturan) pesan = ATURAN[input.dataset.aturan](input);

  input.setCustomValidity(pesan); // "" = valid kembali
  tampilkanStatus(input, pesan);
  return pesan === "";
}

function tampilkanStatus(input, pesan) {
  const disentuh = input.dataset.disentuh === "1";
  const err = document.getElementById("error-" + input.id);
  if (err) err.textContent = disentuh ? pesan : "";
  input.classList.toggle("tidak-valid", disentuh && pesan !== "");
  input.classList.toggle("valid", disentuh && pesan === "");
  input.setAttribute("aria-invalid", String(disentuh && pesan !== ""));
}

/** Error dari "server" (mis. username sudah dipakai) — tampil di field terkait. */
function tampilkanErrorField(input, pesan) {
  input.dataset.disentuh = "1";
  input.setCustomValidity(pesan);
  tampilkanStatus(input, pesan);
  input.focus();
}

/** Pasang listener input/blur untuk semua field sebuah form. */
function pasangValidasiLangsung(form) {
  form.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => {
      validasiInput(input);
      // password berubah -> konfirmasi harus diperiksa ulang
      if (input.id === "reg-password") {
        const k = document.querySelector("#reg-konfirmasi");
        if (k.dataset.disentuh === "1") validasiInput(k);
      }
    });
    input.addEventListener("blur", () => {
      input.dataset.disentuh = "1";
      validasiInput(input);
    });
  });
}

/** Validasi semua field saat submit; fokus ke field pertama yang salah. */
function validasiForm(form) {
  let pertamaSalah = null;
  form.querySelectorAll("input").forEach((input) => {
    input.dataset.disentuh = "1";
    if (!validasiInput(input) && !pertamaSalah) pertamaSalah = input;
  });
  if (pertamaSalah) pertamaSalah.focus();
  return pertamaSalah === null;
}

pasangValidasiLangsung(formLogin);
pasangValidasiLangsung(formDaftar);

/* ---------- Submit: DAFTAR ---------- */
formDaftar.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errForm = document.querySelector("#error-form-daftar");
  errForm.textContent = "";
  if (!validasiForm(formDaftar)) return;

  const tombol = formDaftar.querySelector("button[type=submit]");
  tombol.disabled = true;
  try {
    const hasil = await daftarAkun({
      username: document.querySelector("#reg-username").value,
      email: document.querySelector("#reg-email").value,
      password: document.querySelector("#reg-password").value,
    });
    if (!hasil.ok) {
      const input = document.querySelector(
        hasil.field === "username" ? "#reg-username" : "#reg-email"
      );
      tampilkanErrorField(input, hasil.pesan);
      return;
    }
    // Berhasil: bersihkan form, pindah ke tab login, isi username otomatis
    const username = hasil.user.username;
    formDaftar.reset();
    formDaftar.querySelectorAll("input").forEach((i) => {
      i.dataset.disentuh = "0";
      validasiInput(i);
    });
    pilihTab("login");
    document.querySelector("#login-identitas").value = username;
    document.querySelector("#login-password").focus();
    tampilkanNotif("Pendaftaran berhasil! Silakan masuk dengan akunmu.", "sukses");
  } catch (err) {
    console.error(err);
    errForm.textContent = "Terjadi kesalahan saat mendaftar. Coba lagi.";
  } finally {
    tombol.disabled = false;
  }
});

/* ---------- Submit: LOGIN ---------- */
formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errForm = document.querySelector("#error-form-login");
  errForm.textContent = "";
  if (!validasiForm(formLogin)) return;

  const tombol = formLogin.querySelector("button[type=submit]");
  tombol.disabled = true;
  try {
    const hasil = await masukAkun({
      identitas: document.querySelector("#login-identitas").value,
      password: document.querySelector("#login-password").value,
    });
    if (!hasil.ok) {
      errForm.textContent = hasil.pesan;
      document.querySelector("#login-password").value = "";
      return;
    }
    location.replace("dashboard.html"); // sesi sudah dibuat di masukAkun()
  } catch (err) {
    console.error(err);
    errForm.textContent = "Terjadi kesalahan saat masuk. Coba lagi.";
  } finally {
    tombol.disabled = false;
  }
});

/* Bila tab lain berhasil login, halaman ini ikut pindah ke dashboard. */
window.addEventListener("storage", (e) => {
  if (e.key === KUNCI.SESSION && e.newValue) location.replace("dashboard.html");
});
