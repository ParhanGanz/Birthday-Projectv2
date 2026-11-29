let allWishes = [];
let selectedDeleteId = null;
let realtimeSubscription = null;

document.addEventListener("DOMContentLoaded", async () => {
  await checkSession();
});

// 1. Cek Sesi Autentikasi Pengguna
async function checkSession() {
  const { data: { session } } = await _supabase.auth.getSession();
  if (session) {
    document.getElementById("loginSection").classList.add("hidden");
    document.getElementById("dashboardSection").classList.remove("hidden");
    document.getElementById("userEmailTag").innerText = session.user.email;
    
    fetchWishes();
    setupRealtimeSubscription();
  } else {
    document.getElementById("loginSection").classList.remove("hidden");
    document.getElementById("dashboardSection").classList.add("hidden");
  }
}

// 2. Fungsi Login Admin
async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const loginBtn = document.getElementById("loginBtn");

  loginBtn.disabled = true;
  loginBtn.innerText = "Memproses...";

  try {
    const { data, error } = await _supabase.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (error) throw error;

    checkSession();
  } catch (err) {
    alert("Gagal Login: " + err.message);
  } finally {
    loginBtn.disabled = false;
    loginBtn.innerHTML = `<span>Masuk Dashboard</span><i class="fas fa-sign-in-alt text-xs"></i>`;
  }
}

// 3. Fungsi Logout Admin
async function handleLogout() {
  if (realtimeSubscription) {
    _supabase.removeChannel(realtimeSubscription);
  }
  await _supabase.auth.signOut();
  checkSession();
}

