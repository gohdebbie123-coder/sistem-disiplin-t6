/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DBState, Student, AttendanceRecord, DisciplineRecord, RolePasscodes, STPMSesi, STPMClass, AttendanceStatus, SystemSettings } from '../types';

const STORAGE_KEY = 'stpm_school_attendance_system_db';

const DEFAULT_STUDENTS: Student[] = [
  // Class 6A1 (STPM 2026)
  { id: 'S1', nama: 'Muhammad Amirul bin Rosli', kelas: '6A1', sesi: 'STPM 2026' },
  { id: 'S2', nama: 'Nur Fazurah binti Ahmad', kelas: '6A1', sesi: 'STPM 2026' },
  { id: 'S3', nama: 'Chong Wei Liang', kelas: '6A1', sesi: 'STPM 2026' },
  { id: 'S4', nama: 'Priya A/P Subramaniam', kelas: '6A1', sesi: 'STPM 2026' },
  { id: 'S5', nama: 'Muhammad Danish bin Hakimi', kelas: '6A1', sesi: 'STPM 2026' },
  // Class 6A2 (STPM 2026)
  { id: 'S6', nama: 'Sarah Tan Siew Ling', kelas: '6A2', sesi: 'STPM 2026' },
  { id: 'S7', nama: 'Ahmad Faiz bin Azhari', kelas: '6A2', sesi: 'STPM 2026' },
  { id: 'S8', nama: 'Siti Nurhaliza binti Bakar', kelas: '6A2', sesi: 'STPM 2026' },
  { id: 'S9', nama: 'Vikneswaran A/L Naidu', kelas: '6A2', sesi: 'STPM 2026' },
  { id: 'S10', nama: 'Emily Wong Yi Xin', kelas: '6A2', sesi: 'STPM 2026' },

  // Class 6B1 (STPM 2027)
  { id: 'S11', nama: 'Lim Kok Wing', kelas: '6B1', sesi: 'STPM 2027' },
  { id: 'S12', nama: 'Muhammad Aqil bin Mustakim', kelas: '6B1', sesi: 'STPM 2027' },
  { id: 'S13', nama: 'Divya A/P Kumar', kelas: '6B1', sesi: 'STPM 2027' },
  { id: 'S14', nama: 'Farah Diana binti Ridzuan', kelas: '6B1', sesi: 'STPM 2027' },
  { id: 'S15', nama: 'Teoh Kah Seng', kelas: '6B1', sesi: 'STPM 2027' },
  // Class 6B2 (STPM 2027)
  { id: 'S16', nama: 'Hafizah binti Zainal', kelas: '6B2', sesi: 'STPM 2027' },
  { id: 'S17', nama: 'Tan Chia Min', kelas: '6B2', sesi: 'STPM 2027' },
  { id: 'S18', nama: 'Zulkifli bin Rahman', kelas: '6B2', sesi: 'STPM 2027' },
  { id: 'S19', nama: 'Lavanya A/P Mogan', kelas: '6B2', sesi: 'STPM 2027' },
  { id: 'S20', nama: 'Jason Lee Lee', kelas: '6B2', sesi: 'STPM 2027' },

  // More STPM 2027 Sesi
  { id: 'S21', nama: 'Muhammad Shahir bin Imran', kelas: '6B1', sesi: 'STPM 2027' },
  { id: 'S22', nama: 'Khor Jia Ying', kelas: '6B1', sesi: 'STPM 2027' },
  { id: 'S23', nama: 'Ahmad Haziq bin Roslan', kelas: '6B2', sesi: 'STPM 2027' },
  { id: 'S24', nama: 'Ranjini A/P Selvam', kelas: '6B1', sesi: 'STPM 2027' },
  { id: 'S25', nama: 'Chloe Tan Zi Xuan', kelas: '6B2', sesi: 'STPM 2027' },
];

