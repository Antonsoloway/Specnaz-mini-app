/* Royal CRM Mini App — Admin Mode eligibility v0.6.0 */
(() => {
  const VERSION = '0.6.0-read.4';
  let eligibility = null;
  let checkPromise = null;
  let retryTimer = 0;
  let retryCount = 0;
  let authGeneration = 0;

  function cleanId(value) {
    const text = String(value == null ? '' : value).trim().replace(/\.0$/, '');
    return /^\d+$/.test(text) ? text : '';
  }

  function currentTelegramId() {
    return cleanId(authState?.user?.telegramId || window.Telegram?.WebApp?.initDataUnsafe?.user?.id);
  }

  function removeTile() {
    document.querySelector('[data-admin-mode="1"]')?.remove();
  }

  function markAuthAdmin(value) {
    if (!authState || typeof value !== 'boolean') return;
    const previous = authState.role?.isChatAdmin;
    authState.role = { ...(authState.role || {}), isChatAdmin: value };
    if (value) {
      authState.permissions = { ...(authState.permissions || {}), canManageAll: true };
    } else {
      authState.permissions = { ...(authState.permissions || {}), canManageAll: false };
    }
    const battle = document.querySelector('[data-admin-only="battle-base"]');
    if (battle) { battle.hidden = !value; battle.setAttribute('aria-hidden', String(!value)); }
    if (previous !== value) window.dispatchEvent(new CustomEvent('royal:admin-access-changed', {detail:{isChatAdmin:value}}));
  }

  function ensureTile() {
    if (eligibility !== true) { removeTile(); return; }
    const grid = document.querySelector('.grid');
    if (!grid || grid.querySelector('[data-admin-mode="1"]')) return;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile royal-admin-tile';
    tile.dataset.adminMode = '1';
    tile.innerHTML = '<span>🛡️</span><b>Админ режим</b><small>Полные данные CRM</small>';
    grid.appendChild(tile);
  }

  function scheduleRetry(delay) {
    if (retryTimer) return;
    const ms = Number(delay) > 0 ? Number(delay) : (retryCount < 8 ? 300 : 1000);
    retryTimer = setTimeout(() => {
      retryTimer = 0;
      retryCount += 1;
      check(true);
    }, ms);
  }

  async function protectedAdminFallback() {
    try {
      const client = window.RoyalAdminDataV0600;
      if (!client?.load) return null;
      const data = await client.load({ force:true });
      return data?.ok && data?.adminData ? true : null;
    } catch (error) {
      if (error?.httpStatus === 401 || error?.httpStatus === 403) return false;
      return null;
    }
  }

  async function check(force = false) {
    if (!force && eligibility !== null) return eligibility;
    if (checkPromise) return checkPromise;

    const telegramId = currentTelegramId();
    if (!telegramId || !sessionToken) {
      // Auth may still be starting. This is UNKNOWN, not "not admin".
      eligibility = null;
      removeTile();
      scheduleRetry();
      return null;
    }

    const generation = authGeneration, token = sessionToken;
    checkPromise = (async () => {
      let nextEligibility = null;
      try {
        const response = await fetch(`${API_URL}/participant-role?telegramId=${encodeURIComponent(telegramId)}`, {
          method: 'GET', mode: 'cors', cache: 'no-store',
          headers: { Authorization: `Bearer ${sessionToken}` }
        });
        const data = await response.json().catch(() => ({}));

        if (response.ok && data?.ok) {
          nextEligibility = data?.isChatAdmin === true;
        } else if (response.status === 401 || response.status === 403) {
          nextEligibility = false;
        } else {
          // participant-role can have a transient/route failure. /admin-data is
          // independently protected and is therefore a safe positive fallback.
          nextEligibility = await protectedAdminFallback();
        }
      } catch (_) {
        nextEligibility = await protectedAdminFallback();
      }

      if (generation !== authGeneration || token !== sessionToken) return null;
      eligibility = nextEligibility;
      if (eligibility === true) {
        retryCount = 0;
        markAuthAdmin(true);
        ensureTile();
      } else if (eligibility === false) {
        retryCount = 0;
        markAuthAdmin(false);
        removeTile();
      } else {
        // Network/backend transient: keep state unknown and retry. Never turn a
        // temporary failure into a persistent "not admin" UI state.
        if (authState?.role?.isChatAdmin === true) { eligibility = true; ensureTile(); }
        else removeTile();
        scheduleRetry(retryCount < 8 ? 1000 : 5000);
      }
      return eligibility;
    })().finally(() => { checkPromise = null; if (generation !== authGeneration) scheduleRetry(1); });

    return checkPromise;
  }

  // Hide optimistic tile until protected Telegram check finishes.
  if (typeof renderAuth === 'function') {
    const nativeRenderAuth = renderAuth;
    renderAuth = function adminEligibilityRenderAuth(data) {
      const result = nativeRenderAuth(data);
      authGeneration += 1;
      eligibility = typeof data?.role?.isChatAdmin === 'boolean' ? data.role.isChatAdmin : null;
      retryCount = 0;
      ensureTile();
      setTimeout(() => check(true), 0);
      return result;
    };
  }

  if (typeof renderPage === 'function') {
    const nativeRenderPage = renderPage;
    renderPage = function adminEligibilityRenderPage(page) {
      const result = nativeRenderPage(page);
      if (page === 'home') {
        setTimeout(() => {
          if (eligibility === true) check(true);
          else {
            removeTile();
            if (eligibility === null) check(false);
          }
        }, 0);
      }
      return result;
    };
  }

  // First probe is intentionally delayed enough for normal auth startup, but a
  // missing token still remains UNKNOWN and is retried instead of denied.
  setTimeout(() => {
    if (eligibility === null && typeof authState?.role?.isChatAdmin === 'boolean') eligibility = authState.role.isChatAdmin;
    ensureTile(); check(true);
  }, 250);
  setTimeout(() => { if (eligibility !== true) check(true); }, 1000);
  setTimeout(() => { if (eligibility !== true) check(true); }, 2500);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && sessionToken) check(true);
  });
  window.RoyalAdminEligibilityV0600 = {
    version: VERSION,
    check,
    ensureTile,
    removeTile,
    get isAdmin() { return eligibility === true; },
    get state() { return eligibility; }
  };

  window.RoyalAdminDataV0600?.subscribe?.(event => {
    if (event?.type !== 'clear' || !['unauthorized','forbidden','session-changed'].includes(String(event?.reason || ''))) return;
    eligibility = false;
    retryCount = 0;
    markAuthAdmin(false);
    removeTile();
  });
})();
