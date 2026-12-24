// Halaman masuk & daftar. Setelah autentikasi berhasil, pengguna diarahkan
// ke Builder (/rakit) atau tujuan `next` yang aman.

import { esc } from '../lib/html.js';
import { DEMO_CREDENTIALS } from '../lib/store-demo.js';
import { ICONS } from '../ui/chrome.js';
import { navigate, replaceQuery, safeNext } from '../router.js';

const AUTH_ERRORS = {
  'auth/invalid-email': 'Format email tidak valid.',
  'auth/missing-email': 'Email belum diisi.',
  'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.',
  'auth/credential-already-in-use': 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.',
  'auth/weak-password': 'Kata sandi terlalu lemah — gunakan minimal 6 karakter.',
  'auth/invalid-credential': 'Email atau kata sandi tidak cocok.',
  'auth/invalid-login-credentials': 'Email atau kata sandi tidak cocok.',
  'auth/wrong-password': 'Email atau kata sandi tidak cocok.',
  'auth/missing-password': 'Kata sandi belum diisi.',
  'auth/invalid-password': 'Email atau kata sandi tidak cocok.',
  'auth/user-not-found': 'Email atau kata sandi tidak cocok.',
  'auth/user-disabled': 'Akun ini sedang dinonaktifkan. Hubungi admin studio untuk bantuan.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.',
  'auth/quota-exceeded': 'Terlalu banyak permintaan dalam waktu singkat. Coba lagi beberapa saat lagi.',
  'auth/network-request-failed': 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
  'auth/timeout': 'Server terlalu lama merespons. Periksa koneksi internet Anda lalu coba lagi.',
  'auth/internal-error': 'Terjadi kesalahan pada layanan autentikasi. Coba lagi beberapa saat lagi.',
  'auth/operation-not-allowed': 'Login email/kata sandi belum diaktifkan di Firebase Console (Authentication → Sign-in method).',
  'auth/invalid-name': 'Nama harus 2–80 karakter.',
  'permission-denied': 'Akses ditolak oleh aturan Firestore. Periksa firestore.rules.',
  'unavailable': 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
  'firestore/timeout': 'Server terlalu lama merespons. Periksa koneksi internet Anda lalu coba lagi.',
  'deadline-exceeded': 'Server terlalu lama merespons. Periksa koneksi internet Anda lalu coba lagi.',
  'unauthenticated': 'Sesi Anda berakhir. Silakan masuk kembali.',
  'resource-exhausted': 'Kuota Firestore hari ini sedang penuh atau terlalu banyak permintaan. Coba lagi nanti.',
  'not-found': 'Data tidak ditemukan di Firestore.',
};

export function authErrorMessage(error) {
  const code = error?.code || '';
  if (AUTH_ERRORS[code]) return AUTH_ERRORS[code];
  if (code === 'auth/configuration-not-found') return AUTH_ERRORS['auth/operation-not-allowed'];
  const message = String(error?.message || '');
  if (/permission|insufficient/i.test(message) || /permission/i.test(code)) return AUTH_ERRORS['permission-denied'];
  if (/network|offline|failed to fetch/i.test(message) || /network/i.test(code)) return AUTH_ERRORS['auth/network-request-failed'];
  if (/timeout|timed out|waktu habis/i.test(message) || /timeout/i.test(code)) return AUTH_ERRORS['auth/timeout'];
  if (/quota|resource-exhausted/i.test(message) || /quota|resource-exhausted/i.test(code)) return AUTH_ERRORS['resource-exhausted'];
  if (/already.*(in use|registered)|email-already/i.test(message)) return AUTH_ERRORS['auth/email-already-in-use'];
  if (/wrong-password|invalid-credential|invalid-login/i.test(message)) return AUTH_ERRORS['auth/invalid-credential'];
  if (/too-many-requests|rate limit/i.test(message)) return AUTH_ERRORS['auth/too-many-requests'];
  if (/disabled/i.test(message)) return AUTH_ERRORS['auth/user-disabled'];
  return 'Terjadi kesalahan. Silakan coba lagi.';
}

