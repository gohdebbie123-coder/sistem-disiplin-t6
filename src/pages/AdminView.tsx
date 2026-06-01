/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, UserPlus, Key, Settings, Share2, Trash2, Edit3, Check, RefreshCw, AlertTriangle, Cloud, CloudOff, Info, Download, Copy } from 'lucide-react';
import { Student, Role, STPMClass, STPMSesi, DBState } from '../types';

/**
 * Parses raw text input from bulk upload and converts it to dynamic Student models.
 * Supports: Name-only, comma-separated, semicolon-separated, and tab-separated formats.
 */
export const parseBulkStudents = (
  rawText: string,
  defaultKelas: STPMClass,
  defaultSesi: STPMSesi
): Student[] => {
  const lines = rawText.split('\n');
  const validStudents: Student[] = [];
  const baseTimestamp = Date.now();

  lines.forEach((line, index) => {
    const trimmedLine = line.trim();
    if (!trimmedLine) return;

    let parts: string[] = [];
    if (trimmedLine.includes('\t')) {
      parts = trimmedLine.split('\t').map(p => p.trim());
    } else if (trimmedLine.includes(';')) {
      parts = trimmedLine.split(';').map(p => p.trim());
    } else if (trimmedLine.includes(',')) {
      parts = trimmedLine.split(',').map(p => p.trim());
    } else {
      parts = [trimmedLine];
    }

    let nama = '';
    let kelas: STPMClass = defaultKelas;
    let sesi: STPMSesi = defaultSesi;

    if (parts.length >= 1) {
      nama = parts[0];
    }

    const lowerNama = nama.toLowerCase();
    if (!nama || lowerNama === 'nama' || lowerNama === 'nama murid' || lowerNama === 'name' || lowerNama === 'student name' || lowerNama === 'nama penuh') {
      return;
    }

    if (parts.length >= 2 && parts[1]) {
      const kelasPart = parts[1].toUpperCase().replace(/[-_ ]/g, '');
      if (kelasPart === '6A1') kelas = '6A1';
      else if (kelasPart === '6A2') kelas = '6A2';
      else if (kelasPart === '6B1') kelas = '6B1';
      else if (kelasPart === '6B2') kelas = '6B2';
    }

    if (parts.length >= 3 && parts[2]) {
      const sesiPart = parts[2].toUpperCase().trim();
      if (sesiPart.includes('2026')) sesi = 'STPM 2026';
      else if (sesiPart.includes('2027')) sesi = 'STPM 2027';
    }

    validStudents.push({
      id: `STU_${baseTimestamp}_${index}`,
      nama,
      kelas,
      sesi
    });
  });

  return validStudents;
};

interface AdminViewProps {
  dbState: DBState;
  onUpdateStudents: (students: Student[]) => void;
  onUpdateSettings: (settings: DBState['settings'], passcodes?: DBState['passcodes']) => void;
  onUpdatePasscodes: (passcodes: DBState['passcodes']) => void;
  onSheetsConfigChange: (sheetsConfig: DBState['sheetsConfig']) => void;
  onPushToSheets: () => Promise<void>;
  onPullFromSheets: () => Promise<void>;
  onClearAllAttendance?: () => Promise<void> | void;
  onClearAllDiscipline?: () => Promise<void> | void;
  onResetAllData?: () => Promise<void> | void;
  addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export default function AdminView({
  dbState,
  onUpdateStudents,
  onUpdateSettings,
  onUpdatePasscodes,
  onSheetsConfigChange,
  onPushToSheets,
  onPullFromSheets,
  onClearAllAttendance,
  onClearAllDiscipline,
  onResetAllData,
  addToast
}: AdminViewProps) {
  const [adminTab, setAdminTab] = useState<'students' | 'systems' | 'sheets'>('students');

  // Datastore clear/reset confirmations
  const [confirmDeleteAtt, setConfirmDeleteAtt] = useState(false);
  const [confirmDeleteDisp, setConfirmDeleteDisp] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  // --- Custom Confirmation Modal State ---
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void | Promise<void>;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // --- Student Management State ---
  const [studentSearch, setStudentSearch] = useState('');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [registrationMode, setRegistrationMode] = useState<'individual' | 'bulk'>('individual');
  const [bulkStudentsText, setBulkStudentsText] = useState('');
  
  // Form parameters for student additions/modifications
  const [studentName, setStudentName] = useState('');
  const [studentKelas, setStudentKelas] = useState<STPMClass>('6A1');
  const [studentSesi, setStudentSesi] = useState<STPMSesi>(dbState.settings.activeSesi);
  
  // Filter student list
  const filteredStudents = dbState.students.filter(student =>
    student.nama.toLowerCase().includes(studentSearch.toLowerCase()) ||
    student.kelas.toLowerCase().includes(studentSearch.toLowerCase()) ||
    student.sesi.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const handleAddOrEditStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.trim() === '') {
      addToast('Nama murid tidak boleh kosong.', 'error');
      return;
    }

    if (editingStudentId) {
      // Edit student
      const updatedList = dbState.students.map(s => {
        if (s.id === editingStudentId) {
          return { ...s, nama: studentName.trim(), kelas: studentKelas, sesi: studentSesi };
        }
        return s;
      });
      onUpdateStudents(updatedList);
      addToast(`Sesi maklumat ${studentName} berjaya dikemaskini!`, 'success');
      setEditingStudentId(null);
    } else {
      // Add student
      const newStudent: Student = {
        id: `STU_${Date.now()}`,
        nama: studentName.trim(),
        kelas: studentKelas,
        sesi: studentSesi
      };
      onUpdateStudents([newStudent, ...dbState.students]);
      addToast(`${studentName} berjaya didaftarkan ke pangkalan data!`, 'success');
    }

    // Reset fields
    setStudentName('');
  };

