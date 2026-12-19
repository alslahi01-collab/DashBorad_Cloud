import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

function isPrivateOrBlockedIp(ip: string): boolean {
  const normalized = ip.toLowerCase().replace(/^::ffff:/, '');
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    if (
      normalized === '::' ||
      normalized === '::1' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('INVALID_PROTOCOL');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('BLOCKED_HOST');
  }

  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      throw new Error('BLOCKED_HOST');
    }
    return parsed;
  }

  try {
    const addresses = await dns.lookup(host, { all: true });
    if (!addresses.length || addresses.some((a) => isPrivateOrBlockedIp(a.address))) {
      throw new Error('BLOCKED_HOST');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'BLOCKED_HOST') {
      throw err;
    }
    throw new Error('DNS_RESOLUTION_FAILED');
  }

  return parsed;
}

async function fetchWithSafeRedirects(
  initialUrl: string,
  token: string,
  method: 'GET' | 'HEAD' = 'GET',
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = initialUrl;
  const initialOrigin = new URL(initialUrl).origin;

  for (let hop = 0; hop < 6; hop++) {
    const validated = await validatePublicUrl(currentUrl);
    const headers: Record<string, string> = {
      Accept: 'application/json, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/octet-stream, */*',
      'User-Agent': 'DRC-Protection-Dashboard/1.0',
    };

    // Only forward Authorization token to the original host/origin (prevents leaking to S3/CDN redirects & avoids S3 auth conflicts)
    if (token && validated.origin === initialOrigin) {
      headers['Authorization'] = token.startsWith('Token ') || token.startsWith('Bearer ') ? token : `Token ${token}`;
    }

    const res = await fetch(validated.toString(), {
      method,
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(45000),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        return { response: res, finalUrl: validated.toString() };
      }
      currentUrl = new URL(location, validated).toString();
      continue;
    }

    return { response: res, finalUrl: validated.toString() };
  }

  throw new Error('TOO_MANY_REDIRECTS');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/proxy', async (req, res) => {
    const body = req.body as { url?: unknown; token?: unknown; method?: unknown } | undefined;
    const rawUrl = typeof body?.url === 'string' ? body.url.trim() : '';
    const token = typeof body?.token === 'string' ? body.token.trim() : '';
    const method = body?.method === 'HEAD' ? 'HEAD' : 'GET';

    if (!rawUrl) {
      return res.status(400).json({ error: 'MISSING_URL', message: 'Data source URL is required.' });
    }

    try {
      const { response, finalUrl } = await fetchWithSafeRedirects(rawUrl, token, method);
      const contentType = response.headers.get('content-type') || 'application/octet-stream';

      res.setHeader('X-Upstream-Status', String(response.status));
      res.setHeader('X-Final-Url', finalUrl);
      res.setHeader('X-Upstream-Content-Type', contentType);

      if (!response.ok) {
        const errSnippet = await response.text().catch(() => '');
        return res.status(response.status).json({
          error: 'UPSTREAM_ERROR',
          status: response.status,
          statusText: response.statusText,
          message: errSnippet.slice(0, 400),
          finalUrl,
        });
      }

      if (method === 'HEAD') {
        return res.status(200).json({ ok: true, status: response.status, contentType, finalUrl });
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      res.setHeader('Content-Type', contentType);
      res.status(200).send(buffer);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'NETWORK_ERROR';
      const status =
        code === 'INVALID_URL' || code === 'INVALID_PROTOCOL' || code === 'BLOCKED_HOST' ? 400 : 502;
      return res.status(status).json({
        error: code,
        message:
          code === 'BLOCKED_HOST'
            ? 'Private or local network addresses are not permitted.'
            : code === 'INVALID_URL' || code === 'INVALID_PROTOCOL'
              ? 'Please enter a valid http:// or https:// URL.'
              : 'Unable to reach the remote data source.',
      });
    }
  });

  // Serve replaceable SVG icons folder in both dev & production
  const iconsDir = path.resolve(__dirname, 'icons');
  if (fs.existsSync(iconsDir)) {
    app.use('/icons', express.static(iconsDir));
  }

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    // Express 4 syntax: send index.html for any unmatched route (SPA fallback)
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
