/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Shield, Key, Eye, EyeOff, BookOpen, GraduationCap, School, User } from 'lucide-react';
import { Role } from '../types';

interface LoginViewProps {
  passcodes: {
    'Ketua Kelas / Pengawas': string;
    'Guru': string;
    'Admin': string;
  };
  onLogin: (role: Role, username: string, password: string) => Promise<{ success: boolean; message?: string }>;
  initialRole?: Role | null;
}

export default function LoginView({ passcodes, onLogin, initialRole }: LoginViewProps) {
  const [selectedRole, setSelectedRole] = useState<Role | null>(initialRole || null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setSelectedRole(initialRole || null);
    setUsername(initialRole || '');
    setPassword('');
    setErrorStatus(null);
    setShowPassword(false);
    setIsLoading(false);
  }, [initialRole]);

  const handleRoleCardClick = (role: Role) => {
    setSelectedRole(role);
    setUsername(role);
    setPassword('');
    setErrorStatus(null);
    setShowPassword(false);
    setIsLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;

    setIsLoading(true);
    setErrorStatus(null);
    try {
      const response = await onLogin(selectedRole, username || selectedRole, password);
      if (!response.success) {
        setErrorStatus(response.message || 'Gagal untuk log masuk. Sila cuba lagi.');
      }
    } catch (err: any) {
      setErrorStatus(err.message || 'Masalah sambungan dikesan.');
    } finally {
      setIsLoading(false);
    }
  };

  const rolesConfig = [
    {
      role: 'Ketua Kelas / Pengawas' as Role,
      icon: <GraduationCap className="h-8 w-8 text-blue-600 dark:text-blue-400" />,
      desc: 'Merekod kehadiran kelas harian & memasukkan laporan masalah disiplin ringan.',
      demoHint: 'tingkatan6',
      badgeColor: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
    },
    {
      role: 'Guru' as Role,
      icon: <BookOpen className="h-8 w-8 text-teal-600 dark:text-teal-400" />,
      desc: 'Meneliti analisis statistik kehadiran keseluruhan murid dan menapis mengikut kriteria serta tempoh masa.',
      demoHint: 'guru6stpm',
      badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
    },
    {
      role: 'Admin' as Role,
      icon: <Shield className="h-8 w-8 text-slate-800 dark:text-slate-400" />,
      desc: 'Mengurus senarai murid, memindahkan kelas, menyelaraskan kata laluan sistem, & link Google Sheets.',
      demoHint: 'admin6stpm',
      badgeColor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
    }
  ];

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-55 dark:bg-slate-950 flex flex-col justify-center py-6 px-4 sm:px-6 lg:px-8 font-sans transition-colors relative overflow-hidden rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-xs">
      {/* Visual background decorations for school portal vibe */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-blue-100 dark:bg-blue-950/20 rounded-full filter blur-3xl -z-10 opacity-60"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-100 dark:bg-emerald-950/20 rounded-full filter blur-3xl -z-10 opacity-60"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-4">
          <div className="bg-gradient-to-tr from-indigo-600 to-teal-500 text-white p-3 rounded-2xl shadow-md flex items-center justify-center">
            <School className="h-8 w-8 text-emerald-300 dark:text-white" />
          </div>
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          PORTAL TINGKATAN 6
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 font-medium">
          STPM Attendance & Discipline System
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-4xl">
        {!selectedRole ? (
          <div>
            <p className="text-center text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-6">
              Sila Pilih Jawatan / Akses Anda
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {rolesConfig.map((item) => (
                <button
                  key={item.role}
                  id={`role-btn-${item.role.replace(/[^a-zA-Z]/g, '')}`}
                  onClick={() => handleRoleCardClick(item.role)}
                  className="flex flex-col text-left p-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-lg transition-all duration-200 group relative cursor-pointer"
                >
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl mb-4 group-hover:scale-105 transition-transform duration-200 w-fit">
                    {item.icon}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 leading-snug">
                    {item.role}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 flex-grow leading-relaxed mb-6">
                    {item.desc}
                  </p>
                  

                </button>
              ))}
            </div>
            
            <div className="mt-8 text-center text-xs text-slate-400 dark:text-slate-600">
              Urusan pentadbiran dan kehadiran adalah terpelihara di bawah peliharaan sistem sekolah STPM.
            </div>
          </div>
        ) : (
          <div className="max-w-md mx-auto bg-white dark:bg-slate-900 shadow-md border border-slate-100 dark:border-slate-800 rounded-3xl p-8 transition-all">
            <div className="mb-6 flex items-center gap-3">
              <button
                id="login-back-btn"
                onClick={() => setSelectedRole(null)}
                className="text-xs text-blue-600 hover:text-blue-500 dark:text-teal-400 dark:hover:text-teal-300 font-bold hover:underline"
              >
                &larr; Kembali
              </button>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-500 dark:text-slate-400">
                Log Masuk: {selectedRole}
              </span>
            </div>

            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Sila Log Masuk
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              Log masuk sebagai <strong>{selectedRole}</strong>. Sila masukkan Kata Laluan anda untuk mengesahkan identiti.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {errorStatus && (
                <div className="text-xs bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 text-red-600 dark:text-red-300 p-3 rounded-xl">
                  {errorStatus}
                </div>
              )}

              {/* Password Input */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  KATA LALUAN SISTEM
                </label>
                <div className="relative rounded-xl shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Key className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={isLoading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 dark:focus:ring-teal-500 hover:border-slate-300 text-sm font-mono tracking-widest"
                    placeholder="••••••••"
                  />
                  <button
                    id="toggle-pass-visibility"
                    type="button"
                    disabled={isLoading}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  id="login-submit-btn"
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-teal-600 hover:opacity-95 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer transition-all duration-150 disabled:opacity-50"
                >
                  {isLoading ? 'Menghubungi Pelayan Web App...' : 'Sahkan & Masuk Portal'}
                </button>
              </div>
            </form>


          </div>
        )}
      </div>
    </div>
  );
}
