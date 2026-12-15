import { defineConfig } from 'vite';
import { resolve } from 'path';

// Multi-page config: one entry per HTML page so every page is built.
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        register: resolve(__dirname, 'register.html'),
        dashboard: resolve(__dirname, 'dashboard.html'),
        mood: resolve(__dirname, 'mood.html'),
        lifestyle: resolve(__dirname, 'lifestyle.html'),
        chatbot: resolve(__dirname, 'chatbot.html'),
        journal: resolve(__dirname, 'journal.html'),
        safespace: resolve(__dirname, 'safespace.html'),
        experts: resolve(__dirname, 'experts.html'),
        profile: resolve(__dirname, 'profile.html'),
        settings: resolve(__dirname, 'settings.html'),
      },
    },
  },
});
