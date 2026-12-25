import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const STATIC_GAME_FILES = new Map<string, string>([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/style.css', 'text/css; charset=utf-8'],
  ['/config.js', 'application/javascript; charset=utf-8'],
  ['/player.js', 'application/javascript; charset=utf-8'],
  ['/boss.js', 'application/javascript; charset=utf-8'],
  ['/combat.js', 'application/javascript; charset=utf-8'],
  ['/hub.js', 'application/javascript; charset=utf-8'],
  ['/adminBoss.js', 'application/javascript; charset=utf-8'],
  ['/mysteryTown.js', 'application/javascript; charset=utf-8'],
  ['/main.js', 'application/javascript; charset=utf-8'],
  ['/manifest.json', 'application/manifest+json; charset=utf-8'],
  ['/manifest.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['/sw.js', 'application/javascript; charset=utf-8'],
]);

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const THREE_ADDONS_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      {
        name: 'serve-zero-build-static-game',
        apply: 'serve',
        enforce: 'pre',
        resolveId(id) {
          if (id === 'three') {
            return {id: THREE_CDN, external: true};
          }
          if (id.startsWith('three/addons/')) {
            return {
              id: THREE_ADDONS_CDN + id.slice('three/addons/'.length),
              external: true,
            };
          }
          return null;
        },
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const rawUrl = (req.url || '/').split('?')[0];
            const mapped = rawUrl === '/' ? '/index.html' : rawUrl;
            const contentType = STATIC_GAME_FILES.get(mapped);
            if (!contentType) {
              return next();
            }
            const filePath = path.resolve(__dirname, '.' + mapped);
            if (!fs.existsSync(filePath)) {
              return next();
            }
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'no-store');
            fs.createReadStream(filePath).pipe(res);
          });
        },
      },
      {
        name: 'copy-zero-build-static-game',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          fs.mkdirSync(distDir, {recursive: true});
          for (const rel of STATIC_GAME_FILES.keys()) {
            const srcFile = path.resolve(__dirname, '.' + rel);
            const dstFile = path.resolve(distDir, '.' + rel);
            if (fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, dstFile);
            }
          }
        },
      },
    ],
    optimizeDeps: {
      exclude: ['three'],
    },
    build: {
      rollupOptions: {
        external: ['three', /^three\//],
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