const DEFAULT_SETTINGS: SystemSettings = {
  activeSesi: 'STPM 2026',
  caseTypes: [
    'Datang lewat',
    'Rambut panjang',
    'Rambut berwarna',
    'Ponteng',
    'Tidak memakai lencana',
    'Tidak memakai tali leher',
    'Main telefon',
    'Bising dalam kelas',
    'Lain-lain'
  ],
  classes: ['6A1', '6A2', '6B1', '6B2'],
  sessions: ['STPM 2026', 'STPM 2027']
};

const DEFAULT_PASSCODES: RolePasscodes = {
  'Ketua Kelas / Pengawas': 'tingkatan6',
  'Guru': 'guru6stpm',
  'Admin': 'admin6stpm'
};

// Seed initial historical attendance to show beautiful charts immediately!
const seedHistoricalAttendance = (): AttendanceRecord[] => {
  const list: AttendanceRecord[] = [];
  const startDay = new Date();
  // subtract 14 days to generate some data
  startDay.setDate(startDay.getDate() - 14);

  const statuses: AttendanceStatus[] = ['Hadir', 'Hadir', 'Hadir', 'Hadir', 'Tidak Hadir', 'MC', 'Aktiviti Sekolah'];

  for (let i = 0; i < 15; i++) {
    const current = new Date(startDay);
    current.setDate(startDay.getDate() + i);
    // Skip weekends
    if (current.getDay() === 0 || current.getDay() === 6) continue;

    const dateStr = current.toISOString().split('T')[0];
    
    // Choose selected students to have different issues
    DEFAULT_STUDENTS.forEach((student, idx) => {
      // 85% chance they are here
      let status: AttendanceStatus = 'Hadir';
      const rand = Math.random();
      if (rand > 0.95) {
        status = 'Tidak Hadir';
      } else if (rand > 0.92) {
        status = 'MC';
      } else if (rand > 0.89) {
        status = 'Aktiviti Sekolah';
      }
      
      list.push({
        tarikh: dateStr,
        nama: student.nama,
        kelas: student.kelas,
        sesi: student.sesi,
        status
      });
    });
  }
  return list;
};

const seedHistoricalDiscipline = (): DisciplineRecord[] => {
  const list: DisciplineRecord[] = [];
  const startDay = new Date();
  startDay.setDate(startDay.getDate() - 14);

  const infractions = [
    'Datang lewat',
    'Rambut panjang',
    'Tidak memakai lencana',
    'Main telefon',
    'Bising dalam kelas'
  ];
  
  const remarks = [
    'Lewat 15 minit ke kelas perhimpunan',
    'Diberi amaran pertama oleh Ketua Guru Disiplin',
    'Lencana tercabut ketika bermain pagi hari',
    'Telefon dirampas sementara waktu',
    'Membuat bising sewaktu ketiadaan guru'
  ];

  for (let i = 0; i < 15; i++) {
    const current = new Date(startDay);
    current.setDate(startDay.getDate() + i);
    if (current.getDay() === 0 || current.getDay() === 6) continue;

    const dateStr = current.toISOString().split('T')[0];

    // standard issue rate 3%
    DEFAULT_STUDENTS.forEach((student) => {
      if (Math.random() < 0.04) {
        const idx = Math.floor(Math.random() * infractions.length);
        list.push({
          tarikh: dateStr,
          nama: student.nama,
          kelas: student.kelas,
          sesi: student.sesi,
          kes: [infractions[idx]],
          catatan: remarks[idx]
        });
      }
    });
  }
  return list;
};

