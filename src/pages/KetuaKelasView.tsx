/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Calendar as CalendarIcon, Users, AlertCircle, Check, ShieldAlert, ChevronRight, Bookmark, Edit3, Trash2, UserPlus } from 'lucide-react';
import { Student, AttendanceRecord, DisciplineRecord, STPMClass, STPMSesi, AttendanceStatus, DBState } from '../types';

interface KetuaKelasViewProps {
  dbState: DBState;
  onUpdateStudents: (students: Student[]) => void;
  onSaveAttendance: (records: AttendanceRecord[]) => Promise<void>;
  onSaveDiscipline: (record: DisciplineRecord) => Promise<void>;
  addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export default function KetuaKelasView({ dbState, onUpdateStudents, onSaveAttendance, onSaveDiscipline, addToast }: KetuaKelasViewProps) {
  const [selectedKelas, setSelectedKelas] = useState<STPMClass>('6A1');
  const [selectedSesi, setSelectedSesi] = useState<STPMSesi>(dbState.settings.activeSesi);
  const [activeTab, setActiveTab] = useState<'attendance' | 'discipline'>('attendance');
  
  // Dynamic student management states
  const [kkStudentName, setKkStudentName] = useState('');
  const [kkEditingStudentId, setKkEditingStudentId] = useState<string | null>(null);
  const [kkEditingStudentName, setKkEditingStudentName] = useState('');

  const handleKkAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = kkStudentName.trim();
    if (!trimmed) return;
    
    // Check if duplicate in entire roster
    if (dbState.students.some(s => s.nama.toLowerCase() === trimmed.toLowerCase() && s.kelas === selectedKelas && s.sesi === selectedSesi)) {
      addToast('Nama murid ini sudah ada dalam kelas ini.', 'info');
      return;
    }

    const newStudent: Student = {
      id: `S_KK_${Date.now()}`,
      nama: trimmed,
      kelas: selectedKelas,
      sesi: selectedSesi
    };

    onUpdateStudents([newStudent, ...dbState.students]);
    addToast(`Pelajar "${trimmed}" berjaya didaftarkan untuk kelas ${selectedKelas}!`, 'success');
    setKkStudentName('');
  };

  const handleKkDeleteStudent = (student: Student) => {
    if (confirm(`Adakah anda pasti mahu memadam profil "${student.nama}"? Rekod lama tidak akan terjejas.`)) {
      const updatedList = dbState.students.filter(s => s.id !== student.id);
      onUpdateStudents(updatedList);
      addToast(`Profil pelajar ${student.nama} berjaya dipadam!`, 'success');
    }
  };

  const handleKkSaveEditStudent = (student: Student) => {
    const trimmed = kkEditingStudentName.trim();
    if (!trimmed) {
      addToast('Nama pelajar tidak boleh kosong.', 'error');
      return;
    }

    const updatedList = dbState.students.map(s => {
      if (s.id === student.id) {
        return { ...s, nama: trimmed };
      }
      return s;
    });

    onUpdateStudents(updatedList);
    addToast('Nama pelajar berjaya dikemaskini!', 'success');
    setKkEditingStudentId(null);
  };
  
