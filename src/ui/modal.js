// Modal generik dengan focus trap, Escape, dan pengembalian fokus.
import { esc } from '../lib/html.js';
import { ICONS } from './chrome.js';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let activeModal = null;

function focusable(scope) {
  return [...scope.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0 && !el.hasAttribute('hidden'));
}

export function closeActiveModal() {
  if (activeModal) activeModal.close('dismiss');
}

/**
 * @param {object} opts
 * @param {string} opts.title
 * @param {string} [opts.subtitle]
 * @param {string|HTMLElement} opts.content
 * @param {'sm'|'md'|'lg'} [opts.size]
 * @param {string} [opts.kicker]
 * @param {(reason:string)=>void} [opts.onClose]
 */
export function openModal({ title, subtitle = '', content, size = 'md', kicker = '', onClose, initialFocus = null }) {
  if (activeModal) activeModal.close('replaced', { silent: true });
  const host = document.getElementById('modal-root') || document.body;
  const previousFocus = document.activeElement;
  const app = document.getElementById('app');

  const wrap = document.createElement('div');
  wrap.className = 'modal app-modal';
  wrap.innerHTML = `
    <div class="modal-backdrop" data-modal-close></div>
    <section class="modal-panel modal-panel-${size}" role="dialog" aria-modal="true" aria-labelledby="app-modal-title" tabindex="-1">
      <header class="modal-head">
        <div class="modal-head-text">
          ${kicker ? `<p class="modal-kicker">${esc(kicker)}</p>` : ''}
          <h2 class="modal-title" id="app-modal-title">${esc(title)}</h2>
          ${subtitle ? `<p class="modal-sub">${esc(subtitle)}</p>` : ''}
        </div>
        <button type="button" class="icon-btn" data-modal-close aria-label="Tutup dialog">${ICONS.close}</button>
      </header>
      <div class="modal-body"></div>
    </section>`;

  const body = wrap.querySelector('.modal-body');
  if (typeof content === 'string') body.innerHTML = content;
  else if (content instanceof Node) body.append(content);

  let closed = false;
  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      api.close('escape');
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = wrap.querySelector('.modal-panel');
    const items = focusable(panel);
    if (!items.length) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (event.shiftKey) {
      if (current === first || !panel.contains(current)) {
        event.preventDefault();
        last.focus();
      }
    } else if (current === last || !panel.contains(current)) {
      event.preventDefault();
      first.focus();
    }
  };

  const close = (reason = 'dismiss', { silent = false } = {}) => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKeyDown, true);
    wrap.remove();
    if (activeModal === api) activeModal = null;
    if (app) app.inert = false;
    document.body.classList.remove('is-locked');
    if (!silent) onClose?.(reason);
    if (previousFocus && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
  };

  const api = { el: wrap, body, close };

  wrap.addEventListener('click', (event) => {
    if (event.target.closest('[data-modal-close]')) close('dismiss');
  });

  host.append(wrap);
  activeModal = api;
  document.addEventListener('keydown', onKeyDown, true);
  if (app) app.inert = true;
  document.body.classList.add('is-locked');

  requestAnimationFrame(() => {
    const target =
      (initialFocus && typeof initialFocus === 'string' && wrap.querySelector(initialFocus)) ||
      focusable(wrap.querySelector('.modal-panel'))[0] ||
      wrap.querySelector('.modal-panel');
    target?.focus({ preventScroll: true });
  });

  return api;
}

/** Dialog konfirmasi sederhana, mengembalikan Promise<boolean>. */
export function confirmDialog({ title, message, confirmText = 'Hapus', cancelText = 'Batal', tone = 'danger' }) {
  return new Promise((resolve) => {
    let result = false;
    const modal = openModal({
      title,
      kicker: 'Konfirmasi',
      size: 'sm',
      content: `
        <p class="confirm-text">${esc(message)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-confirm-cancel>${esc(cancelText)}</button>
          <button type="button" class="btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}" data-confirm-ok>${esc(confirmText)}</button>
        </div>`,
      onClose: (reason) => {
        result = reason === 'confirm';
        resolve(result);
      },
    });
    modal.el.addEventListener('click', (event) => {
      if (event.target.closest('[data-confirm-ok]')) modal.close('confirm');
      else if (event.target.closest('[data-confirm-cancel]')) modal.close('cancel');
    });
  });
}