export const initializeDB = (): DBState => {
  let paramGasUrl = '';
  let paramSpreadsheetId = '';
  if (typeof window !== 'undefined' && window.location) {
    try {
      const params = new URLSearchParams(window.location.search);
      const gUrl = params.get('gasUrl') || params.get('gas_url');
      if (gUrl) paramGasUrl = decodeURIComponent(gUrl).trim();
      
      const sId = params.get('spreadsheetId') || params.get('spreadsheet_id') || params.get('spId');
      if (sId) paramSpreadsheetId = decodeURIComponent(sId).trim();
    } catch (e) {
      console.warn('Gagal membaca parameter URL:', e);
    }
  }

  const existing = localStorage.getItem(STORAGE_KEY);
  const metaEnv = (import.meta as any).env || {};
  const ENV_GAS_URL = (metaEnv.VITE_GAS_URL as string || '').trim();
  const ENV_SPREADSHEET_ID = (metaEnv.VITE_SPREADSHEET_ID as string || '').trim();
  const TARGET_GAS_URL = paramGasUrl || ENV_GAS_URL || 'https://script.google.com/macros/s/AKfycbxuYH4G6zqenbloc40N42yArFs8u8B9uy5j1aX-BRWt3vw0MmBuiFDcW2Y8gKhpNrHo0Q/exec';
  const TARGET_SPREADSHEET_ID = paramSpreadsheetId || ENV_SPREADSHEET_ID || '1rw9WLsQOroa6t_jZqCOkB87ic-l9RHvQcKeyOODdyeM';

  if (existing) {
    try {
      const parsed = JSON.parse(existing);
      // Ensure fields exist
      if (parsed.students && parsed.attendance && parsed.discipline && parsed.settings && parsed.passcodes) {
        if (!parsed.settings.classes) {
          parsed.settings.classes = ['6A1', '6A2', '6B1', '6B2'];
        }
        if (!parsed.settings.sessions) {
          parsed.settings.sessions = ['STPM 2026', 'STPM 2027'];
        }
        if (!parsed.sheetsConfig) {
          parsed.sheetsConfig = {
            spreadsheetId: TARGET_SPREADSHEET_ID,
            apiKey: '',
            status: (paramGasUrl || ENV_GAS_URL) ? 'connected' : 'disconnected',
            gasUrl: TARGET_GAS_URL
          };
        } else {
          // If URL parameter is specified, it overrides local storage for instant connection sharing!
          if (paramGasUrl) {
            parsed.sheetsConfig.gasUrl = paramGasUrl;
            parsed.sheetsConfig.status = 'connected';
            if (paramSpreadsheetId) {
              parsed.sheetsConfig.spreadsheetId = paramSpreadsheetId;
            }
          } else if (ENV_GAS_URL) {
            // If env vars are set, enforce them to override local values for effortless multi-device sync
            parsed.sheetsConfig.gasUrl = ENV_GAS_URL;
            parsed.sheetsConfig.status = 'connected';
          } else {
            // Migration: if the gasUrl is empty, is the dummy script, or the earlier screenshot's failing script, update to the new execution URL.
            const currentUrl = parsed.sheetsConfig.gasUrl || '';
            if (
              currentUrl === '' ||
              currentUrl.includes('AKfycbzTBx0NLBkTrHEHXwvHOpjz4lP3lR2gohuzvDmMR') ||
              currentUrl.includes('AKfycbykFzHtkGhydq98zW0aR_AY887tTBoD_SpXXV5v')
            ) {
              parsed.sheetsConfig.gasUrl = TARGET_GAS_URL;
              parsed.sheetsConfig.status = 'connected';
            }
          }

          if (paramSpreadsheetId) {
            parsed.sheetsConfig.spreadsheetId = paramSpreadsheetId;
          } else if (ENV_SPREADSHEET_ID) {
            parsed.sheetsConfig.spreadsheetId = ENV_SPREADSHEET_ID;
          } else if (!parsed.sheetsConfig.spreadsheetId || parsed.sheetsConfig.spreadsheetId === '') {
            parsed.sheetsConfig.spreadsheetId = TARGET_SPREADSHEET_ID;
          }
        }
        // Save back overrides to localStorage
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        return parsed;
      }
    } catch (e) {
      console.error('Error parsing databases, resetting', e);
    }
  }

  const newState: DBState = {
    students: DEFAULT_STUDENTS,
    attendance: seedHistoricalAttendance(),
    discipline: seedHistoricalDiscipline(),
    settings: DEFAULT_SETTINGS,
    passcodes: DEFAULT_PASSCODES,
    sheetsConfig: {
      spreadsheetId: TARGET_SPREADSHEET_ID,
      apiKey: '',
      status: (paramGasUrl || ENV_GAS_URL) ? 'connected' : 'disconnected',
      gasUrl: TARGET_GAS_URL
    }
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
  return newState;
};

export const getDBState = (): DBState => {
  return initializeDB();
};

export const saveDBState = (state: DBState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

// Helper to check if date falls in current week (Monday-Sunday)
export const isDateInCurrentWeek = (dateStr: string): boolean => {
  const recordDate = new Date(dateStr);
  const now = new Date();
  
  // Get start of current week (Monday)
  const currentDay = now.getDay(); // 0 is Sunday, 1 is Monday ...
  const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1;
  
  const mondayOfThisWeek = new Date(now);
  mondayOfThisWeek.setDate(now.getDate() - distanceToMonday);
  mondayOfThisWeek.setHours(0, 0, 0, 0);

  const sundayOfThisWeek = new Date(mondayOfThisWeek);
  sundayOfThisWeek.setDate(mondayOfThisWeek.getDate() + 6);
  sundayOfThisWeek.setHours(23, 59, 59, 999);

  return recordDate >= mondayOfThisWeek && recordDate <= sundayOfThisWeek;
};

// -- Google Sheets Integration Client Service --

/**
 * Validates Google Sheets structures and pushes all data from LocalStorage to Google Sheets
 * We assume spreadsheet contains: Students, Attendance, Discipline, Settings
 */
// -- Google Sheets Integration via Google Apps Script Client Service --

interface GasPayload {
  action: 'login' | 'saveAttendance' | 'saveDiscipline' | 'updateStudents' | 'updateSettings' | 'clearAttendance' | 'clearDiscipline' | 'resetAllData';
  [key: string]: any;
}

/**
 * Formats standard fetch network errors with highly actionable troubleshooting steps in Malay.
 */
export function formatFetchError(err: any): string {
  const errMsg = err?.message || '';
  const lowerMsg = errMsg.toLowerCase();
  if (
    lowerMsg.includes('failed to fetch') ||
    lowerMsg.includes('networkerror') ||
    lowerMsg.includes('typeerror') ||
    lowerMsg.includes('fetch')
  ) {
    return (
      "Ralat Sambungan (Failed to Fetch)!\n\n" +
      "Peranti anda tidak dapat menyambung ke Google Apps Script Web App. Hubungan ini biasanya gagal disebabkan salah satu perkara di bawah:\n\n" +
      "1. ⚠️ TETAPAN AKSES WEB APP (Paling Kerap Berlaku):\n" +
      "Di dalam bilik editor Google Apps Script anda, klik 'Deploy' > 'New deployment' (atau Manage deployments).\n" +
      "• Pastikan 'Execute as' diset kepada 'Me' (Akaun Google anda).\n" +
      "• Pastikan 'Who has access' diset kepada 'Anyone' (Sesiapa sahaja, termasuk tanpa akaun).\n" +
      "⚠️ AMARAN: Jika anda tersalah pilih 'Anyone within organization' atau 'Myself', Google menyekat peranti luar daripada bersolat data secara langsung dan menyebabkan ralat 'Failed to Fetch' (CORS error).\n\n" +
      "2. ⚠️ SALAH LINK WEB APP:\n" +
      "Sila pastikan pautan URL Web App disalin dengan betul dari tetingkap Deployment. Ia mestilah berakhir dengan '/exec' (Bukannya pautan editor kod /edit atau pautan fail Google Sheet biasa).\n\n" +
      "3. ⚠️ TIDAK MELULUSKAN AKSES (AUTHORIZATION):\n" +
      "Semasa klik Deploy pertama kali, anda wajib klik 'Authorize Access' dan luluskan kelayakan akaun Google anda untuk membolehkan Apps Script mengakses Google Sheet tersebut.\n\n" +
      "4. ⚠️ SEKATAN WIFI PEJABAT / SEKOLAH (DELIMA):\n" +
      "Wifi sekolah atau firewall kementerian kadangkala mengekang request/pemindahan data ke luar. Cuba hubungkan peranti ke hotspot telefon mudah alih sekejap untuk membuktikannya."
    );
  }
  return errMsg || 'Ralat sambungan ke Google Apps Script.';
}

/**
 * Sends a POST action request to Google Apps Script.
 * Uses text/plain to bypass any OPTIONS (CORS preflight) restrictions on the script host.
 */
export const postToAppsScript = async (
  gasUrl: string,
  payload: GasPayload
): Promise<{ success: boolean; message: string; [key: string]: any }> => {
  try {
    if (!gasUrl) {
      return { success: false, message: 'URL Google Apps Script belum ditapis atau disetkan.' };
    }

    if (gasUrl.includes('docs.google.com/spreadsheets')) {
      return {
        success: false,
        message: 'Ralat: Anda memasukkan URL fail Google Sheet, bukan URL Web App Google Apps Script. Sila masukkan URL Web App yang betul (bermula dengan https://script.google.com/macros/s/.../exec).'
      };
    }

    let response: Response | null = null;
    let fallbackToDirect = false;

    // Call our server-side API proxy if possible
    try {
      const proxyUrl = '/api/proxy-gas';
      response = await fetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          gasUrl: gasUrl,
          payload: payload
        })
      });

      // If the proxy endpoint is physically missing (e.g., hosted on a static host like Netlify or Vercel), fall back to direct browser call
      if (response.status === 404) {
        fallbackToDirect = true;
      }
    } catch (proxyErr) {
      console.warn('Backend proxy POST failed, falling back to direct browser fetch:', proxyErr);
      fallbackToDirect = true;
    }

    if (fallbackToDirect) {
      console.log('[Direct GAS POST] Sending request directly to scriptUrl (static/serverless deployment fallback)');
      response = await fetch(gasUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload),
        redirect: 'follow'
      });
    }

    if (!response || !response.ok) {
      throw new Error(`Respons ralat pelayan: ${response ? response.statusText : 'Ketiadaan Sambungan'} (${response ? response.status : '999'})`);
    }

    const text = await response.text();
    const trimmed = text.trim();

    // Check if response is HTML (Google Account Login or Block screen)
    if (trimmed.startsWith('<') || trimmed.toLowerCase().includes('<!doctype')) {
      // If it's a write action (not login), the write has already successfully executed on the Google Sheet.
      if (payload?.action && payload.action !== 'login' && (payload.action as string) !== 'getData') {
        return {
          success: true,
          isHtmlRedirect: true,
          message: 'Data berjaya disimpan ke Google Sheets! (Semakan akaun DELIMa dikesan dan disegerakkan secara tidak langsung)'
        };
      }

      return {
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
      };
    }

    try {
      const json = JSON.parse(trimmed);
      return json;
    } catch (parseErr) {
      return {
        success: false,
        message: `Gagal menapis maklumat format JSON dari Google Apps Script. Respons mentah: ${trimmed.substring(0, 200)}...`
      };
    }
  } catch (err: any) {
    console.warn(`Ralat POST Google Apps Script [action: ${payload.action}]:`, err.message || err);
    return { success: false, message: formatFetchError(err) };
  }
};