  // Date detection - defaults to today (YYYY-MM-DD)
  const [attendanceDate, setAttendanceDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Fetch students for selected class and session
  const filteredStudents = useMemo(() => {
    return dbState.students.filter(
      s => s.kelas === selectedKelas && s.sesi === selectedSesi && s.nama && s.nama.trim() !== ''
    );
  }, [dbState.students, selectedKelas, selectedSesi]);

  // Attendance state
  const [attendanceMap, setAttendanceMap] = useState<{ [studentName: string]: AttendanceStatus }>({});

  // Reset/Prepopulate attendance list when students or date changes
  React.useEffect(() => {
    const freshMap: { [studentName: string]: AttendanceStatus } = {};
    
    // Check if there are already records for this date/class/sesi
    const existingRecords = dbState.attendance.filter(
      r => r.tarikh === attendanceDate && r.kelas === selectedKelas && r.sesi === selectedSesi
    );

    filteredStudents.forEach(s => {
      const match = existingRecords.find(r => r.nama === s.nama);
      freshMap[s.nama] = match ? match.status : 'Hadir'; // Default to Hadir
    });

    setAttendanceMap(freshMap);
  }, [filteredStudents, attendanceDate, selectedKelas, selectedSesi, dbState.attendance]);

  const handleStatusChange = (studentName: string, status: AttendanceStatus) => {
    setAttendanceMap(prev => ({
      ...prev,
      [studentName]: status
    }));
  };

  const handleSaveAttendanceSubmit = async () => {
    if (filteredStudents.length === 0) {
      addToast('Tiada murid untuk disimpan.', 'error');
      return;
    }

    const records: AttendanceRecord[] = filteredStudents.map(student => ({
      tarikh: attendanceDate,
      nama: student.nama,
      kelas: selectedKelas,
      sesi: selectedSesi,
      status: attendanceMap[student.nama] || 'Hadir'
    }));

    try {
      await onSaveAttendance(records);
      addToast(`Kehadiran ${selectedKelas} (${attendanceDate}) telah berjaya dilaporkan!`, 'success');
    } catch {
      addToast('Ralat menyunting kehadiran.', 'error');
    }
  };

  // --- Discipline Logging Form State ---
  const [disciplineDate, setDisciplineDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [selectedStudentName, setSelectedStudentName] = useState('');
  const [selectedInfractions, setSelectedInfractions] = useState<string[]>([]);
  const [disciplineNotes, setDisciplineNotes] = useState('');
  const [isSubmittingDiscipline, setIsSubmittingDiscipline] = useState(false);

  // Set default student if roster updates
  React.useEffect(() => {
    if (filteredStudents.length > 0) {
      setSelectedStudentName(filteredStudents[0].nama);
    } else {
      setSelectedStudentName('');
    }
  }, [filteredStudents]);

  const handleInfractionCheckboxChange = (infraction: string) => {
    setSelectedInfractions(prev =>
      prev.includes(infraction)
        ? prev.filter(i => i !== infraction)
        : [...prev, infraction]
    );
  };

  const handleSaveDisciplineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentName) {
      addToast('Sila pilih nama murid terlebih dahulu.', 'error');
      return;
    }
    if (selectedInfractions.length === 0) {
      addToast('Sila tandakan sekurang-kurangnya satu kategori kes disiplin.', 'error');
      return;
    }

    setIsSubmittingDiscipline(true);

    const record: DisciplineRecord = {
      tarikh: disciplineDate,
      nama: selectedStudentName,
      kelas: selectedKelas,
      sesi: selectedSesi,
      kes: selectedInfractions,
      catatan: disciplineNotes.trim()
    };

    try {
      await onSaveDiscipline(record);
      addToast(`Rekod kes disiplin ${selectedStudentName} berjaya didaftarkan!`, 'success');
      // Reset discipline inputs
      setSelectedInfractions([]);
      setDisciplineNotes('');
    } catch {
      addToast('Gagal memproses kes disiplin.', 'error');
    } finally {
      setIsSubmittingDiscipline(false);
    }
  };

  // Prepopulate classes & sessions
  const classesList: STPMClass[] = dbState.settings.classes || ['6A1', '6A2', '6B1', '6B2'];
  const sessionsList: STPMSesi[] = dbState.settings.sessions || ['STPM 2026', 'STPM 2027'];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12 font-sans text-slate-800 dark:text-slate-100">
      
