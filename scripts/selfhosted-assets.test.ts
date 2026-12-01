import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
  addSearchIndexHeaders,
  addTransportSecurityHeader,
  createAssetsHandler,
  loadConfigFromEnv,
  resolveAssetFilePath,
} from '../src/selfhosted/env';

async function createDist(t: TestContext): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nodewarden-assets-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));

  const dist = path.join(root, 'dist');
  await fs.mkdir(path.join(dist, 'assets'), { recursive: true });
  await fs.writeFile(path.join(dist, 'index.html'), '<!doctype html><div id="root"></div>');
  await fs.writeFile(path.join(dist, 'assets', 'app.js'), 'console.log("app")');
  await fs.writeFile(path.join(dist, 'sw.js'), 'self.addEventListener("fetch", () => {})');
  await fs.writeFile(path.join(dist, 'manifest.webmanifest'), '{"name":"FlexVault"}');
  return dist;
}

test('asset path resolution cannot escape the frontend directory', async (t) => {
  const dist = await createDist(t);
  const parent = path.dirname(dist);

  assert.equal('error' in resolveAssetFilePath(dist, '/../../etc/passwd'), true);
  assert.equal('error' in resolveAssetFilePath(dist, '/%2e%2e/%2e%2e/etc/passwd'), true);
  assert.equal('error' in resolveAssetFilePath(dist, '/index.html%00.js'), true);
  assert.equal('error' in resolveAssetFilePath(dist, '/%E0%A4%A'), true);

  // A sibling directory sharing the prefix must not be reachable either.
  const sibling = await fs.mkdtemp(path.join(parent, 'dist-evil-'));
  try {
    await fs.writeFile(path.join(sibling, 'secret.txt'), 'secret');
    assert.deepEqual(resolveAssetFilePath(dist, `/../${path.basename(sibling)}/secret.txt`), {
      error: 403,
    });
  } finally {
    await fs.rm(sibling, { recursive: true, force: true });
  }

  const allowed = resolveAssetFilePath(dist, '/assets/app.js');
  assert.ok('filePath' in allowed);
});

