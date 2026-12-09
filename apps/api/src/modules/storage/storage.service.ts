import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { env } from '../../config/env';

const KEY_RE = /^(public|private)\/[a-z0-9/_-]+\.[a-z0-9]{2,5}$/i;
const MIME: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', pdf: 'application/pdf',
};

/**
 * Almacenamiento de archivos, separado en "public/" (fotos servidas vía /api/v1/media) y
 * "private/" (documentos, solo vía endpoints autorizados). Dos drivers con la misma interfaz:
 *  - local (por defecto): disco en STORAGE_DIR. Sirve para desarrollo y un solo servidor.
 *  - s3: Amazon S3, Cloudflare R2, MinIO o compatible. El bucket debe ser PRIVADO: la API
 *    sigue sirviendo los archivos, así los permisos de "private/" no dependen del bucket.
 * Ver ADR-0006.
 */
@Injectable()
export class StorageService {
  private readonly log = new Logger('Storage');
  private s3?: S3Client;

  private validKey(key: string) {
    if (!KEY_RE.test(key) || key.includes('..')) throw new NotFoundException('Archivo no encontrado');
    return key;
  }

  private root() {
    return path.resolve(env().STORAGE_DIR);
  }

  private localPath(key: string) {
    const full = path.resolve(this.root(), this.validKey(key));
    if (!full.startsWith(this.root() + path.sep)) throw new NotFoundException('Archivo no encontrado');
    return full;
  }

  private client() {
    if (!this.s3) {
      const e = env();
      this.s3 = new S3Client({
        region: e.S3_REGION,
        endpoint: e.S3_ENDPOINT || undefined,
        forcePathStyle: Boolean(e.S3_ENDPOINT),
        credentials: { accessKeyId: e.S3_ACCESS_KEY_ID, secretAccessKey: e.S3_SECRET_ACCESS_KEY },
      });
    }
    return this.s3;
  }

  private objectKey(key: string) {
    return `${env().S3_PREFIX}${this.validKey(key)}`;
  }

  get driver() {
    return env().STORAGE_DRIVER;
  }

  async put(key: string, data: Buffer) {
    const sha256 = createHash('sha256').update(data).digest('hex');
    if (this.driver === 's3') {
      const ext = key.split('.').pop()?.toLowerCase() ?? '';
      await this.client().send(new PutObjectCommand({
        Bucket: env().S3_BUCKET, Key: this.objectKey(key), Body: data,
        ContentType: MIME[ext] ?? 'application/octet-stream',
        ServerSideEncryption: env().S3_ENDPOINT ? undefined : 'AES256',
      }));
      return { key, sha256 };
    }
    const full = this.localPath(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data, { mode: 0o640 });
    return { key, sha256 };
  }

  async get(key: string): Promise<Buffer> {
    try {
      if (this.driver === 's3') {
        const res = await this.client().send(new GetObjectCommand({ Bucket: env().S3_BUCKET, Key: this.objectKey(key) }));
        if (!res.Body) throw new Error('vacío');
        return Buffer.from(await res.Body.transformToByteArray());
      }
      return await fs.readFile(this.localPath(key));
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      if (this.driver === 's3' && (err as { name?: string }).name !== 'NoSuchKey') this.log.error(`Error leyendo ${key}: ${(err as Error).message}`);
      throw new NotFoundException('Archivo no encontrado');
    }
  }

  async delete(key: string) {
    if (this.driver === 's3') {
      await this.client().send(new DeleteObjectCommand({ Bucket: env().S3_BUCKET, Key: this.objectKey(key) }));
      return;
    }
    await fs.rm(this.localPath(key), { force: true });
  }

  /** Para /health/ready: comprueba que el almacenamiento responde. */
  async healthy(): Promise<boolean> {
    if (this.driver === 's3') {
      try {
        await this.client().send(new GetObjectCommand({ Bucket: env().S3_BUCKET, Key: this.objectKey('public/salud-check.txt') }));
        return true;
      } catch (err) {
        return (err as { name?: string }).name === 'NoSuchKey';
      }
    }
    try {
      await fs.mkdir(this.root(), { recursive: true });
      await fs.access(this.root());
      return true;
    } catch {
      return false;
    }
  }
}
