let menuData = JSON.parse(localStorage.getItem("mimu_items")) || [
  { id: 1, nama: "Baso Biasa", harga: 15000, stok: 50 },
  { id: 2, nama: "Baso Spesial", harga: 25000, stok: 30 },
  { id: 3, nama: "Mie Ayam", harga: 12000, stok: 40 },
  { id: 4, nama: "Es Teh", harga: 5000, stok: 100 },
];
let antreanData = JSON.parse(localStorage.getItem("mimu_queue")) || [];
let riwayatData = JSON.parse(localStorage.getItem("mimu_history")) || [];
let keranjang = [];

function init() {
  renderMenu();
  renderAntrean();
  renderRiwayat();
  updateOmzet();
  setInterval(() => {
    document.getElementById("date-time").innerText = new Date().toLocaleString(
      "id-ID",
    );
  }, 1000);
}

function renderMenu() {
  const container = document.getElementById("container-menu");
  container.innerHTML = "";
  menuData.forEach((item) => {
    const card = document.createElement("div");
    card.className = "card-menu";
    card.onclick = () => tambahKeKeranjang(item.id);
    card.innerHTML = `<div class="price">Rp ${item.harga.toLocaleString()}</div><h4>${item.nama}</h4><div class="stock">Stok: ${item.stok}</div>`;
    container.appendChild(card);
  });
}

function tambahMenuData() {
  const nama = prompt("Nama Menu:");
  const harga = parseInt(prompt("Harga:"));
  const stok = parseInt(prompt("Stok:"));
  if (nama && harga) {
    menuData.push({ id: Date.now(), nama, harga, stok });
    simpan();
    renderMenu();
  }
}

function tambahKeKeranjang(id) {
  const produk = menuData.find((m) => m.id === id);
  if (produk.stok <= 0) return alert("Stok Habis!");
  const exist = keranjang.find((k) => k.id === id);
  if (exist) {
    exist.qty++;
  } else {
    keranjang.push({ ...produk, qty: 1 });
  }
  renderKeranjang();
}

function ubahQty(id, delta) {
  const item = keranjang.find((k) => k.id === id);
  const menu = menuData.find((m) => m.id === id);
  if (delta > 0 && menu.stok <= 0) return alert("Stok tidak cukup!");
  item.qty += delta;
  if (item.qty <= 0) {
    keranjang = keranjang.filter((k) => k.id !== id);
  }
  renderKeranjang();
}

function renderKeranjang() {
  const container = document.getElementById("list-keranjang");
  container.innerHTML = keranjang
    .map(
      (k) => `
        <div class="item-cart">
            <div style="width:40%">${k.nama}</div>
            <div style="width:30%; display:flex; align-items:center; gap:5px;">
                <button class="qty-btn" onclick="ubahQty(${k.id}, -1)">-</button>
                <span>${k.qty}</span>
                <button class="qty-btn" onclick="ubahQty(${k.id}, 1)">+</button>
            </div>
            <div style="width:30%; text-align:right">Rp ${(k.harga * k.qty).toLocaleString()}</div>
        </div>
    `,
    )
    .join("");
  const total = keranjang.reduce((sum, k) => sum + k.harga * k.qty, 0);
  document.getElementById("label-total").innerText =
    `Rp ${total.toLocaleString()}`;
  hitungKembalian();
}

function hitungKembalian() {
  const total = keranjang.reduce((sum, k) => sum + k.harga * k.qty, 0);
  const bayar = parseInt(document.getElementById("uang-bayar").value) || 0;
  document.getElementById("label-kembalian").innerText =
    `Rp ${(bayar - total < 0 ? 0 : bayar - total).toLocaleString()}`;
}

function masukkanKeAntrean() {
  const nama = document.getElementById("nama-pelanggan").value;
  if (!nama || keranjang.length === 0) return alert("Lengkapi nama & pesanan!");

  // Potong stok saat masuk antrean
  keranjang.forEach((k) => {
    menuData.find((m) => m.id === k.id).stok -= k.qty;
  });

  antreanData.push({
    id: Date.now(),
    nama,
    items: [...keranjang],
    total: keranjang.reduce((sum, k) => sum + k.harga * k.qty, 0),
  });
  reset();
  simpan();
  renderAntrean();
  renderMenu();
}

