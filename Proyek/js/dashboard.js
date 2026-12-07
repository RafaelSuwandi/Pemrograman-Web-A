"use strict";

/* =====================================================================
   dashboard.js — logika dashboard To-Do List
   Materi: DOM (Modul 4), event delegation (Modul 5),
           validasi (Modul 6), localStorage + JSON (Modul 7)
   ===================================================================== */

(function () {
  /* ---------- Penjaga sesi ---------- */
  const sesi = ambilSesi();
  if (!sesi) {
    location.replace("index.html");
    return;
  }
  const userId = sesi.userId;

  /* ---------- Elemen ---------- */
  const formTodo = document.querySelector("#form-todo");
  const inputTodo = document.querySelector("#input-todo");
  const errorTodo = document.querySelector("#error-todo");
  const daftarTodo = document.querySelector("#daftar-todo");
  const pesanKosong = document.querySelector("#kosong");
  const tombolFilter = document.querySelectorAll(".btn-filter");
  const tombolHapusSelesai = document.querySelector("#btn-hapus-selesai");
  const boxKonfirmasiHapus = document.querySelector("#konfirmasi-hapus-selesai");
  const teksKonfirmasiHapus = document.querySelector("#teks-konfirmasi-hapus");
  const tombolKonfirmasiHapus = document.querySelector("#btn-konfirmasi-hapus");
  const tombolBatalHapus = document.querySelector("#btn-batal-hapus");

  /* ---------- State ---------- */
  let todos = muatTodos(userId);   // [{ id, teks, selesai, dibuat }]
  let filterAktif = "semua";       // "semua" | "aktif" | "selesai"

  /* ---------- Header: salam, tema, logout ---------- */
  document.querySelector("#salam").textContent = `Halo, ${sesi.username}`;
  pasangTombolTema(document.querySelector("#btn-tema"));

  function keluar(alasan) {
    hapusSesi();
    location.replace("index.html?pesan=" + alasan);
  }
  document.querySelector("#btn-logout").addEventListener("click", () => keluar("logout"));

  /* ---------- Info sesi ---------- */
  const formatWaktu = (ms) =>
    new Date(ms).toLocaleString("id-ID", {
      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    });
  document.querySelector("#sesi-user").textContent = sesi.username;
  document.querySelector("#sesi-masuk").textContent = formatWaktu(sesi.masukPada);
  document.querySelector("#sesi-akhir").textContent = formatWaktu(sesi.berakhirPada);

  /* Sesi kedaluwarsa / dihapus -> otomatis keluar */
  setInterval(() => {
    if (!ambilSesi()) keluar("sesi-habis");
  }, 15000);

  /* Logout/login dari tab lain ikut tersinkron lewat event "storage" */
  window.addEventListener("storage", (e) => {
    if (e.key === KUNCI.SESSION && !e.newValue) {
      location.replace("index.html?pesan=logout");
    }
    // to-do akun ini berubah di tab lain -> muat ulang tampilan
    if (e.key === KUNCI.TODOS + userId) {
      todos = muatTodos(userId);
      render();
    }
  });

  /* ---------- Simpan + render ---------- */
  function simpan() {
    simpanTodos(userId, todos);
  }

  function buatItem(todo) {
    const li = document.createElement("li");
    li.className = "item" + (todo.selesai ? " selesai" : "");
    li.dataset.id = todo.id;

    const label = document.createElement("label");
    const cek = document.createElement("input");
    cek.type = "checkbox";
    cek.className = "cek";
    cek.checked = todo.selesai;
    const teks = document.createElement("span");
    teks.className = "teks";
    teks.textContent = todo.teks; // textContent -> aman dari XSS
    label.append(cek, teks);

    const hapus = document.createElement("button");
    hapus.type = "button";
    hapus.className = "btn-hapus";
    hapus.textContent = "Hapus";
    hapus.setAttribute("aria-label", `Hapus tugas: ${todo.teks}`);

    li.append(label, hapus);
    return li;
  }

  function render() {
    const tampil = todos.filter((t) =>
      filterAktif === "semua" ? true : filterAktif === "selesai" ? t.selesai : !t.selesai
    );

    daftarTodo.replaceChildren(...tampil.map(buatItem));

    // pesan kosong
    if (tampil.length === 0) {
      const pesan = {
        semua: "Belum ada tugas. Tambahkan tugas pertamamu di atas!",
        aktif: "Tidak ada tugas yang belum selesai. Kerja bagus!",
        selesai: "Belum ada tugas yang selesai.",
      };
      pesanKosong.textContent = pesan[filterAktif];
    }
    pesanKosong.hidden = tampil.length !== 0;

    // ringkasan
    const total = todos.length;
    const selesai = todos.filter((t) => t.selesai).length;
    const persen = total === 0 ? 0 : Math.round((selesai / total) * 100);
    document.querySelector("#stat-total").textContent = total;
    document.querySelector("#stat-aktif").textContent = total - selesai;
    document.querySelector("#stat-selesai").textContent = selesai;
    document.querySelector("#progres").value = persen;
    document.querySelector("#teks-progres").textContent = `${persen}% selesai`;

    tombolHapusSelesai.disabled = selesai === 0;
    tutupKonfirmasiHapus();
  }

  /* ---------- Tambah tugas (validasi + preventDefault) ---------- */
  function validasiTodo() {
    inputTodo.setCustomValidity("");
    const nilai = inputTodo.value.trim();
    let pesan = "";
    if (nilai === "") pesan = "Tugas tidak boleh kosong";
    else if (nilai.length < 3) pesan = "Tugas minimal 3 karakter";
    inputTodo.setCustomValidity(pesan);
    errorTodo.textContent = pesan;
    inputTodo.classList.toggle("tidak-valid", pesan !== "");
    return pesan === "";
  }
  inputTodo.addEventListener("input", () => {
    if (errorTodo.textContent) validasiTodo(); // koreksi langsung setelah error muncul
  });

  formTodo.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validasiTodo()) {
      inputTodo.focus();
      return;
    }
    todos.unshift({
      id: buatId(),
      teks: inputTodo.value.trim(),
      selesai: false,
      dibuat: Date.now(),
    });
    simpan();
    formTodo.reset();
    render();
    inputTodo.focus();
  });

  /* ---------- Ubah status & hapus (EVENT DELEGATION pada <ul>) ---------- */
  daftarTodo.addEventListener("change", (e) => {
    if (!e.target.matches("input.cek")) return;
    const id = e.target.closest("li").dataset.id;
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    todo.selesai = e.target.checked;
    simpan();
    render();
  });

  daftarTodo.addEventListener("click", (e) => {
    const tombol = e.target.closest("button.btn-hapus");
    if (!tombol) return;
    const id = tombol.closest("li").dataset.id;
    todos = todos.filter((t) => t.id !== id);
    simpan();
    render();
  });

  /* ---------- Filter ---------- */
  tombolFilter.forEach((tombol) => {
    tombol.addEventListener("click", () => {
      filterAktif = tombol.dataset.filter;
      tombolFilter.forEach((t) => t.classList.toggle("aktif", t === tombol));
      render();
    });
  });

  /* ---------- Hapus semua yang selesai ---------- */
  function tutupKonfirmasiHapus() {
    boxKonfirmasiHapus.hidden = true;
    tombolHapusSelesai.hidden = false;
  }

  tombolHapusSelesai.addEventListener("click", () => {
    const jumlah = todos.filter((t) => t.selesai).length;
    if (jumlah === 0) return;
    teksKonfirmasiHapus.textContent = `Hapus ${jumlah} tugas yang sudah selesai?`;
    tombolHapusSelesai.hidden = true;
    boxKonfirmasiHapus.hidden = false;
    tombolBatalHapus.focus();
  });

  tombolKonfirmasiHapus.addEventListener("click", () => {
    todos = todos.filter((t) => !t.selesai);
    simpan();
    render();
    inputTodo.focus();
  });

  tombolBatalHapus.addEventListener("click", () => {
    tutupKonfirmasiHapus();
    tombolHapusSelesai.focus();
  });

  boxKonfirmasiHapus.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      tutupKonfirmasiHapus();
      tombolHapusSelesai.focus();
    }
  });

  render();
})();
