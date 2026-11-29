const MAX_WISHES_PER_DEVICE = 2;
const STORAGE_COUNT_KEY = 'wishSendCount';
const STORAGE_LAST_ID_KEY = 'lastWishId';

// Konfigurasi Typing Title Berulang
const typingPhrases = [
  'Parhans 18th Birthday',
  'Wilujeng tepang taun Parhan anu ka-18',
  'Tulis Doa & Ucapan Terbaikmu'
];

let phraseIndex = 0;
let charIndex = 0;
let isDeleting = false;

function loopTypingTitle() {
  const typingElement = document.getElementById('typingTitle');
  if (!typingElement) return;

  const currentPhrase = typingPhrases[phraseIndex];

  if (!isDeleting) {
    charIndex++;
    typingElement.textContent = currentPhrase.slice(0, charIndex);

    if (charIndex === currentPhrase.length) {
      // Jeda sebentar setelah selesai mengetik satu kalimat
      isDeleting = true;
      setTimeout(loopTypingTitle, 1800);
      return;
    }
    setTimeout(loopTypingTitle, 95);
  } else {
    charIndex--;
    typingElement.textContent = currentPhrase.slice(0, charIndex);

    if (charIndex === 0) {
      // Pindah ke kalimat berikutnya dan mulai mengetik lagi
      isDeleting = false;
      phraseIndex = (phraseIndex + 1) % typingPhrases.length;
      setTimeout(loopTypingTitle, 400);
      return;
    }
    setTimeout(loopTypingTitle, 50);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loopTypingTitle();
  updateCharCount();
  refreshQuotaAndExistingWish();
});

// Tutup Modal Sapaan Awal & Putar Musik Otomatis
function closeWelcomeModal() {
  const modal = document.getElementById('welcomeModal');
  const card = document.getElementById('welcomeCard');

  if (card) {
    card.classList.remove('scale-100');
    card.classList.add('scale-95');
  }

  if (modal) {
    modal.classList.add('opacity-0', 'pointer-events-none');
  }

  bgAudio.play()
    .then(() => updateMusicUI(true))
    .catch(() => updateMusicUI(false));

  setTimeout(() => {
    if (modal) modal.style.display = 'none';
  }, 500);
}

// Perbarui Jumlah Karakter Textarea
function updateCharCount() {
  const messageEl = document.getElementById('message');
  const counterEl = document.getElementById('charCount');
  if (!messageEl || !counterEl) return;

  const currentLen = messageEl.value.length;
  const maxLen = messageEl.maxLength || 500;
  counterEl.textContent = `${currentLen}/${maxLen}`;

  if (currentLen >= maxLen - 30) {
    counterEl.className = 'text-xs font-semibold text-pink-600';
  } else {
    counterEl.className = 'text-xs text-gray-400';
  }
}

// Sisipkan Template Kalimat Cepat
function insertPrompt(sampleText) {
  const messageEl = document.getElementById('message');
  if (!messageEl) return;

  messageEl.value = sampleText;
  messageEl.focus();
  updateCharCount();
}

// Tampilkan Pesan Alert Inline yang Ramah
function showInlineAlert(type, text) {
  const alertBox = document.getElementById('formAlert');
  if (!alertBox) return;

  const styles = {
    info: 'bg-purple-50 text-purple-800 border-purple-200',
    warning: 'bg-amber-100/90 text-amber-900 border-amber-300',
    error: 'bg-red-50 text-red-700 border-red-200'
  };

  const icons = {
    info: 'fa-circle-info text-purple-500',
    warning: 'fa-triangle-exclamation text-amber-600',
    error: 'fa-circle-xmark text-red-500'
  };

  alertBox.className = `mb-5 p-3.5 rounded-2xl text-sm font-medium border flex items-start gap-2.5 ${styles[type] || styles.info}`;
  alertBox.innerHTML = `<i class="fas ${icons[type] || icons.info} mt-0.5"></i><span>${escapeHtml(text)}</span>`;
  alertBox.classList.remove('hidden');
}

function hideInlineAlert() {
  const alertBox = document.getElementById('formAlert');
  if (alertBox) alertBox.classList.add('hidden');
}

