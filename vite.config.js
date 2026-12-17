import { defineConfig } from 'vite';
import { resolve } from 'path';

// Vite injects the bundled CSS <link> tags at the END of <head>. That puts the
// page's desktop CSS *after* /css/responsive.css, so the mobile @media rules
// (equal specificity) lose the cascade and phones render the desktop layout.
// responsive.css is served from /public (copied verbatim, unhashed), and this
// plugin re-appends its <link> as the very LAST stylesheet in <head> so the
// mobile overrides always win.
function responsiveCssLast() {
  return {
    name: 'responsive-css-last',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const re = /[ \t]*<link[^>]*href="\/css\/responsive\.css"[^>]*>\s*\n?/g;
        if (!re.test(html)) return html;
        const stripped = html.replace(re, '');
        return stripped.replace(
          '</head>',
          '    <link rel="stylesheet" href="/css/responsive.css" />\n  </head>'
        );
      },
    },
  };
}

// Multi-page config: one entry per HTML page so every page is built.
export default defineConfig({
  plugins: [responsiveCssLast()],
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