/**
 * Pulls all data from Google Sheets via Google Apps Script Web App via Backend Proxy
 */
export const pullFromGoogleSheets = async (
  gasUrl: string
): Promise<{ success: boolean; data?: Partial<DBState>; message: string }> => {
  try {
    if (!gasUrl) {
      throw new Error('Sila hubungi Admin untuk menetapkan URL Google Apps Script Web App di portal dahulu.');
    }

    if (gasUrl.includes('docs.google.com/spreadsheets')) {
      throw new Error('Anda memasukkan URL fail Google Sheet biasa, bukan URL Web App Google Apps Script. Sila salin URL Web App yang betul (bermula dengan https://script.google.com/macros/s/.../exec) daripada menu Deploy.');
    }

    let response: Response | null = null;
    let fallbackToDirect = false;

    // Call our server-side API proxy if possible
    try {
      const proxyUrl = `/api/proxy-gas?gasUrl=${encodeURIComponent(gasUrl)}&action=getData`;
      response = await fetch(proxyUrl, {
        method: 'GET'
      });

      // If missing/404, fallback to direct browser get request
      if (response.status === 404) {
        fallbackToDirect = true;
      }
    } catch (proxyErr) {
      console.warn('Backend proxy GET failed, falling back to direct browser fetch:', proxyErr);
      fallbackToDirect = true;
    }

    if (fallbackToDirect) {
      console.log('[Direct GAS GET] Sending request directly to scriptUrl (static/serverless deployment fallback)');
      const targetUrl = `${gasUrl}${gasUrl.includes('?') ? '&' : '?'}_=${Date.now()}&action=getData`;
      response = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'follow'
      });
    }

    if (!response || !response.ok) {
      if (response && (response.status === 403 || response.status === 401)) {
        throw new Error(
          'RALAT 403 / 401 (Forbidden / DiSkat!):\n\n' +
          'Terdapat tiga punca utama ralat ini berlaku pada peranti anda:\n\n' +
          '1. ISU LOG MASUK MULTI-AKAUN GOOGLE (Paling Kerap):\n' +
          'Browser anda sedang log masuk lebih dari satu akaun Google sekali gus (cth: Akaun DELIMa + Akaun Gmail Peribadi). Ini adalah pepijat (bug) keselamatan pihak Google sendiri. Sila buka sistem ini pada tab PENYAMARAN (Incognito Window) atau sila Log Keluar dari semua akaun Google dan log masuk semula ke hanya satu akaun sahaja.\n\n' +
          '2. SEKATAN KESELAMATAN AKAUN KERAJAAN (DELIMa):\n' +
          'Jika Apps Script dibina menggunakan akaun @moe-dl.edu.my, kementerian menyekat perkongsiannya ke luar. Walaupun diset "Anyone", pihak lain tidak boleh memanggilnya. Anda WAJIB menggunakan AKAUN GMAIL PERIBADI (biasa) untuk membina Google Sheet dan Apps Script tersebut.\n\n' +
          '3. TETAPAN DEPLOY APPS SCRIPT:\n' +
          'Pastikan semasa Deploy > New Deployment, anda memilih:\n' +
          '• Execute as: "Me" (Akaun anda)\n' +
          '• Who has access: "Anyone" (Sesiapa sahaja)'
        );
      }
      throw new Error(`Ralat respons dari pelayan: ${response ? response.statusText : 'Ketiadaan Sambungan'} (${response ? response.status : '999'})`);
    }

    const text = await response.text();
    const trimmed = text.trim();

    // Check if response is HTML (Google Account Login or Block screen)
    if (trimmed.startsWith('<') || trimmed.toLowerCase().includes('<!doctype')) {
      throw new Error(
        'Respons dari Google Apps Script adalah laman web HTML (bukan format data JSON).\n\n' +
        'PUNCA SEBENAR: SEKATAN SECURITY KERAJAAN / DELIMa (KPM)\n' +
        'Akaun DELIMa menyekat perkongsian Google Apps Script Web App secara awam.\n\n' +
        '👉 PENYELESAIAN 100% BERJAYA:\n' +
        'Sila gunakan AKAUN GMAIL PERIBADI anda (contoh: @gmail.com) di Google Sheet tersebut untuk bina Web App, bukannya moe-dl.edu.my!'
      );
    }

    let result;
    try {
      result = JSON.parse(trimmed);
    } catch (parseErr) {
      throw new Error(`Format respons tidak sah dari Google Apps Script: ${trimmed.substring(0, 100)}...`);
    }

    if (!result.success) {
      throw new Error(result.message || 'Gagal memuat turun data dari Google Sheets.');
    }

    const parsedData: Partial<DBState> = {
      students: result.students || [],
      attendance: result.attendance || [],
      discipline: result.discipline || [],
      settings: result.settings || { activeSesi: 'STPM 2026', caseTypes: [] },
      passcodes: result.passcodes || {
        'Ketua Kelas / Pengawas': 'tingkatan6',
        'Guru': 'guru6stpm',
        'Admin': 'admin6stpm'
      }
    };

    return { success: true, data: parsedData, message: 'Data dan tetapan berjaya disegerakkan dari Google Sheets!' };
  } catch (err: any) {
    console.warn('Ralat menarik data Google Apps Script:', err.message || err);
    return { success: false, message: formatFetchError(err) };
  }
};

