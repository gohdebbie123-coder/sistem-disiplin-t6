/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'Ketua Kelas / Pengawas' | 'Guru' | 'Admin';

export type STPMClass = string;

export type STPMSesi = string;

export type AttendanceStatus = 'Hadir' | 'Tidak Hadir' | 'MC' | 'Aktiviti Sekolah';

export interface Student {
  id: string; // Unique ID (e.g. UUID or auto-increment string)
  nama: string; // Full name
  kelas: STPMClass; // Class
  sesi: STPMSesi; // STPM Sesi (e.g., STPM 2026, STPM 2027)
}

export interface AttendanceRecord {
  id?: string; // Optional unique identifier
  tarikh: string; // ISO date string (YYYY-MM-DD)
  nama: string;
  kelas: STPMClass;
  sesi: STPMSesi;
  status: AttendanceStatus;
}

export interface DisciplineRecord {
  id?: string; // Optional unique identifier
  tarikh: string; // ISO date string (YYYY-MM-DD)
  nama: string;
  kelas: STPMClass;
  sesi: STPMSesi;
  kes: string[]; // List of infractions
  catatan: string; // Additional remarks
}

export interface SystemSettings {
  activeSesi: STPMSesi;
  caseTypes: string[];
  classes?: string[];
  sessions?: string[];
}

export interface RolePasscodes {
  'Ketua Kelas / Pengawas': string;
  'Guru': string;
  'Admin': string;
}

export interface DBState {
  students: Student[];
  attendance: AttendanceRecord[];
  discipline: DisciplineRecord[];
  settings: SystemSettings;
  passcodes: RolePasscodes;
  sheetsConfig?: {
    spreadsheetId: string;
    apiKey: string;
    clientId?: string;
    status: 'connected' | 'disconnected';
    gasUrl?: string;
  };
}
