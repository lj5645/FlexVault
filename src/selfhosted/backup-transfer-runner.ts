// Local (self-hosted) implementation of the Cloudflare Durable Object
// BACKUP_TRANSFER_RUNNER binding. The transfer protocol itself lives in shared
// code (src/services/backup-uploader.ts + src/durable/backup-transfer-runner.ts)
// and only uses Web APIs, so self-hosted mode runs the same
// BackupTransferRunner in-process instead of returning the 501 stub.
//
// This enables manual and scheduled WebDAV/S3 backups, remote backup browsing
// and remote attachment restore in self-hosted mode.
//
// DurableObjectState is reduced to what the runner actually uses:
// `state.storage` get/put/delete on a single key as a backup job lease. On
// Cloudflare the lease prevents concurrent Durable Object invocations; here the
// in-memory Map gives the same single-process lease semantics (the self-hosted
// server is one Node process).

import { BackupTransferRunner } from '../durable/backup-transfer-runner';

class JobLeaseStorage {
  private readonly store = new Map<string, unknown>();

  async get<T>(key: string): Promise<T | undefined> {
    return this.store.get(key) as T | undefined;
  }

  async put<T>(key: string, value: T): Promise<void> {
    this.store.set(key, value);
  }

  async delete(key: string): Promise<boolean> {
    return this.store.delete(key);
  }
}

class RunnerStateShim {
  readonly storage = new JobLeaseStorage();
}

interface Fetchable {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export class BackupTransferRunnerLocal {
  private runner: BackupTransferRunner | null = null;

  constructor(private readonly env: unknown) {}

  idFromName(name: string): { name: string } {
    return { name };
  }

  get(_id: { name: string }): Fetchable {
    return {
      fetch: (input, init) => {
        const request = input instanceof Request ? input : new Request(input, init);
        if (!this.runner) {
          this.runner = new BackupTransferRunner(
            new RunnerStateShim() as never,
            this.env as never
          );
        }
        return this.runner.fetch(request);
      },
    };
  }
}
