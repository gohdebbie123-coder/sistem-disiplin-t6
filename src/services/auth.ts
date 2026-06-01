/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Role } from '../types';

// --- Local School Session Management ---
export const getActiveSessionUser = (): { username: string; role: Role } | null => {
  const data = localStorage.getItem('stpm_attendance_active_session');
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }
  return null;
};

export const setActiveSessionUser = (role: Role, username: string) => {
  localStorage.setItem('stpm_attendance_active_session', JSON.stringify({ username, role }));
};

export const clearActiveSessionUser = () => {
  localStorage.removeItem('stpm_attendance_active_session');
};
