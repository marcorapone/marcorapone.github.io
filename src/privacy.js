import './fonts.js';
import './privacy.css';
import './cookie-banner.css';
import { initCookieBanner } from './cookie-banner.js';

window.addEventListener('DOMContentLoaded', function () {
  initCookieBanner('privacy.html');
});
