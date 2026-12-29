import {registerSW} from 'virtual:pwa-register';
import './styles/theme.css';
import './nerdy-potter-app.ts';

if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisteredSW() {
      // Service worker active for offline caching
    },
  });
}
