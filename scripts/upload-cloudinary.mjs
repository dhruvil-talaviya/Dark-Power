#!/usr/bin/env node
/**
 * Cloudinary Upload Helper for Dark Power Chocolate
 * -------------------------------------------------
 * Uploads all assets from ./cloudinary-assets/ to your Cloudinary account
 * using `cloudinary` (already installed in ./backend/node_modules) and
 * optionally replaces the base64 data URIs inside ./dark-power-chocolate.html
 * with CDN URLs (f_auto,q_auto).
 *
 * Usage:
 *   CLOUDINARY_CLOUD_NAME=your_cloud \
 *   CLOUDINARY_API_KEY=your_key \
 *   CLOUDINARY_API_SECRET=your_secret \
 *   node scripts/upload-cloudinary.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { v2: cloudinary } = require('../backend/node_modules/cloudinary');

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
const folder = process.env.CLOUDINARY_FOLDER || 'dark-power-chocolate';

if (!cloudName || !apiKey || !apiSecret) {
  console.error(
    'Missing Cloudinary credentials. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
  );
  process.exit(1);
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

const assetsDir = path.resolve(process.cwd(), 'cloudinary-assets');
const htmlPath = path.resolve(process.cwd(), 'dark-power-chocolate.html');

async function main() {
  const files = fs
    .readdirSync(assetsDir)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f));

  const uploadedUrls = {};

  for (const file of files) {
    const key = path.basename(file, path.extname(file));
    const fullPath = path.join(assetsDir, file);
    const res = await cloudinary.uploader.upload(fullPath, {
      folder,
      public_id: key,
      overwrite: true,
      resource_type: 'image',
    });

    const cdnUrl = res.secure_url.replace('/upload/', '/upload/f_auto,q_auto/');
    uploadedUrls[key] = cdnUrl;
    console.log(`Uploaded ${key}: ${cdnUrl}`);
  }

  if (fs.existsSync(htmlPath)) {
    let html = fs.readFileSync(htmlPath, 'utf8');
    const markerStart = '// CLOUDINARY_ASSETS_JSON_START';
    const markerEnd = '// CLOUDINARY_ASSETS_JSON_END';
    const sIdx = html.indexOf(markerStart);
    const eIdx = html.indexOf(markerEnd);

    if (sIdx !== -1 && eIdx !== -1) {
      const replacement =
        `${markerStart}\n` +
        `      cloudinaryCloudName: ${JSON.stringify(cloudName)},\n` +
        `      useCloudinary: true,\n` +
        `      cdnUrls: ${JSON.stringify(uploadedUrls, null, 8).replace(/\n/g, '\n      ')},\n` +
        `      `;
      html = html.slice(0, sIdx) + replacement + html.slice(eIdx);
      fs.writeFileSync(htmlPath, html, 'utf8');
      console.log(`\nUpdated ${htmlPath} with live Cloudinary CDN URLs.`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