// 4. Fetch Seluruh Ucapan dari Supabase
async function fetchWishes() {
  try {
    const { data, error } = await _supabase
      .from("wishes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    allWishes = data || [];
    filterWishes();
  } catch (err) {
    console.error("Gagal mengambil data ucapan:", err.message);
  }
}

// 5. Menyiapkan Listener Real-time
function setupRealtimeSubscription() {
  realtimeSubscription = _supabase
    .channel("realtime-wishes")
    .on("postgres_changes", { event: "*", schema: "public", table: "wishes" }, () => {
      fetchWishes();
    })
    .subscribe();
}

// 6. Menyaring & Menampilkan Ucapan di Tabel (Pencarian, Status Baca & Izin Story)
function filterWishes() {
  const searchQuery = document.getElementById("searchInput").value.toLowerCase();
  const filterStatus = document.getElementById("filterStatus").value;
  const filterStoryEl = document.getElementById("filterStory");
  const filterStory = filterStoryEl ? filterStoryEl.value : "all";

  const filtered = allWishes.filter(wish => {
    const senderName = (wish.name || "").toLowerCase();
    const matchName = senderName.includes(searchQuery);

    // Filter status baca
    let matchStatus = true;
    if (filterStatus === "unread") {
      matchStatus = wish.is_read === false;
    } else if (filterStatus === "read") {
      matchStatus = wish.is_read === true;
    }

    // Filter izin story: Siap Story (allow_story != false) atau Privasi (allow_story == false)
    const allowStory = wish.allow_story !== false;
    let matchStory = true;
    if (filterStory === "story") {
      matchStory = allowStory;
    } else if (filterStory === "private") {
      matchStory = !allowStory;
    }

    return matchName && matchStatus && matchStory;
  });

  renderTable(filtered);
}

function renderTable(wishes) {
  const tbody = document.getElementById("wishesTableBody");
  const totalBadge = document.getElementById("totalWishesBadge");
  tbody.innerHTML = "";
  totalBadge.innerText = `Total: ${wishes.length}`;

  if (wishes.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="py-8 text-center text-slate-500">Tidak ada surat yang ditemukan.</td>
      </tr>
    `;
    return;
  }

  wishes.forEach(wish => {
    const dateFormatted = new Date(wish.created_at).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    const isRead = wish.is_read;
    const statusBadge = isRead
      ? `<span class="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold px-2.5 py-1 rounded-full">Dibaca ✨</span>`
      : `<span class="bg-amber-500/10 text-amber-300 border border-amber-400/20 text-[10px] font-bold px-2.5 py-1 rounded-full">Belum Dibaca 📌</span>`;

    // Status Izin Story (allow_story)
    const allowStory = wish.allow_story !== false; // Default true jika null/undefined
    const storyBadge = allowStory
      ? `<span class="inline-flex items-center gap-1 bg-amber-500/10 text-amber-300 border border-amber-400/30 text-[10px] font-bold px-2.5 py-1 rounded-full"><i class="fas fa-camera text-amber-400"></i> Siap Story</span>`
      : `<span class="inline-flex items-center gap-1 bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[10px] font-bold px-2.5 py-1 rounded-full"><i class="fas fa-lock text-rose-400"></i> Privasi</span>`;

    const tr = document.createElement("tr");
    tr.className = "hover:bg-slate-900/50 transition";
    tr.innerHTML = `
      <td data-label="Waktu" class="py-4 px-6 text-xs text-slate-400 whitespace-nowrap">${dateFormatted}</td>
      <td data-label="Nama Pengirim" class="py-4 px-6 font-bold text-slate-200 break-anywhere">${escapeHtml(wish.name)}</td>
      <td data-label="Isi Pesan" class="cell-message py-4 px-6 text-slate-300 max-w-xs truncate font-letter italic">${escapeHtml(wish.message)}</td>
      <td data-label="Status Izin" class="py-4 px-6">
        <div class="flex flex-col items-end sm:items-start gap-1">
          <div>${statusBadge}</div>
          <div>${storyBadge}</div>
        </div>
      </td>
      <td data-label="Aksi" class="py-4 px-6 text-center">
        <div class="flex flex-wrap items-center justify-center gap-2">
          <button onclick="openDetailModal('${wish.id}')" class="bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 p-2 rounded-xl text-xs font-semibold transition" title="Lihat Detail Surat">
            <i class="fas fa-eye text-sm"></i> Detail
          </button>
          <button onclick="openDeleteModal('${wish.id}')" class="bg-slate-900 hover:bg-rose-950/40 text-rose-400 border border-slate-700 p-2 rounded-xl text-xs font-semibold transition" title="Hapus Surat">
            <i class="fas fa-trash-alt text-sm"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// 7. Modal Detail & Otomatis Ubah Status jadi 'Sudah Dibaca'
async function openDetailModal(id) {
  const wish = allWishes.find(w => w.id === id);
  if (!wish) return;

  document.getElementById("detailSender").innerText = wish.name;
  document.getElementById("detailTime").innerText = new Date(wish.created_at).toLocaleString("id-ID", {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
  document.getElementById("detailMessage").innerText = wish.message;

  // Render Lencana Status Story di Modal
  const badgeContainer = document.getElementById("detailStoryBadge");
  const allowStory = wish.allow_story !== false;
  if (allowStory) {
    badgeContainer.innerHTML = `
      <span class="inline-flex items-center gap-1.5 bg-amber-500/15 text-amber-300 border border-amber-400/40 text-[10px] font-bold px-2.5 py-1 rounded-full shadow">
        <i class="fas fa-camera text-amber-400"></i> Siap Story 📸
      </span>
    `;
  } else {
    badgeContainer.innerHTML = `
      <span class="inline-flex items-center gap-1.5 bg-rose-500/15 text-rose-300 border border-rose-500/40 text-[10px] font-bold px-2.5 py-1 rounded-full shadow">
        <i class="fas fa-lock text-rose-400"></i> Privasi 🔒
      </span>
    `;
  }

  document.getElementById("detailModal").classList.remove("hidden");

  // Jika belum dibaca, ubah status otomatis di database Supabase
  if (!wish.is_read) {
    try {
      const { error } = await _supabase
        .from("wishes")
        .update({ is_read: true })
        .eq("id", id);

      if (error) throw error;

      // Update data lokal
      wish.is_read = true;
      filterWishes();
    } catch (err) {
      console.error("Gagal memperbarui status baca:", err.message);
    }
  }
}

function closeDetailModal() {
  document.getElementById("detailModal").classList.add("hidden");
}

// 8. Fungsi untuk mendownload/memotret tampilan surat menjadi gambar (PNG)
function downloadSuratImage() {
  const element = document.getElementById('suratCaptureArea');
  const senderName = document.getElementById('detailSender').textContent || 'Surat_Parhan';

  // Sembunyikan tombol silang sementara saat proses foto agar bersih
  const closeBtn = element.querySelector('button');
  if (closeBtn) closeBtn.style.display = 'none';

  html2canvas(element, {
    scale: 2, // Meningkatkan kualitas/ketajaman gambar
    backgroundColor: '#131826',
    logging: false
  }).then(canvas => {
    // Munculkan kembali tombol silang
    if (closeBtn) closeBtn.style.display = 'flex';

    // Buat elemen link otomatis untuk mengunduh gambar
    const link = document.createElement('a');
    link.download = `Surat_${senderName.replace(/\s+/g, '_')}_18th.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }).catch(err => {
    if (closeBtn) closeBtn.style.display = 'flex';
    console.error("Gagal mengambil foto surat:", err);
    alert("Gagal menyimpan foto surat. Silakan coba lagi.");
  });
}

// 9. Modal Manajemen Hapus Data
function openDeleteModal(id) {
  selectedDeleteId = id;
  document.getElementById("deleteModal").classList.remove("hidden");
}

function closeDeleteModal() {
  selectedDeleteId = null;
  document.getElementById("deleteModal").classList.add("hidden");
}

async function executeDelete() {
  if (!selectedDeleteId) return;

  const btn = document.getElementById("confirmDeleteBtn");
  btn.disabled = true;
  btn.innerText = "Menghapus...";

  try {
    const { error } = await _supabase
      .from("wishes")
      .delete()
      .eq("id", selectedDeleteId);

    if (error) throw error;

    closeDeleteModal();
    fetchWishes();
  } catch (err) {
    alert("Gagal menghapus surat: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = "Hapus";
  }
}

// Helper untuk mencegah serangan XSS sederhana
function escapeHtml(text) {
  const div = document.createElement("div");
  div.innerText = text;
  return div.innerHTML;
}