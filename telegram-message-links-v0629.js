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
  function androidMessageIntent(value) {
    try {
      const url = new URL(value);
      const match = url.pathname.match(/^\/c\/([1-9][0-9]*)\/(?:([1-9][0-9]*)\/)?([1-9][0-9]*)\/?$/);
      if (url.protocol !== 'https:' || url.hostname !== 't.me' || !match || url.hash || Number(match[3]) > 2147483647) return '';
      if ([...url.searchParams.keys()].some(key => !['thread','single'].includes(key))) return '';
      const thread = url.searchParams.get('thread');
      if (thread && (!/^[1-9][0-9]*$/.test(thread) || match[2] && match[2] !== thread)) return '';
      return 'tg://openmessage?chat_id=' + match[1] + '&message_id=' + match[3];
    } catch (_) { return ''; }
  }
  window.RoyalTelegramMessageLinks = {version:'0.6.29', androidMessageIntent};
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
      const messageIntent = app.platform === 'android' ? androidMessageIntent(url) : '';
      // Android's openmessage route presents ChatActivity and dismissAllWeb(true)
      // minimizes sheets into tabs, even if that same forum topic is underneath.
      // A fresh native popup routes tg: without the main WebView protocol allowlist.
      if (messageIntent) window.open(messageIntent, '_blank');
      else if (app.platform === 'android') window.location.assign(url);
      else app.openTelegramLink(url, {force_request: true});
    } catch (_) { return; } // Preserve the real anchor when native routing fails.
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  window.__ROYAL_TELEGRAM_MESSAGE_LINKS__ = '0.6.29';
})();
