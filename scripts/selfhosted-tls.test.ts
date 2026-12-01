import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { describeTlsError, loadTlsOptions, TlsConfigError } from '../src/selfhosted/tls';

async function createTempDir(t: TestContext): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nodewarden-tls-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

test('a missing certificate file names the variable, path and fix', async (t) => {
  const root = await createTempDir(t);

  await assert.rejects(
    async () =>
      loadTlsOptions({
        certPath: path.join(root, 'fullchain.pem'),
        keyPath: path.join(root, 'privkey.pem'),
      }),
    (error: unknown) => {
      assert.ok(error instanceof TlsConfigError);
      assert.match(error.message, /找不到证书文件/);
      assert.match(error.message, /TLS_CERT_PATH/);
      assert.match(error.message, /fullchain\.pem/);
      assert.match(error.message, /Docker 部署时必须填写容器内路径/);
      return true;
    }
  );
});

test('non-PEM files produce an actionable invalid PEM message', async (t) => {
  const root = await createTempDir(t);
  const certPath = path.join(root, 'fullchain.pem');
  const keyPath = path.join(root, 'privkey.pem');
  await fs.writeFile(certPath, 'this is not a certificate');
  await fs.writeFile(keyPath, 'this is not a private key');

  await assert.rejects(
    async () => loadTlsOptions({ certPath, keyPath }),
    (error: unknown) => {
      assert.ok(error instanceof TlsConfigError);
      assert.match(error.message, /不是有效的 PEM 文件/);
      assert.match(error.message, /BEGIN CERTIFICATE/);
      // The raw OpenSSL error is kept for unusual failures.
      assert.match(error.message, /原始错误/);
      return true;
    }
  );
});

test('certificate/key mismatch and passphrase errors are translated', () => {
  const config = { certPath: '/certs/fullchain.pem', keyPath: '/certs/privkey.pem' };

  const mismatch = describeTlsError(
    Object.assign(new Error('error:05800074:x509 certificate routines::key values mismatch'), {
      code: 'ERR_OSSL_X509_KEY_VALUES_MISMATCH',
    }),
    config
  );
  assert.match(mismatch, /证书与私钥不匹配/);
  assert.match(mismatch, /fullchain\.pem/);
  assert.match(mismatch, /同一套文件导出/);

  const passphrase = describeTlsError(
    Object.assign(new Error('error:1C800064:Provider routines::bad decrypt'), {
      code: 'ERR_OSSL_BAD_DECRYPT',
    }),
    config
  );
  assert.match(passphrase, /TLS_KEY_PASSPHRASE/);
  assert.match(passphrase, /口令/);
});

test('unknown TLS errors keep the original message', () => {
  const message = describeTlsError(new Error('unsupported key algorithm'), {
    certPath: '/certs/fullchain.pem',
    keyPath: '/certs/privkey.pem',
  });
  assert.match(message, /无法加载证书或私钥/);
  assert.match(message, /unsupported key algorithm/);
});
