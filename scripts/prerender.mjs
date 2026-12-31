import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';
import puppeteer from 'puppeteer';

import { PRERENDERED_ROUTES } from './prerendered-routes.mjs';

const __dirname = import.meta.dirname;
const DIST = join(__dirname, '..', 'dist');
const PORT = 4178;

function staticAsset(urlPath) {
  const filePath = resolve(DIST, `.${urlPath}`);
  if (!filePath.startsWith(DIST + sep)) return null;
  const ext = extname(filePath);
  return ext && ext !== '.html' && existsSync(filePath) ? filePath : null;
}

function startServer(template) {
  const server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
      const filePath = staticAsset(urlPath);
      const body = filePath ? await readFile(filePath) : template;
      const mime = filePath ? extname(filePath) : '.html';
      res.writeHead(200, {
        'Content-Type':
          mime === '.html'
            ? 'text/html; charset=utf-8'
            : mime === '.js' || mime === '.mjs'
              ? 'text/javascript; charset=utf-8'
              : mime === '.css'
                ? 'text/css; charset=utf-8'
                : mime === '.json'
                  ? 'application/json'
                  : mime === '.svg'
                    ? 'image/svg+xml'
                    : mime === '.png'
                      ? 'image/png'
                      : mime === '.jpg' || mime === '.jpeg'
                        ? 'image/jpeg'
                        : mime === '.ico'
                          ? 'image/x-icon'
                          : mime === '.webp'
                            ? 'image/webp'
                            : mime === '.woff'
                              ? 'font/woff'
                              : mime === '.woff2'
                                ? 'font/woff2'
                                : mime === '.txt'
                                  ? 'text/plain; charset=utf-8'
                                  : mime === '.xml'
                                    ? 'application/xml'
                                    : mime === '.webmanifest'
                                      ? 'application/manifest+json'
                                      : 'application/octet-stream'
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });
  return new Promise((resolve) => server.listen(PORT, () => resolve(server)));
}

async function browserPath() {
  const own = await Promise.try(() => puppeteer.executablePath()).catch(
    () => ''
  );
  const found = [own, chromium.executablePath()].find((path) =>
    existsSync(path)
  );
  if (!found)
    throw new Error(
      'No browser to prerender with — run `pnpm exec puppeteer browsers install chrome`.'
    );
  return found;
}

async function inlineStylesheets(page) {
  const paths = await page.$$eval('head link[rel="stylesheet"]', (links) =>
    links.map((link) => new URL(link.href).pathname)
  );
  const sheets = await Promise.all(
    paths.map((path) => readFile(join(DIST, path), 'utf8'))
  );
  await page.evaluate((css) => {
    const links = document.head.querySelectorAll('link[rel="stylesheet"]');
    const style = document.createElement('style');
    style.textContent = css;
    links[0].before(style);
    for (const link of links) link.disabled = true;
  }, sheets.join(''));
}

async function prerender() {
  if (!existsSync(join(DIST, 'index.html'))) {
    throw new Error('dist/index.html not found — run `vite build` first.');
  }

  const template = await readFile(join(DIST, 'index.html'));
  if (/<html\b[^>]*\sdata-prerendered-route=/.test(template.toString())) {
    throw new Error(
      'dist/index.html is already prerendered — run `vite build` first.'
    );
  }

  const executablePath = await browserPath();
  const server = await startServer(template);
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    for (const route of PRERENDERED_ROUTES) {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800 });
      await page.evaluateOnNewDocument(() => {
        window.requestIdleCallback = () => 0;
      });
      await page.goto(`http://localhost:${PORT}${route}`, {
        waitUntil: 'domcontentloaded',
        timeout: 30_000
      });

      await page.waitForSelector('html.app-ready', { timeout: 30_000 });
      await page.waitForSelector('nav', { timeout: 30_000 });
      await page.waitForFunction(
        () => document.querySelector('main')?.children.length > 0,
        { timeout: 30_000 }
      );
      await page.waitForNetworkIdle({ idleTime: 300, timeout: 30_000 });

      await page.evaluate(() => {
        window.dispatchEvent(new Event('pagehide'));
        const snapshot = sessionStorage.getItem('cv_page_snapshot');
        if (!snapshot) throw new Error('page snapshot was not saved');
        const { html, pieces } = JSON.parse(snapshot);
        document.getElementById('root').innerHTML = html;
        if (Object.keys(pieces).length > 0) {
          const sources = document.createElement('script');
          sources.type = 'application/json';
          sources.id = 'cv-piece-sources';
          sources.textContent = JSON.stringify({ pieces }).replaceAll(
            '<',
            '\\u003c'
          );
          document.body.append(sources);
        }
        sessionStorage.clear();
        return new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        );
      });
      await page.evaluate(() => {
        document.documentElement.classList.remove('app-ready', 'instant');
        for (const script of document.querySelectorAll(
          'link[rel="modulepreload"]'
        ))
          script.fetchPriority = 'low';
        document.head.append(
          document.querySelector('script[data-boot="route-guard"]')
        );
      });
      await inlineStylesheets(page);
      let html = await page.content();
      html = html.replaceAll(`http://localhost:${PORT}`, '');
      html = html.replaceAll(
        /<!--\s*prerender:strip:start\s*-->[\s\S]*?<!--\s*prerender:strip:end\s*-->/g,
        ''
      );
      html = html.replace(
        /<html([^>]*)>/,
        (_match, attrs) =>
          `<html${attrs.replaceAll(/\s*data-prerendered-route="[^"]*"/g, '')} data-prerendered-route="${route}">`
      );

      const outFile =
        route === '/'
          ? join(DIST, 'index.html')
          : join(DIST, `${route.slice(1)}.html`);
      await mkdir(dirname(outFile), { recursive: true });
      await writeFile(outFile, html, 'utf-8');

      console.log(`  prerendered ${route}`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

prerender().catch((err) => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
