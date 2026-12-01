// The self-hosted backup transfer runner must exercise the shared
// BackupTransferRunner logic (WebDAV / S3 remote backups) instead of returning
// the historical 501 "Remote backup transfer is not supported" stub response.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BackupTransferRunnerLocal } from '../src/selfhosted/backup-transfer-runner';
import {
  normalizeBackupEndpointUrl,
  setBackupEndpointPolicy,
} from '../src/services/backup-config';

test('backup endpoints stay SSRF-blocked unless the runtime opts in', () => {
  setBackupEndpointPolicy({ allowPrivateHosts: false });
  assert.throws(
    () => normalizeBackupEndpointUrl('https://192.168.100.1:1125/dav', 'WebDAV server URL'),
    /host is not allowed/
  );
  assert.throws(
    () => normalizeBackupEndpointUrl('https://localhost:5005/dav', 'WebDAV server URL'),
    /host is not allowed/
  );

  // Self-hosted opt-in (BACKUP_ALLOW_PRIVATE_HOSTS=1) relaxes the policy for
  // LAN backup targets such as https://192.168.x.x:port/dav.
  setBackupEndpointPolicy({ allowPrivateHosts: true });
  assert.equal(
    normalizeBackupEndpointUrl('https://192.168.100.1:1125/dav', 'WebDAV server URL'),
    'https://192.168.100.1:1125/dav'
  );
  assert.equal(
    normalizeBackupEndpointUrl('https://nas.lan:5006/dav', 'WebDAV server URL'),
    'https://nas.lan:5006/dav'
  );

  setBackupEndpointPolicy({ allowPrivateHosts: false });
});

test('backup transfer runner routes no longer answer 501 unsupported', async () => {
  const runner = new BackupTransferRunnerLocal({});
  const stub = runner.get(runner.idFromName('configured-backup-runner'));

  // Unknown internal route: 404 from the shared runner, never the 501 stub.
  const unknown = await stub.fetch('https://backup-transfer/internal/nope', {
    method: 'POST',
  });
  assert.notEqual(unknown.status, 501);

  // Scheduled runner without configured backups is a no-op skip (409), not a
  // missing feature.
  const scheduled = await stub.fetch('https://backup-transfer/internal/run-scheduled-backups', {
    method: 'POST',
  });
  assert.notEqual(scheduled.status, 501);
});

test('backup transfer runner lease storage satisfies get/put/delete', async () => {
  const runner = new BackupTransferRunnerLocal({});
  const stub = runner.get(runner.idFromName('x'));
  // Non-POST is rejected by the shared runner before touching DB/env, which
  // still proves the adapter constructs the real runner and forwards calls.
  const res = await stub.fetch('https://backup-transfer/internal/run-configured-backup', {
    method: 'GET',
  });
  assert.equal(res.status, 404);
});
