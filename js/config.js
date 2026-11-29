const SUPABASE_URL = 'https://zgfnxojmpvnjogbvudlf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_6QILHF7KPlmscQ5quSwF4A_hbtiw9Vy';

const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Tentukan prefix path otomatis (kosong jika di root, '../' jika di dalam subfolder seperti auth/)
const pathPrefix = window.location.pathname.includes('/auth/') ? '../' : '';

// Konfigurasi audio latar
const bgAudio = new Audio(`${pathPrefix}audio/birthday.mp3`);
bgAudio.loop = true;
bgAudio.volume = 0.4;

function updateMusicUI(isPlaying, iconId = 'musicIcon', labelId = 'musicLabel') {
  const icon = document.getElementById(iconId);
  const label = document.getElementById(labelId);

  if (icon) {
    icon.className = isPlaying
      ? 'fas fa-music text-pink-500 animate-spin text-lg'
      : 'fas fa-volume-mute text-gray-400 text-lg';
  }

  if (label) {
    label.innerText = isPlaying ? 'Menyala' : 'Musik';
  }
}

function toggleMusic(btnId = 'musicBtn', iconId = 'musicIcon', labelId = 'musicLabel') {
  const btn = document.getElementById(btnId);
  if (!btn) return;

  if (bgAudio.paused) {
    bgAudio.play()
      .then(() => updateMusicUI(true, iconId, labelId))
      .catch(() => showInlineAlert('warning', 'Audio tidak dapat diputar. Pastikan file audio/birthday.mp3 tersedia.'));
  } else {
    bgAudio.pause();
    updateMusicUI(false, iconId, labelId);
  }
}