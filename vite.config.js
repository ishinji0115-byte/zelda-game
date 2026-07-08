import { defineConfig } from 'vite';

// ============================================================
// vite.config.js
//
// Phaser公式テンプレート(phaserjs/template-vite)に準拠した最小構成。
//
// - base: './'
//     GitHub Pages のようにリポジトリ名がURLのサブパスになる環境でも、
//     ビルド後のindex.htmlが相対パスでアセットを参照するため、
//     base設定を都度書き換えなくてもそのまま配信できる。
//
// - server.host: true
//     開発サーバーをLAN上に公開し、同じWi-Fiに繋いだスマートフォン
//     （Android Chrome / iPhone Safari）実機から `npm run dev` の
//     ままテストプレイできるようにする（対応環境の優先順位3・4向け）。
// ============================================================
export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
