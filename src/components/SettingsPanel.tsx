import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Volume2, VolumeX, Smartphone, Hash, HelpCircle } from 'lucide-react';
import { CalculatorSettings } from '../types';

interface SettingsPanelProps {
  settings: CalculatorSettings;
  onUpdateSettings: (settings: CalculatorSettings) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onUpdateSettings,
  isOpen,
  onClose,
}) => {
  const toggleSound = () => {
    onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled });
  };

  const toggleVibration = () => {
    onUpdateSettings({ ...settings, vibrationEnabled: !settings.vibrationEnabled });
  };

  const setPrecision = (p: number | 'auto') => {
    onUpdateSettings({ ...settings, precision: p });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          id="settings-panel-overlay"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }}
          className="absolute inset-x-0 top-0 z-40 bg-white/98 dark:bg-[#161618]/98 backdrop-blur-md rounded-3xl p-6 shadow-xl border-b border-zinc-100 dark:border-white/5 flex flex-col max-h-[85%] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-zinc-200 dark:bg-white/10 text-zinc-800 dark:text-white">
                <Hash className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-semibold text-zinc-800 dark:text-white">
                Calculator Settings
              </h2>
            </div>
            <button
              id="close-settings-btn"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-zinc-200 dark:hover:bg-white/5 text-zinc-400 hover:text-zinc-600 dark:hover:text-white/60 transition-colors"
              aria-label="Close Settings"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Preferences Section */}
          <div className="space-y-6 flex-1">
            {/* Decimals Precision */}
            <div className="space-y-2.5">
              <label className="text-sm font-medium text-zinc-500 dark:text-white/40 flex items-center gap-1.5">
                <span>Decimal Precision</span>
              </label>
              <div className="grid grid-cols-6 gap-1 bg-zinc-100 dark:bg-white/5 p-1 rounded-xl">
                {(['auto', 0, 2, 4, 6, 8] as const).map((p) => (
                  <button
                    key={p}
                    id={`precision-${p}-btn`}
                    onClick={() => setPrecision(p)}
                    className={`
                      py-1.5 text-xs font-semibold rounded-lg capitalize transition-all cursor-pointer
                      ${
                        settings.precision === p
                          ? 'bg-white dark:bg-[#2D2D30] text-zinc-950 dark:text-white shadow-sm border border-zinc-200/20 dark:border-white/5'
                          : 'text-zinc-400 dark:text-white/40 hover:text-zinc-600 dark:hover:text-white/70 hover:bg-white/40 dark:hover:bg-white/5'
                      }
                    `}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-zinc-400 dark:text-white/30">
                {settings.precision === 'auto'
                  ? 'Automatically adjusts decimal points for clean mathematical outputs.'
                  : `Forces strictly ${settings.precision} decimal places for financial precision.`}
              </p>
            </div>

            {/* Sound & Haptic Toggles */}
            <div className="space-y-3.5">
              <h3 className="text-sm font-medium text-zinc-500 dark:text-white/40">Tactile Feedback</h3>
              
              {/* Click Sound Toggle */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-zinc-100/50 dark:bg-white/5 border border-zinc-200/50 dark:border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${settings.soundEnabled ? 'bg-zinc-200 dark:bg-white/10 text-zinc-800 dark:text-white' : 'bg-zinc-100 dark:bg-white/5 text-zinc-400'}`}>
                    {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-zinc-700 dark:text-white">Mechanical Sounds</div>
                    <div className="text-[11px] text-zinc-400 dark:text-white/30">Synthesizer switch sounds on click</div>
                  </div>
                </div>
                <button
                  id="toggle-sound-switch"
                  onClick={toggleSound}
                  className={`
                    w-11 h-6 rounded-full transition-colors flex items-center p-0.5 cursor-pointer
                    ${settings.soundEnabled ? 'bg-zinc-950 dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'}
                  `}
                >
                  <motion.div
                    layout
                    className="w-5 h-5 bg-white dark:bg-black rounded-full shadow-sm"
                    animate={{ x: settings.soundEnabled ? 20 : 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>

              {/* Vibration Toggle */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-zinc-100/50 dark:bg-white/5 border border-zinc-200/50 dark:border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${settings.vibrationEnabled ? 'bg-zinc-200 dark:bg-white/10 text-zinc-800 dark:text-white' : 'bg-zinc-100 dark:bg-white/5 text-zinc-400'}`}>
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-zinc-700 dark:text-white">Haptic Vibration</div>
                    <div className="text-[11px] text-zinc-400 dark:text-white/30">Tactile screen tap vibration on mobile</div>
                  </div>
                </div>
                <button
                  id="toggle-vibration-switch"
                  onClick={toggleVibration}
                  className={`
                    w-11 h-6 rounded-full transition-colors flex items-center p-0.5 cursor-pointer
                    ${settings.vibrationEnabled ? 'bg-zinc-950 dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'}
                  `}
                >
                  <motion.div
                    layout
                    className="w-5 h-5 bg-white dark:bg-black rounded-full shadow-sm"
                    animate={{ x: settings.vibrationEnabled ? 20 : 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
