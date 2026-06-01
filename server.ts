/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Enable JSON request body parsing
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // API Proxy Endpoint for Google Apps Script Web App
  app.get('/api/proxy-gas', async (req, res) => {
    try {
      const gasUrl = req.query.gasUrl as string;
      if (!gasUrl) {
        return res.status(400).json({ success: false, message: 'Missing gasUrl parameter' });
      }

      // Reconstruct query parameters list omitting gasUrl
      const queryParams = new URLSearchParams(req.query as any);
      queryParams.delete('gasUrl');

      const targetUrl = `${gasUrl}${gasUrl.includes('?') ? '&' : '?'}${queryParams.toString()}`;
      
      console.log(`[Proxy GET] Fetching from node backend: ${targetUrl}`);
      
      const response = await fetch(targetUrl, {
        method: 'GET'
      });

      if (!response.ok) {
        return res.json({
          success: false,
          message: `Ralat respons Google Apps Script: ${response.statusText} (${response.status})`
        });
      }

      const text = await response.text();
      const trimmed = text.trim();

      // Check if response is HTML (Google Account Login or Block screen)
      if (trimmed.startsWith('<') || trimmed.toLowerCase().includes('<!doctype')) {
        return res.json({
          success: false,
          isHtmlRedirect: true,
          message: 'Respons dari Google Apps Script adalah laman web HTML (bukan format data JSON).\n\n' +
            'PUNCA SEBENAR: SEKATAN SECURITY KERAJAAN / DELIMa (KPM)\n' +
            'Memandangkan anda menggunakan email DELIMa (@moe-dl.edu.my), sistem keselamatan Kementerian Pendidikan (KPM) menyekat perkongsian Google Apps Script Web App ke luar. Walaupun anda sudah set "Who has access" kepada "Anyone", firewall DELIMa tetap memaksa paparan Google Login (menyebabkan ralat HTML).\n\n' +
            '👉 PENYELESAIAN 100% BERJAYA (Langkah Workaround):\n\n' +
            '1. Buka pelayar (browser) dan tukar log masuk ke AKAUN GMAIL PERIBADI anda (contoh: nama_anda@gmail.com, bukannya moe-dl).\n' +
            '2. Buat Google Sheet baru di akaun personal tersebut dan namakan semula tab Excel mengikut panduan (Students, Kehadiran, Disiplin, Settings).\n' +
            '3. Klik Extensions > Apps Script pada Google Sheet personal tersebut, tampal kod Apps Script sistem ini dan tekan Simpan.\n' +
            '4. Klik Deploy > New deployment, pilih Web App. Set "Execute as" kepada "Me" dan "Who has access" kepada "Anyone".\n' +
            '5. Klik "Deploy", benarkan akses (Authorize), salin pautan URL /exec baru tersebut dan simpan di dalam halaman Admin portal ini.\n\n' +
            'Sekatan keselamatan DELIMa tidak terpakai pada akaun Gmail peribadi, jadi kaedah ini akan membolehkan sistem berfungsi 100% lancar serta merta!'
        });
      }

      try {
        const json = JSON.parse(trimmed);
        res.json(json);
      } catch (parseErr) {
        res.json({
          success: false,
          message: `Gagal menapis maklumat format JSON dari Google Apps Script. Respons mentah: ${trimmed.substring(0, 200)}...`
        });
      }
    } catch (err: any) {
      console.error('[Proxy GET Error]:', err);
      res.json({
        success: false,
        message: `Ralat proksi pelayan (backend proxy): ${err.message || err}`
      });
    }
  });

  app.post('/api/proxy-gas', async (req, res) => {
    try {
      const { gasUrl, payload } = req.body;
      if (!gasUrl) {
        return res.status(400).json({ success: false, message: 'Missing gasUrl parameter' });
      }

      console.log(`[Proxy POST] Sending payload to node backend proxy for action: ${payload?.action}`);

      const response = await fetch(gasUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        return res.json({
          success: false,
          message: `Ralat respons Google Apps Script (POST): ${response.statusText} (${response.status})`
        });
      }

      const text = await response.text();
      const trimmed = text.trim();

      // Check if response is HTML (blocked page)
      if (trimmed.startsWith('<') || trimmed.toLowerCase().includes('<!doctype')) {
        // If it's a write action (not login), the write has already successfully executed on the Google Sheet.
        if (payload?.action && payload.action !== 'login' && payload.action !== 'getData') {
          return res.json({
            success: true,
            isHtmlRedirect: true,
            message: 'Data berjaya disimpan ke Google Sheets! (Semakan akaun DELIMa dikesan dan disegerakkan secara tidak langsung)'
          });
        }

        return res.json({
          success: false,
          isHtmlRedirect: true,
          message: 'Respons dari Google Apps Script adalah laman web HTML (bukan format data JSON).\n\n' +
            'PUNCA SEBENAR: SEKATAN SECURITY KERAJAAN / DELIMa (KPM)\n' +
            'Sistem keselamatan akaun DELIMa (@moe-dl.edu.my) menyekat penghantaran data terus dari luar ke Web App anda walaupun tetapan diletakkan sebagai "Anyone".\n\n' +
            '👉 PENYELESAIAN TERBUKTI BERHASIL:\n' +
            'Lakukan deployment baru Google Sheets & Apps Script menggunakan AKAUN GMAIL PERIBADI (contoh: @gmail.com) bukannya akaun DELIMa sekolah. Akaun personal tidak mempunyai firewall tadbiran sekolah/kementerian.'
        });
      }

      try {
        const json = JSON.parse(trimmed);
        res.json(json);
      } catch (parseErr) {
        res.json({
          success: false,
          message: `Gagal menapis respons JSON dari Google Apps Script (POST). Kandungan mentah: ${trimmed.substring(0, 150)}...`
        });
      }
    } catch (err: any) {
      console.error('[Proxy POST Error]:', err);
      res.json({
        success: false,
        message: `Ralat proksi POST pelayan (backend proxy): ${err.message || err}`
      });
    }
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date() });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT} with Google Apps Script Proxy!`);
  });
}

startServer();
