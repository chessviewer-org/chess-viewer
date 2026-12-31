import preact from '@preact/preset-vite';
import { buildSync } from 'esbuild';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

import { pathAliases } from './scripts/path-aliases.mjs';

const __dirname = import.meta.dirname;

const BOOT_SCRIPT = /<script src="\/src\/app\/boot\/([a-z-]+)\.js"><\/script>/g;

const ROUTE_GUARD = /<script data-boot="route-guard">[\s\S]*?<\/script>/;

function routeGuardAfterStyles() {
  return {
    name: 'route-guard-after-styles',
    transformIndexHtml: {
      order: 'post',
      handler: (html) => {
        const [guard] = html.match(ROUTE_GUARD) ?? [];
        if (!guard) throw new Error('index.html has no route guard');
        return html
          .replace(guard, () => '')
          .replace('</head>', () => `${guard}</head>`);
      }
    }
  };
}

function inlineBootScripts() {
  return {
    name: 'inline-boot-scripts',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replaceAll(BOOT_SCRIPT, (_tag, name) => {
          const [bundle] = buildSync({
            entryPoints: [
              path.resolve(__dirname, 'src/app/boot', `${name}.js`)
            ],
            bundle: true,
            minify: true,
            format: 'iife',
            target: 'es2020',
            write: false
          }).outputFiles;
          return `<script data-boot="${name}">${bundle.text.trim()}</script>`;
        })
    }
  };
}

const crossOriginIsolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless'
};

function requestedPage(outDir, url) {
  try {
    const { pathname } = new URL(url ?? '/', 'http://localhost');
    const page = path.join(outDir, decodeURIComponent(pathname));
    return page.startsWith(outDir) && !path.extname(page) ? page : null;
  } catch {
    return null;
  }
}

function notFoundPreview() {
  return {
    name: 'not-found-preview',
    configurePreviewServer(server) {
      const outDir = path.resolve(__dirname, server.config.build.outDir);
      const notFoundPage = path.join(outDir, '404.html');
      server.middlewares.use((req, res, next) => {
        const page = requestedPage(outDir, req.url);
        if (
          req.method !== 'GET' ||
          !req.headers.accept?.includes('text/html') ||
          !page ||
          existsSync(path.join(page, 'index.html')) ||
          existsSync(`${page.replace(/[\\/]+$/, '')}.html`) ||
          !existsSync(notFoundPage)
        )
          return next();
        res.writeHead(404, {
          ...crossOriginIsolation,
          'Content-Type': 'text/html; charset=utf-8'
        });
        res.end(readFileSync(notFoundPage));
      });
    }
  };
}

export default defineConfig({
  plugins: [
    inlineBootScripts(),
    routeGuardAfterStyles(),
    notFoundPreview(),
    preact()
  ],

  resolve: {
    alias: pathAliases,
    extensions: ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.json']
  },

  server: {
    port: 3000,
    open: true,
    strictPort: false,
    headers: crossOriginIsolation,
    warmup: {
      clientFiles: ['./src/index.tsx', './src/views/**/*Page.tsx']
    },
    hmr: {
      overlay: true
    }
  },

  preview: {
    port: 4173,
    open: true,
    headers: crossOriginIsolation
  },

  build: {
    outDir: 'dist',
    manifest: true,

    sourcemap: false,

    chunkSizeWarningLimit: 500,

    rolldownOptions: {
      checks: { bundlerTimings: false },
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'preact',
              test: /[\\/]node_modules[\\/]preact[\\/]/,
              priority: 2
            },
            { name: 'app', tags: ['$initial'], priority: 1 }
          ]
        },

        chunkFileNames: 'static/js/[name]-[hash:10].js',
        entryFileNames: 'static/js/[name]-[hash:10].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'static/css/[name]-[hash:10][extname]';
          }
          return 'static/media/[name]-[hash:10][extname]';
        }
      }
    },

    minify: 'oxc',

    target: 'es2020',

    cssCodeSplit: true,

    assetsInlineLimit: 4096
  },

  css: {
    postcss: './postcss.config.js',
    devSourcemap: true
  },

  optimizeDeps: {
    include: ['react', 'react-dom']
  },

  envPrefix: 'VITE_',

  define: {
    'process.env.NODE_ENV': JSON.stringify(
      process.env.NODE_ENV || 'development'
    )
  }
});
