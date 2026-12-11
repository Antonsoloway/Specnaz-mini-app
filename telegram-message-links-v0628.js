/* One click owns Telegram navigation, including after native chat return. */
(() => {
  'use strict';
  function telegramUrl(link) {
    try {
      const url = new URL(link.getAttribute('href') || link.dataset.historyLink17 || '', location.href);
      if (!['https:', 'http:'].includes(url.protocol) || !['t.me', 'telegram.me'].includes(url.hostname) || url.username || url.password || url.port) return '';
      return 'https://t.me' + url.pathname + url.search + url.hash;
    } catch (_) { return ''; }
  }
  window.addEventListener('click', event => {
    if (event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target?.closest?.('a[href],a[data-history-link17]');
    if (!link || link.hasAttribute('download')) return;
    const url = telegramUrl(link);
    const app = window.Telegram?.WebApp;
    if (!url || typeof app?.openTelegramLink !== 'function') return;
    try {
      // Native routing avoids target=_blank popup reuse. No per-URL lock or
      // touchend cancellation: each new click is a fresh user activation.
      // Android intercepts HTTPS Telegram navigation in shouldOverrideUrlLoading.
      // This uses neither the WebApp event bridge nor a reusable popup window.
      if (app.platform === 'android') window.location.assign(url);
      else app.openTelegramLink(url, {force_request: true});
    } catch (_) { return; } // Preserve the real anchor when native routing fails.
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  window.__ROYAL_TELEGRAM_MESSAGE_LINKS__ = '0.6.28';
})();
