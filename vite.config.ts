import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync } from 'node:fs';

/** public/assets 以下の png 一覧を `virtual:slots` として渡す（無い画像を取りに行って 404 を出さないため） */
function slotList(): Plugin {
  const id = 'virtual:slots';
  return {
    name: 'slot-list',
    resolveId: (s) => (s === id ? '\0' + id : undefined),
    load(s) {
      if (s !== '\0' + id) return;
      const files = readdirSync('public/assets', { recursive: true, encoding: 'utf8' })
        .filter((f) => f.endsWith('.png'))
        .map((f) => f.replace(/\\/g, '/').replace(/\.png$/, ''));
      return `export default ${JSON.stringify(files)};`;
    },
  };
}

export default defineConfig({
  plugins: [react(), slotList()],
  server: { port: 5173 },
  build: { chunkSizeWarningLimit: 1000 }, // three.js を含む 3D チャンクは遅延読み込み
});
