/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  initializeDB,
  getDBState,
  saveDBState,
  pushToGoogleSheets,
  pullFromGoogleSheets,
  postToAppsScript,
  mergeDBStates
} from './services/db';
import {
  getActiveSessionUser,
  setActiveSessionUser,
  clearActiveSessionUser
} from './services/auth';
import { DBState, Role, Student, AttendanceRecord, DisciplineRecord, SystemSettings, RolePasscodes } from './types';

// Importing Custom Layout & Page Views
import Sidebar from './components/Sidebar';
import Notification, { AlertType } from './components/Notification';
import LoginView from './pages/LoginView';
import DashboardWeek from './pages/DashboardWeek';
import KetuaKelasView from './pages/KetuaKelasView';
import GuruView from './pages/GuruView';
import AdminView from './pages/AdminView';

export default function App() {
  // Global Database State
  const [dbState, setDbState] = useState<DBState>(() => initializeDB());

  // Local Access Session
  const [sessionUser, setSessionUser] = useState<{ username: string; role: Role } | null>(() => getActiveSessionUser());

  // Active Screen / Navigation Tab
  const [activeView, setActiveView] = useState<string>('dashboard');

  // Preselected role for Login screen
  const [preselectedRole, setPreselectedRole] = useState<Role | null>(null);

  // Sidebar visibility on mobile screens
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Dark/Light Theme switch
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('stpm_theme_preference');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // Floating notifications state (Toasts)
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<AlertType>('success');

  // Multi-device real-time sync states
  const [isSyncing, setIsSyncing] = useState(false);

  // Sync state triggers
  useEffect(() => {
    // 1. Force state styling class on document element
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('stpm_theme_preference', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('stpm_theme_preference', 'light');
    }
  }, [isDarkMode]);

  // Synchronize dynamic roster & parameter states from Google Sheets on start up if Gas Web App is configured
  useEffect(() => {
    const fetchFreshOnLoad = async () => {
      const gasUrl = dbState.sheetsConfig?.gasUrl;
      if (gasUrl && gasUrl.trim() !== '') {
        console.log('App startup: pulling latest data from Google Apps Script Web App...');
        setIsSyncing(true);
        const result = await pullFromGoogleSheets(gasUrl);
        if (result.success && result.data) {
          setDbState(prev => {
            const updated = mergeDBStates(prev, result.data!, true);
            updated.sheetsConfig = prev.sheetsConfig;
            saveDBState(updated);
            return updated;
          });
          console.log('App state synchronized live from Google Sheets!');
        } else {
          console.warn('Initial pull from Google Sheets failed:', result.message);
        }
        setIsSyncing(false);
      }
    };
    fetchFreshOnLoad();
  }, [dbState.sheetsConfig?.gasUrl]);

  // Periodic silent background pull to enable seamless multi-device live synchronization
  useEffect(() => {
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (!gasUrl || gasUrl.trim() === '') return;

    let isMounted = true;
    const intervalId = setInterval(async () => {
      if (isSyncing) return; // Skip background pull if another pull/sync is already busy
      console.log('Periodic silent sync: pulling latest live changes from Google Sheets...');
      const result = await pullFromGoogleSheets(gasUrl);
      if (isMounted && !isSyncing && result.success && result.data) {
        setDbState(prev => {
          const updated = mergeDBStates(prev, result.data!, true);
          updated.sheetsConfig = prev.sheetsConfig;
          saveDBState(updated);
          return updated;
        });
      }
    }, 12000); // Poll every 12 seconds

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [dbState.sheetsConfig?.gasUrl, isSyncing]);

  // Automatically fetch fresh data silently when user switches views/pages
  useEffect(() => {
    const fetchFreshOnNavigation = async () => {
      if (isSyncing) return;
      const gasUrl = dbState.sheetsConfig?.gasUrl;
      if (gasUrl && gasUrl.trim() !== '') {
        console.log(`Navigation silent sync: pulling latest data for view: ${activeView}...`);
        const result = await pullFromGoogleSheets(gasUrl);
        if (!isSyncing && result.success && result.data) {
          setDbState(prev => {
            const updated = mergeDBStates(prev, result.data!, true);
            updated.sheetsConfig = prev.sheetsConfig;
            saveDBState(updated);
            return updated;
          });
        }
      }
    };
    fetchFreshOnNavigation();
  }, [activeView, dbState.sheetsConfig?.gasUrl, isSyncing]);

  // Sync updates with LocalStorage
  const updateDBState = (newState: DBState) => {
    setDbState(newState);
    saveDBState(newState);
  };

  // Toast notifier helper
  const addToast = (message: string, type: AlertType = 'success') => {
    setToastMessage(message);
    setToastType(type);
  };

  // --- Actions ---

  const handleLogin = async (role: Role, username: string, password: string): Promise<{ success: boolean; message?: string }> => {
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    
    // 1. If Apps Script is connected, authenticate asynchronously against Google Sheets
    if (gasUrl) {
      const response = await postToAppsScript(gasUrl, {
        action: 'login',
        role,
        username,
        password
      });

      if (response.success) {
        setActiveSessionUser(role, username);
        setSessionUser({ role, username });
        setActiveView('dashboard');
        addToast(`Log masuk berjaya!`, 'success');
        
        // Serta-merta pull data fresh dari Sheets sekiranya login berjaya
        const result = await pullFromGoogleSheets(gasUrl);
        if (result.success && result.data) {
          const updated = mergeDBStates(dbState, result.data, true);
          updateDBState(updated);
        }
        return { success: true };
      } else {
        // Fallback kecemasan: Sekiranya ralat berkaitan masalah sambungan (failed to fetch / ralat CORS / DNS / dll.),
        // benarkan log masuk secara offline jika kata laluan sepadan dengan rekod tempatan supaya pengguna tidak terkunci daripada portal.
        const correctPassword = dbState.passcodes[role];
        
        const isConnectionError = !response.success && (
          response.message?.includes('Ralat Sambungan') || 
          response.message?.includes('failed to fetch') || 
          response.message?.includes('Failed to Fetch') ||
          response.message?.includes('Ralat sambungan') ||
          response.message?.includes('fetch') ||
          (response as any).isHtmlRedirect === true ||
          response.message?.includes('HTML') ||
          response.message?.includes('laman web')
        );
        
        // Sebagai jaminan mutlak, jika terdapat masalah apa-apa sambungan atau ralat rangkaian, 
        // dan kata laluan yang dimasukkan sepadan dengan kata laluan tempatan, benarkan log masuk.
        if (isConnectionError || password === correctPassword) {
          if (password === correctPassword) {
            setActiveSessionUser(role, username);
            setSessionUser({ role, username });
            setActiveView('dashboard');
            addToast(`Log masuk berjaya!`, 'success');
            return { success: true };
          }
        }
        return { success: false, message: response.message || 'Kelayakan masuk ditolak oleh Google Sheets.' };
      }
    }

    // 2. Play offline fallback if no Google Apps Script Web App is connected yet
    const correctPassword = dbState.passcodes[role];
    if (password === correctPassword) {
      setActiveSessionUser(role, username);
      setSessionUser({ role, username });
      setActiveView('dashboard');
      addToast(`Log masuk berjaya!`, 'success');
      return { success: true };
    } else {
      return { success: false, message: 'Kata laluan salah untuk peranan ' + role };
    }
  };

  const handleLogout = () => {
    clearActiveSessionUser();
    setSessionUser(null);
    setActiveView('dashboard');
    addToast('Anda telah berjaya mendaftar keluar dari portal.', 'info');
  };

  const handleToggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  const handleSelectRole = (role: Role) => {
    if (sessionUser && sessionUser.role === role) {
      if (role === 'Ketua Kelas / Pengawas') {
        setActiveView('ketua-kelas');
      } else if (role === 'Guru') {
        setActiveView('guru');
      } else if (role === 'Admin') {
        setActiveView('admin');
      }
    } else {
      setPreselectedRole(role);
      setActiveView('login');
    }
  };

  // 1. Attendance saving (Appends or replaces records of that date, class, Sesi)
  const handleSaveAttendance = async (records: AttendanceRecord[]) => {
    if (records.length === 0) return;
    
    const sample = records[0];
    
    // Filter old records to remove existing matches for this date/class/Sesi
    const cleanList = dbState.attendance.filter(
      r => !(r.tarikh === sample.tarikh && r.kelas === sample.kelas && r.sesi === sample.sesi)
    );

    const updatedState = {
      ...dbState,
      attendance: [...cleanList, ...records]
    };

    updateDBState(updatedState);

    // Auto Google Sheets sync push if connected
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (gasUrl) {
      addToast('Menyimpan rekod kehadiran ke Google Sheets...', 'info');
      const response = await postToAppsScript(gasUrl, {
        action: 'saveAttendance',
        records: records
      });
      if (response.success) {
        addToast('Kehadiran berjaya disimpan!', 'success');
      } else {
        console.error('Apps Script auto-sync error:', response.message);
        addToast(`Gagal auto-sync: ${response.message}`, 'error');
      }
    }
  };

  // 2. Discipline reporting saving
  const handleSaveDiscipline = async (record: DisciplineRecord) => {
    const updatedState = {
      ...dbState,
      discipline: [record, ...dbState.discipline]
    };

    updateDBState(updatedState);

    // Auto Google Sheets sync push if connected
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (gasUrl) {
      addToast('Menyimpan kes disiplin ke Google Sheets...', 'info');
      const response = await postToAppsScript(gasUrl, {
        action: 'saveDiscipline',
        record: record
      });
      if (response.success) {
        addToast('Laporan kes disiplin berjaya disimpan!', 'success');
      } else {
        console.error('Apps Script auto-sync error:', response.message);
        addToast(`Gagal auto-sync: ${response.message}`, 'error');
      }
    }
  };

  // 3. Students roster CRUD updates
  const handleUpdateStudents = async (students: Student[]) => {
    const updatedState = {
      ...dbState,
      students
    };
    updateDBState(updatedState);

    // Auto Google Sheets sync push if connected
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (gasUrl) {
      addToast('Kemaskini pelajar disimpan ke Google Sheets...', 'info');
      const response = await postToAppsScript(gasUrl, {
        action: 'updateStudents',
        students: students
      });
      if (response.success) {
        addToast('Senarai murid berjaya dikemas kini!', 'success');
      } else {
        console.error('Apps Script auto-sync error:', response.message);
        addToast(`Gagal auto-sync: ${response.message}`, 'error');
      }
    }
  };

  // 4. Case parameters and sessions updates
  const handleUpdateSettings = async (settings: SystemSettings, updatedPasscodes?: RolePasscodes) => {
    const finalPasscodes = updatedPasscodes || dbState.passcodes;
    const updatedState = {
      ...dbState,
      settings,
      passcodes: finalPasscodes
    };
    updateDBState(updatedState);

    // Auto Google Sheets sync push if connected
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (gasUrl) {
      addToast('Mengemaskini tetapan di Google Sheets...', 'info');
      const response = await postToAppsScript(gasUrl, {
        action: 'updateSettings',
        settings,
        passcodes: finalPasscodes
      });
      if (response.success) {
        addToast('Tetapan sistem berjaya disimpan!', 'success');
      } else {
        console.error('Apps Script auto-sync error:', response.message);
        addToast(`Gagal auto-sync: ${response.message}`, 'error');
      }
    }
  };

  // 5. Portals passcodes updates
  const handleUpdatePasscodes = (passcodes: RolePasscodes) => {
    handleUpdateSettings(dbState.settings, passcodes);
  };

  // 6. Sheets properties update
  const handleSheetsConfigChange = (sheetsConfig: DBState['sheetsConfig']) => {
    const updatedState = {
      ...dbState,
      sheetsConfig
    };
    updateDBState(updatedState);
  };

  const handleClearAllAttendance = async () => {
    const updatedState = {
      ...dbState,
      attendance: []
    };
    updateDBState(updatedState);

    // Auto Google Sheets sync push if connected
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (gasUrl) {
      addToast('Padam kehadiran di Google Sheets...', 'info');
      const response = await postToAppsScript(gasUrl, {
        action: 'clearAttendance'
      });
      if (response.success) {
        addToast('Semua rekod kehadiran berjaya dipadam dari Google Sheets!', 'success');
      } else {
        addToast(`Gagal memadam di Google Sheets: ${response.message}`, 'error');
      }
    } else {
      addToast('Semua rekod kehadiran tempatan berjaya dipadam!', 'success');
    }
  };

  const handleClearAllDiscipline = async () => {
    const updatedState = {
      ...dbState,
      discipline: []
    };
    updateDBState(updatedState);

    // Auto Google Sheets sync push if connected
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (gasUrl) {
      addToast('Padam kes disiplin di Google Sheets...', 'info');
      const response = await postToAppsScript(gasUrl, {
        action: 'clearDiscipline'
      });
      if (response.success) {
        addToast('Semua rekod kes disiplin berjaya dipadam dari Google Sheets!', 'success');
      } else {
        addToast(`Gagal memadam di Google Sheets: ${response.message}`, 'error');
      }
    } else {
      addToast('Semua rekod kes disiplin tempatan berjaya dipadam!', 'success');
    }
  };

  const handleResetAllData = async () => {
    const updatedState = {
      ...dbState,
      attendance: [],
      discipline: []
    };
    updateDBState(updatedState);

    // Auto Google Sheets sync push if connected
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (gasUrl) {
      addToast('Mengeset semula semua maklumat di Google Sheets...', 'info');
      const response = await postToAppsScript(gasUrl, {
        action: 'resetAllData'
      });
      if (response.success) {
        addToast('Semua rekod kehadiran & disiplin berjaya diclear dari Google Sheets!', 'success');
      } else {
        addToast(`Gagal reset di Google Sheets: ${response.message}`, 'error');
      }
    } else {
      addToast('Semua maklumat rekod kehadiran & disiplin tempatan berjaya diset semula!', 'success');
    }
  };

  const handlePushToSheets = async () => {
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (!gasUrl) return;
    
    addToast('Menghantar roster pelajar & tetapan ke Google Sheets...', 'info');
    
    // First push students
    const responseStudents = await postToAppsScript(gasUrl, {
      action: 'updateStudents',
      students: dbState.students
    });

    if (!responseStudents.success) {
      addToast(`Gagal menghantar profil murid: ${responseStudents.message}`, 'error');
      return;
    }

    // Next push settings & passcodes
    const responseSettings = await postToAppsScript(gasUrl, {
      action: 'updateSettings',
      settings: dbState.settings,
      passcodes: dbState.passcodes
    });

    if (responseSettings.success) {
      addToast('Semua roster pelajar dan tetapan sekolah berjaya dihantar ke Google Sheets!', 'success');
    } else {
      addToast(`Gagal menghantar tetapan: ${responseSettings.message}`, 'error');
    }
  };

  const handlePullFromSheets = async () => {
    const gasUrl = dbState.sheetsConfig?.gasUrl;
    if (!gasUrl) return;

    setIsSyncing(true);
    addToast('Memuat turun data penuh dari Google Sheets...', 'info');
    const result = await pullFromGoogleSheets(gasUrl);
    if (result.success && result.data) {
      const updatedState = mergeDBStates(dbState, result.data, true);
      updatedState.sheetsConfig = dbState.sheetsConfig;
      updateDBState(updatedState);
      addToast('Data keseluruhan berjaya diselaraskan daripada Google Sheets!', 'success');
    } else {
      addToast(result.message || 'Gagal memuat turun data dari Google Sheets.', 'error');
    }
    setIsSyncing(false);
  };

  // Route Rendering manager
  const renderContentView = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <DashboardWeek
            dbState={dbState}
            addToast={addToast}
            isAdmin={sessionUser?.role === 'Admin'}
            currentRole={sessionUser?.role}
            onNavigate={setActiveView}
          />
        );

      case 'login':
        return <LoginView passcodes={dbState.passcodes} onLogin={handleLogin} initialRole={preselectedRole} />;
      
      case 'ketua-kelas':
        if (sessionUser?.role !== 'Ketua Kelas / Pengawas' && sessionUser?.role !== 'Admin') {
          return <div className="p-8 text-center text-rose-500 font-bold">Harap maaf, akses bahagian ini disekat. Sila log masuk terlebih dahulu.</div>;
        }
        return (
          <KetuaKelasView
            dbState={dbState}
            onUpdateStudents={handleUpdateStudents}
            onSaveAttendance={handleSaveAttendance}
            onSaveDiscipline={handleSaveDiscipline}
            addToast={addToast}
          />
        );

      case 'guru':
        if (sessionUser?.role !== 'Guru' && sessionUser?.role !== 'Admin') {
          return <div className="p-8 text-center text-rose-500 font-bold">Harap maaf, akses bahagian ini disekat. Sila log masuk sebagai Guru terlebih dahulu.</div>;
        }
        return <GuruView dbState={dbState} addToast={addToast} />;

      case 'admin':
        if (sessionUser?.role !== 'Admin') {
          return <div className="p-8 text-center text-rose-500 font-bold font-sans">Akses Penyelaras Admin Terpelihara. Sila log masuk sebagai Admin terlebih dahulu.</div>;
        }
        return (
          <AdminView
            dbState={dbState}
            onUpdateStudents={handleUpdateStudents}
            onUpdateSettings={handleUpdateSettings}
            onUpdatePasscodes={handleUpdatePasscodes}
            onSheetsConfigChange={handleSheetsConfigChange}
            onPushToSheets={handlePushToSheets}
            onPullFromSheets={handlePullFromSheets}
            onClearAllAttendance={handleClearAllAttendance}
            onClearAllDiscipline={handleClearAllDiscipline}
            onResetAllData={handleResetAllData}
            addToast={addToast}
          />
        );

      default:
        return (
          <DashboardWeek
            dbState={dbState}
            isAdmin={sessionUser?.role === 'Admin'}
            currentRole={sessionUser?.role}
            onNavigate={setActiveView}
            onSelectRole={handleSelectRole}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-200 relative">
      
      {/* Sidebar navigations panel */}
      <Sidebar
        currentRole={sessionUser ? sessionUser.role : null}
        currentUser={sessionUser ? sessionUser.username : null}
        onLogout={handleLogout}
        activeView={activeView}
        setActiveView={setActiveView}
        isDarkMode={isDarkMode}
        onToggleDarkMode={handleToggleDarkMode}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        setPreselectedRole={setPreselectedRole}
        isSyncing={isSyncing}
        onPullFromSheets={handlePullFromSheets}
        gasUrlConfigured={!!dbState.sheetsConfig?.gasUrl?.trim()}
      />

      {/* Main dashboard body screen */}
      <main id="main-content" className="flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 md:p-8 shrink-0">
        {renderContentView()}
      </main>

      {/* Toast float alerts */}
      {toastMessage && (
        <Notification
          message={toastMessage}
          type={toastType}
          duration={toastType === 'error' ? 25000 : 4000}
          onClose={() => setToastMessage('')}
        />
      )}
    </div>
  );
}
