import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';

export default defineConfig({
  // GitHub Pages は https://<user>.github.io/ts-app-daizen/ 配下で配信されるため、
  // GITHUB_PAGES=true のビルドだけサブパスを base にする（Cloudflare 用は '/' のまま）
  base: process.env.GITHUB_PAGES === 'true' ? '/ts-app-daizen/' : '/',
  plugins: [
    // MDX → JSX 変換は React プラグインより先に行う
    { enforce: 'pre', ...mdx({ providerImportSource: '@mdx-js/react' }) },
    react({ include: /\.(mdx|js|jsx|ts|tsx)$/ }),
  ],
  worker: { format: 'es' },
});
