let isFlipped = false;

document.addEventListener('DOMContentLoaded', () => {
  // Sinkronkan tampilan ikon musik jika audio sudah menyala dari halaman sebelumnya
  if (typeof bgAudio !== 'undefined' && typeof updateMusicUI === 'function') {
    updateMusicUI(!bgAudio.paused, 'musicIcon', 'musicLabel');
  }
  loadMyWish();
});

// Render badge status izin posting Story berdasarkan nilai allow_story
function renderStoryBadge(allowStory) {
  const badgeContainer = document.getElementById('cardStoryBadge');
  if (!badgeContainer) return;

  if (allowStory) {
    badgeContainer.innerHTML = `
      <span class="inline-flex items-center gap-1 bg-amber-500/10 text-amber-300 border border-amber-400/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
        <i class="fas fa-camera text-amber-400"></i>
        <span>Siap Story 📸</span>
      </span>
    `;
  } else {
    badgeContainer.innerHTML = `
      <span class="inline-flex items-center gap-1 bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
        <i class="fas fa-lock text-rose-400"></i>
        <span>Privasi Saja 🔒</span>
      </span>
    `;
  }
}

async function loadMyWish() {
  const lastWishId = localStorage.getItem('lastWishId');
  const senderElem = document.getElementById('cardSender');
  const msgElem = document.getElementById('cardMessage');
  const dateElem = document.getElementById('cardDate');
  const badgeElem = document.getElementById('cardStoryBadge');

  if (!lastWishId) {
    if (senderElem) senderElem.textContent = 'Dari: Tamu Spesial';
    if (msgElem) {
      msgElem.textContent = 'Belum ada ucapan yang tersimpan di perangkat ini. Yuk tulis ucapan pertamamu di halaman utama!';
    }
    if (dateElem) dateElem.textContent = '';
    if (badgeElem) badgeElem.innerHTML = '';
    return;
  }

  try {
    const { data, error } = await _supabase
      .from('wishes')
      .select('*')
      .eq('id', lastWishId)
      .single();

    if (error) throw error;

    if (data) {
      if (senderElem) senderElem.textContent = `Dari: ${data.name}`;
      if (msgElem) msgElem.textContent = `"${data.message}"`;
      if (dateElem && data.created_at) {
        dateElem.textContent = new Date(data.created_at).toLocaleString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
      // Tampilkan status izin posting Story dari database
      renderStoryBadge(data.allow_story !== false);
    }
  } catch (err) {
    if (senderElem) senderElem.textContent = 'Dari: Info';
    if (msgElem) {
      msgElem.textContent = 'Ucapan tidak ditemukan atau sudah dihapus oleh admin.';
    }
    if (dateElem) dateElem.textContent = '';
    if (badgeElem) badgeElem.innerHTML = '';
  }
}

function flipCard() {
  const cardInner = document.getElementById('cardInner');
  if (!cardInner) return;

  isFlipped = !isFlipped;
  if (isFlipped) {
    cardInner.classList.add('rotate-y-180');
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 35,
        spread: 55,
        origin: { y: 0.7 }
      });
    }
  } else {
    cardInner.classList.remove('rotate-y-180');
  }
}