export function createAuthView(ctx) {
  let root = null;
  let mode = 'masuk';
  let next = '/rakit';
  let busy = false;

  const $ = (id) => root?.querySelector(`#${id}`) || null;

  function syncUi() {
    const isDaftar = mode === 'daftar';
    const isLupa = mode === 'lupa';
    root.querySelectorAll('[data-auth-tab]').forEach((tab) => {
      const on = tab.dataset.authTab === mode;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = tab.dataset.authTab === (isLupa ? 'masuk' : mode) ? 0 : -1;
    });
    root.querySelectorAll('[data-only="daftar"]').forEach((field) => {
      field.hidden = !isDaftar;
    });
    root.querySelectorAll('[data-hide-on-lupa]').forEach((field) => {
      field.hidden = isLupa;
    });
    const name = $('auth-name');
    if (name) name.required = isDaftar;
    const confirm = $('auth-confirm');
    if (confirm) confirm.required = isDaftar;
    const password = $('auth-password');
    if (password) password.required = !isLupa;
    const forgotRow = $('auth-forgot-row');
    if (forgotRow) forgotRow.hidden = mode !== 'masuk';
    if (isLupa) $('auth-submit').innerHTML = `Kirim tautan reset ${ICONS.arrowRight}`;
    else $('auth-submit').innerHTML = isDaftar ? `Buat akun & mulai merakit ${ICONS.arrowRight}` : `Masuk ke akun ${ICONS.arrowRight}`;
    $('auth-title-form').textContent = isLupa ? 'Pulihkan kata sandi' : isDaftar ? 'Buat akun baru' : 'Selamat datang kembali';
    $('auth-sub-form').textContent = isLupa
      ? 'Masukkan email akun Anda — kami kirimkan tautan untuk mengatur ulang kata sandi.'
      : isDaftar
        ? 'Daftar gratis — rakitan dan preferensi Anda langsung tersimpan di akun.'
        : 'Masuk untuk melanjutkan rakitan Anda di Builder 3D.';
    const foot = $('auth-switch-text');
    const switchBtn = $('auth-switch');
    foot.textContent = isLupa ? 'Ingat kata sandi Anda?' : isDaftar ? 'Sudah punya akun?' : 'Belum punya akun?';
    switchBtn.textContent = isLupa ? 'Kembali masuk' : isDaftar ? 'Masuk di sini' : 'Daftar gratis';
    const params = new URLSearchParams();
    if (isDaftar || isLupa) params.set('mode', mode);
    if (next && next !== '/rakit') params.set('next', next);
    replaceQuery('/masuk', params);
  }

  function setMode(nextMode, { focus = true } = {}) {
    if (mode === nextMode) return;
    mode = nextMode;
    setError('');
    setStatus('');
    syncUi();
    if (focus) {
      (mode === 'daftar' ? $('auth-name') : $('auth-email'))?.focus({ preventScroll: true });
    }
  }

  function setError(message) {
    const el = $('auth-error');
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  function setStatus(message) {
    const el = $('auth-status');
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  function setBusy(on) {
    busy = on;
    const btn = $('auth-submit');
    if (!btn) return;
    btn.disabled = on;
    btn.setAttribute('aria-busy', String(on));
    if (on) {
      if (!btn._label) btn._label = btn.innerHTML;
      btn.innerHTML = 'Memproses…';
    } else if (btn._label) {
      btn.innerHTML = btn._label;
      btn._label = null;
      syncUi();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setStatus('');
    const name = $('auth-name').value.trim();
    const email = $('auth-email').value.trim();
    const password = $('auth-password').value;
    const confirm = $('auth-confirm').value;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Masukkan alamat email yang valid.');

    if (mode === 'lupa') {
      setBusy(true);
      try {
        const result = await ctx.store.requestPasswordReset(email);
        setBusy(false);
        if (result?.simulated) {
          setStatus('Mode Demo tidak mengirim email sungguhan. Gunakan salah satu akun demo di bawah, atau daftar dengan email baru.');
        } else {
          setStatus('Jika email tersebut terdaftar, tautan untuk mengatur ulang kata sandi sudah dikirim. Periksa kotak masuk dan folder spam.');
        }
      } catch (error) {
        if (error?.code === 'auth/user-not-found') {
          // Jangan bocorkan apakah email terdaftar atau tidak.
          setBusy(false);
          setStatus('Jika email tersebut terdaftar, tautan untuk mengatur ulang kata sandi sudah dikirim. Periksa kotak masuk dan folder spam.');
          return;
        }
        setError(authErrorMessage(error));
        setBusy(false);
      }
      return;
    }

    if (mode === 'daftar' && name.length < 2) return setError('Nama minimal 2 karakter.');
    if (password.length < 6) return setError('Kata sandi minimal 6 karakter.');
    if (mode === 'daftar' && password !== confirm) return setError('Konfirmasi kata sandi belum sama.');

    setBusy(true);
    try {
      if (mode === 'daftar') await ctx.store.signUp({ name, email, password });
      else await ctx.store.signIn(email, password);
      // Redirect ditangani oleh onAuthChange setelah status pengguna diperbarui.
      if (!ctx.user) {
        // Pengguna mungkin sudah diperbarui sebelum listener terpanggil.
        navigate(next || '/rakit', { replace: true });
      }
    } catch (error) {
      setError(authErrorMessage(error));
      setBusy(false);
      $('auth-password')?.focus();
    }
  }

  function demoPanel() {
    if (ctx.store.mode !== 'demo') {
      return `<div class="auth-mode-note is-firebase">${ICONS.sparkle}<p>Terhubung ke <strong>Firebase</strong>${ctx.store.projectId ? ` · proyek <code>${esc(ctx.store.projectId)}</code>` : ''}. Akun, katalog, dan rakitan tersimpan di cloud.</p></div>`;
    }
    const accounts = [
      { role: 'Admin studio', label: 'Admin', email: DEMO_CREDENTIALS.find((c) => c.role === 'admin')?.email, password: DEMO_CREDENTIALS.find((c) => c.role === 'admin')?.password },
      { role: 'Perakit', label: 'Pengguna', email: DEMO_CREDENTIALS.find((c) => c.role === 'user')?.email, password: DEMO_CREDENTIALS.find((c) => c.role === 'user')?.password },
    ];
    return `
      <div class="auth-demo">
        <div class="auth-demo-head">
          <span class="demo-pill">Mode Demo</span>
          <p>Firebase belum dikonfigurasi, jadi akun & data tersimpan di peramban ini. Coba akun siap pakai:</p>
        </div>
        <div class="auth-demo-grid">
          ${accounts
            .map(
              (acc) => `
            <button type="button" class="demo-account" data-fill-email="${esc(acc.email)}" data-fill-pass="${esc(acc.password)}">
              <span class="demo-account-role">${acc.label}</span>
              <span class="demo-account-mail">${esc(acc.email)}</span>
              <span class="demo-account-pass">${esc(acc.password)} · ${acc.role}</span>
            </button>`,
            )
            .join('')}
        </div>
        <p class="auth-demo-note">Klik salah satu akun untuk mengisi formulir masuk secara otomatis.</p>
      </div>`;
  }

  function template() {
    return `
      <main id="app-main" class="page-main auth-page">
        <div class="shell auth-grid">
          <section class="auth-aside" aria-labelledby="auth-aside-title">
            <p class="hero-kicker">Akun rakit.core</p>
            <h1 class="auth-title" id="auth-aside-title">Satu akun untuk merakit, menyimpan, dan meninjau PC Anda.</h1>
            <p class="auth-lede">
              Masuk untuk membuka <strong>Builder 3D</strong> — susun komponen pilihan Anda, lihat PC utuh
              dari segala sisi, dan baca grafik performa, daya, serta suhu yang diperbarui langsung.
            </p>
            <ul class="auth-benefits">
              <li><span>${ICONS.check}</span><div><strong>Pratinjau rakitan 3D</strong><p>Lihat komponen tersusun di dalam casing sebelum memesan.</p></div></li>
              <li><span>${ICONS.check}</span><div><strong>Grafik performa & termal</strong><p>Estimasi FPS, daya PSU, suhu CPU/GPU, dan kebisingan.</p></div></li>
              <li><span>${ICONS.check}</span><div><strong>Simpan banyak rakitan</strong><p>Bandingkan beberapa konfigurasi dan lanjutkan kapan saja.</p></div></li>
            </ul>
            <div class="auth-art" aria-hidden="true">
              <svg viewBox="0 0 420 220" fill="none">
                <defs>
                  <linearGradient id="ag" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="#cdae86" stop-opacity=".55" />
                    <stop offset="1" stop-color="#cdae86" stop-opacity=".05" />
                  </linearGradient>
                </defs>
                <rect x="24" y="20" width="372" height="180" rx="20" stroke="url(#ag)" />
                <rect x="52" y="52" width="92" height="116" rx="10" stroke="#cdae86" stroke-opacity=".55" />
                <rect x="66" y="68" width="64" height="34" rx="5" fill="#cdae86" fill-opacity=".12" stroke="#cdae86" stroke-opacity=".4" />
                <circle cx="98" cy="128" r="20" stroke="#cdae86" stroke-opacity=".45" />
                <circle cx="98" cy="128" r="6" fill="#cdae86" fill-opacity=".55" />
                <rect x="168" y="52" width="82" height="14" rx="7" fill="#cdae86" fill-opacity=".28" />
                <rect x="168" y="78" width="142" height="8" rx="4" fill="#cdae86" fill-opacity=".16" />
                <rect x="168" y="94" width="112" height="8" rx="4" fill="#cdae86" fill-opacity=".12" />
                <rect x="168" y="122" width="190" height="46" rx="12" stroke="#cdae86" stroke-opacity=".32" />
                <path d="M186 152v-14M210 152v-22M234 152v-10M258 152v-26M282 152v-18M306 152v-8" stroke="#cdae86" stroke-opacity=".65" stroke-width="6" stroke-linecap="round" />
                <rect x="336" y="86" width="36" height="14" rx="7" fill="#cdae86" fill-opacity=".32" />
                <circle cx="380" cy="40" r="4" fill="#cdae86" />
              </svg>
            </div>
          </section>

          <section class="auth-card" aria-label="Formulir akun">
            <div class="auth-tabs" role="tablist" aria-label="Pilih mode akun">
              <button type="button" class="auth-tab is-active" role="tab" data-auth-tab="masuk" aria-selected="true">Masuk</button>
              <button type="button" class="auth-tab" role="tab" data-auth-tab="daftar" aria-selected="false" tabindex="-1">Daftar</button>
            </div>
            <div class="auth-card-head">
              <h2 id="auth-title-form">Selamat datang kembali</h2>
              <p id="auth-sub-form">Masuk untuk melanjutkan rakitan Anda di Builder 3D.</p>
            </div>
            <form id="auth-form" novalidate autocomplete="on">
              <div class="field" data-only="daftar" hidden>
                <label for="auth-name">Nama lengkap</label>
                <input id="auth-name" name="name" type="text" autocomplete="name" placeholder="mis. Raka Pratama" maxlength="60" />
              </div>
              <div class="field">
                <label for="auth-email">Email</label>
                <input id="auth-email" name="email" type="email" autocomplete="email" placeholder="nama@email.com" inputmode="email" autocapitalize="off" spellcheck="false" required />
              </div>
              <div class="field" data-hide-on-lupa>
                <label for="auth-password">Kata sandi</label>
                <div class="input-wrap">
                  <input id="auth-password" name="password" type="password" autocomplete="current-password" placeholder="Minimal 6 karakter" minlength="6" required />
                  <button type="button" class="input-toggle" id="auth-toggle-pass" aria-pressed="false" aria-label="Tampilkan kata sandi">Tampilkan</button>
                </div>
              </div>
              <div class="field" data-only="daftar" hidden>
                <label for="auth-confirm">Konfirmasi kata sandi</label>
                <input id="auth-confirm" name="confirm" type="password" autocomplete="new-password" placeholder="Ulangi kata sandi" minlength="6" />
              </div>
              <p class="form-error" id="auth-error" role="alert" hidden></p>
              <p class="field-hint" id="auth-status" role="status" hidden></p>
              <button type="submit" class="btn btn-primary btn-block auth-submit" id="auth-submit">Masuk ke akun ${ICONS.arrowRight}</button>
            </form>
            <p class="auth-switch"><span id="auth-switch-text">Belum punya akun?</span> <button type="button" class="link-btn" id="auth-switch">Daftar gratis</button></p>
            <p class="auth-switch" id="auth-forgot-row"><button type="button" class="link-btn" id="auth-forgot">Lupa kata sandi?</button></p>
            ${demoPanel()}
            <p class="auth-back"><a href="/" data-nav>${ICONS.arrowLeft} Kembali ke beranda</a></p>
          </section>
        </div>
      </main>

      <footer class="site-footer">
        <div class="shell footer-inner">
          <div class="footer-brand">
            <span class="brand-word">rakit<span class="brand-dot">.</span>core</span>
            <p>Komponen presisi untuk ruang kerja yang tenang.</p>
          </div>
          <div class="footer-meta">
            <p>Keamanan akun Firebase Authentication · data rakitan tersimpan di akun Anda.</p>
            <p>Pemesanan di halaman ini adalah simulasi. Tidak ada pembayaran yang diproses.</p>
          </div>
        </div>
      </footer>`;
  }

  function bind() {
    root.querySelectorAll('[data-auth-tab]').forEach((tab) => {
      tab.addEventListener('click', () => setMode(tab.dataset.authTab));
      tab.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const to = event.key === 'ArrowRight' ? 'daftar' : 'masuk';
        setMode(to);
        root.querySelector(`[data-auth-tab="${to}"]`)?.focus();
      });
    });

    $('auth-switch').addEventListener('click', () => {
      if (mode === 'lupa') setMode('masuk');
      else setMode(mode === 'daftar' ? 'masuk' : 'daftar');
    });

    $('auth-forgot')?.addEventListener('click', () => setMode('lupa'));

    $('auth-form').addEventListener('submit', handleSubmit);

    $('auth-toggle-pass').addEventListener('click', (event) => {
      const input = $('auth-password');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      event.currentTarget.textContent = show ? 'Sembunyikan' : 'Tampilkan';
      event.currentTarget.setAttribute('aria-pressed', String(show));
      event.currentTarget.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    });

    root.querySelectorAll('[data-fill-email]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setMode('masuk', { focus: false });
        $('auth-email').value = btn.dataset.fillEmail;
        $('auth-password').value = btn.dataset.fillPass;
        setError('');
        $('auth-submit').focus({ preventScroll: true });
      });
    });
  }

  function render(container, { query } = {}) {
    root = container;
    const queryMode = query?.get('mode');
    mode = queryMode === 'daftar' ? 'daftar' : queryMode === 'lupa' ? 'lupa' : 'masuk';
    next = safeNext(query?.get('next'), '/rakit');
    root.innerHTML = template();
    bind();
    syncUi();
    // Prefill email dari daftar akun demo bila baru pertama dibuka di mode masuk.
    if (ctx.user) navigate(next || '/rakit', { replace: true });
  }

  function onAuthChange(user) {
    if (user && root) navigate(next || '/rakit', { replace: true });
  }

  function destroy() {
    root = null;
    busy = false;
  }

  return { render, destroy, onAuthChange };
}
