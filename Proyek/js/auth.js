"use strict";

/* =====================================================================
   auth.js — pustaka bersama (dipakai index.html & dashboard.html)
   Isi: akses localStorage, hashing password, register, login, sesi,
        penyimpanan to-do per akun, dan tema gelap.
   Catatan: ini autentikasi SIMULASI di sisi client (tanpa server).
   ===================================================================== */

/* ---------- Konstanta kunci localStorage ---------- */
const KUNCI = {
  USERS: "users",       // array semua akun terdaftar
  SESSION: "session",   // sesi login aktif (objek) atau tidak ada
  TEMA: "tema",         // "dark" | "light"
  TODOS: "todos_",      // awalan; kunci akhirnya "todos_<userId>"
};
const DURASI_SESI_MS = 2 * 60 * 60 * 1000; // sesi berlaku 2 jam

/* ---------- Helper localStorage + JSON (Modul 7) ---------- */
function bacaJSON(kunci, cadangan) {
  try {
    const mentah = localStorage.getItem(kunci);
    return mentah === null ? cadangan : JSON.parse(mentah);
  } catch (err) {
    console.error("Gagal membaca", kunci, err);
    return cadangan; // data rusak -> pakai nilai cadangan
  }
}
function tulisJSON(kunci, nilai) {
  localStorage.setItem(kunci, JSON.stringify(nilai));
}
function buatId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- Tema gelap (diterapkan langsung agar tidak berkedip) ---------- */
function terapkanTema() {
  try {
    document.documentElement.classList.toggle(
      "dark-mode",
      localStorage.getItem(KUNCI.TEMA) === "dark"
    );
  } catch (err) { /* abaikan */ }
}
terapkanTema();

function pasangTombolTema(tombol) {
  const perbaruiLabel = () => {
    const gelap = document.documentElement.classList.contains("dark-mode");
    tombol.textContent = gelap ? "Mode Terang" : "Mode Gelap";
  };
  perbaruiLabel();
  tombol.addEventListener("click", () => {
    const gelap = document.documentElement.classList.toggle("dark-mode");
    localStorage.setItem(KUNCI.TEMA, gelap ? "dark" : "light");
    perbaruiLabel();
  });
}

/* ---------- Hashing password ----------
   Password TIDAK disimpan polos: SHA-256(salt + password).
   Fallback sederhana dipakai bila crypto.subtle tidak tersedia
   (mis. dibuka lewat http:// non-localhost) — lebih lemah, hanya untuk latihan. */
function buatSalt() {
  const bytes = new Uint8Array(16);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + password);
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 5381; // djb2 (fallback)
  for (const b of data) h = ((h << 5) + h + b) >>> 0;
  return "djb2-" + h.toString(16);
}

/* ---------- Akun: register & login ---------- */
function ambilUsers() {
  const users = bacaJSON(KUNCI.USERS, []);
  return Array.isArray(users) ? users : [];
}

/** Mengembalikan { ok:true, user } atau { ok:false, field, pesan } */
async function daftarAkun({ username, email, password }) {
  const users = ambilUsers();
  const u = username.trim().toLowerCase();
  const e = email.trim().toLowerCase();

  if (users.some((x) => x.username.toLowerCase() === u)) {
    return { ok: false, field: "username", pesan: "Username sudah dipakai, pilih yang lain" };
  }
  if (users.some((x) => x.email.toLowerCase() === e)) {
    return { ok: false, field: "email", pesan: "Email sudah terdaftar" };
  }
  const salt = buatSalt();
  const user = {
    id: buatId(),
    username: username.trim(),
    email: email.trim(),
    salt,
    passwordHash: await hashPassword(password, salt),
    dibuat: new Date().toISOString(),
  };
  users.push(user);
  tulisJSON(KUNCI.USERS, users);
  return { ok: true, user };
}

/** identitas = username ATAU email. Pesan error sengaja dibuat umum. */
async function masukAkun({ identitas, password }) {
  const kunci = identitas.trim().toLowerCase();
  const user = ambilUsers().find(
    (x) => x.username.toLowerCase() === kunci || x.email.toLowerCase() === kunci
  );
  const gagal = { ok: false, pesan: "Username/email atau password salah" };
  if (!user) return gagal;
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) return gagal;
  buatSesi(user);
  return { ok: true, user };
}

/* ---------- Sesi aktif ---------- */
function buatSesi(user) {
  const sekarang = Date.now();
  tulisJSON(KUNCI.SESSION, {
    userId: user.id,
    username: user.username,
    masukPada: sekarang,
    berakhirPada: sekarang + DURASI_SESI_MS,
  });
}

/** Mengembalikan objek sesi yang masih valid, atau null (dan membersihkan sesi basi). */
function ambilSesi() {
  const sesi = bacaJSON(KUNCI.SESSION, null);
  if (!sesi || typeof sesi !== "object" || !sesi.userId) return null;
  const userMasihAda = ambilUsers().some((u) => u.id === sesi.userId);
  if (!userMasihAda || Date.now() >= sesi.berakhirPada) {
    localStorage.removeItem(KUNCI.SESSION);
    return null;
  }
  return sesi;
}

function hapusSesi() {
  localStorage.removeItem(KUNCI.SESSION);
}

/* ---------- To-do per akun ---------- */
function muatTodos(userId) {
  const data = bacaJSON(KUNCI.TODOS + userId, []);
  return Array.isArray(data) ? data : [];
}
function simpanTodos(userId, todos) {
  tulisJSON(KUNCI.TODOS + userId, todos);
}
