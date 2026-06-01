/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Search, Filter, Calendar, Printer, BookOpen, UserCheck, 
  AlertOctagon, HelpCircle, ArrowLeftRight, BarChart3, 
  TrendingUp, UserX, ShieldAlert, Users, Award, AlertCircle,
  Copy, FileText, X
} from 'lucide-react';
import { STPMClass, STPMSesi, DBState } from '../types';

interface GuruViewProps {
  dbState: DBState;
  addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export default function GuruView({ dbState, addToast }: GuruViewProps) {
  // Tabs: 'statistik' (Default), 'attendance' (Log list), 'discipline' (Log list)
  const [viewType, setViewType] = useState<'statistik' | 'attendance' | 'discipline'>('statistik');
  
  // Search & Filtering state for Ledgers
  const [searchTerm, setSearchTerm] = useState('');
  const [filterKelas, setFilterKelas] = useState<string>('SEMUA');
  const [filterSesi, setFilterSesi] = useState<string>('SEMUA');
  const [filterDateStart, setFilterDateStart] = useState<string>('');
  const [filterDateEnd, setFilterDateEnd] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('SEMUA');
  


  // Constants
  const classesList: STPMClass[] = dbState.settings.classes || ['6A1', '6A2', '6B1', '6B2'];
  const sessionsList: STPMSesi[] = dbState.settings.sessions || ['STPM 2026', 'STPM 2027'];
  const attendanceStatuses = ['Hadir', 'Tidak Hadir', 'MC', 'Aktiviti Sekolah'];

  // Combined Sessions List for statistical analytics dropdown
  const statsAvailableSessions = useMemo(() => {
    const fromStudents = dbState.students.map(s => s.sesi);
    const defaultSesi = ['STPM 2026', 'STPM 2027'];
    const saved = localStorage.getItem('stpm_custom_added_sessions');
    let custom: string[] = [];
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) custom = parsed;
      } catch (e) {}
    }
    const merged = [...defaultSesi, ...fromStudents, ...custom];
    return Array.from(new Set(merged)).filter(Boolean);
  }, [dbState.students]);

  // Session selector state specifically for the statistics panel
  const [statsSesi, setStatsSesi] = useState<string>(() => {
    return dbState.settings.activeSesi || 'STPM 2026';
  });

  // Date range state specifically for the statistics panel
  const [statsDateStart, setStatsDateStart] = useState<string>('');
  const [statsDateEnd, setStatsDateEnd] = useState<string>('');

  // Calculate statistics based on selected session and date range
  const stats = useMemo(() => {
    const studentsInSesi = dbState.students.filter(s => s.sesi === statsSesi && s.nama && s.nama.trim() !== '');
    const totalStudents = studentsInSesi.length;
    const registeredNamesSet = new Set(studentsInSesi.map(s => s.nama.toLowerCase().trim()));

    // Determine classes registered or fallback
    let classes: string[] = [];
    if (statsSesi === 'STPM 2026') {
      classes = ['6A1', '6A2'];
    } else if (statsSesi === 'STPM 2027') {
      classes = ['6B1', '6B2'];
    } else {
      classes = Array.from(new Set(studentsInSesi.map(s => s.kelas))).sort();
      if (classes.length === 0) classes = ['6A1', '6A2'];
    }

    let attendanceRecords = dbState.attendance.filter(r => r.sesi === statsSesi && registeredNamesSet.has(r.nama.toLowerCase().trim()));
    if (statsDateStart) {
      attendanceRecords = attendanceRecords.filter(r => r.tarikh >= statsDateStart);
    }
    if (statsDateEnd) {
      attendanceRecords = attendanceRecords.filter(r => r.tarikh <= statsDateEnd);
    }

    const totalAttRecords = attendanceRecords.length;
    const totalHadir = attendanceRecords.filter(r => r.status === 'Hadir').length;
    const totalPonteng = attendanceRecords.filter(r => r.status === 'Tidak Hadir').length;
    const totalMC = attendanceRecords.filter(r => r.status === 'MC').length;
    const totalAktiviti = attendanceRecords.filter(r => r.status === 'Aktiviti Sekolah').length;

    const purataKehadiran = totalAttRecords > 0 ? Math.round((totalHadir / totalAttRecords) * 100) : 0;

    // Class Statistics comparison
    const classStats = classes.map(cls => {
      const clsRecords = attendanceRecords.filter(r => r.kelas === cls);
      const clsTotal = clsRecords.length;
      const clsHadir = clsRecords.filter(r => r.status === 'Hadir').length;
      const clsPonteng = clsRecords.filter(r => r.status === 'Tidak Hadir').length;
      const clsMC = clsRecords.filter(r => r.status === 'MC').length;
      const clsAktiviti = clsRecords.filter(r => r.status === 'Aktiviti Sekolah').length;
      
      const rate = clsTotal > 0 ? Math.round((clsHadir / clsTotal) * 100) : 100;
      const distinctStudents = studentsInSesi.filter(s => s.kelas === cls).length;

      return {
        kelas: cls,
        rate,
        total: clsTotal,
        hadir: clsHadir,
        ponteng: clsPonteng,
        mc: clsMC,
        aktiviti: clsAktiviti,
        studentCount: distinctStudents
      };
    });

    // Discipline stats
    let disciplineRecords = dbState.discipline.filter(r => r.sesi === statsSesi && registeredNamesSet.has(r.nama.toLowerCase().trim()));
    if (statsDateStart) {
      disciplineRecords = disciplineRecords.filter(r => r.tarikh >= statsDateStart);
    }
    if (statsDateEnd) {
      disciplineRecords = disciplineRecords.filter(r => r.tarikh <= statsDateEnd);
    }
    const totalDisciplineCases = disciplineRecords.length;

    // Infraction Categories frequency
    const infractionCounts: { [key: string]: number } = {};
    disciplineRecords.forEach(r => {
      r.kes.forEach(infraction => {
        infractionCounts[infraction] = (infractionCounts[infraction] || 0) + 1;
      });
    });

    const topInfractions = Object.entries(infractionCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Repeated discipline logs
    const studentDisciplineSummary: { [studentName: string]: { kelas: string; count: number; cases: string[] } } = {};
    disciplineRecords.forEach(r => {
      if (!studentDisciplineSummary[r.nama]) {
        studentDisciplineSummary[r.nama] = { kelas: r.kelas, count: 0, cases: [] };
      }
      studentDisciplineSummary[r.nama].count += 1;
      r.kes.forEach(k => {
        if (!studentDisciplineSummary[r.nama].cases.includes(k)) {
          studentDisciplineSummary[r.nama].cases.push(k);
        }
      });
    });

    const highPriorityStudents = Object.entries(studentDisciplineSummary)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.count - a.count);

    // Hitung kekerapan tidak hadir (TH) bagi setiap pelajar
    const absencesCountMap: { [studentName: string]: { kelas: string; count: number } } = {};
    attendanceRecords.forEach(r => {
      if (r.status === 'Tidak Hadir') {
        const k = r.nama;
        if (!absencesCountMap[k]) {
          absencesCountMap[k] = { kelas: r.kelas, count: 0 };
        }
        absencesCountMap[k].count += 1;
      }
    });

    const topAbsenteesList = Object.entries(absencesCountMap)
      .map(([name, val]) => ({ name, kelas: val.kelas, count: val.count }))
      .sort((a, b) => b.count - a.count);

    const maxAbsCount = topAbsenteesList.length > 0 ? topAbsenteesList[0].count : 0;
    const palingKerapTidakHadirList = maxAbsCount > 0
      ? topAbsenteesList.filter(s => s.count === maxAbsCount)
      : [];

    const maxDisciplineCount = highPriorityStudents.length > 0 ? highPriorityStudents[0].count : 0;
    const palingBanyakIsuDisiplinList = maxDisciplineCount > 0
      ? highPriorityStudents.filter(s => s.count === maxDisciplineCount)
      : [];

    // Hitung amaran khas kehadiran untuk setiap murid
    const studentAlerts = studentsInSesi.map(student => {
      const studentRecords = attendanceRecords
        .filter(r => r.nama.toLowerCase().trim() === student.nama.toLowerCase().trim())
        .sort((a, b) => a.tarikh.localeCompare(b.tarikh));

      let maxConsecutiveAbsences = 0;
      let currentConsecutiveAbsences = 0;
      for (const r of studentRecords) {
        if (r.status === 'Tidak Hadir') {
          currentConsecutiveAbsences++;
          if (currentConsecutiveAbsences > maxConsecutiveAbsences) {
            maxConsecutiveAbsences = currentConsecutiveAbsences;
          }
        } else {
          currentConsecutiveAbsences = 0;
        }
      }

      const totalAbs = studentRecords.filter(r => r.status === 'Tidak Hadir').length;

      return {
        name: student.nama,
        kelas: student.kelas,
        maxConsecutiveAbsences,
        totalAbs
      };
    });

    const pelajarTigaHariBerturut = studentAlerts.filter(s => s.maxConsecutiveAbsences >= 3);
    const pelajarSepuluhHariKumulatif = studentAlerts.filter(s => s.totalAbs >= 10);

    return {
      totalStudents,
      purataKehadiran,
      totalAttRecords,
      totalHadir,
      totalPonteng,
      totalMC,
      totalAktiviti,
      classStats,
      totalDisciplineCases,
      topInfractions,
      highPriorityStudents: highPriorityStudents.slice(0, 5),
      palingKerapTidakHadirList,
      palingBanyakIsuDisiplinList,
      pelajarTigaHariBerturut,
      pelajarSepuluhHariKumulatif
    };
  }, [dbState, statsSesi, statsDateStart, statsDateEnd]);

  // Filtering list computations for tables
  const processedAttendance = useMemo(() => {
    const registeredStudentKeys = new Set(
      dbState.students.map(s => `${s.nama.toLowerCase().trim()}|${s.kelas}|${s.sesi}`)
    );

    let list = dbState.attendance.filter(r =>
      registeredStudentKeys.has(`${r.nama.toLowerCase().trim()}|${r.kelas}|${r.sesi}`)
    );

    // Filter student name
    if (searchTerm.trim() !== '') {
      list = list.filter(r => r.nama.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    // Filter class
    if (filterKelas !== 'SEMUA') {
      list = list.filter(r => r.kelas === filterKelas);
    }

    // Filter session
    if (filterSesi !== 'SEMUA') {
      list = list.filter(r => r.sesi === filterSesi);
    }

    // Filter dates
    if (filterDateStart !== '') {
      list = list.filter(r => r.tarikh >= filterDateStart);
    }
    if (filterDateEnd !== '') {
      list = list.filter(r => r.tarikh <= filterDateEnd);
    }

    // Filter status
    if (filterStatus !== 'SEMUA') {
      list = list.filter(r => r.status === filterStatus);
    }

    return list.sort((a, b) => b.tarikh.localeCompare(a.tarikh));
  }, [dbState.attendance, searchTerm, filterKelas, filterSesi, filterDateStart, filterDateEnd, filterStatus]);

  const processedDiscipline = useMemo(() => {
    const registeredStudentKeys = new Set(
      dbState.students.map(s => `${s.nama.toLowerCase().trim()}|${s.kelas}|${s.sesi}`)
    );

    let list = dbState.discipline.filter(r =>
      registeredStudentKeys.has(`${r.nama.toLowerCase().trim()}|${r.kelas}|${r.sesi}`)
    );

    if (searchTerm.trim() !== '') {
      list = list.filter(r => r.nama.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (filterKelas !== 'SEMUA') {
      list = list.filter(r => r.kelas === filterKelas);
    }
    if (filterSesi !== 'SEMUA') {
      list = list.filter(r => r.sesi === filterSesi);
    }
    if (filterDateStart !== '') {
      list = list.filter(r => r.tarikh >= filterDateStart);
    }
    if (filterDateEnd !== '') {
      list = list.filter(r => r.tarikh <= filterDateEnd);
    }
    if (filterStatus !== 'SEMUA') {
      list = list.filter(r => r.kes.includes(filterStatus));
    }

    return list.sort((a, b) => b.tarikh.localeCompare(a.tarikh));
  }, [dbState.discipline, searchTerm, filterKelas, filterSesi, filterDateStart, filterDateEnd, filterStatus]);



  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12 font-sans text-slate-800 dark:text-slate-100">
      
      {/* Header Card */}
      <div id="guru-dashboard-header" className="bg-gradient-to-r from-teal-700 via-teal-800 to-indigo-900 text-white p-5 rounded-2xl shadow-sm border border-teal-600/20 flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-white/10 text-yellow-350 rounded-xl">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-sans tracking-tight">Menu Guru</h2>
          </div>
        </div>
      </div>

          {/* 3-Tab Filter Bar */}
          <div className="flex border-b border-slate-200 dark:border-slate-850 gap-4 mb-2">
            <button
              id="guru-tab-stats"
              onClick={() => setViewType('statistik')}
              className={`pb-3 px-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                viewType === 'statistik'
                  ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400'
                  : 'border-transparent text-slate-400 hover:text-slate-650 dark:hover:text-slate-300'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Analisis Statistik
            </button>
            <button
              id="guru-tab-attendance"
              onClick={() => { setViewType('attendance'); setFilterStatus('SEMUA'); }}
              className={`pb-3 px-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                viewType === 'attendance'
                  ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400'
                  : 'border-transparent text-slate-400 hover:text-slate-650 dark:hover:text-slate-300'
              }`}
            >
              <UserCheck className="h-4 w-4" />
              Log Rekod Kehadiran
            </button>
            <button
              id="guru-tab-discipline"
              onClick={() => { setViewType('discipline'); setFilterStatus('SEMUA'); }}
              className={`pb-3 px-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                viewType === 'discipline'
                  ? 'border-slate-900 text-slate-900 dark:border-teal-400 dark:text-teal-400'
                  : 'border-transparent text-slate-400 hover:text-slate-650 dark:hover:text-slate-300'
              }`}
            >
              <AlertOctagon className="h-4 w-4" />
              Log Isu Disiplin
            </button>
          </div>

          {/* RENDER VIEW 1: STATISTIK & ANALYTICS INTERACTIVE LAYOUT */}
          {viewType === 'statistik' && (
            <div className="space-y-6">
              
              {/* Stats Target Selector with Date Range Period */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-black font-mono text-slate-450 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Filter className="h-3.5 w-3.5" />
                    Pilih Sesi & Tempoh Tarikh Analisis
                  </h4>
                  <p className="text-[11px] text-slate-550 dark:text-slate-400">
                    Sistem menganalisis semua kehadiran dan ulasan tingkah laku mengikut sesi dan tempoh tarikh yang dipilih secara tersusun.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-100/60 dark:border-slate-800/60">
                  {/* Dropdown Sesi */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">PILIH SESI:</span>
                    <select
                      value={statsSesi}
                      onChange={(e) => setStatsSesi(e.target.value)}
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 py-2 px-3 rounded-xl text-xs font-extrabold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-teal-555 focus:outline-hidden w-full cursor-pointer"
                    >
                      {statsAvailableSessions.map(sec => (
                        <option key={sec} value={sec}>{sec}</option>
                      ))}
                    </select>
                  </div>

                  {/* Tempoh Tarikh Mula */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> TARIKH MULA:
                    </span>
                    <input
                      id="stats-date-start"
                      type="date"
                      value={statsDateStart}
                      onChange={(e) => setStatsDateStart(e.target.value)}
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-850 py-2 px-3 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-teal-555 focus:outline-hidden w-full cursor-pointer"
                    />
                  </div>

                  {/* Tempoh Tarikh Tamat & Reset */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> TARIKH TAMAT:
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        id="stats-date-end"
                        type="date"
                        value={statsDateEnd}
                        onChange={(e) => setStatsDateEnd(e.target.value)}
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-850 py-2 px-3 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-teal-555 focus:outline-hidden flex-1 cursor-pointer"
                      />
                      {(statsDateStart || statsDateEnd) && (
                        <button
                          onClick={() => {
                            setStatsDateStart('');
                            setStatsDateEnd('');
                          }}
                          className="text-[10px] font-bold text-rose-600 hover:text-white bg-rose-50 hover:bg-rose-600 dark:bg-rose-955/20 dark:hover:bg-rose-600 py-2 px-3 rounded-xl transition-all cursor-pointer shadow-3xs"
                          title="Kosongkan Tarikh"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bento Row 1: KPI Overview Indicators */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Metric 1: Total Students */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/60 p-5 rounded-2xl shadow-2xs flex items-center gap-4">
                  <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black tracking-widest uppercase text-slate-400 font-mono">Pelajar Berdaftar</p>
                    <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                      {stats.totalStudents} <span className="text-xs font-bold text-slate-400 tracking-normal font-sans">pelajar</span>
                    </p>
                    <p className="text-[9px] text-slate-400 mt-0.5 font-sans">
                      Terbahagi mengikut kelas didaftar
                    </p>
                  </div>
                </div>

                {/* Metric 2: Average Attendance */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/60 p-5 rounded-2xl shadow-2xs flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${
                    stats.purataKehadiran >= 90 
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' 
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                  }`}>
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-black tracking-widest uppercase text-slate-400 font-mono">Purata Kehadiran</p>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <p className="text-2xl font-black text-slate-900 dark:text-white">{stats.purataKehadiran}%</p>
                      <span className="text-[10px] font-bold text-slate-400">({stats.totalHadir}/{stats.totalAttRecords || 0})</span>
                    </div>
                    {/* Visual miniature gauge */}
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2">
                      <div 
                        className={`h-1.5 rounded-full ${stats.purataKehadiran >= 90 ? 'bg-emerald-500' : 'bg-amber-500'}`} 
                        style={{ width: `${stats.purataKehadiran}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Metric 3: Total Discipline alerts */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/60 p-5 rounded-2xl shadow-2xs flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${
                    stats.totalDisciplineCases === 0 
                      ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400' 
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600'
                  }`}>
                    <ShieldAlert className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black tracking-widest uppercase text-slate-400 font-mono">Kes Disiplin Direkod</p>
                    <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                      {stats.totalDisciplineCases} <span className="text-xs font-bold text-slate-400 tracking-normal font-sans">kes</span>
                    </p>
                    <p className="text-[9px] text-slate-400 mt-0.5 font-sans">
                      {stats.totalDisciplineCases === 0 ? 'Pencapaian sahsiah murni' : 'Memerlukan penelitian segera'}
                    </p>
                  </div>
                </div>

              </div>

              {/* Bento Row 1.5: Sorotan Khas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Highlight 1: Paling Kerap Tidak Hadir */}
                <div className="bg-gradient-to-br from-white to-amber-50/20 dark:from-slate-900 dark:to-amber-955/5 border border-slate-100 dark:border-slate-850 p-5 rounded-2xl shadow-3xs space-y-2">
                  <span className="text-[9px] font-black tracking-widest text-amber-600 dark:text-amber-400 font-mono uppercase bg-amber-500/10 px-2 py-0.5 rounded-md inline-block">
                    Paling Kerap Tidak Hadir (TH)
                  </span>
                  {stats.palingKerapTidakHadirList && stats.palingKerapTidakHadirList.length > 0 ? (
                    <div className="pt-2.5 space-y-3 select-none">
                      {stats.palingKerapTidakHadirList.map((item, idx) => (
                        <div key={idx} className="border-b border-dashed border-slate-150 dark:border-slate-800/60 pb-2 last:border-0 last:pb-0">
                          <h4 className="text-base font-black text-slate-800 dark:text-slate-100 uppercase leading-snug">
                            {item.name}
                          </h4>
                          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-550 dark:text-slate-400 mt-1 font-mono text-[10px]">
                            <span>Kelas: <strong className="text-slate-700 dark:text-slate-200">{item.kelas}</strong></span>
                            <span>•</span>
                            <span className="text-rose-605 dark:text-rose-455 font-extrabold bg-rose-50 dark:bg-rose-955/20 px-1.5 py-0.5 rounded">
                              {item.count} Kali TH
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 pt-2 italic">Tiada rekod ketidakhadiran (TH) dikesan bagi tempoh ini.</p>
                  )}
                </div>

                {/* Highlight 2: Paling Banyak Isu Disiplin */}
                <div className="bg-gradient-to-br from-white to-rose-50/10 dark:from-slate-900 dark:to-rose-955/5 border border-slate-100 dark:border-slate-805 p-5 rounded-2xl shadow-3xs space-y-2">
                  <span className="text-[9px] font-black tracking-widest text-rose-600 dark:text-rose-455 font-mono uppercase bg-rose-500/10 px-2 py-0.5 rounded-md inline-block">
                    Paling Banyak Isu Disiplin
                  </span>
                  {stats.palingBanyakIsuDisiplinList && stats.palingBanyakIsuDisiplinList.length > 0 ? (
                    <div className="pt-2.5 space-y-3 select-none">
                      {stats.palingBanyakIsuDisiplinList.map((item, idx) => (
                        <div key={idx} className="border-b border-dashed border-slate-150 dark:border-slate-800/60 pb-2 last:border-0 last:pb-0">
                          <h4 className="text-base font-black text-slate-800 dark:text-slate-100 uppercase leading-snug">
                            {item.name}
                          </h4>
                          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-550 dark:text-slate-400 mt-1 font-mono text-[10px]">
                            <span>Kelas: <strong className="text-slate-700 dark:text-slate-200">{item.kelas}</strong></span>
                            <span>•</span>
                            <span className="text-rose-600 dark:text-rose-455 font-extrabold bg-rose-50 dark:bg-rose-955/10 px-1.5 py-0.5 rounded">
                              {item.count} Catatan Kes
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 pt-2 italic">Tiada sebarang isu disiplin / laporan ditandakan bagi tempoh ini.</p>
                  )}
                </div>
              </div>

              {/* Seksyen Amaran Khas Kehadiran */}
              <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800/80 p-5 rounded-2xl space-y-4 shadow-3xs">
                <div className="flex items-center gap-2">
                  <div className="p-1 px-1.5 bg-rose-500/10 text-rose-600 dark:text-rose-440 rounded-md">
                    <ShieldAlert className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 font-mono uppercase tracking-wider">
                      Sorotan Amaran Penyelidikan Kehadiran
                    </h3>
                    <p className="text-[10px] text-slate-500 dark:text-slate-450 mt-0.5">
                      Sistem mengesan secara masa nyata murid yang berisiko tinggi mengikut kriteria amaran kehadiran rasmi.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Column 1: Streak >= 3 days */}
                  <div className="border border-rose-100/40 dark:border-rose-950/20 bg-rose-500/[0.01] dark:bg-rose-955/[0.02] rounded-xl p-4 space-y-3">
                    <span className="text-[9px] font-black tracking-wider text-rose-700 dark:text-rose-400 font-mono uppercase bg-rose-500/10 px-2 py-0.5 rounded-md inline-block">
                      🚨 Kategori Merah: Tidak Hadir 3 Hari Berturut-turut
                    </span>
                    {stats.pelajarTigaHariBerturut && stats.pelajarTigaHariBerturut.length > 0 ? (
                      <div className="space-y-2.5">
                        {stats.pelajarTigaHariBerturut.map((stud, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white dark:bg-slate-950/40 p-2.5 rounded-lg border border-rose-50/50 dark:border-rose-900/10 text-xs shadow-3xs">
                            <div>
                              <p className="font-extrabold uppercase text-slate-800 dark:text-slate-100">{stud.name}</p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">Kelas: {stud.kelas}</p>
                            </div>
                            <span className="text-[10px] font-black text-rose-605 bg-rose-50 dark:bg-rose-955/20 px-2 py-0.5 rounded-md border border-rose-100 dark:border-rose-950/40 animate-pulse">
                              Streak TH: {stud.maxConsecutiveAbsences} Hari
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500 italic">Tiada pelajar dikesan ponteng 3 hari berturut-turut bagi parameter semasa.</p>
                    )}
                  </div>

                  {/* Column 2: Total >= 10 days */}
                  <div className="border border-rose-100/40 dark:border-rose-950/20 bg-rose-500/[0.01] dark:bg-rose-955/[0.02] rounded-xl p-4 space-y-3">
                    <span className="text-[9px] font-black tracking-wider text-rose-700 dark:text-rose-400 font-mono uppercase bg-rose-500/10 px-2 py-0.5 rounded-md inline-block">
                      ⚠️ Kategori Kuning: Tidak Hadir 10 Hari atau Lebih Semasa (Terkumpul)
                    </span>
                    {stats.pelajarSepuluhHariKumulatif && stats.pelajarSepuluhHariKumulatif.length > 0 ? (
                      <div className="space-y-2.5">
                        {stats.pelajarSepuluhHariKumulatif.map((stud, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white dark:bg-slate-950/40 p-2.5 rounded-lg border border-rose-50/50 dark:border-rose-900/10 text-xs shadow-3xs">
                            <div>
                              <p className="font-extrabold uppercase text-slate-800 dark:text-slate-100">{stud.name}</p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">Kelas: {stud.kelas}</p>
                            </div>
                            <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-955/10 px-2 py-0.5 rounded-md border border-amber-100 dark:border-amber-900/10">
                              Kumulatif: {stud.totalAbs} Hari TH
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500 italic">Tiada pelajar dikesan ponteng 10 hari atau lebih bagi parameter semasa.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Bento Row 2: Class Breakdown and Absentees reasons comparison */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Left side: Class Attendance Rate comparison */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-2">
                      <Award className="h-4 w-4 text-slate-400" />
                      Analisis Klasifikasi Kehadiran Mengikut Kelas
                    </h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Kadar kehadiran terkumpul semasa dan perbandingan kekuatan bilik darjah.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {stats.classStats.map(c => {
                      const isWeak = c.rate < 90;
                      return (
                        <div key={c.kelas} className="space-y-1.5 p-3.5 bg-slate-50/50 dark:bg-slate-950/40 rounded-xl border border-slate-100/40 dark:border-slate-850/60 transition-all">
                          <div className="flex items-center justify-between text-xs">
                            <div>
                              <span className="font-extrabold text-slate-900 dark:text-white tracking-wide font-sans text-sm">{c.kelas}</span>
                              <span className="text-[10px] text-slate-400 ml-2">Jumlah Pelajar: {c.studentCount} orang</span>
                            </div>
                            <span className={`font-black ${isWeak ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-teal-400'}`}>
                              {c.rate}% Hadir
                            </span>
                          </div>

                          {/* Large Progress bar */}
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full">
                            <div 
                              className={`h-2.5 rounded-full transition-all duration-500 ${isWeak ? 'bg-amber-500' : 'bg-teal-500'}`} 
                              style={{ width: `${c.rate}%` }}
                            />
                          </div>

                          {/* Mini counters */}
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-slate-400 font-mono pt-1">
                            <span>Hadir: <strong className="text-slate-600 dark:text-slate-350">{c.total - c.ponteng - c.mc - c.aktiviti}</strong></span>
                            <span>•</span>
                            <span>TH: <strong className="text-rose-600 dark:text-rose-450">{c.ponteng}</strong></span>
                            <span>•</span>
                            <span>Sakit: <strong className="text-amber-600 dark:text-amber-400">{c.mc}</strong></span>
                            <span>•</span>
                            <span>1K: <strong className="text-sky-600">{c.aktiviti}</strong></span>
                          </div>
                        </div>
                      );
                    })}

                    {stats.classStats.length === 0 && (
                      <p className="text-center py-6 text-xs text-slate-400 italic">Tiada rekod data kelas dikesan bagi sesi ini.</p>
                    )}
                  </div>
                </div>

                {/* Right side: Absence Reasons breakdown pie-bar Chart */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-slate-400" />
                      Pecahan Alasan Ketidakhadiran Murid
                    </h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Memerinci statistik ketidakhadiran harian bagi mengenal pasti corak isu.
                    </p>
                  </div>

                  {stats.totalAttRecords === 0 || (stats.totalPonteng + stats.totalMC + stats.totalAktiviti === 0) ? (
                    <div className="h-64 flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-4 text-center">
                      <HelpCircle className="h-8 w-8 text-slate-300 dark:text-slate-700 mb-2" />
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-450">Semua Pelajar Hadir Cemerlang</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Tiada sebarang rekod ponteng atau dikesan.</p>
                    </div>
                  ) : (
                    <div className="space-y-5 py-2">
                      
                      {/* Reason 1: Ponteng */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-slate-650 dark:text-slate-300">
                          <span className="flex items-center gap-1.5 uppercase font-mono font-bold text-[10px]">
                            <span className="inline-block w-2.5 h-2.5 rounded bg-rose-500 inline-flex" />
                            TH (Tidak Hadir Tanpa Alasan / Sebab)
                          </span>
                          <span className="font-extrabold text-rose-500">{stats.totalPonteng} Murid / Kali</span>
                        </div>
                        <div className="w-full bg-slate-50 dark:bg-slate-950 p-1 rounded-lg">
                          <div 
                            className="h-2 rounded bg-rose-500 transition-all" 
                            style={{ width: `${Math.max(4, (stats.totalPonteng / (stats.totalPonteng + stats.totalMC + stats.totalAktiviti)) * 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Reason 2: MC */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-slate-650 dark:text-slate-300">
                          <span className="flex items-center gap-1.5 uppercase font-mono font-bold text-[10px]">
                            <span className="inline-block w-2.5 h-2.5 rounded bg-amber-500 inline-flex" />
                            Sakit / Cuti Sakit Rasmi / Sijil Sakit Clinical
                          </span>
                          <span className="font-extrabold text-amber-500">{stats.totalMC} Murid / Kali</span>
                        </div>
                        <div className="w-full bg-slate-50 dark:bg-slate-950 p-1 rounded-lg">
                          <div 
                            className="h-2 rounded bg-amber-550 transition-all" 
                            style={{ width: `${Math.max(4, (stats.totalMC / (stats.totalPonteng + stats.totalMC + stats.totalAktiviti)) * 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Reason 3: Aktiviti */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-slate-650 dark:text-slate-300">
                          <span className="flex items-center gap-1.5 uppercase font-mono font-bold text-[10px]">
                            <span className="inline-block w-2.5 h-2.5 rounded bg-sky-500 inline-flex" />
                            1K (Aktiviti Luar / Sukan Balapan mewakili Sekolah)
                          </span>
                          <span className="font-extrabold text-sky-500">{stats.totalAktiviti} Murid / Kali</span>
                        </div>
                        <div className="w-full bg-slate-50 dark:bg-slate-950 p-1 rounded-lg">
                          <div 
                            className="h-2 rounded bg-sky-500 transition-all" 
                            style={{ width: `${Math.max(4, (stats.totalAktiviti / (stats.totalPonteng + stats.totalMC + stats.totalAktiviti)) * 100)}%` }}
                          />
                        </div>
                      </div>



                    </div>
                  )}

                </div>
              </div>

              {/* Bento Row 3: Discipline Infractions Analysis & At-Risk Students list */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Bottom Left: Discipline Infraction types ranking list */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-2">
                      <AlertOctagon className="h-4 w-4 text-slate-400" />
                      Analisis Pecahan Kes Salah Laku Disiplin
                    </h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Jumlah insiden yang direkodkan mengikut kekerapan isu mendedahkan bidang tumpuan utama.
                    </p>
                  </div>

                  {stats.topInfractions.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                      <HelpCircle className="h-8 w-8 text-emerald-100 dark:text-teal-950/40 mx-auto" />
                      <p className="text-xs font-bold mt-2">Tiada Salah Laku Disiplin Ditandakan</p>
                      <p className="text-[10px] mt-0.5">Tahniah atas sifar pelanggaran undang-undang institusi.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-850">
                      {stats.topInfractions.map((infra, idx) => (
                        <div key={idx} className="flex justify-between items-center py-2.5 first:pt-0 last:pb-0">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-mono font-bold bg-slate-50 dark:bg-slate-950 px-2 py-0.5 rounded text-slate-500">
                              #{idx + 1}
                            </span>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase">{infra.name}</span>
                          </div>
                          <span className="text-xs font-black text-rose-500 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded border border-rose-100 dark:border-rose-900">
                            {infra.count} Laporan
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Right: At-Risk Students repeated logs */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-805 p-5 rounded-2xl space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider flex items-center gap-2">
                      <UserX className="h-4 w-4 text-slate-400" />
                      Pelajar Memerlukan Pemantauan Khas (Disiplin Terbanyak)
                    </h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Senarai murid yang mencatatkan kekerapan ulasan salah laku tertinggi untuk bimbingan guru.
                    </p>
                  </div>

                  {stats.highPriorityStudents.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                      <HelpCircle className="h-8 w-8 text-emerald-100 dark:text-teal-950/40 mx-auto" />
                      <p className="text-xs font-bold mt-2">Semua Tingkah Laku Memuaskan</p>
                      <p className="text-[10px] mt-0.5">Tiada pelajar berulang kali melanggar disiplin.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {stats.highPriorityStudents.map((stud, idx) => (
                        <div key={idx} className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 p-3 rounded-xl flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-snug">
                              {stud.name}
                            </p>
                            <div className="flex gap-2 text-[9px] text-slate-400 font-mono">
                              <span>Kelas: <strong className="text-slate-500">{stud.kelas}</strong></span>
                              <span>•</span>
                              <span>Kes Kejadian: {stud.cases.join(', ')}</span>
                            </div>
                          </div>

                          <div className="text-right flex flex-col items-end">
                            <span className="text-[9px] font-bold text-white bg-rose-500 px-1.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                              {stud.count} Isu Ulasan
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                </div>

              </div>

            </div>
          )}

          {/* RENDER VIEW 2 & 3: LEDGER TABLES PANEL */}
          {viewType !== 'statistik' && (
            <div className="space-y-4">
              
              {/* Dynamic Filtering inputs for the ledger */}
              <div id="guru-filters-panel" className="density-card p-4 transition-colors space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">
                  <Filter className="h-3.5 w-3.5 text-slate-400" />
                  Carian & Filter Tapisan Laporan
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  
                  {/* Name field search */}
                  <div className="relative">
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">CARI NAMA MURID</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                        <Search className="h-3.5 w-3.5 text-slate-400" />
                      </div>
                      <input
                        id="guru-search-input"
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Taip carian nama..."
                        className="block w-full pl-8 pr-2 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-950 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden text-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  {/* Class Filter */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1 font-mono">TAPIS KELAS</label>
                    <select
                      id="guru-filter-kelas"
                      value={filterKelas}
                      onChange={(e) => setFilterKelas(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2 bg-slate-50 dark:bg-slate-950 text-xs font-bold focus:ring-2 focus:ring-teal-555 text-slate-850 dark:text-slate-100"
                    >
                      <option value="SEMUA">SEMUA KELAS</option>
                      {classesList.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  {/* Sesi Filter */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-200 uppercase mb-1 font-mono">SESI STPM</label>
                    <select
                      id="guru-filter-sesi"
                      value={filterSesi}
                      onChange={(e) => setFilterSesi(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2 bg-slate-50 dark:bg-slate-950 text-xs font-bold focus:ring-2 focus:ring-teal-555 text-slate-850 dark:text-slate-100"
                    >
                      <option value="SEMUA">SEMUA SESI STPM</option>
                      {sessionsList.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  {/* Status / category select */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-550 uppercase mb-1 font-mono">
                      {viewType === 'attendance' ? 'STATUS KEHADIRAN' : 'JENIS ISU DISIPLIN'}
                    </label>
                    <select
                      id="guru-filter-status"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-800 rounded-lg py-1.5 px-2 bg-slate-50 dark:bg-slate-950 text-xs font-bold focus:ring-2 focus:ring-teal-555 text-slate-850 dark:text-slate-100"
                    >
                      <option value="SEMUA">SEMUA JENIS ({viewType === 'attendance' ? 'Kehadiran' : 'Kes'})</option>
                      {viewType === 'attendance' ? (
                         attendanceStatuses.map(st => <option key={st} value={st}>{st}</option>)
                      ) : (
                        dbState.settings.caseTypes.map(cs => <option key={cs} value={cs}>{cs}</option>)
                      )}
                    </select>
                  </div>

                </div>

                {/* Date span */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-105 dark:border-slate-850/40 items-end">
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <span className="text-[10px] font-bold text-slate-405 dark:text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 shrink-0" /> TAPIS TEMPOH TARIKH JADUAL (MULA & TAMAT):
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        id="guru-filter-start-date"
                        type="date"
                        value={filterDateStart}
                        onChange={(e) => setFilterDateStart(e.target.value)}
                        className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-805 py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-teal-500 cursor-pointer"
                      />
                      <span className="text-[10px] text-slate-400 font-bold uppercase font-mono px-1 shrink-0">Hingga</span>
                      <input
                        id="guru-filter-end-date"
                        type="date"
                        value={filterDateEnd}
                        onChange={(e) => setFilterDateEnd(e.target.value)}
                        className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-805 py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-teal-500 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end h-9">
                    <button
                      id="guru-reset-filters-btn"
                      onClick={() => {
                        setSearchTerm('');
                        setFilterKelas('SEMUA');
                        setFilterSesi('SEMUA');
                        setFilterDateStart('');
                        setFilterDateEnd('');
                        setFilterStatus('SEMUA');
                      }}
                      className="text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 text-xs font-black cursor-pointer uppercase tracking-wider transition-colors border border-transparent hover:border-teal-100 dark:hover:border-slate-850 px-3 py-1 rounded-lg"
                    >
                      Set Semula Tapisan
                    </button>
                  </div>
                </div>
              </div>

              {/* Table rendering block */}
              <div className="density-card overflow-hidden">
                <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide font-mono text-slate-700 dark:text-slate-350">
                    {viewType === 'attendance' ? 'Jadual Penuh Kehadiran Tingkatan 6' : 'Jadual Penuh Rekod Disiplin Tingkatan 6'}
                  </p>
                  <span className="bg-slate-50 dark:bg-slate-950 text-slate-500 font-bold border border-slate-200 dark:border-slate-800 text-[9px] uppercase font-mono tracking-wider px-2 py-0.5 rounded">
                    Ditemui: {viewType === 'attendance' ? processedAttendance.length : processedDiscipline.length} Rekod
                  </span>
                </div>

                {viewType === 'attendance' ? (
                  processedAttendance.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 dark:text-slate-500 flex flex-col items-center">
                      <HelpCircle className="h-8 w-8 text-slate-250 dark:text-slate-800 mb-1.5" />
                      <p className="text-xs font-bold">Tiada rekod log kehadiran ditemui</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs font-sans">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-950 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-850">
                            <th className="p-3 border-r border-slate-100 dark:border-slate-850">TARIKH</th>
                            <th className="p-3">NAMA MURID</th>
                            <th className="p-3 w-20 text-center">KELAS</th>
                            <th className="p-3 hidden md:table-cell">SESI STPM</th>
                            <th className="p-3 text-right pr-4">STATUS KEHADIRAN</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-semibold text-slate-800 dark:text-slate-200">
                          {processedAttendance.map((rec, i) => {
                            const statusColors = {
                              'Hadir': 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900',
                              'Tidak Hadir': 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-450 border-rose-100 dark:border-rose-900',
                              'MC': 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900',
                              'Aktiviti Sekolah': 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-450 border-sky-100 dark:border-sky-900'
                            };
                            const colorClass = statusColors[rec.status] || 'bg-slate-50 text-slate-700 border-slate-200';
                            return (
                              <tr key={i} className="hover:bg-slate-100/35 dark:hover:bg-slate-800/10 transition-colors">
                                <td className="p-3 border-r border-slate-100 dark:border-slate-800 font-mono font-bold text-slate-500 dark:text-slate-400">
                                  {rec.tarikh}
                                </td>
                                <td className="p-3 font-bold uppercase text-slate-900 dark:text-white">
                                  {rec.nama}
                                </td>
                                <td className="p-3 text-center font-mono font-semibold">
                                  {rec.kelas}
                                </td>
                                <td className="p-3 hidden md:table-cell font-mono text-slate-500">
                                  {rec.sesi}
                                </td>
                                <td className="p-3 text-right pr-4">
                                  <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase border ${colorClass}`}>
                                    {rec.status === 'Tidak Hadir' ? 'TH' : rec.status === 'MC' ? 'Sakit' : rec.status === 'Aktiviti Sekolah' ? '1K' : rec.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : (
                  processedDiscipline.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 dark:text-slate-500 flex flex-col items-center">
                      <HelpCircle className="h-8 w-8 text-slate-250 dark:text-slate-800 mb-1.5" />
                      <p className="text-xs font-bold">Tiada rekod kesalahan disiplin ditemui</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs font-sans">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-950 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-850">
                            <th className="p-3 border-r border-slate-105 dark:border-slate-800">TARIKH KEJADIAN</th>
                            <th className="p-3">NAMA MURID</th>
                            <th className="p-3 w-20 text-center">KELAS</th>
                            <th className="p-3">KATEGORI KHAS REKOD KES</th>
                            <th className="p-3">CATATAN ULASAN GURU / PENGAWAS</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-semibold text-slate-800 dark:text-slate-200">
                          {processedDiscipline.map((rec, i) => (
                            <tr key={i} className="hover:bg-slate-100/35 dark:hover:bg-slate-800/10 transition-colors">
                              <td className="p-3 border-r border-slate-100 dark:border-slate-800 font-mono font-bold text-slate-500 dark:text-slate-400">
                                {rec.tarikh}
                              </td>
                              <td className="p-3 font-bold uppercase text-slate-900 dark:text-white">
                                {rec.nama}
                              </td>
                              <td className="p-3 text-center font-mono font-semibold">
                                {rec.kelas}
                              </td>
                              <td className="p-3">
                                <div className="flex flex-wrap gap-1">
                                  {rec.kes.map(k => (
                                    <span key={k} className="bg-rose-50 dark:bg-rose-955/35 text-rose-700 dark:text-rose-400 border border-rose-100 dark:border-rose-900 px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase">
                                      {k}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="p-3 text-slate-500 dark:text-slate-400 max-w-sm italic truncate" title={rec.catatan}>
                                {rec.catatan || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

    </div>
  );
}