      {/* Configuration Header Card */}
      <div id="kelas-config-header" className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 text-white p-4 sm:p-5 rounded-xl shadow-md border border-emerald-500/20 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 bg-white/15 text-white rounded-xl">
            <Users className="h-5.5 w-5.5" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight">Masa Nyata: Rekod Bilik Darjah</h2>
            <p className="text-[11px] text-emerald-100">Pilih kelas dan mulakan kemasukan kehadiran / integriti disiplin.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
          {/* Class Picker */}
          <div className="flex-grow md:flex-grow-0">
            <label className="block text-[9px] font-bold text-emerald-250 uppercase tracking-wider mb-1 font-mono">KELAS</label>
            <select
              id="select-kelas"
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value as STPMClass)}
              className="bg-black/25 text-xs text-white border border-white/10 rounded-lg px-3 py-1.5 w-full font-bold focus:ring-2 focus:ring-emerald-400 focus:outline-hidden cursor-pointer"
            >
              {classesList.map(c => <option key={c} value={c} className="bg-slate-900">{c}</option>)}
            </select>
          </div>

          {/* Sesi Picker */}
          <div className="flex-grow md:flex-grow-0">
            <label className="block text-[9px] font-bold text-emerald-250 uppercase tracking-wider mb-1 font-mono">SESI AKADEMIK</label>
            <select
              id="select-sesi"
              value={selectedSesi}
              onChange={(e) => setSelectedSesi(e.target.value as STPMSesi)}
              className="bg-black/25 text-xs text-white border border-white/10 rounded-lg px-3 py-1.5 w-full font-bold focus:ring-2 focus:ring-emerald-400 focus:outline-hidden cursor-pointer"
            >
              {sessionsList.map(s => <option key={s} value={s} className="bg-slate-900">{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Tabs Selector */}
      <div className="flex border-b border-slate-250 dark:border-slate-800 gap-4">
        <button
          id="tab-btn-attendance"
          onClick={() => setActiveTab('attendance')}
          className={`pb-2.5 px-1 text-xs font-bold tracking-wide uppercase border-b-2 transition-all cursor-pointer ${
            activeTab === 'attendance'
              ? 'border-slate-900 text-slate-900 dark:border-teal-400 dark:text-teal-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          Rekod Kehadiran Harian
        </button>
        <button
          id="tab-btn-discipline"
          onClick={() => setActiveTab('discipline')}
          className={`pb-2.5 px-1 text-xs font-bold tracking-wide uppercase border-b-2 transition-all cursor-pointer ${
            activeTab === 'discipline'
              ? 'border-slate-900 text-slate-900 dark:border-teal-400 dark:text-teal-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          Lapor Kes Disiplin
        </button>
      </div>

      {activeTab === 'attendance' && (
        <div className="density-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white font-mono">Kemasukan Kehadiran</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Pilih status bagi setiap pelajar kelas {selectedKelas} ({selectedSesi})</p>
            </div>
            
            {/* Auto date picker */}
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 self-start">
              <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
              <input
                id="attendance-date-input"
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="bg-transparent border-0 text-xs font-semibold focus:ring-0 text-slate-700 dark:text-slate-300 w-28 p-0"
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div id="attendance-empty-state" className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg flex flex-col items-center">
              <AlertCircle className="h-9 w-9 text-slate-300 dark:text-slate-700 mb-1.5" />
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500">Tiada Pelajar Berdaftar</p>
              <p className="text-[10px] text-slate-400 max-w-xs mt-0.5 leading-relaxed">
                Sila tambah pelajar pada Sesi {selectedSesi} dan Kelas {selectedKelas} di halaman Admin.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="hidden sm:flex items-center justify-between text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pb-2 border-b border-slate-200 dark:border-slate-800 font-mono">
                <span className="pl-8">NAMA PELAJAR</span>
                <span className="pr-12 md:pr-14">STATUS KEHADIRAN</span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[500px] overflow-y-auto pr-2">
                {filteredStudents.map((student, index) => {
                  const currentStatus = attendanceMap[student.nama] || 'Hadir';
                  return (
                    <div
                      key={student.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between py-2.5 sm:py-3 gap-2.5 hover:bg-slate-55/40 dark:hover:bg-slate-850/15 px-2 rounded-xl transition-all border-b border-dashed border-slate-100/70 dark:border-slate-800/40"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 w-6 shrink-0 text-right">
                          {index + 1}.
                        </span>
                        <span className="text-xs font-bold tracking-wide uppercase truncate text-slate-800 dark:text-slate-200 mr-2">
                          {student.nama}
                        </span>
                      </div>

                      <div className="flex items-center sm:justify-end shrink-0 pl-8.5 sm:pl-0">
                        <div className="inline-flex bg-slate-100/90 dark:bg-slate-950 p-0.5 rounded-xl border border-slate-200/50 dark:border-slate-850/70 w-full sm:w-auto h-8 select-none shadow-3xs">
                          {[
                            { status: 'Hadir' as AttendanceStatus, label: 'Hadir', activeClass: 'bg-emerald-600 text-white shadow-3xs' },
                            { status: 'Tidak Hadir' as AttendanceStatus, label: 'TH', activeClass: 'bg-rose-600 text-white shadow-3xs' },
                            { status: 'MC' as AttendanceStatus, label: 'Sakit', activeClass: 'bg-amber-500 text-white shadow-3xs' },
                            { status: 'Aktiviti Sekolah' as AttendanceStatus, label: '1K', activeClass: 'bg-sky-500 text-white shadow-3xs' }
                          ].map(badge => {
                            const isActive = currentStatus === badge.status;
                            return (
                              <button
                                key={badge.status}
                                id={`status-btn-${student.id}-${badge.status.replace(' ', '')}`}
                                onClick={() => handleStatusChange(student.nama, badge.status)}
                                className={`px-3 md:px-3.5 h-full rounded-lg text-[10px] font-black tracking-wide uppercase transition-all duration-150 flex items-center justify-center cursor-pointer min-w-[54px] sm:min-w-[60px] ${
                                  isActive
                                    ? `${badge.activeClass} font-extrabold`
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-900/40 bg-transparent'
                                }`}
                              >
                                {badge.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center flex-wrap gap-2">
                <span className="text-[11px] text-slate-400 font-mono font-bold uppercase">
                  Jumlah Pelajar: {filteredStudents.length}
                </span>
                <button
                  id="submit-attendance-btn"
                  onClick={handleSaveAttendanceSubmit}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-2 cursor-pointer transition-all uppercase tracking-wide shadow-xs hover:shadow-md"
                >
                  <Check className="h-3.5 w-3.5" />
                  Simpan Kehadiran Harian
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'discipline' && (
        /* Discipline Infraction Form View */
        <div className="density-card p-4 sm:p-5 space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <h3 className="text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white font-mono">Lapor Salah Laku Disiplin</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Rekod kekemasan diri atau isu disiplin ringan lain bagi kelas {selectedKelas}</p>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg flex flex-col items-center">
              <AlertCircle className="h-9 w-9 text-slate-300 dark:text-slate-700 mb-1.5" />
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500">Tiada Pelajar Berdaftar</p>
              <p className="text-[10px] text-slate-400 max-w-xs mt-0.5 leading-relaxed">
                Kembali ke tab Kehadiran untuk memilih kelas yang berdaftar.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSaveDisciplineSubmit} className="space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Selector 1: Student & Date */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1 font-mono">
                      1. PILIH MURID KELAS {selectedKelas}
                    </label>
                    <select
                      id="discipline-student-select"
                      value={selectedStudentName}
                      onChange={(e) => setSelectedStudentName(e.target.value)}
                      required
                      className="block w-full border border-slate-200 dark:border-slate-800 rounded-lg py-2 px-3 bg-slate-50 dark:bg-slate-950 font-bold text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden text-slate-800 dark:text-slate-100"
                    >
                      <option value="" disabled>-- Sila Pilih Pelajar --</option>
                      {filteredStudents.map(student => (
                        <option key={student.id} value={student.nama}>
                          {student.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1 font-mono">
                      2. TARIKH KEJADIAN
                    </label>
                    <div className="relative rounded-lg shadow-3xs">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                      </div>
                      <input
                        id="discipline-date-input"
                        type="date"
                        required
                        value={disciplineDate}
                        onChange={(e) => setDisciplineDate(e.target.value)}
                        className="block w-full pl-9 border border-slate-200 dark:border-slate-800 rounded-lg py-2 px-3 bg-slate-50 dark:bg-slate-950 font-bold text-xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden text-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Checklist 2: Case Type Boxes */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1 font-mono">
                    3. KATEGORI KES MASALAH DISIPLIN
                  </label>
                  <div className="border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg p-3 space-y-2 max-h-52 overflow-y-auto">
                    {dbState.settings.caseTypes.map((caseType) => {
                      const isChecked = selectedInfractions.includes(caseType);
                      return (
                        <label
                          key={caseType}
                          className="flex items-center gap-2.5 cursor-pointer user-select-none text-xs group"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleInfractionCheckboxChange(caseType)}
                            className="rounded-sm border-slate-300 dark:border-slate-800 text-teal-600 focus:ring-teal-500 h-4 w-4"
                          />
                          <span className={`text-xs tracking-wide transition-colors ${isChecked ? 'font-bold text-slate-950 dark:text-teal-400' : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-250'}`}>
                            {caseType}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Remarks Catatan */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1 font-mono">
                  4. CATATAN TAMBAHAN / ULASAN
                </label>
                <textarea
                  id="discipline-notes-input"
                  rows={2}
                  value={disciplineNotes}
                  onChange={(e) => setDisciplineNotes(e.target.value)}
                  placeholder="Contoh: Datang lewat 15 minit ke kelas perhimpunan, atau Lencana tercabut"
                  className="block w-full border border-slate-200 dark:border-slate-800 rounded-lg py-2 px-3 bg-slate-50 dark:bg-slate-950 focus:ring-2 focus:ring-teal-500 focus:outline-hidden text-xs leading-relaxed text-slate-850 dark:text-slate-100"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  id="submit-discipline-btn"
                  type="submit"
                  disabled={isSubmittingDiscipline}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50 uppercase tracking-wide shadow-xs hover:shadow-md"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {isSubmittingDiscipline ? 'Menyimpan...' : 'Hantar Laporan Disiplin'}
                </button>
              </div>

            </form>
          )}
        </div>
      )}
    </div>
  );
}
