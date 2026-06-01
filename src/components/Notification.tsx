/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type AlertType = 'success' | 'error' | 'info';

interface NotificationProps {
  message: string;
  type: AlertType;
  onClose: () => void;
  duration?: number;
}

export default function Notification({ message, type, onClose, duration = 4000 }: NotificationProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const config = {
    success: {
      bg: 'bg-green-50 border-green-200 dark:bg-green-950/35 dark:border-green-900',
      text: 'text-green-800 dark:text-green-200',
      icon: <CheckCircle className="h-5 w-5 text-emerald-500" />,
    },
    error: {
      bg: 'bg-red-50 border-red-200 dark:bg-red-950/35 dark:border-red-900',
      text: 'text-red-800 dark:text-red-200',
      icon: <AlertTriangle className="h-5 w-5 text-rose-500" />,
    },
    info: {
      bg: 'bg-blue-50 border-blue-200 dark:bg-blue-950/35 dark:border-blue-900',
      text: 'text-blue-800 dark:text-blue-200',
      icon: <Info className="h-5 w-5 text-teal-500" />,
    },
  };

  return (
    <div id="toast-wrapper" className="fixed bottom-4 right-4 z-50 max-w-sm w-full pointer-events-none p-4">
      <AnimatePresence>
        {message && (
          <motion.div
            id="toast-box"
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: 15 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg ${config[type].bg} ${config[type].text}`}
          >
            <div className="flex-shrink-0 mt-0.5">{config[type].icon}</div>
            <div className="flex-grow">
              <p className="text-sm font-medium tracking-wide font-sans whitespace-pre-wrap">{message}</p>
            </div>
            <button
              id="toast-close-btn"
              onClick={onClose}
              className="flex-shrink-0 hover:opacity-75 transition-opacity"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
