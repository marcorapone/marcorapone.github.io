// Banner di consenso cookie + Google Analytics.
//
// Regole seguite (Linee guida cookie del Garante Privacy, 10 giugno 2021):
// - Google Analytics viene caricato SOLO dopo che il visitatore clicca "Accetta".
//   Prima del consenso non parte nessuna richiesta verso Google.
// - "Accetta" e "Rifiuta" hanno la stessa evidenza; chiudere con la X equivale a rifiutare.
// - La scelta viene ricordata per 6 mesi, poi il banner viene riproposto.
// - Il visitatore può cambiare idea in qualsiasi momento dal link "Preferenze cookie".

// ⚠️ Incolla qui il tuo ID di misurazione GA4 (Google Analytics → Amministrazione →
// Stream di dati → il tuo stream → "ID misurazione", inizia con "G-").
const GA_MEASUREMENT_ID = 'G-96TEQT5SCC';

const STORAGE_KEY = 'cookie-consent';
const CONSENT_VERSION = 1; // aumentalo se cambi i cookie usati: il banner verrà richiesto a tutti
const CONSENT_DURATION_MS = 1000 * 60 * 60 * 24 * 182; // circa 6 mesi

let privacyPage = 'privacy.html';
let bannerElement = null;

function readConsent() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || saved.version !== CONSENT_VERSION) return null;
    if (Date.now() - saved.date > CONSENT_DURATION_MS) return null;
    return saved;
  } catch (e) {
    return null;
  }
}

function saveConsent(analytics) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ analytics: analytics, date: Date.now(), version: CONSENT_VERSION })
    );
  } catch (e) {
    // localStorage non disponibile: la scelta vale solo per questa visita
  }
}

function gaConfigured() {
  return /^G-[A-Z0-9]+$/.test(GA_MEASUREMENT_ID) && GA_MEASUREMENT_ID !== 'G-XXXXXXXXXX';
}

function loadGoogleAnalytics() {
  if (window.__gaLoaded) return;
  if (!gaConfigured()) {
    console.warn('Google Analytics: imposta GA_MEASUREMENT_ID in src/cookie-banner.js');
    return;
  }
  window.__gaLoaded = true;

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID;
  document.head.append(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, {
    // niente funzioni pubblicitarie: solo statistiche di visita
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
}

// Cancella i cookie di Google Analytics (_ga, _ga_XXXX) quando il consenso viene ritirato
function deleteAnalyticsCookies() {
  const host = location.hostname;
  const domains = ['', host, '.' + host];
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim();
    if (name === '_ga' || name.startsWith('_ga_') || name === '_gid') {
      for (const domain of domains) {
        document.cookie =
          name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (domain ? '; domain=' + domain : '');
      }
    }
  }
}

function closeBanner() {
  if (!bannerElement) return;
  const banner = bannerElement;
  bannerElement = null;
  banner.classList.add('cookie-banner-hidden');
  setTimeout(function () {
    banner.remove();
  }, 300);
}

function applyChoice(analytics) {
  const previous = readConsent();
  saveConsent(analytics);
  closeBanner();

  if (analytics) {
    loadGoogleAnalytics();
  } else if (previous && previous.analytics) {
    // Aveva accettato e ora rifiuta: tolgo i cookie e ricarico la pagina per fermare GA
    deleteAnalyticsCookies();
    location.reload();
  }
}

function showBanner() {
  if (bannerElement) return;

  const banner = document.createElement('div');
  banner.className = 'cookie-banner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Consenso cookie');

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'cookie-banner-close';
  close.setAttribute('aria-label', 'Chiudi e rifiuta i cookie non necessari');
  close.textContent = '✕';
  close.addEventListener('click', function () {
    applyChoice(false);
  });

  const text = document.createElement('p');
  text.className = 'cookie-banner-text';
  text.append(
    'Con il tuo consenso uso Google Analytics per sapere, in forma aggregata, quante persone visitano il ' +
    'portfolio e quali sezioni guardano. Se rifiuti, il sito funziona allo stesso modo. ' +
    'Puoi cambiare idea quando vuoi. Dettagli nella '
  );
  const link = document.createElement('a');
  link.href = privacyPage + '#cookie';
  link.textContent = 'Privacy & Cookie Policy';
  text.append(link, '.');

  const actions = document.createElement('div');
  actions.className = 'cookie-banner-actions';

  const reject = document.createElement('button');
  reject.type = 'button';
  reject.className = 'cookie-banner-btn';
  reject.textContent = 'Rifiuta';
  reject.addEventListener('click', function () {
    applyChoice(false);
  });

  const accept = document.createElement('button');
  accept.type = 'button';
  accept.className = 'cookie-banner-btn';
  accept.textContent = 'Accetta';
  accept.addEventListener('click', function () {
    applyChoice(true);
  });

  actions.append(reject, accept);
  banner.append(close, text, actions);
  document.body.append(banner);
  bannerElement = banner;
}

// Da collegare al link "Preferenze cookie"
export function openCookiePreferences() {
  showBanner();
}

export function initCookieBanner(privacyUrl = 'privacy.html') {
  privacyPage = privacyUrl;

  // Tutti i link con data-cookie-preferences riaprono il banner
  for (const el of document.querySelectorAll('[data-cookie-preferences]')) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      showBanner();
    });
  }

  const consent = readConsent();
  if (!consent) {
    showBanner();
  } else if (consent.analytics) {
    loadGoogleAnalytics();
  }
}
