import { Request, Response, NextFunction } from 'express';
import zlib from 'node:zlib';

const COMPRESS_THRESHOLD_BYTES = 1024;
const COMPRESSIBLE_RE = /^(?:text\/|application\/(?:json|javascript|xml|csv))/i;

/**
 * Lightweight zero-dependency gzip compression middleware for JSON and text API responses.
 */
export function gzipCompression(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'HEAD') {
    next();
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!/\bgzip\b/i.test(acceptEncoding)) {
    next();
    return;
  }

  const originalSend = res.send.bind(res);
  res.send = function compressedSend(body?: unknown): Response {
    if (res.headersSent || res.getHeader('Content-Encoding')) {
      return originalSend(body);
    }

    const cacheControl = String(res.getHeader('Cache-Control') || '');
    if (/no-transform/i.test(cacheControl)) {
      return originalSend(body);
    }

    const contentType = String(res.getHeader('Content-Type') || '');
    let payload: Buffer | null = null;

    if (typeof body === 'string') {
      if (!contentType || COMPRESSIBLE_RE.test(contentType)) {
        payload = Buffer.from(body);
      }
    } else if (Buffer.isBuffer(body)) {
      if (COMPRESSIBLE_RE.test(contentType)) {
        payload = body;
      }
    } else if (body && typeof body === 'object') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      payload = Buffer.from(JSON.stringify(body));
    }

    if (!payload || payload.length < COMPRESS_THRESHOLD_BYTES) {
      return originalSend(body);
    }

    zlib.gzip(payload, { level: zlib.constants.Z_BEST_SPEED }, (err, compressed) => {
      if (err || res.headersSent) {
        originalSend(body);
        return;
      }
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.removeHeader('Content-Length');
      res.setHeader('Content-Length', String(compressed.length));
      originalSend(compressed);
    });

    return res;
  };

  next();
}
