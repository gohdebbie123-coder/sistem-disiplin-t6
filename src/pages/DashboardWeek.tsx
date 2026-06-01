/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect } from 'react';
import { Calendar, Layers, Plus, Copy, Check, Users, Sparkles, BookOpen, Shield, ArrowRight, Lock, GraduationCap } from 'lucide-react';
import { DBState, Role } from '../types';
import { motion } from 'motion/react';

interface DashboardWeekProps {
  dbState: DBState;
  addToast?: (msg: string, type: 'success' | 'error' | 'info') => void;
  isAdmin?: boolean;
  currentRole?: string | null;
  onNavigate?: (view: string) => void;
  onSelectRole?: (role: Role) => void;
}

export default function DashboardWeek({ dbState, addToast, isAdmin, currentRole, onNavigate, onSelectRole }: DashboardWeekProps) {
  
  // States
  const [selectedSesi, setSelectedSesi] = useState<string>(() => {
    return localStorage.getItem('stpm_selected_sesi') || dbState.settings.activeSesi;
  });

  const [customSessions, setCustomSessions] = useState<string[]>(() => {
    const saved = localStorage.getItem('stpm_custom_added_sessions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        console.error('Error parsing custom sessions', e);
      }
    }
    return [];
  });

  const [newSesiName, setNewSesiName] = useState('');
  const [showAddSesiForm, setShowAddSesiForm] = useState(false);
  const [copiedDay, setCopiedDay] = useState<string | null>(null);
  const [copiedWeekly, setCopiedWeekly] = useState(false);
  const [includeSaturday, setIncludeSaturday] = useState<boolean>(() => {
    return localStorage.getItem('stpm_include_saturday') === 'true';
  });

  const [lastWarnedKey, setLastWarnedKey] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('stpm_last_warned_key') || '';
    }
    return '';
  });

  // Combined Sessions List
  const availableSessions = useMemo(() => {
    const defaultSesi = ['STPM 2026', 'STPM 2027'];
    const merged = [...defaultSesi, ...customSessions];
    return Array.from(new Set(merged)).filter(Boolean);
  }, [customSessions]);

  // Double-checking classes for the currently viewed session
  const getClassesForSesi = (sesi: string): string[] => {
    if (sesi === 'STPM 2026') return ['6A1', '6A2'];
    if (sesi === 'STPM 2027') return ['6B1', '6B2'];
    
    // Dynamic added session: find what classes have students registered in the DB
    const studentClasses = dbState.students
      .filter(s => s.sesi === sesi)
      .map(s => s.kelas);
    const uniqueClasses = Array.from(new Set(studentClasses)).sort();
    
    // Fallback if no students are registered yet to this dynamic session
    return uniqueClasses.length > 0 ? uniqueClasses : ['6A1', '6A2'];
  };

  const activeClasses = useMemo(() => {
    return getClassesForSesi(selectedSesi);
  }, [selectedSesi, dbState.students]);

  // Today marker
  const todayStr = useMemo(() => {
    return new Date().toISOString().split('T')[0];
  }, []);

  // Large current date formatter - visually stunning
  const formattedLargeDate = useMemo(() => {
    const today = new Date();
    const malayDays = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
    const malayMonths = [
      'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
      'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'
    ];
    return {
      dayName: malayDays[today.getDay()],
      dateNum: today.getDate(),
      monthYear: `${malayMonths[today.getMonth()]} ${today.getFullYear()}`
    };
  }, []);

  // Store selection
  useEffect(() => {
    localStorage.setItem('stpm_selected_sesi', selectedSesi);
  }, [selectedSesi]);

  // Find missing classes for TODAY
  const missingClassesToday = useMemo(() => {
    // Weekend check: 0 is Sunday, 6 is Saturday
    const today = new Date();
    const dayOfWeek = today.getDay();
    if (dayOfWeek === 0) return []; // Sunday has no classes
    if (dayOfWeek === 6 && !includeSaturday) return []; // Saturday has no classes unless includeSaturday is true

    const missing: string[] = [];
    activeClasses.forEach(className => {
      const classStudents = dbState.students.filter(
        s => s.sesi === selectedSesi && s.kelas === className && s.nama && s.nama.trim() !== ''
      );
      if (classStudents.length > 0) {
        const hasRecords = dbState.attendance.some(
          r => r.tarikh === todayStr && r.kelas === className && r.sesi === selectedSesi
        );
        if (!hasRecords) {
          missing.push(className);
        }
      }
    });
    return missing;
  }, [dbState.students, dbState.attendance, activeClasses, selectedSesi, todayStr, includeSaturday]);

  // Auto trigger warning toast on mounting/loading and changes
  useEffect(() => {
    if (!addToast) return;
    if (missingClassesToday.length === 0) return;

    const warningKey = `${selectedSesi}_${todayStr}_${missingClassesToday.join(',')}`;
    if (warningKey === lastWarnedKey) return;

    const timer = setTimeout(() => {
      addToast(
        `Peringatan: Kelas ${missingClassesToday.join(', ')} belum mengisi rekod kehadiran bagi hari ini (${formattedLargeDate.dayName.toUpperCase()}, ${formattedLargeDate.dateNum} ${formattedLargeDate.monthYear})!`,
        'info'
      );
      setLastWarnedKey(warningKey);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('stpm_last_warned_key', warningKey);
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [missingClassesToday, selectedSesi, todayStr, addToast, formattedLargeDate, lastWarnedKey]);

  // Dynamic Calculation of Days in the Current week (Monday - Friday, optionally Saturday)
  const weekDays = useMemo(() => {
    const today = new Date();
    const currentDay = today.getDay();
    const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1;
    
    const days = [];
    const names = ['ISNIN', 'SELASA', 'RABU', 'KHAMIS', 'JUMAAT', 'SABTU'];
    const limit = includeSaturday ? 6 : 5;
    for (let i = 0; i < limit; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - distanceToMonday + i);
      const dateStr = d.toISOString().split('T')[0];
      
      const dayNum = d.getDate();
      const monthNum = d.getMonth() + 1;
      const shortFormat = `${dayNum}/${monthNum}`;
      
      days.push({
        name: names[i],
        date: dateStr,
        formatted: shortFormat,
        fullFormatted: d.toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' })
      });
    }
    return days;
  }, [includeSaturday]);

  // Handler to add a future session
  const handleAddSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newSesiName.trim().toUpperCase();
    if (!cleanName) return;

    if (availableSessions.includes(cleanName)) {
      if (addToast) addToast(`Sesi ${cleanName} sudah sedia wujud!`, 'error');
      return;
    }

    const updated = [...customSessions, cleanName];
    setCustomSessions(updated);
    localStorage.setItem('stpm_custom_added_sessions', JSON.stringify(updated));
    setSelectedSesi(cleanName);
    setNewSesiName('');
    setShowAddSesiForm(false);

    if (addToast) {
      addToast(`Sesi akademik ${cleanName} berjaya didaftarkan!`, 'success');
    }
  };

  // Helper: Computes the record content for a class & date
  const computeClassReport = (dayDate: string, className: string) => {
    // 1. Is day in the future relative to today?
    const isFuture = dayDate > todayStr;

    // 2. Total students in this class and session
    const classStudents = dbState.students.filter(
      s => s.sesi === selectedSesi && s.kelas === className && s.nama && s.nama.trim() !== ''
    );
    const totalStudents = classStudents.length;

    // Build lookup set of registered student names for this class & session
    const registeredStudentNames = new Set(classStudents.map(s => s.nama.toLowerCase().trim()));

    // 3. Current active attendance records (filtered to registered students only)
    const classRecords = dbState.attendance.filter(
      r => r.tarikh === dayDate && r.kelas === className && r.sesi === selectedSesi && registeredStudentNames.has(r.nama.toLowerCase().trim())
    );
    const isRecorded = classRecords.length > 0;

    // 4. If tomorrow/future or no records exist, leave data completely empty
    if (isFuture || !isRecorded || totalStudents === 0) {
      return {
        th: '',
        l: '',
        isRecorded: false
      };
    }

    // 5. Calculate absentees
    const absentees = classRecords.filter(r => r.status !== 'Hadir');
    const presentCount = totalStudents - absentees.length;

    let thText = '';
    if (absentees.length === 0) {
      thText = `Semua hadir [${totalStudents}/${totalStudents}]`;
    } else {
      const parts = absentees.map(a => {
        const typeMap: { [key: string]: string } = {
          'Tidak Hadir': 'TH',
          'MC': 'Sakit',
          'Aktiviti Sekolah': '1K'
        };
        const statusLabel = typeMap[a.status] || a.status;
        const typeNote = a.status === 'Hadir' ? '' : ` (${statusLabel})`;
        return `${a.nama}${typeNote}`;
      });
      thText = `${parts.join(', ')} [${presentCount}/${totalStudents}]`;
    }

    // 6. Calculate discipline infractions (filtered to registered students only)
    const disciplineRecords = dbState.discipline.filter(
      r => r.tarikh === dayDate && r.kelas === className && r.sesi === selectedSesi && registeredStudentNames.has(r.nama.toLowerCase().trim())
    );

    let lText = '';
    if (disciplineRecords.length > 0) {
      lText = disciplineRecords.map(r => {
        const infractions = r.kes.join(', ');
        return `${r.nama} (${infractions})`;
      }).join(', ');
    }

    return {
      th: thText,
      l: lText,
      isRecorded: true
    };
  };

  // Compile a clean text string for a single day report (Telegram format)
  const getDayReportText = (day: typeof weekDays[0]) => {
    let text = `🔴 ${day.name} (${day.formatted})\n\n`;
    activeClasses.forEach(className => {
      const rep = computeClassReport(day.date, className);
      text += `${className}\n`;
      text += `TH: ${rep.th}\n`;
      text += `⚠️: ${rep.l}\n\n`;
    });
    return text.trim();
  };

  // Compile full week report
  const getWeeklyReportText = () => {
    let final = `--- REKOD SEMAKAN MINGGUAN ---\nSesi: ${selectedSesi}\n\n`;
    weekDays.forEach(day => {
      final += getDayReportText(day) + '\n\n' + '━'.repeat(20) + '\n\n';
    });
    return final.trim();
  };

  // Handle copying a single day's text
  const copyDayText = (day: typeof weekDays[0]) => {
    const textStr = getDayReportText(day);
    navigator.clipboard.writeText(textStr).then(() => {
      setCopiedDay(day.name);
      if (addToast) addToast(`Laporan hari ${day.name} disalin ke papan keratan!`, 'success');
      setTimeout(() => setCopiedDay(null), 2500);
    });
  };

  // Handle copying the entire weekly report
  const copyWeeklyText = () => {
    const textStr = getWeeklyReportText();
    navigator.clipboard.writeText(textStr).then(() => {
      setCopiedWeekly(true);
      if (addToast) addToast('Laporan lengkap mingguan disalin ke papan keratan!', 'success');
      setTimeout(() => setCopiedWeekly(false), 2500);
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 font-sans text-slate-800 dark:text-slate-100">
      
      {/* 1. Visually Prominent LARGE DATE presentation */}
      <div id="dynamic-large-date-badge" className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 sm:p-8 rounded-3xl shadow-xs flex flex-col sm:flex-row items-center gap-6 justify-between">
        <div className="flex items-center gap-5 text-center sm:text-left flex-col sm:flex-row">
          <div className="p-4 bg-indigo-50 dark:bg-slate-950/40 rounded-2xl text-indigo-600 dark:text-teal-400 shrink-0 border border-indigo-100/30 dark:border-slate-800">
            <Calendar className="h-8 w-8 sm:h-10 sm:w-10" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-indigo-500 dark:text-teal-400 uppercase tracking-widest leading-none">
              Hari & Tarikh Semasa
            </p>
            <div className="mt-2.5 flex items-baseline gap-1 justify-center sm:justify-start">
              <span className="text-4xl sm:text-6xl font-black text-slate-900 dark:text-white tracking-tight">
                {formattedLargeDate.dateNum}
              </span>
              <span className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                {formattedLargeDate.monthYear}
              </span>
            </div>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-350 uppercase tracking-wider font-mono mt-1">
              {formattedLargeDate.dayName}
            </p>
          </div>
        </div>
      </div>

      {/* Peringatan Kehadiran Belum Diisi */}
      {missingClassesToday.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          id="warning-missing-attendance-banner"
          className="bg-amber-500/10 dark:bg-amber-500/5 border border-amber-200/60 dark:border-amber-900/40 p-4 sm:p-5 rounded-2xl shadow-2xs flex items-start gap-3.5"
        >
          <div className="p-2.5 bg-amber-100 dark:bg-amber-900/30 rounded-xl text-amber-700 dark:text-amber-400 shrink-0">
            <Shield className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-widest font-sans">
              Peringatan Kehadiran Hari Ini
            </h4>
            <p className="text-xs text-amber-700 dark:text-amber-350/90 mt-1 font-semibold leading-relaxed">
              Terdapat kelas yang <span className="font-extrabold text-amber-950 dark:text-amber-300 underline underline-offset-2">belum mengisi</span> rekod kehadiran bagi hari ini ({formattedLargeDate.dayName.toUpperCase()}, {formattedLargeDate.dateNum} {formattedLargeDate.monthYear}):
            </p>
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {missingClassesToday.map(cls => (
                <span 
                  key={cls}
                  className="inline-flex items-center gap-1 bg-amber-100/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 text-[10px] font-black px-2.5 py-1 rounded-md border border-amber-200/50 dark:border-amber-800/40 font-mono shadow-2xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 animate-pulse shrink-0" />
                  {cls}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      )}





      {/* 2. Interactive Session Selection Panel (Pilihan Sesi) */}
      <div id="session-manager-widget" className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-50 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-slate-400" />
              Sesi Akademik Semasa
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Pilih pangkalan data sesi {isAdmin && 'atau tambah sesi baru untuk rujukan.'}
            </p>
          </div>

          {isAdmin && (
            <button
              onClick={() => setShowAddSesiForm(!showAddSesiForm)}
              className="inline-flex items-center gap-1.5 bg-indigo-50/80 hover:bg-indigo-100 text-indigo-700 dark:bg-slate-950 dark:hover:bg-slate-850 dark:text-teal-400 text-[11px] font-bold px-3 py-1.5 rounded-lg border border-indigo-100/30 dark:border-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Sesi Baru
            </button>
          )}
        </div>

        {/* Dynamic add session inline panel */}
        {isAdmin && showAddSesiForm && (
          <motion.form 
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleAddSessionSubmit} 
            className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-950 rounded-xl max-w-md border border-slate-150 dark:border-slate-850"
          >
            <input
              type="text"
              required
              value={newSesiName}
              onChange={(e) => setNewSesiName(e.target.value)}
              placeholder="Contoh: STPM 2028..."
              className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-bold"
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
            >
              Simpan Sesi
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddSesiForm(false);
                setNewSesiName('');
              }}
              className="text-slate-400 hover:text-slate-600 text-xs px-2 cursor-pointer"
            >
              Batal
            </button>
          </motion.form>
        )}

        {/* Session selector buttons */}
        <div className="flex flex-wrap gap-2">
          {availableSessions.map((sesi) => {
            const isSelected = selectedSesi === sesi;
            const isSystemActive = dbState.settings.activeSesi === sesi;
            
            return (
              <button
                key={sesi}
                onClick={() => setSelectedSesi(sesi)}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold font-sans tracking-wide transition-all cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'bg-indigo-600 dark:bg-teal-600 text-white border-indigo-600 dark:border-teal-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-350 border-slate-200 dark:border-slate-800'
                }`}
              >
                <span>{sesi}</span>
                {isSystemActive && (
                  <span className={`inline-block w-2 h-2 rounded-full ${isSelected ? 'bg-white' : 'bg-green-500'} animate-pulse`} title="Sesi Aktif Utama" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Core feature: PAPAN SEMAKAN MINGGUAN */}
      <div id="papan-semakan-mingguan" className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        
        {/* Board Header Section */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/20">
          <div>
            <span className="text-[10px] font-black text-indigo-600 dark:text-teal-400 bg-indigo-50/80 dark:bg-teal-950/40 border border-indigo-100/30 dark:border-teal-900/40 px-2 py-0.5 rounded uppercase tracking-wider font-mono">
              Salinan Semakan
            </span>
            <h3 className="text-sm font-extrabold uppercase mt-1 tracking-tight text-slate-800 dark:text-white">
              Papan Semakan Ketidakhadiran & Rekod ⚠️ Mingguan ({selectedSesi})
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">
              Senarai susunan hari bagi kehadiran dan laporan lewat. Sesi {selectedSesi} meliputi kelas: <span className="font-bold font-mono text-indigo-500 dark:text-teal-400">{activeClasses.join(' & ')}</span>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 self-start sm:self-auto">
            {/* Include Saturday Toggle Switch */}
            <label className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-extrabold select-none transition-all ${
              (currentRole === 'Guru' || currentRole === 'Admin')
                ? 'bg-teal-500/10 dark:bg-teal-500/5 text-teal-600 dark:text-teal-400 border border-teal-500/20 cursor-pointer hover:bg-teal-500/15'
                : 'bg-slate-150 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-805 cursor-not-allowed opacity-60'
            }`}>
              <input
                type="checkbox"
                disabled={currentRole !== 'Guru' && currentRole !== 'Admin'}
                checked={includeSaturday}
                onChange={(e) => {
                  if (currentRole !== 'Guru' && currentRole !== 'Admin') return;
                  setIncludeSaturday(e.target.checked);
                  localStorage.setItem('stpm_include_saturday', e.target.checked ? 'true' : 'false');
                  if (addToast) {
                    addToast(
                      e.target.checked 
                        ? 'Hari Sabtu (Sesi Khas) telah diletakkan pada Papan Semakan!' 
                        : 'Hari Sabtu dikeluarkan dari Papan Semakan.', 
                      'info'
                    );
                  }
                }}
                className="rounded border-teal-400 text-teal-600 focus:ring-teal-400 h-3.5 w-3.5 cursor-pointer disabled:cursor-not-allowed accent-teal-600 dark:accent-teal-400"
              />
              <span>+ Sertakan Sabtu (Acara Khas)</span>
            </label>

            {(currentRole === 'Ketua Kelas / Pengawas' || currentRole === 'Guru' || currentRole === 'Admin') && (
              <button
                onClick={copyWeeklyText}
                className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-950 text-white dark:bg-teal-600 dark:hover:bg-teal-700 text-[11px] font-black px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
              >
                {copiedWeekly ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedWeekly ? 'Berjaya Disalin!' : 'Salin Laporan Mingguan'}
              </button>
            )}
          </div>
        </div>

        {/* List of Days (Isnin to Jumaat) */}
        <div className="p-5 space-y-6">
          {weekDays.map((day) => {
            const isToday = day.date === todayStr;
            const fullText = getDayReportText(day);
            const isCopied = copiedDay === day.name;

            return (
              <div 
                key={day.date} 
                className={`p-4 rounded-xl border transition-all ${
                  isToday 
                    ? 'border-indigo-200 bg-indigo-50/15 dark:border-teal-800/45 dark:bg-teal-955/10 shadow-xs' 
                    : 'border-slate-100 dark:border-slate-800/50 bg-slate-50/20 dark:bg-slate-950/10'
                }`}
              >
                {/* Individual Day Header */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-805 pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl shrink-0" role="img" aria-label="marker">🔴</span>
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider font-mono">
                        {day.name} ({day.formatted})
                      </h4>
                      <p className="text-[9px] text-slate-400 font-bold uppercase">{day.fullFormatted}</p>
                    </div>
                    {isToday && (
                      <span className="ml-2 inline-flex items-center bg-teal-500 text-white text-[8px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-widest font-mono animate-pulse shrink-0">
                        HARI INI
                      </span>
                    )}
                  </div>

                  {(currentRole === 'Ketua Kelas / Pengawas' || currentRole === 'Guru' || currentRole === 'Admin') && (
                    <button
                      onClick={() => copyDayText(day)}
                      className="inline-flex items-center gap-1 bg-white hover:bg-slate-50 text-slate-700 dark:bg-slate-950 dark:hover:bg-slate-850 dark:text-slate-300 text-[10px] font-bold px-2 py-1 rounded border border-slate-150 dark:border-slate-800 transition-colors shadow-2xs cursor-pointer"
                      title="Salin laporan hari ini sahaja"
                    >
                      {isCopied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                      <span>{isCopied ? 'Disalin' : 'Salin Laporan'}</span>
                    </button>
                  )}
                </div>

                {/* Simulated Telegram Message Body */}
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850/60 font-mono text-xs select-all relative group shadow-inner">
                  {/* Watermark identifier */}
                  <span className="absolute top-2 right-2 text-[8px] text-slate-300 dark:text-slate-700 font-sans font-bold uppercase tracking-widest pointer-events-none">
                    Telegram Log Format
                  </span>

                  <div className="space-y-4">
                    {activeClasses.map(className => {
                      const rep = computeClassReport(day.date, className);
                      return (
                        <div key={className} className="space-y-0.5">
                          <p className="font-bold text-slate-900 dark:text-indigo-300 leading-tight">
                            {className}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed min-h-[16px]">
                            <span className="text-slate-400 font-bold mr-1">TH:</span>
                            {rep.th}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed min-h-[16px]">
                            <span className="text-slate-400 font-bold mr-1" title="Laporan Isu / Lewat">⚠️:</span>
                            {rep.l}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            );
          })}
        </div>

      </div>

    </div>
  );
}