test('serves the SPA shell, hashed assets and the manifest with correct caching', async (t) => {
  const dist = await createDist(t);
  const assets = createAssetsHandler(dist);
  assert.ok(assets);

  const root = await assets.fetch(new Request('http://localhost/'));
  assert.equal(root.status, 200);
  assert.equal(root.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(root.headers.get('cache-control'), 'no-cache');
  assert.match(await root.text(), /id="root"/);

  const app = await assets.fetch(new Request('http://localhost/assets/app.js'));
  assert.equal(app.status, 200);
  assert.equal(app.headers.get('content-type'), 'application/javascript; charset=utf-8');
  assert.equal(app.headers.get('cache-control'), 'public, max-age=31536000, immutable');

  const serviceWorker = await assets.fetch(new Request('http://localhost/sw.js'));
  assert.equal(serviceWorker.status, 200);
  assert.equal(serviceWorker.headers.get('cache-control'), 'no-cache');

  const manifest = await assets.fetch(new Request('http://localhost/manifest.webmanifest'));
  assert.equal(manifest.status, 200);
  assert.equal(manifest.headers.get('content-type'), 'application/manifest+json; charset=utf-8');
});

test('navigation paths fall back to index.html but missing assets return 404', async (t) => {
  const dist = await createDist(t);
  const assets = createAssetsHandler(dist);
  assert.ok(assets);

  const navigation = await assets.fetch(new Request('http://localhost/vault/items'));
  assert.equal(navigation.status, 200);
  assert.match(await navigation.text(), /id="root"/);

  const missingAsset = await assets.fetch(new Request('http://localhost/assets/missing.js'));
  assert.equal(missingAsset.status, 404);
  assert.doesNotMatch(await missingAsset.text(), /id="root"/);
});

test('conditional requests return 304 with the same etag', async (t) => {
  const dist = await createDist(t);
  const assets = createAssetsHandler(dist);
  assert.ok(assets);

  const first = await assets.fetch(new Request('http://localhost/assets/app.js'));
  const etag = first.headers.get('etag');
  assert.ok(etag);

  const second = await assets.fetch(
    new Request('http://localhost/assets/app.js', { headers: { 'if-none-match': etag } })
  );
  assert.equal(second.status, 304);
  assert.equal(second.headers.get('etag'), etag);
  assert.equal(await second.text(), '');
});

test('HTML and robots.txt responses carry the noindex header, others do not', async (t) => {
  const dist = await createDist(t);
  const assets = createAssetsHandler(dist);
  assert.ok(assets);

  // Same policy as the Workers entrypoint: vault pages must never be indexed.
  const html = addSearchIndexHeaders(
    new Request('http://localhost/'),
    await assets.fetch(new Request('http://localhost/'))
  );
  assert.equal(html.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive, nosnippet');

  const robots = addSearchIndexHeaders(
    new Request('http://localhost/robots.txt'),
    new Response('User-agent: *', { headers: { 'Content-Type': 'text/plain' } })
  );
  assert.equal(robots.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive, nosnippet');

  // Non-HTML assets must pass through untouched.
  const script = await assets.fetch(new Request('http://localhost/assets/app.js'));
  const js = addSearchIndexHeaders(new Request('http://localhost/assets/app.js'), script);
  assert.equal(js.headers.get('x-robots-tag'), null);
  assert.equal(js.status, script.status);
});

test('Strict-Transport-Security is only added to HTTPS responses', () => {
  const response = new Response('ok', { status: 200, headers: { 'Content-Type': 'text/plain' } });

  const overHttps = addTransportSecurityHeader(new Request('https://vault.example.test/api/config'), response);
  assert.equal(overHttps.headers.get('strict-transport-security'), 'max-age=31536000');

  // Plain HTTP must not advertise HSTS, and the body/status must survive.
  const overHttp = addTransportSecurityHeader(new Request('http://vault.example.test/api/config'), response);
  assert.equal(overHttp.headers.get('strict-transport-security'), null);
  assert.equal(overHttp.status, 200);
});

test('the documented placeholder JWT secret is rejected at startup', () => {
  const previous = process.env.JWT_SECRET;
  try {
    process.env.JWT_SECRET = 'your-secure-jwt-secret-at-least-32-characters-long';
    assert.throws(() => loadConfigFromEnv(), /placeholder/);
  } finally {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});

test('native TLS requires both certificate and key paths', () => {
  const previous = {
    jwt: process.env.JWT_SECRET,
    cert: process.env.TLS_CERT_PATH,
    key: process.env.TLS_KEY_PATH,
    passphrase: process.env.TLS_KEY_PASSPHRASE,
  };
  try {
    process.env.JWT_SECRET = 'b'.repeat(64);
    delete process.env.TLS_KEY_PATH;
    delete process.env.TLS_KEY_PASSPHRASE;
    process.env.TLS_CERT_PATH = '/tmp/fullchain.pem';

    assert.throws(() => loadConfigFromEnv(), /TLS_CERT_PATH and TLS_KEY_PATH/);

    process.env.TLS_KEY_PATH = '/tmp/privkey.pem';
    process.env.TLS_KEY_PASSPHRASE = 'secret';
    const config = loadConfigFromEnv();
    assert.equal(config.tlsCertPath, '/tmp/fullchain.pem');
    assert.equal(config.tlsKeyPath, '/tmp/privkey.pem');
    assert.equal(config.tlsKeyPassphrase, 'secret');

    delete process.env.TLS_CERT_PATH;
    delete process.env.TLS_KEY_PATH;
    delete process.env.TLS_KEY_PASSPHRASE;
    const plain = loadConfigFromEnv();
    assert.equal(plain.tlsCertPath, undefined);
    assert.equal(plain.tlsKeyPath, undefined);
    assert.equal(plain.tlsKeyPassphrase, undefined);
  } finally {
    if (previous.jwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous.jwt;
    if (previous.cert === undefined) delete process.env.TLS_CERT_PATH;
    else process.env.TLS_CERT_PATH = previous.cert;
    if (previous.key === undefined) delete process.env.TLS_KEY_PATH;
    else process.env.TLS_KEY_PATH = previous.key;
    if (previous.passphrase === undefined) delete process.env.TLS_KEY_PASSPHRASE;
    else process.env.TLS_KEY_PASSPHRASE = previous.passphrase;
  }
});