// Sinkronisasi Badge Kuota & Tautan Ucapan Terakhir
function refreshQuotaAndExistingWish() {
  const rawCount = parseInt(localStorage.getItem(STORAGE_COUNT_KEY) || '0', 10);
  const sendCount = Number.isNaN(rawCount) ? 0 : rawCount;
  const remaining = Math.max(0, MAX_WISHES_PER_DEVICE - sendCount);

  const quotaBadge = document.getElementById('quotaBadge');
  const submitBtn = document.getElementById('submitBtn');
  const existingLink = document.getElementById('existingWishLink');
  const lastWishId = localStorage.getItem(STORAGE_LAST_ID_KEY);

  if (quotaBadge) {
    quotaBadge.textContent = `Kuota: ${remaining}/${MAX_WISHES_PER_DEVICE}`;
    quotaBadge.className = remaining > 0
      ? 'text-xs font-semibold bg-white text-purple-700 border border-purple-200 px-2.5 py-1 rounded-full'
      : 'text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-1 rounded-full';
  }

  if (lastWishId && existingLink) {
    existingLink.classList.remove('hidden');
  }

  if (remaining <= 0) {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('opacity-60', 'cursor-not-allowed');
    }
    showInlineAlert(
      'warning',
      `Kuota pengiriman ucapan mu sudah terpakai semua (${MAX_WISHES_PER_DEVICE}/${MAX_WISHES_PER_DEVICE}). Kamu masih bisa membuka kartu ucapan terakhirmu.`
    );
  }
}

// Efek Konfeti Dua Arah
function launchCelebrationConfetti() {
  if (typeof confetti !== 'function') return;

  confetti({
    particleCount: 75,
    angle: 60,
    spread: 65,
    origin: { x: 0.1, y: 0.65 }
  });

  confetti({
    particleCount: 75,
    angle: 120,
    spread: 65,
    origin: { x: 0.9, y: 0.65 }
  });
}

// Kirim Ucapan ke Supabase
async function handleSendWish(event) {
  event.preventDefault();
  hideInlineAlert();

  const nameInput = document.getElementById('name');
  const messageInput = document.getElementById('message');
  const storyToggle = document.getElementById('allowStory');
  const submitBtn = document.getElementById('submitBtn');

  const senderName = nameInput ? nameInput.value.trim() : '';
  const wishMessage = messageInput ? messageInput.value.trim() : '';
  const allowStory = storyToggle ? storyToggle.checked : true;

  if (!senderName || !wishMessage) {
    showInlineAlert('error', 'Nama pengirim dan isi ucapan tidak boleh kosong.');
    return;
  }

  const rawCount = parseInt(localStorage.getItem(STORAGE_COUNT_KEY) || '0', 10);
  const sendCount = Number.isNaN(rawCount) ? 0 : rawCount;

  if (sendCount >= MAX_WISHES_PER_DEVICE) {
    refreshQuotaAndExistingWish();
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i><span>Mengirim Ucapan...</span>`;
  }

  try {
    const { data, error } = await _supabase
      .from('wishes')
      .insert([{ name: senderName, message: wishMessage, allow_story: allowStory }])
      .select();

    if (error) throw error;

    localStorage.setItem(STORAGE_COUNT_KEY, String(sendCount + 1));
    if (data && data[0] && data[0].id) {
      localStorage.setItem(STORAGE_LAST_ID_KEY, data[0].id);
    }

    if (nameInput) nameInput.value = '';
    if (messageInput) messageInput.value = '';
    updateCharCount();
    refreshQuotaAndExistingWish();

    launchCelebrationConfetti();
    showThankYouModal();
  } catch (err) {
    showInlineAlert('error', `Gagal mengirim ucapan: ${err.message}`);
  } finally {
    const currentCount = parseInt(localStorage.getItem(STORAGE_COUNT_KEY) || '0', 10);
    if (submitBtn && currentCount < MAX_WISHES_PER_DEVICE) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>Kirim Ucapan</span><i class="fas fa-paper-plane"></i>`;
    }
  }
}

function showThankYouModal() {
  const modal = document.getElementById('thankYouModal');
  const card = document.getElementById('thankYouCard');
  if (!modal) return;

  modal.classList.remove('hidden');
  setTimeout(() => {
    if (card) {
      card.classList.remove('scale-95');
      card.classList.add('scale-100');
    }
  }, 15);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}