  const handleBulkStudentImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkStudentsText.trim() === '') {
      addToast('Sila masukkan senarai nama murid untuk diimport secara pukal.', 'error');
      return;
    }

    const lines = bulkStudentsText.split('\n');
    const validStudents: Student[] = [];
    const baseTimestamp = Date.now();

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;

      const lowerNama = trimmedLine.toLowerCase();
      if (
        lowerNama === 'nama' ||
        lowerNama === 'nama murid' ||
        lowerNama === 'name' ||
        lowerNama === 'student name' ||
        lowerNama === 'nama penuh'
      ) {
        return;
      }

      validStudents.push({
        id: `STU_${baseTimestamp}_${index}`,
        nama: trimmedLine,
        kelas: studentKelas,
        sesi: studentSesi
      });
    });

    if (validStudents.length === 0) {
      addToast('Tiada maklumat murid bertapis sah ditemui. Sila pastikan setiap baris mempunyai nama pelajar.', 'error');
      return;
    }

    // Append to existing list
    const updatedList = [...validStudents, ...dbState.students];
    onUpdateStudents(updatedList);
    addToast(`Berjaya mendaftarkan ${validStudents.length} murid secara pukal di bawah Sesi: ${studentSesi} & Kelas: ${studentKelas}!`, 'success');
    setBulkStudentsText('');
  };

  const handleStartEditStudent = (student: Student) => {
    setEditingStudentId(student.id);
    setStudentName(student.nama);
    setStudentKelas(student.kelas);
    setStudentSesi(student.sesi);
  };

  const handleDeleteStudent = (student: Student) => {
    setConfirmModal({
      isOpen: true,
      title: 'Padam Profil Pelajar',
      message: `Adakah anda pasti mahu memadam profil "${student.nama}"? Rekod kehadiran dan disiplin lama pelajar ini tidak akan dipadamkan daripada Google Sheets tetapi profilnya tidak lagi dapat dipadankan secara setempat.`,
      confirmText: 'Ya, Padam',
      cancelText: 'Batal',
      danger: true,
      onConfirm: () => {
        const listAfterDelete = dbState.students.filter(s => s.id !== student.id);
        onUpdateStudents(listAfterDelete);
        addToast(`Profil pelajar ${student.nama} berjaya dipadam!`, 'success');
        if (editingStudentId === student.id) {
          setEditingStudentId(null);
          setStudentName('');
        }
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleDeleteAllStudents = () => {
    setConfirmModal({
      isOpen: true,
      title: 'PADAM SEMUA REKOD PELAJAR',
      message: 'KAWALAN AMARAN KRITIKAL: Adakah anda benar-benar pasti mahu memadamkan SEMUA rekod profil pelajar dari pangkalan data tempatan pendaftaran sekolah anda secara serentak? Tindakan ini adalah muktamad!',
      confirmText: 'Ya, Padam Semua',
      cancelText: 'Batal',
      danger: true,
      onConfirm: () => {
        onUpdateStudents([]);
        addToast('Semua profil pelajar telah disingkirkan daripada storan pangkalan data sekolah anda!', 'success');
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        if (editingStudentId) {
          setEditingStudentId(null);
          setStudentName('');
        }
      }
    });
  };

  // --- Password Management State ---
  const [passcodesForm, setPasscodesForm] = useState({ ...dbState.passcodes });

  const handlePasscodesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePasscodes(passcodesForm);
    addToast('Kata laluan pengurusan sekolah berjaya diselaraskan!', 'success');
  };

  // --- Infractions & Active Session Settings State ---
  const [activeSesiForm, setActiveSesiForm] = useState<STPMSesi>(dbState.settings.activeSesi);
  const [newInfractionType, setNewInfractionType] = useState('');

  const handleActiveSesiChange = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...dbState.settings,
      activeSesi: activeSesiForm
    });
    addToast(`Sesi akademik aktif disetkan kepada ${activeSesiForm}`, 'success');
  };

  const handleAddInfraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (newInfractionType.trim() === '') return;
    if (dbState.settings.caseTypes.includes(newInfractionType.trim())) {
      addToast('Kategori kes disiplin ini sudah wujud.', 'info');
      return;
    }

    onUpdateSettings({
      ...dbState.settings,
      caseTypes: [...dbState.settings.caseTypes, newInfractionType.trim()]
    });
    addToast(`Kes "${newInfractionType}" berjaya dimasukkan ke parameter!`, 'success');
    setNewInfractionType('');
  };

  const handleDeleteInfraction = (caseType: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Padam Jenis Kes',
      message: `Adakah anda pasti mahu memadam jenis kes "${caseType}" daripada tetapan sistem?`,
      confirmText: 'Ya, Padam',
      cancelText: 'Batal',
      danger: true,
      onConfirm: () => {
        onUpdateSettings({
          ...dbState.settings,
          caseTypes: dbState.settings.caseTypes.filter(c => c !== caseType)
        });
        addToast(`Jenis kes "${caseType}" berjaya disingkirkan!`, 'success');
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // --- Dynamic Class Management ---
  const [newClassName, setNewClassName] = useState('');
  const [editingClassOldName, setEditingClassOldName] = useState<string | null>(null);
  const [editingClassNewName, setEditingClassNewName] = useState('');

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newClassName.trim().toUpperCase();
    if (!trimmed) return;
    const currentClasses = dbState.settings.classes || ['6A1', '6A2', '6B1', '6B2'];
    if (currentClasses.includes(trimmed)) {
      addToast('Kelas ini sudah wujud.', 'info');
      return;
    }
    const updated = [...currentClasses, trimmed];
    onUpdateSettings({
      ...dbState.settings,
      classes: updated
    });
    addToast(`Kelas "${trimmed}" berjaya ditambahkan ke senarai!`, 'success');
    setNewClassName('');
  };

  const handleDeleteClass = (clsName: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Padam Kelas',
      message: `Adakah anda pasti mahu memadam kelas "${clsName}" daripada tetapan sistem? Pelajar sedia ada dalam kelas ini akan kekal, tetapi anda tidak boleh mendaftarkan pelajar baharu ke dalam kelas ini.`,
      confirmText: 'Ya, Padam',
      cancelText: 'Batal',
      danger: true,
      onConfirm: () => {
        const currentClasses = dbState.settings.classes || ['6A1', '6A2', '6B1', '6B2'];
        const updated = currentClasses.filter(c => c !== clsName);
        onUpdateSettings({
          ...dbState.settings,
          classes: updated
        });
        addToast(`Kelas "${clsName}" berjaya disingkirkan!`, 'success');
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleSaveEditClass = (oldClsName: string) => {
    const trimmedNew = editingClassNewName.trim().toUpperCase();
    if (!trimmedNew) {
      addToast('Nama kelas tidak boleh kosong.', 'error');
      return;
    }
    const currentClasses = dbState.settings.classes || ['6A1', '6A2', '6B1', '6B2'];
    if (trimmedNew !== oldClsName && currentClasses.includes(trimmedNew)) {
      addToast('Nama kelas baru ini sudah wujud.', 'info');
      return;
    }

    const updated = currentClasses.map(c => (c === oldClsName ? trimmedNew : c));
    
    // Auto-update student records for renamed class
    const updatedStudents = dbState.students.map(s => {
      if (s.kelas === oldClsName) {
        return { ...s, kelas: trimmedNew };
      }
      return s;
    });

    onUpdateSettings({
      ...dbState.settings,
      classes: updated
    });

    onUpdateStudents(updatedStudents);

    addToast(`Kelas "${oldClsName}" berjaya ditukar nama kepada "${trimmedNew}" dan data murid dikemaskini!`, 'success');
    setEditingClassOldName(null);
  };

  // --- Dynamic Session Management ---
  const [newSessionName, setNewSessionName] = useState('');
  const [editingSessionOldName, setEditingSessionOldName] = useState<string | null>(null);
  const [editingSessionNewName, setEditingSessionNewName] = useState('');

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSessionName.trim();
    if (!trimmed) return;
    const currentSessions = dbState.settings.sessions || ['STPM 2026', 'STPM 2027'];
    if (currentSessions.includes(trimmed)) {
      addToast('Sesi ini sudah wujud.', 'info');
      return;
    }
    const updated = [...currentSessions, trimmed];
    onUpdateSettings({
      ...dbState.settings,
      sessions: updated
    });
    addToast(`Sesi "${trimmed}" berjaya ditambahkan ke senarai!`, 'success');
    setNewSessionName('');
  };

  const handleDeleteSession = (sesName: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Padam Sesi',
      message: `Adakah anda pasti mahu memadam sesi "${sesName}" daripada tetapan sistem? Pelajar sedia ada dalam sesi ini akan kekal, tetapi sesi ini tidak lagi dipilih untuk pendaftaran baharu.`,
      confirmText: 'Ya, Padam',
      cancelText: 'Batal',
      danger: true,
      onConfirm: () => {
        const currentSessions = dbState.settings.sessions || ['STPM 2026', 'STPM 2027'];
        const updated = currentSessions.filter(s => s !== sesName);
        onUpdateSettings({
          ...dbState.settings,
          sessions: updated
        });
        addToast(`Sesi "${sesName}" berjaya disingkirkan!`, 'success');
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleSaveEditSession = (oldSesName: string) => {
    const trimmedNew = editingSessionNewName.trim();
    if (!trimmedNew) {
      addToast('Nama sesi tidak boleh kosong.', 'error');
      return;
    }
    const currentSessions = dbState.settings.sessions || ['STPM 2026', 'STPM 2027'];
    if (trimmedNew !== oldSesName && currentSessions.includes(trimmedNew)) {
      addToast('Nama sesi baru ini sudah wujud.', 'info');
      return;
    }

    const updated = currentSessions.map(s => (s === oldSesName ? trimmedNew : s));
    
    // Auto-update student records for renamed session
    const updatedStudents = dbState.students.map(s => {
      if (s.sesi === oldSesName) {
        return { ...s, sesi: trimmedNew };
      }
      return s;
    });

    onUpdateSettings({
      ...dbState.settings,
      sessions: updated
    });

    onUpdateStudents(updatedStudents);

    addToast(`Sesi "${oldSesName}" berjaya ditukar nama kepada "${trimmedNew}" dan data murid dikemaskini!`, 'success');
    setEditingSessionOldName(null);
  };

  // --- Google Sheets Settings State ---
  const [sheetsSpreadsheetId, setSheetsSpreadsheetId] = useState(
    dbState.sheetsConfig?.spreadsheetId || ''
  );
  const [sheetsGasUrl, setSheetsGasUrl] = useState(
    dbState.sheetsConfig?.gasUrl || ''
  );

  const handleSaveSheetsConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onSheetsConfigChange({
      spreadsheetId: sheetsSpreadsheetId.trim(),
      apiKey: '',
      gasUrl: sheetsGasUrl.trim(),
      status: sheetsGasUrl.trim() ? 'connected' : 'disconnected'
    });
    addToast('Konfigurasi Google Apps Script berjaya disimpan!', 'success');
  };

  // Status for background processing loaders
  const [isSyncing, setIsSyncing] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const handlePushToSheets = async () => {
    if (!sheetsGasUrl.trim()) {
      addToast('Sila sediakan URL Google Apps Script Web App terlebih dahulu!', 'error');
      return;
    }

    setIsSyncing(true);
    try {
      await onPushToSheets();
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullFromSheets = async () => {
    if (!sheetsGasUrl.trim()) {
      addToast('Sila masukkan URL Google Apps Script Web App terlebih dahulu!', 'error');
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Selaraskan dari Google Sheets',
      message: 'AMARAN: Memuat turun data dari Google Sheets akan MENGGANTIKAN (overwrite) semua data murid, kehadiran, dan disiplin dalam storan tempatan anda. Adakah anda bersetuju?',
      confirmText: 'Ya, Selaraskan',
      cancelText: 'Batal',
      danger: true,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setIsSyncing(true);
        try {
          await onPullFromSheets();
        } finally {
          setIsSyncing(false);
        }
      }
    });
  };

  const handleDownloadBackupCSV = (type: 'students' | 'attendance' | 'discipline') => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = '';

    const activeSesiFormatted = (dbState.settings.activeSesi || 'Sesi').replace(/\s+/g, '_');

    if (type === 'students') {
      headers = ['id', 'nama', 'kelas', 'sesi'];
      rows = dbState.students.map(s => [s.id, s.nama, s.kelas, s.sesi]);
      filename = `Backup_Murid_${activeSesiFormatted}.csv`;
    } else if (type === 'attendance') {
      headers = ['id', 'nama', 'kelas', 'sesi', 'tarikh', 'status'];
      rows = dbState.attendance.map(a => [
        a.id || '',
        a.nama,
        a.kelas,
        a.sesi,
        a.tarikh,
        a.status
      ]);
      filename = `Backup_Kehadiran_${activeSesiFormatted}.csv`;
    } else if (type === 'discipline') {
      headers = ['id', 'nama', 'kelas', 'sesi', 'tarikh', 'kes', 'catatan'];
      rows = dbState.discipline.map(d => [
        d.id || '',
        d.nama,
        d.kelas,
        d.sesi,
        d.tarikh,
        Array.isArray(d.kes) ? d.kes.join(', ') : d.kes,
        d.catatan || ''
      ]);
      filename = `Backup_Disiplin_${activeSesiFormatted}.csv`;
    }

    const csvContent = "\uFEFF" + [
      headers.join(','),
      ...rows.map(r => r.map(val => {
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`Berjaya memuat turun ${type === 'students' ? 'Roster Murid' : type === 'attendance' ? 'Kehadiran' : 'Disiplin'} dalam format CSV Excel!`, 'success');
  };

  const classesList: STPMClass[] = dbState.settings.classes || ['6A1', '6A2', '6B1', '6B2'];
  const sessionsList: STPMSesi[] = dbState.settings.sessions || ['STPM 2026', 'STPM 2027'];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12 font-sans text-slate-800 dark:text-slate-100">
      
      {/* Admin Title Card */}
      <div id="admin-panel-header" className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-teal-800 text-white p-4 sm:p-5 rounded-xl shadow-md border border-indigo-600/20 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 bg-white/10 text-teal-300 rounded-xl">
            <Shield className="h-5.5 w-5.5" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-sans tracking-tight">Urus Setia Pentadbiran (Admin Portal)</h2>
            <p className="text-[11px] text-indigo-100">Selaraskan senarai pelajar, edit kunci portal, tambahkan data & integrasikan Google Sheets.</p>
          </div>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex border-b border-slate-250 dark:border-slate-800 gap-4">
        <button
          id="admin-tab-students"
          onClick={() => setAdminTab('students')}
          className={`pb-2.5 px-1 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
            adminTab === 'students'
              ? 'border-slate-900 text-slate-900 dark:border-teal-400 dark:text-teal-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          Pangkalan Data Pelajar
        </button>
        <button
          id="admin-tab-systems"
          onClick={() => setAdminTab('systems')}
          className={`pb-2.5 px-1 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
            adminTab === 'systems'
              ? 'border-slate-900 text-slate-900 dark:border-teal-400 dark:text-teal-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          Konfigurasi Kunci & Sistem
        </button>
        <button
          id="admin-tab-sheets"
          onClick={() => setAdminTab('sheets')}
          className={`pb-2.5 px-1 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            adminTab === 'sheets'
              ? 'border-slate-900 text-slate-900 dark:border-teal-400 dark:text-teal-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <Cloud className="h-4 w-4" />
          Google Sheets Sync
        </button>
      </div>

      {/* Roster Database CRUD Page */}
      {adminTab === 'students' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          
          {/* Add / Edit Form (Left column) */}
          <div className="lg:col-span-5 density-card p-4">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-slate-50 dark:bg-slate-950 rounded text-teal-500">
                  <UserPlus className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-xs uppercase tracking-wide text-slate-700 dark:text-slate-300">
                  {editingStudentId ? 'Kemaskini Maklumat Pelajar' : 'Pendaftaran Pelajar'}
                </h3>
              </div>
            </div>

            {/* Registration Mode Toggles (Hidden when editing a student) */}
            {!editingStudentId && (
              <div className="flex bg-slate-100 dark:bg-slate-950 rounded-lg p-1 mb-4 text-xs font-semibold">
                <button
                  type="button"
                  id="tab-reg-individual"
                  onClick={() => setRegistrationMode('individual')}
                  className={`flex-1 py-1.5 text-center rounded-md font-bold cursor-pointer transition-all ${
                    registrationMode === 'individual'
                      ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-teal-400 font-bold'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  Individu
                </button>
                <button
                  type="button"
                  id="tab-reg-bulk"
                  onClick={() => setRegistrationMode('bulk')}
                  className={`flex-1 py-1.5 text-center rounded-md font-bold cursor-pointer transition-all ${
                    registrationMode === 'bulk'
                      ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-teal-400 font-bold'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  Pukal (Bulk)
                </button>
              </div>
            )}

            {editingStudentId || registrationMode === 'individual' ? (
              <form onSubmit={handleAddOrEditStudent} className="space-y-3 text-xs font-semibold">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">NAMA PENUH</label>
                  <input
                    id="student-name-input"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-3 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                    placeholder="Contoh: Muhammad Ali bin Abu"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">KELAS TINGKATAN 6</label>
                    <select
                      id="student-kelas-select"
                      value={studentKelas}
                      onChange={(e) => setStudentKelas(e.target.value as STPMClass)}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2 bg-slate-50 dark:bg-slate-950 focus:ring-2 focus:ring-teal-500 text-slate-850 dark:text-slate-100/90 text-xs font-medium"
                    >
                      {classesList.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">SESI STPM</label>
                    <select
                      id="student-sesi-select"
                      value={studentSesi}
                      onChange={(e) => setStudentSesi(e.target.value as STPMSesi)}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2 bg-slate-50 dark:bg-slate-950 focus:ring-2 focus:ring-teal-500 text-slate-850 dark:text-slate-100/90 text-xs font-medium"
                    >
                      {sessionsList.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <div className="pt-1.5 flex gap-2">
                  <button
                    id="student-save-btn"
                    type="submit"
                    className="flex-grow bg-slate-950 text-white dark:bg-teal-600 hover:opacity-90 font-bold uppercase py-2 px-3 rounded text-xs cursor-pointer tracking-wider"
                  >
                    {editingStudentId ? 'Simpan' : 'Daftar Murid'}
                  </button>
                  {editingStudentId && (
                    <button
                      id="student-cancel-btn"
                      type="button"
                      onClick={() => {
                        setEditingStudentId(null);
                        setStudentName('');
                      }}
                      className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-755 text-slate-700 dark:text-slate-350 py-2 px-3 rounded text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <form onSubmit={handleBulkStudentImport} className="space-y-4 text-xs font-semibold">
                <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200/60 dark:border-slate-800/60">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-450 dark:text-slate-500 uppercase mb-1 font-mono">1. PILIHAN SESI STPM</label>
                    <select
                      id="bulk-student-sesi-selector"
                      value={studentSesi}
                      onChange={(e) => setStudentSesi(e.target.value as STPMSesi)}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-teal-500 text-slate-850 dark:text-slate-100 text-xs font-bold"
                    >
                      {sessionsList.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-450 dark:text-slate-500 uppercase mb-1 font-mono">2. PILIHAN KELAS</label>
                    <select
                      id="bulk-student-kelas-selector"
                      value={studentKelas}
                      onChange={(e) => setStudentKelas(e.target.value as STPMClass)}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-teal-500 text-slate-850 dark:text-slate-100 text-xs font-bold font-mono"
                    >
                      {classesList.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">3. TARIK SENARAI NAMA MURID (SALIN & TAMPAL SECARA PUKAL)</label>
                  <textarea
                    id="bulk-student-textarea"
                    required
                    rows={8}
                    value={bulkStudentsText}
                    onChange={(e) => setBulkStudentsText(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-2 px-3 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 font-sans text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                    placeholder={`Ali Bin Abu\nSiti Aminah Binti Hassan\nChong Wei Liang\nJason Lee Lee`}
                  />
                  <p className="text-[9.5px] font-normal text-slate-450 dark:text-slate-500 mt-1 leading-relaxed">
                    Sila salin dan tampal senarai nama sahaja (satu nama bagi setiap baris). Semua nama yang dimasukkan di atas akan didaftarkan ke dalam sesi <strong>{studentSesi}</strong> bagi kelas <strong>{studentKelas}</strong> secara serentak.
                  </p>
                </div>

                <div className="pt-1.5">
                  <button
                    id="bulk-student-import-btn"
                    type="submit"
                    className="w-full bg-slate-950 text-white dark:bg-teal-600 hover:opacity-90 font-bold uppercase py-2.5 px-3 rounded text-xs cursor-pointer tracking-wider transition-all"
                  >
                    Daftar Masuk Pukal [{bulkStudentsText.split('\n').filter(l => l.trim()).length} Baris Dikesan]
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Student list ledger table (Right column) */}
          <div className="lg:col-span-7 density-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 gap-2">
              <h3 className="font-bold text-xs uppercase tracking-wide text-slate-700 dark:text-slate-350">Pendaftaran Ahli ({dbState.students.length} pelajar)</h3>
              <input
                id="student-search-input"
                type="text"
                placeholder="Cari nama/sesi..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="border border-slate-200 dark:border-slate-800 rounded-lg py-1 px-2 text-xs w-36 sm:w-44 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100"
              />
            </div>

            <div className="overflow-y-auto max-h-[380px] divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStudents.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2 border-b border-transparent hover:bg-slate-100/30 dark:hover:bg-slate-800/10 text-xs">
                  <div>
                    <p className="font-bold tracking-snug uppercase text-slate-900 dark:text-white leading-tight">{s.nama}</p>
                    <p className="text-[10px] text-slate-400 font-bold font-mono mt-0.5 uppercase">
                      Kelas: {s.kelas} &bull; Sesi: {s.sesi}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-4">
                    <button
                      id={`edit-student-btn-${s.id}`}
                      onClick={() => handleStartEditStudent(s)}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-blue-600 dark:text-teal-400 cursor-pointer"
                      title="Sunting Pelajar"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      id={`delete-student-btn-${s.id}`}
                      onClick={() => handleDeleteStudent(s)}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-rose-500 cursor-pointer"
                      title="Padam Pelajar"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {filteredStudents.length === 0 && (
                <p className="text-center py-6 text-slate-400 italic">Tiada pelajar wujud.</p>
              )}
            </div>

            {dbState.students.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  id="delete-all-students-btn"
                  type="button"
                  onClick={handleDeleteAllStudents}
                  className="bg-rose-50 hover:bg-rose-100 active:bg-rose-200 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold uppercase tracking-wider text-[9px] py-1.5 px-2.5 rounded border border-rose-200/60 dark:border-rose-900/40 transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Padam Semua Rekod Murid
                </button>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Systems configuration & passcodes editor */}
      {adminTab === 'systems' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          
          <div className="space-y-4">
            {/* Change Passwords Form */}
            <div className="density-card p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Key className="h-4 w-4 text-amber-500 animate-pulse" />
                <h3 className="font-bold text-xs uppercase tracking-wide text-slate-700 dark:text-slate-350 font-mono">Penyelarasan Kata Laluan Sistem</h3>
              </div>

              <form onSubmit={handlePasscodesSubmit} className="space-y-3 text-xs font-semibold">
                {(Object.keys(passcodesForm) as Role[]).map((r) => (
                  <div key={r}>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">KUNCI LALUAN: {r}</label>
                    <input
                      type="text"
                      required
                      value={passcodesForm[r]}
                      onChange={(e) => setPasscodesForm({ ...passcodesForm, [r]: e.target.value })}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-3 bg-slate-50 dark:bg-slate-950 font-mono text-slate-850 dark:text-slate-100 tracking-wider focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                ))}
                <button
                  id="update-passcodes-btn"
                  type="submit"
                  className="w-full bg-slate-950 text-white dark:bg-teal-600 hover:opacity-95 font-bold uppercase py-2 rounded text-xs cursor-pointer tracking-wider"
                >
                  Kemaskini Semua Kata Laluan
                </button>
              </form>
            </div>

            {/* Kawalan Pangkalan Data & Reset (Danger Zone) */}
            <div className="density-card p-4 space-y-3 border-rose-200/50 dark:border-rose-950/30 bg-rose-500/[0.01]">
              <div className="flex items-center gap-2 border-b border-rose-100 dark:border-rose-950/40 pb-2">
                <AlertTriangle className="h-4 w-4 text-rose-500 animate-pulse" />
                <h3 className="font-bold text-xs uppercase tracking-wide text-rose-700 dark:text-rose-400 font-mono">Pembersihan Pangkalan Data</h3>
              </div>
              
              <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
                Sila gunakan kawalan ini untuk mengosongkan maklumat kehadiran dan kes disiplin secara kekal.
              </p>

              <div className="space-y-2.5 pt-1">
                {/* Reset Kehadiran */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-150 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs text-xs">
                  <div>
                    <p className="font-black text-slate-700 dark:text-slate-350">Rekod Kehadiran ({dbState.attendance?.length || 0} rekod)</p>
                    <p className="text-[9px] text-slate-450">Padam semua log kehadiran harian.</p>
                  </div>
                  {confirmDeleteAtt ? (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        id="confirm-purge-att-btn"
                        onClick={async () => {
                          if (onClearAllAttendance) await onClearAllAttendance();
                          setConfirmDeleteAtt(false);
                        }}
                        className="bg-rose-600 hover:bg-rose-550 text-white text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-wide cursor-pointer transition-all"
                      >
                        Sahkan Padam
                      </button>
                      <button
                        onClick={() => setConfirmDeleteAtt(false)}
                        className="border border-slate-250 dark:border-slate-700 text-slate-550 text-[9px] font-black px-2.5 py-1 rounded-md uppercase cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      id="trigger-purge-att-btn"
                      onClick={() => {
                        setConfirmDeleteAtt(true);
                        setConfirmDeleteDisp(false);
                        setConfirmResetAll(false);
                      }}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 text-[9px] font-black px-2.5 py-1.5 rounded uppercase tracking-wide cursor-pointer transition-colors shrink-0 font-mono"
                    >
                      Padam Kehadiran
                    </button>
                  )}
                </div>

                {/* Reset Kes Disiplin */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-150 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs text-xs">
                  <div>
                    <p className="font-black text-slate-700 dark:text-slate-350">Log Kes Disiplin ({dbState.discipline?.length || 0} kes)</p>
                    <p className="text-[9px] text-slate-450">Padam semua rekod salah laku.</p>
                  </div>
                  {confirmDeleteDisp ? (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        id="confirm-purge-disp-btn"
                        onClick={async () => {
                          if (onClearAllDiscipline) await onClearAllDiscipline();
                          setConfirmDeleteDisp(false);
                        }}
                        className="bg-rose-600 hover:bg-rose-550 text-white text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-wide cursor-pointer transition-all"
                      >
                        Sahkan Padam
                      </button>
                      <button
                        onClick={() => setConfirmDeleteDisp(false)}
                        className="border border-slate-250 dark:border-slate-700 text-slate-550 text-[9px] font-black px-2.5 py-1 rounded-md uppercase cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      id="trigger-purge-disp-btn"
                      onClick={() => {
                        setConfirmDeleteDisp(true);
                        setConfirmDeleteAtt(false);
                        setConfirmResetAll(false);
                      }}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 text-[9px] font-black px-2.5 py-1.5 rounded uppercase tracking-wide cursor-pointer transition-colors shrink-0 font-mono"
                    >
                      Padam Kes Disiplin
                    </button>
                  )}
                </div>

                {/* Reset Semua Maklumat */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl border border-rose-100 dark:border-rose-950/35 bg-rose-500/5 dark:bg-rose-950/5 text-xs">
                  <div>
                    <p className="font-black text-rose-800 dark:text-rose-400">Reset Semua Maklumat</p>
                    <p className="text-[9px] text-slate-450">Padam kehadiran & masalah disiplin serentak.</p>
                  </div>
                  {confirmResetAll ? (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        id="confirm-reset-all-btn"
                        onClick={async () => {
                          if (onResetAllData) await onResetAllData();
                          setConfirmResetAll(false);
                        }}
                        className="bg-red-700 hover:bg-red-650 text-white text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-wide cursor-pointer transition-all"
                      >
                        Sahkan Reset!
                      </button>
                      <button
                        onClick={() => setConfirmResetAll(false)}
                        className="border border-slate-250 dark:border-slate-700 text-slate-550 text-[9px] font-black px-2.5 py-1 rounded-md uppercase cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      id="trigger-reset-all-btn"
                      onClick={() => {
                        setConfirmResetAll(true);
                        setConfirmDeleteAtt(false);
                        setConfirmDeleteDisp(false);
                      }}
                      className="bg-red-600 hover:bg-red-500 text-white text-[9px] font-black px-2.5 py-1.5 rounded uppercase tracking-wide cursor-pointer transition-all shrink-0 shadow-2xs font-mono"
                    >
                      Reset Semua
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Active Academic Session & Infraction Types Editor */}
          <div className="space-y-4">
            
            {/* Sesi Active */}
            <div className="density-card p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Settings className="h-4 w-4 text-emerald-500" />
                <h3 className="font-bold text-xs uppercase tracking-wide text-slate-700 dark:text-slate-350 font-mono">Sesi STPM Aktif Bilik Darjah</h3>
              </div>
              <form onSubmit={handleActiveSesiChange} className="flex gap-2 text-xs">
                <select
                  value={activeSesiForm}
                  onChange={(e) => setActiveSesiForm(e.target.value as STPMSesi)}
                  className="flex-grow border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 focus:ring-2 focus:ring-teal-500 text-xs font-bold"
                >
                  {sessionsList.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button
                  id="set-active-sesi-btn"
                  type="submit"
                  className="bg-slate-950 text-white dark:bg-teal-600 hover:opacity-95 font-bold uppercase px-4 rounded text-xs cursor-pointer tracking-wider"
                >
                  Simpan
                </button>
              </form>
            </div>

            {/* List Case Types of Disciplinary Infraction */}
            <div className="density-card p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Settings className="h-4 w-4 text-rose-500" />
                <h3 className="font-bold text-xs uppercase tracking-wide text-slate-700 dark:text-slate-350 font-mono">Maklumat Parameter Jenis Kes</h3>
              </div>
              
              <form onSubmit={handleAddInfraction} className="flex gap-2 text-xs">
                <input
                  id="add-kes-input"
                  type="text"
                  required
                  placeholder="Kategori baru sasar..."
                  value={newInfractionType}
                  onChange={(e) => setNewInfractionType(e.target.value)}
                  className="flex-grow border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2.5 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 text-xs focus:ring-2 focus:ring-teal-500"
                />
                <button
                  id="add-kes-btn"
                  type="submit"
                  className="bg-slate-950 text-white dark:bg-teal-600 font-bold uppercase px-3 rounded text-xs cursor-pointer tracking-wider"
                >
                  Tambah
                </button>
              </form>

              <div className="border border-slate-100 dark:border-slate-850 bg-slate-50 dark:bg-slate-950 rounded-lg p-2 max-h-48 overflow-y-auto space-y-1">
                {dbState.settings.caseTypes.map((caseType) => (
                  <div key={caseType} className="flex justify-between items-center bg-white dark:bg-slate-900 px-2 rounded border border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-snug py-1">
                    <span>{caseType}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteInfraction(caseType)}
                      className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1 rounded"
                      title="Padam Spesifikasi Kes"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Urus Senarai Kelas */}
            <div className="density-card p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Settings className="h-4 w-4 text-teal-500" />
                <h3 className="font-bold text-xs uppercase tracking-wide text-slate-700 dark:text-slate-350 font-mono">Urus Senarai Kelas</h3>
              </div>
              
              <form onSubmit={handleAddClass} className="flex gap-2 text-xs">
                <input
                  id="add-class-input"
                  type="text"
                  required
                  placeholder="Nama kelas baru (cth: 6A3)..."
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  className="flex-grow border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2.5 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden font-bold"
                />
                <button
                  id="add-class-btn"
                  type="submit"
                  className="bg-slate-950 text-white dark:bg-teal-600 font-bold uppercase px-3 rounded text-xs cursor-pointer tracking-wider"
                >
                  Tambah
                </button>
              </form>

              <div className="border border-slate-100 dark:border-slate-850 bg-slate-50 dark:bg-slate-950 rounded-lg p-2 max-h-48 overflow-y-auto space-y-1">
                {classesList.map((cls) => (
                  <div key={cls} className="flex justify-between items-center bg-white dark:bg-slate-900 px-2 rounded border border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-snug py-1">
                    {editingClassOldName === cls ? (
                      <div className="flex gap-1.5 items-center w-full">
                        <input
                          type="text"
                          required
                          value={editingClassNewName}
                          onChange={(e) => setEditingClassNewName(e.target.value)}
                          className="flex-grow border border-slate-300 dark:border-slate-750 rounded py-0.5 px-2 bg-slate-100 dark:bg-slate-950 text-slate-850 dark:text-slate-100 text-[10px] focus:ring-1 focus:ring-teal-500 focus:outline-hidden font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditClass(cls)}
                          className="text-teal-600 hover:bg-teal-100 dark:hover:bg-teal-950 p-1 rounded transition-colors"
                          title="Simpan nama baru"
                        >
                          <Check className="h-4.5 w-4.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingClassOldName(null)}
                          className="text-[10px] font-bold text-rose-500 px-1 border border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950 rounded transition-colors"
                          title="Batal"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <>
                        <span>{cls}</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClassOldName(cls);
                              setEditingClassNewName(cls);
                            }}
                            className="text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 p-1 rounded"
                            title="Edit nama kelas"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClass(cls)}
                            className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1 rounded"
                            title="Padam Kelas"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Urus Senarai Sesi */}
            <div className="density-card p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Settings className="h-4 w-4 text-emerald-500" />
                <h3 className="font-bold text-xs uppercase tracking-wide text-slate-700 dark:text-slate-350 font-mono">Urus Senarai Sesi (STPM)</h3>
              </div>
              
              <form onSubmit={handleAddSession} className="flex gap-2 text-xs">
                <input
                  id="add-session-input"
                  type="text"
                  required
                  placeholder="Nama sesi baru (cth: STPM 2028)..."
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  className="flex-grow border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2.5 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden font-bold"
                />
                <button
                  id="add-session-btn"
                  type="submit"
                  className="bg-slate-950 text-white dark:bg-teal-600 font-bold uppercase px-3 rounded text-xs cursor-pointer tracking-wider"
                >
                  Tambah
                </button>
              </form>

              <div className="border border-slate-100 dark:border-slate-850 bg-slate-50 dark:bg-slate-950 rounded-lg p-2 max-h-48 overflow-y-auto space-y-1 font-sans">
                {sessionsList.map((ses) => (
                  <div key={ses} className="flex justify-between items-center bg-white dark:bg-slate-900 px-2 rounded border border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-snug py-1">
                    {editingSessionOldName === ses ? (
                      <div className="flex gap-1.5 items-center w-full">
                        <input
                          type="text"
                          required
                          value={editingSessionNewName}
                          onChange={(e) => setEditingSessionNewName(e.target.value)}
                          className="flex-grow border border-slate-300 dark:border-slate-750 rounded py-0.5 px-2 bg-slate-100 dark:bg-slate-950 text-slate-850 dark:text-slate-100 text-[10px] focus:ring-1 focus:ring-teal-500 focus:outline-hidden font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditSession(ses)}
                          className="text-teal-600 hover:bg-teal-100 dark:hover:bg-teal-950 p-1 rounded transition-colors"
                          title="Simpan nama baru"
                        >
                          <Check className="h-4.5 w-4.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSessionOldName(null)}
                          className="text-[10px] font-bold text-rose-500 px-1 border border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950 rounded transition-colors"
                          title="Batal"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <>
                        <span>{ses}</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSessionOldName(ses);
                              setEditingSessionNewName(ses);
                            }}
                            className="text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 p-1 rounded"
                            title="Edit nama sesi"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(ses)}
                            className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1 rounded"
                            title="Padam Sesi"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* Google Sheets Live Syncer View */}
      {adminTab === 'sheets' && (
        <div className="density-card p-4 sm:p-5 space-y-4">
          
          <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-700 dark:text-slate-350">Penyambung Datastore Google Sheets</h3>
              <p className="text-[11px] text-slate-400">Hubungkan pangkalan data di Google Sheets untuk simpanan awan terpusat.</p>
            </div>

            <div className="flex gap-2">
              <span className={`text-[10px] uppercase font-bold font-mono px-2.5 py-1.5 rounded border ${
                sheetsGasUrl.trim()
                  ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 text-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 text-slate-400'
              }`}>
                {sheetsGasUrl.trim() ? '● Status: Tersambung secara Awan' : '○ Status: Mod Tempatan'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start flex-wrap">
            
            {/* Guide & spreadsheet connection details (Left column) */}
            <div className="lg:col-span-5 space-y-4 w-full">
              
              <form onSubmit={handleSaveSheetsConfig} className="space-y-3 text-xs font-semibold">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">URL GOOGLE APPS SCRIPT WEB APP (WAJIB)</label>
                  <input
                    id="sheets-gas-url-input"
                    type="url"
                    required
                    value={sheetsGasUrl}
                    onChange={(e) => setSheetsGasUrl(e.target.value)}
                    placeholder="Contoh: https://script.google.com/macros/s/AKfycb.../exec"
                    className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-3 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 font-mono text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                  <p className="text-[9px] font-normal text-slate-450 dark:text-slate-500 mt-0.5 leading-snug">Dapatkan URL ini selepas melakukan "New Deployment" Web App di editor Apps Script Anda.</p>
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">SPREADSHEET ID (ID DARI URL GOOGLE SHEETS)</label>
                  <input
                    id="sheets-spreadsheet-id-input"
                    type="text"
                    value={sheetsSpreadsheetId}
                    onChange={(e) => setSheetsSpreadsheetId(e.target.value)}
                    placeholder="Contoh: 1rw9WLsQOroa6t_jZqCOkB87ic-l9RHvQcKeyOODdyeM"
                    className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-3 bg-slate-50 dark:bg-slate-950 text-slate-850 dark:text-slate-100 font-mono text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                  />
                </div>

                <button
                  id="save-sheets-config-btn"
                  type="submit"
                  className="w-full bg-slate-950 text-white dark:bg-teal-600 font-bold uppercase py-2 px-3 rounded text-xs cursor-pointer tracking-wider hover:opacity-90 transition-all"
                >
                  Simpan Sambungan Web App
                </button>
              </form>

              {/* Device Share Link (Multi-device support!) */}
              {sheetsGasUrl.trim() && (
                <div className="border border-teal-250 bg-teal-50/20 dark:border-teal-900/30 dark:bg-teal-950/20 rounded-lg p-3 text-xs space-y-2 mt-2">
                  <div className="flex gap-2 items-center font-bold font-mono text-[10px] uppercase text-teal-800 dark:text-teal-300">
                    <Share2 className="h-3.5 w-3.5 text-teal-550" />
                    Pautan Kongsi Berbilang Peranti:
                  </div>
                  <p className="leading-normal text-[11px] text-slate-500 dark:text-slate-400">
                    Sistem ini menyokong <strong>Sambungan Berbilang Peranti (Live)</strong>. Salin & hantar pautan di bawah kepada guru-guru lain. Sesiapa yang membuka pautan ini akan disambungkan ke Google Sheet yang sama secara automatik tanpa perlu memasukkan URL Apps Script semula!
                  </p>
                  
                  <div className="flex gap-1.5 mt-2">
                    <input
                      type="text"
                      readOnly
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      value={`${window.location.origin}${window.location.pathname}?gasUrl=${encodeURIComponent(sheetsGasUrl.trim())}${sheetsSpreadsheetId.trim() ? `&spreadsheetId=${encodeURIComponent(sheetsSpreadsheetId.trim())}` : ''}`}
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-1.5 text-[10px] font-mono text-slate-600 dark:text-slate-300 select-all focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const link = `${window.location.origin}${window.location.pathname}?gasUrl=${encodeURIComponent(sheetsGasUrl.trim())}${sheetsSpreadsheetId.trim() ? `&spreadsheetId=${encodeURIComponent(sheetsSpreadsheetId.trim())}` : ''}`;
                        navigator.clipboard.writeText(link);
                        setCopiedShareLink(true);
                        addToast('Pautan kongsi berjaya disalin ke clipboard!', 'success');
                        setTimeout(() => setCopiedShareLink(false), 3000);
                      }}
                      className="bg-teal-600 hover:bg-teal-700 text-white font-bold p-1.5 px-3 rounded flex items-center gap-1 text-[10px] uppercase tracking-wide cursor-pointer select-none shrink-0"
                    >
                      {copiedShareLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedShareLink ? 'Disalin' : 'Salin'}
                    </button>
                  </div>
                </div>
              )}

              <div className="border border-indigo-100 bg-indigo-50/10 dark:border-slate-800 dark:bg-slate-950/40 rounded-lg p-3 text-xs space-y-1.5">
                <div className="flex gap-2 items-center font-bold font-mono text-[10px] uppercase text-indigo-950 dark:text-indigo-200">
                  <Cloud className="h-3.5 w-3.5" />
                  Struktur Fail Spreadsheet:
                </div>
                <p className="leading-relaxed text-[11px] text-slate-500 dark:text-slate-400">
                  Sila pastikan fail Google Sheets anda mengandungi 4 tab berasingan tepat seperti berikut:
                </p>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[9px] font-bold mt-1 uppercase text-slate-500 dark:text-slate-400">
                  <div className="bg-slate-100/50 dark:bg-slate-900/50 p-1.5 rounded">&bull; Students</div>
                  <div className="bg-slate-100/50 dark:bg-slate-900/50 p-1.5 rounded">&bull; Kehadiran</div>
                  <div className="bg-slate-100/50 dark:bg-slate-900/50 p-1.5 rounded">&bull; Disiplin</div>
                  <div className="bg-slate-100/50 dark:bg-slate-900/50 p-1.5 rounded">&bull; Settings</div>
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg p-4 text-center space-y-3">
                <h4 className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider">KAWALAN PENGHANTARAN MANUAL</h4>
                
                <div className="pt-1 font-mono flex flex-col gap-2">
                  <button
                    id="sheets-push-btn"
                    onClick={handlePushToSheets}
                    disabled={isSyncing}
                    className="w-full bg-slate-950 hover:bg-slate-850 dark:bg-teal-600 disabled:opacity-40 text-white text-[10px] font-bold uppercase tracking-wide py-2.5 px-3 rounded flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0" />
                    Push Roster & Kunci Sesi Secara Manual
                  </button>

                  <button
                    id="sheets-pull-btn"
                    onClick={handlePullFromSheets}
                    disabled={isSyncing}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80 disabled:opacity-40 text-slate-700 dark:text-slate-200 text-[10px] font-bold uppercase tracking-wide py-2.5 px-3 rounded flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <RefreshCw className="h-3.5 w-3.5 shrink-0 text-slate-450 dark:text-teal-400" />
                    Ambil Data Terbaharu Dari Google Sheets
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg p-4 text-center space-y-3">
                <h4 className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider">MUAT TURUN BACKUP DATA TEMPATAN</h4>
                <p className="text-[10px] text-slate-400">Alternatif selamat sekiranya firewall DELIMa atau sekolah menyekat sambungan awan.</p>
                
                <div className="flex flex-col gap-2 pt-1 font-mono">
                  <button
                    id="download-backup-students-btn"
                    onClick={() => handleDownloadBackupCSV('students')}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-[10px] font-bold uppercase tracking-wide py-2.5 px-3 rounded flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0 text-slate-450 dark:text-teal-400" />
                    Saring Roster Murid (CSV)
                  </button>

                  <button
                    id="download-backup-attendance-btn"
                    onClick={() => handleDownloadBackupCSV('attendance')}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-[10px] font-bold uppercase tracking-wide py-2.5 px-3 rounded flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0 text-slate-450 dark:text-teal-400" />
                    Log Kehadiran (CSV)
                  </button>

                  <button
                    id="download-backup-discipline-btn"
                    onClick={() => handleDownloadBackupCSV('discipline')}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-[10px] font-bold uppercase tracking-wide py-2.5 px-3 rounded flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0 text-slate-450 dark:text-teal-400" />
                    Rekod Kes Disiplin (CSV)
                  </button>
                </div>
              </div>

            </div>
            
            {/* Guide & script copy area (Right column) */}
            <div className="lg:col-span-7 space-y-3 w-full">
              <div className="bg-slate-950 text-slate-100 rounded-xl p-4 font-mono text-[11px] leading-relaxed border border-slate-800 shadow-xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-teal-400 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1">
                    <Cloud className="h-3.5 w-3.5" /> Skrip Integrasi Google Apps Script
                  </span>
                  <button
                    id="copy-apps-script-code"
                    type="button"
                    onClick={() => {
                      const codeElement = document.getElementById('apps-script-code-text');
                      if (codeElement) {
                        navigator.clipboard.writeText(codeElement.textContent || '');
                        addToast('Kod Google Apps Script berjaya disalin!', 'success');
                      }
                    }}
                    className="bg-indigo-900/65 hover:bg-indigo-800 text-teal-350 text-[9px] uppercase font-bold px-2 py-1 rounded cursor-pointer transition-all active:scale-[0.97]"
                  >
                    Salin Kod
                  </button>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] text-slate-400 font-semibold uppercase font-sans">Langkah Konfigurasi:</p>
                  <ol className="list-decimal pl-4 space-y-0.5 text-slate-300 font-sans text-[10px] leading-snug">
                    <li>Buka Google Sheets sasaran anda.</li>
                    <li>Sediakan 4 tab kosong bernama: **Students**, **Kehadiran**, **Disiplin**, **Settings**.</li>
                    <li>Pergi ke **Extensions &gt; Apps Script**.</li>
                    <li>Padam semua kod sedia ada, tampalkan kod di bawah.</li>
                    <li>Klik **"Save" (Ctrl+S)**.</li>
                    <li>Klik **Deploy &gt; New Deployment**. Pilih jenis **Web App**.</li>
                    <li>Setkan **"Execute as"** ke **"Me" (anda)**.</li>
                    <li>Setkan **"Who has access"** ke **"Anyone"** (Sangat Wajib!).</li>
                    <li>Klik **Deploy**, lakukan keizinan akaun Google sekiranya diminta.</li>
                    <li>Salin **"Web App URL"** yang diberikan (berakhir dengan `/exec`).</li>
                    <li>Tampalkan URL tersebut ke kotak input di sebelah kiri panel dan klik Simpan.</li>
                  </ol>
                </div>

                <div className="border border-slate-800 rounded bg-slate-900/50 p-2 text-slate-300 overflow-auto max-h-52 text-[9px] leading-snug font-mono">
                  <pre id="apps-script-code-text">{`// Google Apps Script Backend API untuk Sistem Kehadiran & Disiplin STPM
// ⚠️ INFO PENTING: JANGAN klik butang "Run" (Jalankan) dalam Google Apps Script Editor!
// Sila abaikan ralat "TypeError: Cannot read properties of undefined (reading 'parameter')" jika anda tekan Run.
// Ralat ini berlaku kerana doGet(e) memerlukan sambungan parameter 'e' dari apps, bukan dijalankan dalam editor secara manual.
// Anda hanya perlu klik "Deploy" -> "New deployment" untuk mengaktifkan skrip ini.

function doGet(e) {
  var action = e.parameter.action;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  if (action === "getData") {
    return handleGetData(ss);
  }
  
  return jsonResponse({ success: false, message: "Action not found" });
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var payload;
  try {
    payload = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonResponse({ success: false, message: "Invalid JSON payload: " + err.toString() });
  }
  
  var action = payload.action;
  
  if (action === "login") {
    return handleLogin(ss, payload);
  } else if (action === "saveAttendance") {
    return handleSaveAttendance(ss, payload);
  } else if (action === "saveDiscipline") {
    return handleSaveDiscipline(ss, payload);
  } else if (action === "updateStudents") {
    return handleUpdateStudents(ss, payload);
  } else if (action === "updateSettings") {
    return handleUpdateSettings(ss, payload);
  } else if (action === "clearAttendance") {
    return handleClearAttendance(ss, payload);
  } else if (action === "clearDiscipline") {
    return handleClearDiscipline(ss, payload);
  } else if (action === "resetAllData") {
    return handleResetAllData(ss, payload);
  }
  
  return jsonResponse({ success: false, message: "Unknown action: " + action });
}

function handleClearAttendance(ss, payload) {
  try {
    var sheet = getOrCreateSheet(ss, "Kehadiran", ["tarikh", "nama", "kelas", "sesi", "status"]);
    sheet.clearContents();
    sheet.appendRow(["tarikh", "nama", "kelas", "sesi", "status"]);
    return jsonResponse({ success: true, message: "Semua kehadiran didelete!" });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

function handleClearDiscipline(ss, payload) {
  try {
    var sheet = getOrCreateSheet(ss, "Disiplin", ["tarikh", "nama", "kelas", "sesi", "kes", "catatan"]);
    sheet.clearContents();
    sheet.appendRow(["tarikh", "nama", "kelas", "sesi", "kes", "catatan"]);
    return jsonResponse({ success: true, message: "Semua kes disiplin didelete!" });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

function handleResetAllData(ss, payload) {
  try {
    var sheet1 = getOrCreateSheet(ss, "Kehadiran", ["tarikh", "nama", "kelas", "sesi", "status"]);
    sheet1.clearContents();
    sheet1.appendRow(["tarikh", "nama", "kelas", "sesi", "status"]);
    var sheet2 = getOrCreateSheet(ss, "Disiplin", ["tarikh", "nama", "kelas", "sesi", "kes", "catatan"]);
    sheet2.clearContents();
    sheet2.appendRow(["tarikh", "nama", "kelas", "sesi", "kes", "catatan"]);
    return jsonResponse({ success: true, message: "Semua data diclear!" });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeader("Access-Control-Allow-Origin", "*");
}

function formatDate(dateVal) {
  if (dateVal instanceof Date) {
    var yyyy = dateVal.getFullYear();
    var mm = dateVal.getMonth() + 1;
    var dd = dateVal.getDate();
    return yyyy + "-" + (mm < 10 ? "0" : "") + mm + "-" + (dd < 10 ? "0" : "") + dd;
  }
  var str = String(dateVal);
  if (str.indexOf("T") > -1) {
    return str.split("T")[0];
  }
  return str;
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.appendRow(headers);
    }
  }
  return sheet;
}

function handleGetData(ss) {
  try {
    // 1. Students
    var studentSheet = getOrCreateSheet(ss, "Students", ["id", "nama", "kelas", "sesi"]);
    var students = [];
    var data = studentSheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (data[i][1]) {
        students.push({
          id: String(data[i][0] || ("S_AUTO_" + i)),
          nama: String(data[i][1]),
          kelas: String(data[i][2] || "6A1"),
          sesi: String(data[i][3] || "STPM 2026")
        });
      }
    }
    
    // 2. Kehadiran
    var attSheet = getOrCreateSheet(ss, "Kehadiran", ["tarikh", "nama", "kelas", "sesi", "status"]);
    var attendance = [];
    var dataAtt = attSheet.getDataRange().getValues();
    for (var i = 1; i < dataAtt.length; i++) {
      if (dataAtt[i][0] && dataAtt[i][1]) {
        attendance.push({
          tarikh: formatDate(dataAtt[i][0]),
          nama: String(dataAtt[i][1]),
          kelas: String(dataAtt[i][2]),
          sesi: String(dataAtt[i][3]),
          status: String(dataAtt[i][4] || "Hadir")
        });
      }
    }
    
    // 3. Disiplin
    var dispSheet = getOrCreateSheet(ss, "Disiplin", ["tarikh", "nama", "kelas", "sesi", "kes", "catatan"]);
    var discipline = [];
    var dataDisp = dispSheet.getDataRange().getValues();
    for (var i = 1; i < dataDisp.length; i++) {
      if (dataDisp[i][0] && dataDisp[i][1]) {
        discipline.push({
          tarikh: formatDate(dataDisp[i][0]),
          nama: String(dataDisp[i][1]),
          kelas: String(dataDisp[i][2]),
          sesi: String(dataDisp[i][3]),
          kes: dataDisp[i][4] ? String(dataDisp[i][4]).split(",").map(function(s) { return s.trim(); }) : [],
          catatan: String(dataDisp[i][5] || "")
        });
      }
    }
    
    // 4. Settings
    var settingsSheet = getOrCreateSheet(ss, "Settings", ["role", "password"]);
    if (settingsSheet.getLastRow() <= 1) {
      settingsSheet.appendRow(["Ketua Kelas / Pengawas", "tingkatan6"]);
      settingsSheet.appendRow(["Guru", "guru6stpm"]);
      settingsSheet.appendRow(["Admin", "admin6stpm"]);
      settingsSheet.appendRow(["activeSesi", "STPM 2026"]);
      settingsSheet.appendRow(["caseTypes", "Datang lewat, Rambut panjang, Rambut berwarna, Ponteng, Tidak memakai lencana, Tidak memakai tali leher, Main telefon, Bising dalam kelas, Lain-lain"]);
      settingsSheet.appendRow(["sessions", "STPM 2026, STPM 2027"]);
    }
    
    var passcodes = {
      "Ketua Kelas / Pengawas": "tingkatan6",
      "Guru": "guru6stpm",
      "Admin": "admin6stpm"
    };
    var activeSesi = "STPM 2026";
    var caseTypes = [
      "Datang lewat", "Rambut panjang", "Rambut berwarna", "Ponteng", 
      "Tidak memakai lencana", "Tidak memakai tali leher", "Main telefon", 
      "Bising dalam kelas", "Lain-lain"
    ];
    var sessions = ["STPM 2026", "STPM 2027"];
    
    var dataSet = settingsSheet.getDataRange().getValues();
    for (var i = 1; i < dataSet.length; i++) {
      var key = dataSet[i][0];
      var val = dataSet[i][1];
      if (!key) continue;
      if (key === "Ketua Kelas / Pengawas" || key === "Guru" || key === "Admin") {
        passcodes[key] = String(val);
      } else if (key === "activeSesi") {
        activeSesi = String(val);
      } else if (key === "caseTypes") {
        caseTypes = String(val).split(",").map(function(s) { return s.trim(); });
      } else if (key === "sessions") {
        sessions = String(val).split(",").map(function(s) { return s.trim(); });
      }
    }
    
    return jsonResponse({
      success: true,
      students: students,
      attendance: attendance,
      discipline: discipline,
      settings: { activeSesi: activeSesi, caseTypes: caseTypes, sessions: sessions },
      passcodes: passcodes
    });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

function handleLogin(ss, payload) {
  var role = payload.role;
  var password = payload.password;
  var username = payload.username;
  
  var settingsSheet = getOrCreateSheet(ss, "Settings", ["role", "password"]);
  var data = settingsSheet.getDataRange().getValues();
  var correctPassword = "";
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === role) {
      correctPassword = String(data[i][1]);
      break;
    }
  }
  
  if (correctPassword && password === correctPassword) {
    return jsonResponse({ success: true, role: role, username: username || role });
  } else {
    return jsonResponse({ success: false, message: "Kata laluan salah untuk peranan " + role });
  }
}

function handleSaveAttendance(ss, payload) {
  try {
    var sheet = getOrCreateSheet(ss, "Kehadiran", ["tarikh", "nama", "kelas", "sesi", "status"]);
    var records = payload.records;
    if (!records || records.length === 0) {
      return jsonResponse({ success: true, message: "Tiada rekod disimpan." });
    }
    
    var sample = records[0];
    var targetDate = sample.tarikh;
    var targetKelas = sample.kelas;
    var targetSesi = sample.sesi;
    
    var data = sheet.getDataRange().getValues();
    var header = data[0];
    var newRows = [header];
    
    for (var i = 1; i < data.length; i++) {
      var rowDate = formatDate(data[i][0]);
      var rowKelas = String(data[i][2]);
      var rowSesi = String(data[i][3]);
      
      if (!(rowDate === targetDate && rowKelas === targetKelas && rowSesi === targetSesi)) {
        newRows.push(data[i]);
      }
    }
    
    for (var j = 0; j < records.length; j++) {
      var rec = records[j];
      newRows.push([rec.tarikh, rec.nama, rec.kelas, rec.sesi, rec.status]);
    }
    
    sheet.clearContents();
    sheet.getRange(1, 1, newRows.length, 5).setValues(newRows);
    
    return jsonResponse({ success: true, message: "Kehadiran disimpan semula!" });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

function handleSaveDiscipline(ss, payload) {
  try {
    var sheet = getOrCreateSheet(ss, "Disiplin", ["tarikh", "nama", "kelas", "sesi", "kes", "catatan"]);
    var rec = payload.record;
    var kesStr = rec.kes ? rec.kes.join(", ") : "";
    sheet.appendRow([rec.tarikh, rec.nama, rec.kelas, rec.sesi, kesStr, rec.catatan || ""]);
    
    return jsonResponse({ success: true, message: "Laporan kes berjaya dimasukkan!" });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

function handleUpdateStudents(ss, payload) {
  try {
    var sheet = getOrCreateSheet(ss, "Students", ["id", "nama", "kelas", "sesi"]);
    var students = payload.students;
    var rows = [["id", "nama", "kelas", "sesi"]];
    for (var i = 0; i < students.length; i++) {
      var s = students[i];
      rows.push([s.id, s.nama, s.kelas, s.sesi]);
    }
    
    sheet.clearContents();
    sheet.getRange(1, 1, rows.length, 4).setValues(rows);
    return jsonResponse({ success: true, message: "Senarai murid berjaya dikemas kini di Sheets!" });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}

function handleUpdateSettings(ss, payload) {
  try {
    var sheet = getOrCreateSheet(ss, "Settings", ["role", "password"]);
    var settings = payload.settings;
    var passcodes = payload.passcodes;
    
    var rows = [
      ["role", "password"],
      ["Ketua Kelas / Pengawas", passcodes["Ketua Kelas / Pengawas"]],
      ["Guru", passcodes["Guru"]],
      ["Admin", passcodes["Admin"]],
      ["activeSesi", settings.activeSesi],
      ["caseTypes", settings.caseTypes.join(", ")],
      ["sessions", settings.sessions ? settings.sessions.join(", ") : "STPM 2026, STPM 2027"]
    ];
    
    sheet.clearContents();
    sheet.getRange(1, 1, rows.length, 2).setValues(rows);
    return jsonResponse({ success: true, message: "Tetapan sistem berjaya disimpan di Sheets!" });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString() });
  }
}`}
                  </pre>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmModal.isOpen && (
        <div id="custom-confirm-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
          />
          
          {/* Modal card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 relative z-10 transform scale-100 transition-all duration-200">
            <div className="flex items-start gap-3.5">
              <div className={`p-2.5 rounded-xl shrink-0 ${
                confirmModal.danger 
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400' 
                  : 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
              }`}>
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1.5 flex-1">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-mono">
                  {confirmModal.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            
            <div className="flex justify-end gap-2 mt-5 border-t border-slate-100 dark:border-slate-850 pt-3.5">
              <button
                id="confirm-modal-cancel"
                type="button"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-350 dark:hover:bg-slate-750 rounded-lg transition-all cursor-pointer"
              >
                {confirmModal.cancelText || 'Batal'}
              </button>
              <button
                id="confirm-modal-submit"
                type="button"
                onClick={confirmModal.onConfirm}
                className={`px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white rounded-lg transition-all cursor-pointer ${
                  confirmModal.danger
                    ? 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800'
                    : 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800'
                }`}
              >
                {confirmModal.confirmText || 'Sahkan'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