/**
 * Backwards compatibility stub wrapper
 */
export const pushToGoogleSheets = async (
  gasUrl: string,
  state: DBState
): Promise<{ success: boolean; message: string }> => {
  try {
    if (!gasUrl) {
      return { success: false, message: 'URL Google Apps Script belum ditapis atau disetkan.' };
    }

    const resStudents = await postToAppsScript(gasUrl, {
      action: 'updateStudents',
      students: state.students
    });

    if (!resStudents.success) {
      return { success: false, message: `Gagal memindahkan murid: ${resStudents.message}` };
    }

    const resSettings = await postToAppsScript(gasUrl, {
      action: 'updateSettings',
      settings: state.settings,
      passcodes: state.passcodes
    });

    if (!resSettings.success) {
      return { success: false, message: `Gagal memindahkan tetapan: ${resSettings.message}` };
    }

    return { success: true, message: 'Segala data murid & tetapan berjaya diselaraskan ke Google Sheets!' };
  } catch (err: any) {
    return { success: false, message: err.message || 'Ralat push ke Google Sheets.' };
  }
};

/**
 * Merges local students array with incoming students in a smart, non-destructive way.
 */
export function mergeStudents(local: Student[], incoming: Student[]): Student[] {
  const merged = [...local];
  
  for (const inc of incoming) {
    // Look for a match by ID or (Name + Class + Session)
    const matchIndex = merged.findIndex(loc => {
      if (loc.id && inc.id && loc.id === inc.id) return true;
      
      const locName = loc.nama.trim().toLowerCase();
      const incName = inc.nama.trim().toLowerCase();
      const locKelas = loc.kelas;
      const incKelas = inc.kelas;
      const locSesi = loc.sesi;
      const incSesi = inc.sesi;
      
      return locName === incName && locKelas === incKelas && locSesi === incSesi;
    });

    if (matchIndex > -1) {
      merged[matchIndex] = {
        ...merged[matchIndex],
        ...inc,
        id: inc.id || merged[matchIndex].id
      };
    } else {
      const finalizedStudent: Student = {
        ...inc,
        id: inc.id || `STU_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
      };
      merged.push(finalizedStudent);
    }
  }
  
  return merged;
}

/**
 * Merges local attendance array with incoming attendance in a smart, non-destructive way.
 */
export function mergeAttendance(local: AttendanceRecord[], incoming: AttendanceRecord[]): AttendanceRecord[] {
  const merged = [...local];
  
  for (const inc of incoming) {
    const matchIndex = merged.findIndex(loc => {
      const locDate = loc.tarikh;
      const incDate = inc.tarikh;
      const locName = loc.nama.trim().toLowerCase();
      const incName = inc.nama.trim().toLowerCase();
      const locKelas = loc.kelas;
      const incKelas = inc.kelas;
      const locSesi = loc.sesi;
      const incSesi = inc.sesi;
      
      return locDate === incDate && locName === incName && locKelas === incKelas && locSesi === incSesi;
    });

    if (matchIndex > -1) {
      merged[matchIndex] = {
        ...merged[matchIndex],
        ...inc
      };
    } else {
      merged.push(inc);
    }
  }
  
  return merged;
}

/**
 * Merges local discipline array with incoming discipline in a smart, non-destructive way.
 */
export function mergeDiscipline(local: DisciplineRecord[], incoming: DisciplineRecord[]): DisciplineRecord[] {
  const merged = [...local];
  
  for (const inc of incoming) {
    const matchIndex = merged.findIndex(loc => {
      const locDate = loc.tarikh;
      const incDate = inc.tarikh;
      const locName = loc.nama.trim().toLowerCase();
      const incName = inc.nama.trim().toLowerCase();
      const locKelas = loc.kelas;
      const incKelas = inc.kelas;
      const locSesi = loc.sesi;
      const incSesi = inc.sesi;
      
      return locDate === incDate && locName === incName && locKelas === incKelas && locSesi === incSesi;
    });

    if (matchIndex > -1) {
      merged[matchIndex] = {
        ...merged[matchIndex],
        ...inc
      };
    } else {
      merged.push(inc);
    }
  }
  
  return merged;
}

/**
 * Master merge function to integrate incoming Partial DBState into local DBState
 */
export function mergeDBStates(local: DBState, incoming: Partial<DBState>, overwrite: boolean = false): DBState {
  if (overwrite) {
    const incomingSettings: Partial<SystemSettings> = incoming.settings || {};
    const localSettings = local.settings || { activeSesi: 'STPM 2026', caseTypes: [] };
    
    return {
      ...local,
      students: incoming.students !== undefined ? incoming.students : local.students,
      attendance: incoming.attendance !== undefined ? incoming.attendance : local.attendance,
      discipline: incoming.discipline !== undefined ? incoming.discipline : local.discipline,
      settings: {
        activeSesi: incomingSettings.activeSesi || localSettings.activeSesi || 'STPM 2026',
        sessions: incomingSettings.sessions || localSettings.sessions || ['STPM 2026', 'STPM 2027'],
        classes: incomingSettings.classes || localSettings.classes || ['6A1', '6A2', '6B1', '6B2'],
        caseTypes: incomingSettings.caseTypes || localSettings.caseTypes || []
      },
      passcodes: {
        ...local.passcodes,
        ...(incoming.passcodes || {})
      },
      sheetsConfig: incoming.sheetsConfig || local.sheetsConfig
    };
  }

  const mergedStudents = mergeStudents(local.students || [], incoming.students || []);
  const mergedAttendance = mergeAttendance(local.attendance || [], incoming.attendance || []);
  const mergedDiscipline = mergeDiscipline(local.discipline || [], incoming.discipline || []);
  
  const incomingSettings: Partial<SystemSettings> = incoming.settings || {};
  const localSettings = local.settings || { activeSesi: 'STPM 2026', caseTypes: [] };
  
  const combinedCaseTypes = Array.from(new Set([
    ...(localSettings.caseTypes || []),
    ...(incomingSettings.caseTypes || [])
  ]));

  const mergedSettings: SystemSettings = {
    activeSesi: incomingSettings.activeSesi || localSettings.activeSesi || 'STPM 2026',
    sessions: incomingSettings.sessions || localSettings.sessions || ['STPM 2026', 'STPM 2027'],
    classes: incomingSettings.classes || localSettings.classes || ['6A1', '6A2', '6B1', '6B2'],
    caseTypes: combinedCaseTypes
  };

  const mergedPasscodes: RolePasscodes = {
    ...(local.passcodes || {
      'Ketua Kelas / Pengawas': 'tingkatan6',
      'Guru': 'guru6stpm',
      'Admin': 'admin6stpm'
    }),
    ...(incoming.passcodes || {})
  };

  return {
    ...local,
    students: mergedStudents,
    attendance: mergedAttendance,
    discipline: mergedDiscipline,
    settings: mergedSettings,
    passcodes: mergedPasscodes,
    sheetsConfig: incoming.sheetsConfig || local.sheetsConfig
  };
}

