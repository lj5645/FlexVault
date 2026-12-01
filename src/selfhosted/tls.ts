import fs from 'fs';
import tls from 'tls';
import type { ServerOptions } from 'https';

export interface TlsSourceConfig {
  /** PEM certificate file (full chain). */
  certPath: string;
  /** PEM private key file. */
  keyPath: string;
  /** Passphrase for an encrypted private key. */
  passphrase?: string;
}

/**
 * A TLS setup problem that has already been translated into an actionable,
 * operator-facing message. The entrypoint prints the message without a stack
 * trace so the actual cause is not buried under Node internals.
 */
export class TlsConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TlsConfigError';
  }
}

type TlsFileKind = 'certificate' | 'private key';

const FILE_LABELS: Record<TlsFileKind, { zh: string; en: string }> = {
  certificate: { zh: '证书', en: 'TLS certificate' },
  'private key': { zh: '私钥', en: 'TLS private key' },
};

function readTlsFile(kind: TlsFileKind, envName: string, filePath: string): Buffer {
  try {
    return fs.readFileSync(filePath);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    const label = FILE_LABELS[kind];

    if (code === 'ENOENT') {
      throw new TlsConfigError(
        [
          `TLS 配置错误：找不到${label.zh}文件（${label.en} file not found）。`,
          `  变量 / Variable: ${envName}`,
          `  路径 / Path: ${filePath}`,
          '  处理 / Fix: 确认该路径在运行服务的环境中真实存在。Docker 部署时必须填写容器内路径，并确认证书目录已只读挂载。',
        ].join('\n')
      );
    }

    if (code === 'EACCES' || code === 'EPERM') {
      throw new TlsConfigError(
        [
          `TLS 配置错误：没有权限读取${label.zh}文件（permission denied reading ${label.en}）。`,
          `  变量 / Variable: ${envName}`,
          `  路径 / Path: ${filePath}`,
          '  处理 / Fix: 让运行服务的用户可读该文件。Docker 镜像以 UID/GID 1000 运行，可执行 chown 1000:1000 <文件>，权限建议 600 或 640，不要使用 777。',
        ].join('\n')
      );
    }

    if (code === 'EISDIR') {
      throw new TlsConfigError(
        [
          `TLS 配置错误：${envName} 指向的是目录，不是文件（path is a directory）。`,
          `  路径 / Path: ${filePath}`,
          `  处理 / Fix: 把变量改为指向实际文件，例如 fullchain.pem 或 privkey.pem。`,
        ].join('\n')
      );
    }

    throw new TlsConfigError(
      [
        `TLS 配置错误：读取${label.zh}文件失败（failed to read ${label.en}）。`,
        `  变量 / Variable: ${envName}`,
        `  路径 / Path: ${filePath}`,
        `  原始错误 / Original error: ${code ? `${code}: ` : ''}${error instanceof Error ? error.message : String(error)}`,
      ].join('\n')
    );
  }
}

/**
 * Translate an OpenSSL/Node error from TLS context creation into a message that
 * names the likely cause and the concrete fix. The original error is kept so
 * unusual failures (for example unsupported key algorithms) remain diagnosable.
 */
export function describeTlsError(
  error: unknown,
  config: Pick<TlsSourceConfig, 'certPath' | 'keyPath'>
): string {
  const code = (error as NodeJS.ErrnoException).code;
  const raw = error instanceof Error ? error.message : String(error);

  if (code === 'ERR_OSSL_X509_KEY_VALUES_MISMATCH' || /key values mismatch/i.test(raw)) {
    return [
      'TLS 配置错误：证书与私钥不匹配（certificate and private key do not match）。',
      `  证书 / Certificate: ${config.certPath}`,
      `  私钥 / Private key: ${config.keyPath}`,
      '  原因 / Cause: 两个文件不是同一套密钥对，或证书文件中的第一张证书与私钥不对应。',
      '  处理 / Fix: 使用同一套文件导出的 fullchain.pem 与 privkey.pem；证书链顺序应为「服务器证书 → 中间证书」。',
      `  原始错误 / Original error: ${raw}`,
    ].join('\n');
  }

  if (
    code === 'ERR_OSSL_BAD_DECRYPT' ||
    code === 'ERR_MISSING_PASSPHRASE' ||
    /bad decrypt|bad password read/i.test(raw)
  ) {
    return [
      'TLS 配置错误：私钥口令不正确或缺失（wrong or missing TLS_KEY_PASSPHRASE）。',
      `  私钥 / Private key: ${config.keyPath}`,
      '  原因 / Cause: 私钥已加密，但 TLS_KEY_PASSPHRASE 没有设置，或与加密时使用的口令不一致。',
      '  处理 / Fix: 设置正确的 TLS_KEY_PASSPHRASE；如果私钥未加密，请删除该变量（空值视为未设置）。',
      `  原始错误 / Original error: ${raw}`,
    ].join('\n');
  }

  if (
    code?.startsWith('ERR_OSSL_PEM') ||
    code?.startsWith('ERR_OSSL_ASN1') ||
    /pem routines|asn1|no start line|not enough data/i.test(raw)
  ) {
    return [
      'TLS 配置错误：证书或私钥不是有效的 PEM 文件（invalid PEM data）。',
      `  证书 / Certificate: ${config.certPath}`,
      `  私钥 / Private key: ${config.keyPath}`,
      '  要求 / Expected: PEM 文本格式，包含完整的 -----BEGIN CERTIFICATE----- 或 -----BEGIN ... PRIVATE KEY----- 块；不支持 DER、PFX/P12。',
      '  处理 / Fix: 重新导出 PEM 文件；证书文件应为「服务器证书 + 中间证书」的完整证书链。',
      `  原始错误 / Original error: ${raw}`,
    ].join('\n');
  }

  return [
    'TLS 配置错误：无法加载证书或私钥（failed to load TLS certificate or key）。',
    `  证书 / Certificate: ${config.certPath}`,
    `  私钥 / Private key: ${config.keyPath}`,
    `  原始错误 / Original error: ${raw}`,
  ].join('\n');
}

/**
 * Read and validate the configured certificate/key pair. Validation happens
 * before https.createServer so every setup mistake produces the same readable
 * message instead of a bare OpenSSL stack trace. The server never falls back
 * to plain HTTP when TLS is configured but invalid.
 */
export function loadTlsOptions(config: TlsSourceConfig): ServerOptions {
  const cert = readTlsFile('certificate', 'TLS_CERT_PATH', config.certPath);
  const key = readTlsFile('private key', 'TLS_KEY_PATH', config.keyPath);

  const options: ServerOptions = {
    cert,
    key,
    passphrase: config.passphrase,
    minVersion: 'TLSv1.2',
  };

  try {
    tls.createSecureContext(options);
  } catch (error) {
    throw new TlsConfigError(describeTlsError(error, config));
  }

  return options;
}