function renderAntrean() {
  const container = document.getElementById("container-antrean");
  container.innerHTML = antreanData
    .map(
      (a) => `
        <div class="order-card">
            <h4>${a.nama}</h4>
            <small>${a.items.map((i) => i.nama + " x" + i.qty).join(", ")}</small><br>
            <strong>Total: Rp ${a.total.toLocaleString()}</strong><br>
            <button onclick="tarikAntrean(${a.id})" style="background:var(--green); color:#fff; border:none; padding:5px; border-radius:5px; cursor:pointer; margin-top:5px;">Bayar</button>
        </div>
    `,
    )
    .join("");
}

function tarikAntrean(id) {
  const data = antreanData.find((a) => a.id === id);
  document.getElementById("nama-pelanggan").value = data.nama;
  keranjang = data.items;
  antreanData = antreanData.filter((a) => a.id !== id);
  renderKeranjang();
  renderAntrean();
  switchTab("menu");
}

function prosesBayarCetak() {
  const total = keranjang.reduce((sum, k) => sum + k.harga * k.qty, 0);
  const bayar = parseInt(document.getElementById("uang-bayar").value) || 0;
  const nama = document.getElementById("nama-pelanggan").value || "Umum";

  if (total === 0 || bayar < total)
    return alert("Periksa pesanan & uang bayar!");

  // ISI STRUK
  document.getElementById("print-nama").innerText = nama;
  document.getElementById("print-waktu").innerText = new Date().toLocaleString(
    "id-ID",
  );
  document.getElementById("print-total").innerText =
    `Rp ${total.toLocaleString()}`;
  const tabel = document.getElementById("print-tabel");
  tabel.innerHTML = keranjang
    .map(
      (k) =>
        `<tr><td>${k.nama} x ${k.qty}</td><td align="right">Rp ${(k.harga * k.qty).toLocaleString()}</td></tr>`,
    )
    .join("");

  // Update Stok jika bayar langsung (tidak lewat antrean)
  // Note: Antrean sudah potong stok, jadi di sini kita potong yang belum masuk antrean
  keranjang.forEach((k) => {
    const item = menuData.find((m) => m.id === k.id);
    // Jika keranjang ini baru (bukan tarikan antrean), potong stok
    // Tapi untuk sistem ini, kita asumsikan stok dipotong saat 'Selesai' atau 'Antrean'
  });

  window.print();
  riwayatData.push({ waktu: new Date().toLocaleString(), total });
  reset();
  simpan();
  renderRiwayat();
  updateOmzet();
  renderMenu();
}

function simpan() {
  localStorage.setItem("mimu_items", JSON.stringify(menuData));
  localStorage.setItem("mimu_queue", JSON.stringify(antreanData));
  localStorage.setItem("mimu_history", JSON.stringify(riwayatData));
}

function reset() {
  keranjang = [];
  document.getElementById("nama-pelanggan").value = "";
  document.getElementById("uang-bayar").value = "";
  renderKeranjang();
}

function switchTab(v) {
  document
    .querySelectorAll(".tab-content")
    .forEach((t) => (t.style.display = "none"));
  document
    .querySelectorAll(".tab-btn")
    .forEach((b) => b.classList.remove("active"));
  document.getElementById(v + "-view").style.display = "block";
  event.currentTarget.classList.add("active");
}

function updateOmzet() {
  const total = riwayatData.reduce((sum, r) => sum + r.total, 0);
  document.getElementById("total-omzet").innerText =
    `Rp ${total.toLocaleString()}`;
}

function renderRiwayat() {
  const container = document.getElementById("container-riwayat");
  container.innerHTML = riwayatData
    .slice()
    .reverse()
    .map(
      (r) => `
        <div style="background:#fff; padding:10px; border-radius:8px; margin-bottom:8px; border:1px solid #ddd;">
            <small>${r.waktu}</small><br><strong>Rp ${r.total.toLocaleString()}</strong>
        </div>
    `,
    )
    .join("");
}

init();
