import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // Set VITE_BASE=/<repo-name>/ when building for GitHub Pages project sites.
    base: process.env.VITE_BASE || '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const iconsSrc = path.resolve(__dirname, 'icons');
          const iconsDist = path.resolve(distDir, 'icons');
          if (fs.existsSync(distDir) && fs.existsSync(iconsSrc)) {
            fs.cpSync(iconsSrc, iconsDist, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'serve-root-icons',
        configureServer(server) {
          server.middlewares.use('/icons', (req, res, next) => {
            const cleanName = decodeURIComponent((req.url || '').split('?')[0]).replace(/^\/+/, '');
            if (!cleanName || cleanName.includes('..') || cleanName.includes('/')) {
              return next();
            }
            const filePath = path.resolve(__dirname, 'icons', cleanName);
            const iconsRoot = path.resolve(__dirname, 'icons') + path.sep;
            if (!filePath.startsWith(iconsRoot) || !fs.existsSync(filePath)) {
              return next();
            }
            res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
            res.end(fs.readFileSync(filePath));
          });
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
