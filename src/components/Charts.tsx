/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { AttendanceRecord, DisciplineRecord, STPMClass } from '../types';

interface ChartsProps {
  attendanceData: AttendanceRecord[];
  disciplineData: DisciplineRecord[];
}

export function Charts({ attendanceData, disciplineData }: ChartsProps) {
  // 1. Calculate Attendance Rate per class for the current selected dataset (usually current week)
  const classAttendanceStats = useMemo(() => {
    const classes: STPMClass[] = ['6A1', '6A2', '6B1', '6B2'];
    const result = classes.map(cls => {
      const classRecords = attendanceData.filter(r => r.kelas === cls);
      const total = classRecords.length;
      if (total === 0) return { name: cls, Hadir: 100, Lewat: 0, 'Tidak Hadir': 0 };

      const hadir = classRecords.filter(r => r.status === 'Hadir' || r.status === 'Aktiviti Sekolah').length;
      const mc = classRecords.filter(r => r.status === 'MC').length;
      const tidakHadir = classRecords.filter(r => r.status === 'Tidak Hadir').length;

      const rate = Math.round(((hadir + mc) / total) * 100);
      return {
        name: cls,
        'Kadar Kehadiran (%)': rate,
        'Hadir': hadir + mc,
        'Tidak Hadir': tidakHadir,
      };
    });
    return result;
  }, [attendanceData]);

  // 2. Count discipline categories
  const disciplineCaseStats = useMemo(() => {
    const counts: { [key: string]: number } = {};
    disciplineData.forEach(rec => {
      rec.kes.forEach(infraction => {
        counts[infraction] = (counts[infraction] || 0) + 1;
      });
    });

    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5); // top 5 most common infractions
  }, [disciplineData]);

  const COLORS = ['#0f172a', '#10b981', '#3b82f6', '#f59e0b', '#ef4444'];
  const DARK_COLORS = ['#38bdf8', '#34d399', '#60a5fa', '#fbbf24', '#f87171'];

  // Check if dark mode is active to alter look (safe class detection)
  const isDarkMode = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Attendance Chart Card */}
      <div id="chart-attendance-card" className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-xs transition-colors">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 font-mono">
          Analisis Kehadiran Mengikut Kelas (%)
        </h3>
        {attendanceData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-slate-400 dark:text-slate-600 font-sans text-sm">
            Tiada data kehadiran minggu ini untuk dipaparkan.
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={classAttendanceStats}
                margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis
                  dataKey="name"
                  stroke="#64748b"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#64 slate-800"
                  fontSize={12}
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontFamily: 'sans-serif'
                  }}
                  itemStyle={{
                    color: isDarkMode ? '#f8fafc' : '#0f172a'
                  }}
                  labelStyle={{
                    fontWeight: 'bold',
                    color: isDarkMode ? '#94a3b8' : '#475569'
                  }}
                />
                <Bar
                  dataKey="Kadar Kehadiran (%)"
                  fill="#0f172a"
                  className="fill-slate-900 dark:fill-teal-500"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={45}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Discipline Chart Card */}
      <div id="chart-discipline-card" className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-xs transition-colors">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 font-mono">
          Kes Disiplin Paling Kerap (Mingguan)
        </h3>
        {disciplineCaseStats.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-slate-400 dark:text-slate-600 font-sans text-sm">
            Tiada rekod disiplin minggu ini untuk dipaparkan.
          </div>
        ) : (
          <div className="h-64 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="w-full sm:w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={disciplineCaseStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {disciplineCaseStats.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={isDarkMode ? DARK_COLORS[index % DARK_COLORS.length] : COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full sm:w-1/2 flex flex-col gap-2">
              {disciplineCaseStats.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-3 text-xs font-sans">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: isDarkMode ? DARK_COLORS[index % DARK_COLORS.length] : COLORS[index % COLORS.length] }}
                  />
                  <span className="text-slate-600 dark:text-slate-300 truncate max-w-[120px]">
                    {entry.name}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 ml-auto">
                    {entry.value} kes
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
