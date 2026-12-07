import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from './router';
import App from './App.vue';
import './styles/tailwind.css';
// import './styles/main.css';
import 'maplibre-gl/dist/maplibre-gl.css';

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.mount('#app');

// Register service worker for PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // SW registration failed silently
  });
}