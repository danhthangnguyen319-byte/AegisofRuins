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
  ['/main.js', 'application/javascript; charset=utf-8'],
  ['/manifest.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['/sw.js', 'application/javascript; charset=utf-8'],
]);

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      {
        name: 'serve-zero-build-static-game',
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
        apply: 'serve',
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
