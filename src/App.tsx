import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sun, Moon, Volume2, VolumeX, RotateCcw, Settings, 
  Copy, Check, Sparkles, Smartphone, Eye, Equal, Delete,
  HelpCircle, ChevronRight, Info, AlertTriangle, MonitorPlay, Compass, Play,
  Sliders, Image, Upload
} from 'lucide-react';

import { KeypadButton } from './components/KeypadButton';
import { HistoryPanel } from './components/HistoryPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { evaluateExpression, formatResult } from './utils/math';
import { sound } from './utils/sound';
import { Theme, CalcMode, AngleUnit, HistoryItem, CalculatorSettings } from './types';

// Import high-resolution generated background presets
import moodyFernsBg from './assets/images/moody_ferns_bg_1782984356913.jpg';
import cosmicDustBg from './assets/images/cosmic_dust_bg_1782984373439.jpg';
import minimalDunesBg from './assets/images/minimal_dunes_bg_1782984387909.jpg';

// Helper function to resolve user input URLs to direct image links
function parseImageUrl(url: string): string {
  let cleaned = url.trim();
  if (!cleaned) return '';
  
  // Auto-prepend https:// if it looks like a domain and has no scheme
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = 'https://' + cleaned;
  }
  
  try {
    const parsed = new URL(cleaned);
    
    // Convert popular photo site sharing/page links to direct image files
    if (parsed.hostname.includes('unsplash.com')) {
      if (parsed.hostname.startsWith('images.')) {
        return cleaned; // Already direct image
      }
      
      // If page URL like unsplash.com/photos/XYZ
      const pathParts = parsed.pathname.split('/').filter(Boolean);
      if (pathParts[0] === 'photos' && pathParts[1]) {
        const idPart = pathParts[1];
        const parts = idPart.split('-');
        const id = parts[parts.length - 1];
        if (id) {
          return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;
        }
      }
    }
  } catch (e) {
    // If URL parsing fails, return as-is
  }
  
  return cleaned;
}

export default function App() {
  // --- Loading Screen State ---
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // --- Initial Theme & Settings Resolution ---
  const getInitialTheme = (): Theme => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('calc_theme') as Theme;
      if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
      
      // Auto system detection
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    }
    return 'dark'; // Dark mode is default elegant
  };

  const getInitialSettings = (): CalculatorSettings => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('calc_settings');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
    }
    return {
      theme: getInitialTheme(),
      mode: 'standard',
      angleUnit: 'deg',
      precision: 'auto',
      soundEnabled: true,
      vibrationEnabled: true,
    };
  };

  const [settings, setSettings] = useState<CalculatorSettings>(getInitialSettings);
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('calc_history');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [expression, setExpression] = useState<string>('');
  const [displayValue, setDisplayValue] = useState<string>('0');
  const [isCalculated, setIsCalculated] = useState<boolean>(false);
  const [livePreview, setLivePreview] = useState<string>('');
  const [memoryValue, setMemoryValue] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('calc_memory');
      return saved ? parseFloat(saved) : 0;
    }
    return 0;
  });

  // UI state
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [activeKeys, setActiveKeys] = useState<Record<string, boolean>>({});
  const [errorShake, setErrorShake] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  
  // Mobile keypad mode for scientific (allows toggling keys on small screens)
  const [mobileKeypadView, setMobileKeypadView] = useState<'standard' | 'scientific'>('standard');

  const displayEndRef = useRef<HTMLDivElement>(null);

  // --- Wallpaper Switcher State ---
  const [currentWallpaper, setCurrentWallpaper] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('calc_wallpaper');
      return saved !== null ? saved : moodyFernsBg;
    }
    return moodyFernsBg;
  });

  const [bgBlur, setBgBlur] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('calc_bg_blur');
      return saved ? parseInt(saved) : 0;
    }
    return 0;
  });

  const [bgDim, setBgDim] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('calc_bg_dim');
      return saved ? parseInt(saved) : 35;
    }
    return 35;
  });

  const [isWallpaperOpen, setIsWallpaperOpen] = useState<boolean>(false);
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string>('');
  const [wallpaperError, setWallpaperError] = useState<boolean>(false);

  // --- Sync local storage ---
  useEffect(() => {
    localStorage.setItem('calc_settings', JSON.stringify(settings));
    localStorage.setItem('calc_theme', settings.theme);
    
    // Apply dark/light class to root document body for seamless global color animations
    const root = window.document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    sound.setMute(!settings.soundEnabled);
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('calc_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('calc_memory', memoryValue.toString());
  }, [memoryValue]);

  useEffect(() => {
    try {
      localStorage.setItem('calc_wallpaper', currentWallpaper);
    } catch (e) {
      console.warn("Storage quota exceeded. Background wallpaper will only persist for this session.", e);
    }
    setWallpaperError(false);
  }, [currentWallpaper]);

  useEffect(() => {
    localStorage.setItem('calc_bg_blur', bgBlur.toString());
  }, [bgBlur]);

  useEffect(() => {
    localStorage.setItem('calc_bg_dim', bgDim.toString());
  }, [bgDim]);

  // --- End Loading after 1s ---
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  // --- Auto-scroll display to the end on expression edit ---
  useEffect(() => {
    if (displayEndRef.current) {
      displayEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [expression, displayValue]);

  // --- Live expression evaluation ---
  useEffect(() => {
    if (!expression || isCalculated) {
      setLivePreview('');
      return;
    }

    // Check if it has any operators, constants or trig functions to warrant live preview
    const hasOperators = /[\+\-\*\/%\^]/.test(expression) || 
                         /(sin|cos|tan|log|ln|sqrt|cbrt|abs|exp)/.test(expression);
    if (!hasOperators) {
      setLivePreview('');
      return;
    }

    try {
      const evalVal = evaluateExpression(expression, settings.angleUnit);
      if (evalVal !== Infinity && evalVal !== -Infinity && !isNaN(evalVal)) {
        setLivePreview(formatResult(evalVal, settings.precision));
      } else {
        setLivePreview('');
      }
    } catch {
      setLivePreview('');
    }
  }, [expression, settings.angleUnit, settings.precision, isCalculated]);

  // --- Vibration Helper ---
  const triggerVibration = () => {
    if (settings.vibrationEnabled && navigator.vibrate) {
      navigator.vibrate(12); // Short elegant physical tap pulse
    }
  };

  // --- Core Action State Machine ---
  const triggerAction = (action: string) => {
    // Play sound based on category
    if (['+', '−', '×', '÷', '^', 'mod'].includes(action)) {
      sound.playOperator();
    } else if (action === '=') {
      // success/error sound is played inside handleEvaluate
    } else if (['AC', 'CE', 'Backspace'].includes(action)) {
      sound.playAction();
    } else {
      sound.playClick();
    }

    triggerVibration();

    switch (action) {
      case 'AC':
        setExpression('');
        setDisplayValue('0');
        setIsCalculated(false);
        setLivePreview('');
        break;

      case 'CE':
        if (isCalculated) {
          setExpression('');
          setDisplayValue('0');
          setIsCalculated(false);
        } else {
          // Clear trailing number or function
          const regex = /(\d+\.?\d*|sin\(|cos\(|tan\(|asin\(|acos\(|atan\(|log\(|ln\(|sqrt\(|cbrt\(|abs\(|exp\()$/;
          const match = expression.match(regex);
          if (match) {
            setExpression(expression.slice(0, -match[1].length));
          } else {
            setExpression('');
          }
        }
        break;

      case 'Backspace':
        if (isCalculated) {
          setExpression('');
          setDisplayValue('0');
          setIsCalculated(false);
        } else {
          setExpression((prev) => removeLastToken(prev));
        }
        break;

      case '±':
        if (isCalculated) {
          const val = displayValue.replace(/,/g, '');
          const toggled = val.startsWith('-') ? val.slice(1) : '-' + val;
          setExpression(toggled);
          setDisplayValue(formatResult(parseFloat(toggled), settings.precision));
          setIsCalculated(false);
        } else {
          setExpression((prev) => toggleLastNumberSign(prev));
        }
        break;

      case '=':
        handleEvaluate();
        break;

      case 'MC':
        setMemoryValue(0);
        break;

      case 'MR':
        if (isCalculated) {
          setExpression(memoryValue.toString());
          setIsCalculated(false);
        } else {
          setExpression((prev) => prev + memoryValue.toString());
        }
        break;

      case 'M+':
        try {
          const currentVal = getCurrentActiveNumber();
          setMemoryValue((prev) => prev + currentVal);
        } catch {
          triggerError();
        }
        break;

      case 'M-':
        try {
          const currentVal = getCurrentActiveNumber();
          setMemoryValue((prev) => prev - currentVal);
        } catch {
          triggerError();
        }
        break;

      case 'MS':
        try {
          const currentVal = getCurrentActiveNumber();
          setMemoryValue(currentVal);
        } catch {
          triggerError();
        }
        break;

      case 'Rand':
        const randStr = Math.random().toFixed(4);
        if (isCalculated) {
          setExpression(randStr);
          setIsCalculated(false);
        } else {
          setExpression((prev) => prev + randStr);
        }
        break;

      case 'Deg/Rad':
        setSettings((prev) => ({
          ...prev,
          angleUnit: prev.angleUnit === 'deg' ? 'rad' : 'deg',
        }));
        break;

      case '( )':
        // Smart parenthesis toggle helper
        setExpression((prev) => {
          const openCount = (prev.match(/\(/g) || []).length;
          const closedCount = (prev.match(/\)/g) || []).length;
          const lastChar = prev.trim().slice(-1);
          
          if (openCount > closedCount && (/[0-9eπ\)]/.test(lastChar))) {
            return prev + ')';
          }
          return prev + '(';
        });
        break;

      // Operations which append formulas
      case 'sin':
      case 'cos':
      case 'tan':
      case 'asin':
      case 'acos':
      case 'atan':
      case 'log':
      case 'ln':
      case 'sqrt':
      case 'cbrt':
      case 'abs':
      case 'exp':
        if (isCalculated) {
          setExpression(`${action}(`);
          setIsCalculated(false);
        } else {
          setExpression((prev) => prev + `${action}(`);
        }
        break;

      case 'x²':
        appendPower('^2');
        break;
      case 'x³':
        appendPower('^3');
        break;
      case 'xʸ':
        appendPower('^');
        break;
      case '1/x':
        appendPower('^-1');
        break;
      case '10ˣ':
        if (isCalculated) {
          setExpression('10^(');
          setIsCalculated(false);
        } else {
          setExpression((prev) => prev + '10^(');
        }
        break;

      default:
        // Handle normal digit and basic math symbols
        let mappedSym = action;
        if (action === '×') mappedSym = '*';
        if (action === '÷') mappedSym = '/';
        if (action === 'mod') mappedSym = ' mod ';

        if (isCalculated) {
          // If a mathematical operation is pressed, chain it with previous result
          if (['+', '-', '*', '/', '%', ' mod '].includes(mappedSym)) {
            const rawVal = displayValue.replace(/,/g, '');
            setExpression(rawVal + mappedSym);
          } else {
            // Numbers or constants replace the result entirely
            setExpression(mappedSym);
          }
          setIsCalculated(false);
        } else {
          // Normal append with continuous duplicate operator replacement checks
          setExpression((prev) => {
            const trimmed = prev.trim();
            const isNewOp = /[\+\-\*\/%]$/.test(mappedSym.trim());
            const hasTrailingOp = /[\+\-\*\/%]$/.test(trimmed);

            if (isNewOp && hasTrailingOp) {
              // Replace trailing operator
              const base = prev.slice(0, prev.lastIndexOf(trimmed.slice(-1)));
              return base + mappedSym;
            }
            return prev + mappedSym;
          });
        }
        break;
    }
  };

  const appendPower = (powerStr: string) => {
    if (isCalculated) {
      const rawVal = displayValue.replace(/,/g, '');
      setExpression(rawVal + powerStr);
      setIsCalculated(false);
    } else {
      setExpression((prev) => prev + powerStr);
    }
  };

  const getCurrentActiveNumber = (): number => {
    if (isCalculated) {
      return parseFloat(displayValue.replace(/,/g, ''));
    }
    const evaluated = evaluateExpression(expression || '0', settings.angleUnit);
    if (isNaN(evaluated)) throw new Error('Invalid number');
    return evaluated;
  };

  const triggerError = (msg: string = 'Syntax Error') => {
    sound.playError();
    setErrorShake(true);
    setDisplayValue(msg);
    setTimeout(() => {
      setErrorShake(false);
    }, 450);
  };

  const handleEvaluate = () => {
    if (!expression || expression.trim() === '') return;
    try {
      const rawResult = evaluateExpression(expression, settings.angleUnit);
      if (rawResult === Infinity || rawResult === -Infinity || isNaN(rawResult)) {
        throw new Error(rawResult === Infinity || rawResult === -Infinity ? 'Overflow' : 'Calculation Error');
      }
      
      const formatted = formatResult(rawResult, settings.precision);
      setDisplayValue(formatted);
      setIsCalculated(true);
      sound.playSuccess();

      // Add to History logs
      const newHistoryItem: HistoryItem = {
        id: `hist_${Date.now()}`,
        expression,
        result: formatted,
        timestamp: Date.now(),
      };
      setHistory((prev) => [newHistoryItem, ...prev].slice(0, 50)); // cap history at 50 records
    } catch (err: any) {
      triggerError(err.message || 'Syntax Error');
    }
  };

  // Helper function to handle sign toggling on the last number
  const toggleLastNumberSign = (expr: string): string => {
    if (!expr) return '-';
    // Match trailing numbers
    const match = expr.match(/(\d+\.?\d*)$/);
    if (match) {
      const numStr = match[1];
      const before = expr.slice(0, -numStr.length);
      if (before.endsWith('-')) {
        const beforeMinus = before.slice(0, -1);
        if (!beforeMinus || /[\+\-\*\/%\(\s]$/.test(beforeMinus)) {
          return beforeMinus + numStr; // remove negative sign
        }
      }
      return before + '-' + numStr;
    }
    if (/[\+\-\*\/%\(\s]$/.test(expr)) {
      return expr + '-';
    }
    return expr;
  };

  // Delete last element token smart parser
  const removeLastToken = (expr: string): string => {
    const functions = [
      'sin\\(', 'cos\\(', 'tan\\(', 'asin\\(', 'acos\\(', 'atan\\(',
      'log\\(', 'ln\\(', 'sqrt\\(', 'cbrt\\(', 'abs\\(', 'exp\\(', ' mod '
    ];
    for (const fn of functions) {
      const regex = new RegExp(`${fn}$`);
      if (regex.test(expr)) {
        return expr.replace(regex, '');
      }
    }
    return expr.slice(0, -1);
  };

  // Display humanized formatting for typing
  const formatExpressionDisplay = (expr: string): string => {
    if (!expr) return '0';
    return expr
      .replace(/\*/g, ' × ')
      .replace(/\//g, ' ÷ ')
      .replace(/\+/g, ' + ')
      .replace(/\-/g, ' − ')
      .replace(/ mod /g, ' mod ')
      .replace(/sqrt/g, '√')
      .replace(/cbrt/g, '³√')
      .replace(/abs/g, 'abs')
      .replace(/exp/g, 'exp');
  };

  // --- Keyboard Event Handler Ref Wrapper ---
  const stateRef = useRef({
    expression,
    angleUnit: settings.angleUnit,
    precision: settings.precision,
    soundEnabled: settings.soundEnabled,
    vibrationEnabled: settings.vibrationEnabled,
    isCalculated,
    history,
  });

  useEffect(() => {
    stateRef.current = {
      expression,
      angleUnit: settings.angleUnit,
      precision: settings.precision,
      soundEnabled: settings.soundEnabled,
      vibrationEnabled: settings.vibrationEnabled,
      isCalculated,
      history,
    };
  }, [expression, settings, isCalculated, history]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isSettingsOpen || isHistoryOpen) return; // Prevent interference when panels are open
      
      const key = e.key;
      let actionSymbol = '';

      if (/[0-9]/.test(key)) {
        actionSymbol = key;
      } else if (key === '.') {
        actionSymbol = '.';
      } else if (key === '+') {
        actionSymbol = '+';
      } else if (key === '-') {
        actionSymbol = '−';
      } else if (key === '*') {
        actionSymbol = '×';
      } else if (key === '/') {
        actionSymbol = '÷';
      } else if (key === '%') {
        actionSymbol = '%';
      } else if (key === '(') {
        actionSymbol = '(';
      } else if (key === ')') {
        actionSymbol = ')';
      } else if (key === '^') {
        actionSymbol = 'xʸ';
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        actionSymbol = '=';
      } else if (key === 'Backspace') {
        actionSymbol = 'Backspace';
      } else if (key === 'Escape') {
        actionSymbol = 'AC';
      } else if (key === 'Delete') {
        actionSymbol = 'CE';
      } else if (key.toLowerCase() === 'p') {
        actionSymbol = 'π';
      } else if (key.toLowerCase() === 'e') {
        actionSymbol = 'e';
      } else if (key.toLowerCase() === 's') {
        actionSymbol = 'sin';
      } else if (key.toLowerCase() === 'c') {
        actionSymbol = 'cos';
      } else if (key.toLowerCase() === 't') {
        actionSymbol = 'tan';
      } else {
        return;
      }

      // Highlight key visually
      setActiveKeys((prev) => ({ ...prev, [actionSymbol]: true }));
      triggerAction(actionSymbol);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key;
      let actionSymbol = '';
      if (/[0-9]/.test(key)) actionSymbol = key;
      else if (key === '.') actionSymbol = '.';
      else if (key === '+') actionSymbol = '+';
      else if (key === '-') actionSymbol = '−';
      else if (key === '*') actionSymbol = '×';
      else if (key === '/') actionSymbol = '÷';
      else if (key === '%') actionSymbol = '%';
      else if (key === '(') actionSymbol = '(';
      else if (key === ')') actionSymbol = ')';
      else if (key === '^') actionSymbol = 'xʸ';
      else if (key === 'Enter' || key === '=') actionSymbol = '=';
      else if (key === 'Backspace') actionSymbol = 'Backspace';
      else if (key === 'Escape') actionSymbol = 'AC';
      else if (key === 'Delete') actionSymbol = 'CE';
      else if (key.toLowerCase() === 'p') actionSymbol = 'π';
      else if (key.toLowerCase() === 'e') actionSymbol = 'e';
      else if (key.toLowerCase() === 's') actionSymbol = 'sin';
      else if (key.toLowerCase() === 'c') actionSymbol = 'cos';
      else if (key.toLowerCase() === 't') actionSymbol = 'tan';

      if (actionSymbol) {
        setTimeout(() => {
          setActiveKeys((prev) => ({ ...prev, [actionSymbol]: false }));
        }, 80);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isHistoryOpen, isSettingsOpen]);

  // Copy helper
  const handleCopy = () => {
    const valToCopy = isCalculated ? displayValue : expression;
    if (!valToCopy) return;
    navigator.clipboard.writeText(valToCopy.replace(/,/g, ''));
    setCopied(true);
    sound.playSuccess();
    triggerVibration();
    setTimeout(() => setCopied(false), 1500);
  };

  // --- HTML Elements Rendering ---
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#111112] text-zinc-900 dark:text-[#EDEDED] transition-colors duration-500 flex items-center justify-center p-4 sm:p-6 overflow-hidden relative font-sans">
      
      {/* Fullbleed custom wallpaper background */}
      {currentWallpaper && !wallpaperError && (
        <img 
          src={currentWallpaper}
          referrerPolicy="no-referrer"
          alt=""
          onError={() => {
            setWallpaperError(true);
            console.warn("Failed to load background wallpaper image URL:", currentWallpaper);
          }}
          className="absolute inset-0 z-0 w-full h-full object-cover transition-all duration-700 ease-in-out pointer-events-none"
          style={{ 
            filter: `blur(${bgBlur}px)`
          }}
        />
      )}

      {/* Tint overlay for perfect contrast & readability based on theme */}
      <div 
        className="absolute inset-0 z-0 bg-white/40 dark:bg-black/45 transition-opacity duration-500 pointer-events-none"
        style={{ opacity: bgDim / 100 }}
      />

      {/* Background Ambience Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-zinc-500/10 to-zinc-400/10 dark:from-white/5 dark:to-white/5 blur-[120px] pointer-events-none" />

      {/* --- PREMIUM INTRO LOADING SCREEN --- */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            id="loading-screen"
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center space-y-5"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.5, type: 'spring' }}
              className="relative"
            >
              <div className="p-5 bg-gradient-to-tr from-[#FF6B4A] to-orange-600 rounded-[28px] shadow-2xl flex items-center justify-center text-white">
                <Compass className="w-9 h-9 animate-spin-slow text-white" />
              </div>
              <span className="absolute inset-0 bg-[#FF6B4A]/20 rounded-[28px] blur-md -z-10" />
            </motion.div>
            <div className="space-y-1 text-center">
              <h1 className="text-white font-semibold tracking-wide text-sm font-display uppercase">
                Precision Engine
              </h1>
              <p className="text-slate-500 text-xs font-mono">
                Initializing core functions...
              </p>
            </div>
            {/* Minimal Linear Progress bar */}
            <div className="w-32 h-[3px] bg-slate-800 rounded-full overflow-hidden relative">
              <motion.div
                initial={{ left: '-100%' }}
                animate={{ left: '100%' }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                className="absolute top-0 bottom-0 w-1/2 bg-gradient-to-r from-transparent via-[#FF6B4A] to-transparent"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- MAIN CALCULATOR WRAPPER CONTAINER --- */}
      <motion.main
        id="calculator-main-container"
        initial={{ opacity: 0, y: 15, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.5, type: 'spring', stiffness: 200, damping: 20 }}
        className={`
          relative w-full rounded-[40px] overflow-hidden bg-white/40 dark:bg-[#161618]/40 backdrop-blur-3xl
          border border-white/20 dark:border-white/10
          shadow-2xl shadow-zinc-950/35 dark:shadow-[0_32px_64px_rgba(0,0,0,0.6)]
          flex flex-col max-h-[92vh] sm:max-h-none
          transition-all duration-400 ease-in-out
          z-10
          ${settings.mode === 'scientific' ? 'max-w-3xl' : 'max-w-md'}
        `}
      >
        {/* --- TOP HEADER NAVIGATION PANEL --- */}
        <header className="flex items-center justify-between px-6 py-4.5 border-b border-zinc-100 dark:border-white/5 z-25 relative">
          
          {/* Mode Pill Switcher */}
          <div className="flex bg-zinc-100 dark:bg-white/5 p-1 rounded-full border border-zinc-200/20 dark:border-white/5">
            {(['standard', 'scientific'] as const).map((m) => (
              <button
                key={m}
                id={`mode-toggle-${m}`}
                onClick={() => {
                  setSettings((prev) => ({ ...prev, mode: m }));
                  triggerVibration();
                  sound.playAction();
                }}
                className={`
                  relative px-4 py-1.5 text-xs font-semibold rounded-full capitalize transition-colors duration-200 cursor-pointer
                  ${settings.mode === m ? 'text-zinc-950 dark:text-white font-medium' : 'text-zinc-400 dark:text-white/40 hover:text-zinc-600 dark:hover:text-white/70'}
                `}
              >
                {settings.mode === m && (
                  <motion.span
                    layoutId="activeMode"
                    className="absolute inset-0 bg-white dark:bg-[#2D2D30] rounded-full shadow-md border border-zinc-200/20 dark:border-white/5"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{m}</span>
              </button>
            ))}
          </div>

          {/* Quick Header Utility Toggles */}
          <div className="flex items-center gap-2">
            {/* Sound Toggle */}
            <button
              id="header-sound-toggle"
              onClick={() => {
                setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
                triggerVibration();
              }}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-zinc-100 dark:bg-[#161618] border border-zinc-200/50 dark:border-white/5 hover:border-zinc-300 dark:hover:border-white/20 transition-colors text-zinc-500 dark:text-white/40 hover:text-zinc-800 dark:hover:text-white cursor-pointer"
              aria-label="Toggle Sound"
            >
              {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-zinc-800 dark:text-white" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Theme Toggle */}
            <button
              id="header-theme-toggle"
              onClick={() => {
                setSettings((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
                triggerVibration();
                sound.playClick();
              }}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-zinc-100 dark:bg-[#161618] border border-zinc-200/50 dark:border-white/5 hover:border-zinc-300 dark:hover:border-white/20 transition-colors text-zinc-500 dark:text-white/40 hover:text-zinc-800 dark:hover:text-white cursor-pointer"
              aria-label="Toggle Theme"
            >
              {settings.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>

            {/* History Toggle */}
            <button
              id="header-history-toggle"
              onClick={() => {
                setIsHistoryOpen(!isHistoryOpen);
                setIsSettingsOpen(false);
                triggerVibration();
                sound.playAction();
              }}
              className={`
                w-8 h-8 flex items-center justify-center rounded-full border transition-colors cursor-pointer
                ${isHistoryOpen 
                  ? 'bg-zinc-200 dark:bg-white/10 text-zinc-950 dark:text-white border-zinc-300 dark:border-white/10' 
                  : 'bg-zinc-100 dark:bg-[#161618] border-zinc-200/50 dark:border-white/5 text-zinc-500 dark:text-white/40 hover:border-zinc-300 dark:hover:border-white/20 hover:text-zinc-800 dark:hover:text-white'
                }
              `}
              aria-label="Toggle Calculation History"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Settings Toggle */}
            <button
              id="header-settings-toggle"
              onClick={() => {
                setIsSettingsOpen(!isSettingsOpen);
                setIsHistoryOpen(false);
                triggerVibration();
                sound.playAction();
              }}
              className={`
                w-8 h-8 flex items-center justify-center rounded-full border transition-colors cursor-pointer
                ${isSettingsOpen 
                  ? 'bg-zinc-200 dark:bg-white/10 text-zinc-950 dark:text-white border-zinc-300 dark:border-white/10' 
                  : 'bg-zinc-100 dark:bg-[#161618] border-zinc-200/50 dark:border-white/5 text-zinc-500 dark:text-white/40 hover:border-zinc-300 dark:hover:border-white/20 hover:text-zinc-800 dark:hover:text-white'
                }
              `}
              aria-label="Toggle Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* --- SETTINGS & HISTORY OVERLAYS --- */}
        <SettingsPanel
          settings={settings}
          onUpdateSettings={setSettings}
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
        />
        <HistoryPanel
          history={history}
          onClearAll={() => setHistory([])}
          onDeleteIndividual={(id) => setHistory((prev) => prev.filter((h) => h.id !== id))}
          onSelectExpression={(expr) => {
            setExpression(expr);
            setIsCalculated(false);
            setIsHistoryOpen(false);
            sound.playAction();
          }}
          onSelectResult={(res) => {
            const cleanRes = res.replace(/,/g, '');
            if (isCalculated) {
              setExpression(cleanRes);
            } else {
              setExpression((prev) => prev + cleanRes);
            }
            setIsCalculated(false);
            setIsHistoryOpen(false);
            sound.playAction();
          }}
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
        />

        {/* --- DYNAMIC DISPLAY TERMINAL --- */}
        <section 
          id="calculator-display-terminal"
          className={`
            px-8 py-8 flex flex-col justify-end text-right relative min-h-[160px] sm:min-h-[180px]
            ${errorShake ? 'animate-shake' : ''}
          `}
        >
          {/* Top Line Status: Constants, Mode indicators, Memory */}
          <div className="flex justify-between items-center mb-1 text-[11px] font-semibold text-zinc-400 dark:text-white/30 tracking-wider">
            
            {/* Memory indicator */}
            <div className="flex items-center gap-1.5 h-5">
              {memoryValue !== 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-zinc-200 dark:bg-white/10 text-zinc-700 dark:text-white/60 text-[10px]"
                >
                  <span className="font-sans font-bold">M</span>
                  <span className="font-mono">{formatResult(memoryValue, 2)}</span>
                </motion.div>
              )}
            </div>

            {/* Deg/Rad mode indicator */}
            <div className="flex items-center gap-2">
              <button
                id="display-unit-toggle"
                onClick={() => {
                  setSettings((prev) => ({ ...prev, angleUnit: prev.angleUnit === 'deg' ? 'rad' : 'deg' }));
                  triggerVibration();
                  sound.playClick();
                }}
                className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-white/5 border border-zinc-200/40 dark:border-white/5 text-[10px] text-zinc-500 dark:text-white/40 hover:text-zinc-800 dark:hover:text-white/80 font-mono transition-colors uppercase cursor-pointer"
              >
                {settings.angleUnit}
              </button>
            </div>
          </div>

          {/* Previous Expression display line */}
          <div className="h-6 overflow-hidden text-sm text-zinc-400 dark:text-white/30 font-mono tracking-tight mb-1 flex justify-end items-center gap-1.5">
            {isCalculated && history.length > 0 && (
              <span className="text-right truncate max-w-full">
                {formatExpressionDisplay(history[0].expression)}
              </span>
            )}
          </div>

          {/* Main Display input / Result Line */}
          <div className="relative group/display flex items-center justify-end">
            <div className="w-full overflow-x-auto scrollbar-none scroll-smooth py-1">
              <div className="text-right whitespace-nowrap min-w-full">
                <span 
                  id="display-expression-output"
                  className={`
                    font-mono select-all tracking-tighter font-light transition-all duration-300
                    ${isCalculated 
                      ? 'text-5xl sm:text-6xl text-zinc-950 dark:text-white font-light' 
                      : 'text-3.5xl sm:text-4xl text-zinc-800 dark:text-[#EDEDED]'
                    }
                  `}
                >
                  {isCalculated ? displayValue : formatExpressionDisplay(expression)}
                </span>
              </div>
              <div ref={displayEndRef} />
            </div>

            {/* Quick Copy Result Hover overlay button */}
            <div className="absolute left-0 opacity-0 group-hover/display:opacity-100 transition-opacity duration-200">
              <button
                id="display-copy-btn"
                onClick={handleCopy}
                className="p-2 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-zinc-500 dark:text-white/40 hover:text-zinc-800 dark:hover:text-white shadow-sm transition-all relative flex items-center justify-center cursor-pointer"
                aria-label="Copy display value"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
                
                {/* Floating tooltip */}
                <AnimatePresence>
                  {copied && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.9 }}
                      animate={{ opacity: 1, y: -24, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="absolute left-1/2 -translate-x-1/2 px-2 py-1 text-[9px] font-bold uppercase bg-zinc-900 text-white dark:bg-white dark:text-black rounded-md whitespace-nowrap shadow-md pointer-events-none"
                    >
                      Copied!
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>

          {/* Real-time evaluation live preview bar */}
          <div className="h-6 mt-1 flex justify-end items-center">
            <AnimatePresence>
              {livePreview && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 0.6, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="font-mono text-sm text-zinc-500 dark:text-white/30 flex items-center gap-1 justify-end font-medium"
                >
                  <Eye className="w-3.5 h-3.5 opacity-60" />
                  <span>= {livePreview}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* --- TACTILE MEMORY BAR --- */}
        <section id="memory-controls-bar" className="px-6 py-2 bg-transparent border-y border-zinc-100 dark:border-white/5 flex justify-between gap-3 select-none">
          {['MC', 'MR', 'M+', 'M-', 'MS'].map((m) => (
            <KeypadButton
              key={m}
              id={`memory-btn-${m}`}
              value={m}
              onClick={() => triggerAction(m)}
              variant="memory"
              ariaLabel={`Memory function ${m}`}
            />
          ))}
        </section>

        {/* --- COMPACT RESPONSIVE KEYPAD CONTROLS --- */}
        <section className="p-6 flex flex-col gap-5 flex-1 select-none">

          {/* Mobile Keypad Segment Controller (shown only in Scientific mode on mobile views) */}
          {settings.mode === 'scientific' && (
            <div className="flex md:hidden bg-zinc-100 dark:bg-white/5 p-1 rounded-full border border-zinc-200/20 dark:border-white/5">
              <button
                id="mobile-view-std-btn"
                onClick={() => setMobileKeypadView('standard')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                  mobileKeypadView === 'standard'
                    ? 'bg-white dark:bg-[#2D2D30] text-zinc-900 dark:text-white shadow-sm border border-zinc-200/20 dark:border-white/5'
                    : 'text-zinc-400 dark:text-white/40 hover:text-zinc-600 dark:hover:text-white/70'
                }`}
              >
                Standard keys
              </button>
              <button
                id="mobile-view-sci-btn"
                onClick={() => setMobileKeypadView('scientific')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                  mobileKeypadView === 'scientific'
                    ? 'bg-white dark:bg-[#2D2D30] text-zinc-900 dark:text-white shadow-sm border border-zinc-200/20 dark:border-white/5'
                    : 'text-zinc-400 dark:text-white/40 hover:text-zinc-600 dark:hover:text-white/70'
                }`}
              >
                Scientific keys
              </button>
            </div>
          )}

          {/* Core Key grids */}
          <div className={`grid gap-3 ${settings.mode === 'scientific' ? 'grid-cols-1 md:grid-cols-8' : 'grid-cols-4'}`}>
            
            {/* 1. SCIENTIFIC KEYPAD PANEL */}
            {/* On desktop: always visible when mode === 'scientific'. On mobile: visible when mode === 'scientific' and mobileKeypadView === 'scientific' */}
            {settings.mode === 'scientific' && (
              <div 
                id="scientific-grid-panel"
                className={`
                  md:col-span-4 grid grid-cols-4 gap-3 
                  ${mobileKeypadView === 'scientific' ? 'grid' : 'hidden md:grid'}
                `}
              >
                {/* Row 1: Constants & Modes */}
                <KeypadButton id="btn-deg-rad" value="Deg/Rad" displayValue={<span className="text-[10px] font-bold font-mono tracking-wider">DEG/RAD</span>} onClick={() => triggerAction('Deg/Rad')} variant="function" ariaLabel="Toggle degrees/radians" />
                <KeypadButton id="btn-pi" value="π" onClick={() => triggerAction('π')} variant="function" isPressed={activeKeys['π']} ariaLabel="Insert Pi constant" />
                <KeypadButton id="btn-e" value="e" onClick={() => triggerAction('e')} variant="function" isPressed={activeKeys['e']} ariaLabel="Insert Euler number constant" />
                <KeypadButton id="btn-mod" value="mod" onClick={() => triggerAction('mod')} variant="function" ariaLabel="Modulo modulus" />

                {/* Row 2: Powers, Roots & Reciprocal */}
                <KeypadButton id="btn-pow" value="xʸ" displayValue={<span>x<sup>y</sup></span>} onClick={() => triggerAction('xʸ')} variant="function" isPressed={activeKeys['xʸ']} ariaLabel="Raise to power" />
                <KeypadButton id="btn-sq" value="x²" displayValue={<span>x²</span>} onClick={() => triggerAction('x²')} variant="function" isPressed={activeKeys['x²']} ariaLabel="Square" />
                <KeypadButton id="btn-sqrt" value="√" displayValue={<span>√x</span>} onClick={() => triggerAction('sqrt')} variant="function" ariaLabel="Square Root" />
                <KeypadButton id="btn-recip" value="1/x" displayValue={<span>1/x</span>} onClick={() => triggerAction('1/x')} variant="function" ariaLabel="Reciprocal" />
                
                {/* Row 3: Trigonometry & Factorial */}
                <KeypadButton id="btn-sin" value="sin" onClick={() => triggerAction('sin')} variant="function" isPressed={activeKeys['sin']} ariaLabel="Sine function" />
                <KeypadButton id="btn-cos" value="cos" onClick={() => triggerAction('cos')} variant="function" isPressed={activeKeys['cos']} ariaLabel="Cosine function" />
                <KeypadButton id="btn-tan" value="tan" onClick={() => triggerAction('tan')} variant="function" isPressed={activeKeys['tan']} ariaLabel="Tangent function" />
                <KeypadButton id="btn-fact" value="!" onClick={() => triggerAction('!')} variant="function" ariaLabel="Factorial" />
                
                {/* Row 4: Inverse Trig & Ln */}
                <KeypadButton id="btn-asin" value="asin" onClick={() => triggerAction('asin')} variant="function" ariaLabel="Inverse Sine function" />
                <KeypadButton id="btn-acos" value="acos" onClick={() => triggerAction('acos')} variant="function" ariaLabel="Inverse Cosine function" />
                <KeypadButton id="btn-atan" value="atan" onClick={() => triggerAction('atan')} variant="function" ariaLabel="Inverse Tangent function" />
                <KeypadButton id="btn-ln" value="ln" onClick={() => triggerAction('ln')} variant="function" isPressed={activeKeys['ln']} ariaLabel="Natural logarithm" />

                {/* Row 5: Log, Exp, Abs, Rand */}
                <KeypadButton id="btn-log" value="log" displayValue={<span>log<sub>10</sub></span>} onClick={() => triggerAction('log')} variant="function" ariaLabel="Log base 10" />
                <KeypadButton id="btn-10x" value="10ˣ" displayValue={<span>10<sup>x</sup></span>} onClick={() => triggerAction('10ˣ')} variant="function" ariaLabel="Power of 10" />
                <KeypadButton id="btn-abs" value="abs" onClick={() => triggerAction('abs')} variant="function" ariaLabel="Absolute value" />
                <KeypadButton id="btn-rand" value="Rand" displayValue={<span className="text-[11px] font-semibold font-sans">RAND</span>} onClick={() => triggerAction('Rand')} variant="function" ariaLabel="Insert random number" />
              </div>
            )}

            {/* 2. STANDARD KEYPAD PANEL */}
            {/* Shown if mode === 'standard', OR if mode === 'scientific' and mobileKeypadView === 'standard' on mobile, or always on desktop */}
            <div 
              id="standard-grid-panel"
              className={`
                grid grid-cols-4 gap-3
                ${settings.mode === 'scientific' ? 'md:col-span-4' : 'col-span-4'}
                ${settings.mode === 'scientific' && mobileKeypadView === 'scientific' ? 'hidden md:grid' : 'grid'}
              `}
            >
              {/* Row 1: Actions & Division */}
              <KeypadButton id="btn-ac" value="AC" onClick={() => triggerAction('AC')} variant="action" isPressed={activeKeys['AC']} ariaLabel="All clear" />
              <KeypadButton id="btn-ce" value="CE" onClick={() => triggerAction('CE')} variant="action" isPressed={activeKeys['CE']} ariaLabel="Clear entry" />
              <KeypadButton id="btn-smart-paren" value="( )" onClick={() => triggerAction('( )')} variant="function" ariaLabel="Smart parenthesis" />
              <KeypadButton id="btn-divide" value="÷" onClick={() => triggerAction('÷')} variant="operator" isPressed={activeKeys['÷']} ariaLabel="Divide" />

              {/* Row 2: 7, 8, 9, Multiplication */}
              <KeypadButton id="btn-7" value="7" onClick={() => triggerAction('7')} variant="digit" isPressed={activeKeys['7']} ariaLabel="Seven" />
              <KeypadButton id="btn-8" value="8" onClick={() => triggerAction('8')} variant="digit" isPressed={activeKeys['8']} ariaLabel="Eight" />
              <KeypadButton id="btn-9" value="9" onClick={() => triggerAction('9')} variant="digit" isPressed={activeKeys['9']} ariaLabel="Nine" />
              <KeypadButton id="btn-multiply" value="×" onClick={() => triggerAction('×')} variant="operator" isPressed={activeKeys['×']} ariaLabel="Multiply" />

              {/* Row 3: 4, 5, 6, Subtraction */}
              <KeypadButton id="btn-4" value="4" onClick={() => triggerAction('4')} variant="digit" isPressed={activeKeys['4']} ariaLabel="Four" />
              <KeypadButton id="btn-5" value="5" onClick={() => triggerAction('5')} variant="digit" isPressed={activeKeys['5']} ariaLabel="Five" />
              <KeypadButton id="btn-6" value="6" onClick={() => triggerAction('6')} variant="digit" isPressed={activeKeys['6']} ariaLabel="Six" />
              <KeypadButton id="btn-subtract" value="−" onClick={() => triggerAction('−')} variant="operator" isPressed={activeKeys['−']} ariaLabel="Subtract" />

              {/* Row 4: 1, 2, 3, Addition */}
              <KeypadButton id="btn-1" value="1" onClick={() => triggerAction('1')} variant="digit" isPressed={activeKeys['1']} ariaLabel="One" />
              <KeypadButton id="btn-2" value="2" onClick={() => triggerAction('2')} variant="digit" isPressed={activeKeys['2']} ariaLabel="Two" />
              <KeypadButton id="btn-3" value="3" onClick={() => triggerAction('3')} variant="digit" isPressed={activeKeys['3']} ariaLabel="Three" />
              <KeypadButton id="btn-add" value="+" onClick={() => triggerAction('+')} variant="operator" isPressed={activeKeys['+']} ariaLabel="Add" />

              {/* Row 5: Plus/Minus, Zero, Dot, Equals */}
              <KeypadButton id="btn-pm" value="±" onClick={() => triggerAction('±')} variant="digit" ariaLabel="Positive negative sign toggle" />
              <KeypadButton id="btn-0" value="0" onClick={() => triggerAction('0')} variant="digit" isPressed={activeKeys['0']} ariaLabel="Zero" />
              <KeypadButton id="btn-dot" value="." onClick={() => triggerAction('.')} variant="digit" isPressed={activeKeys['.']} ariaLabel="Decimal point" />
              <KeypadButton id="btn-equals" value="=" onClick={() => triggerAction('=')} variant="equals" isPressed={activeKeys['=']} ariaLabel="Equals evaluate" />
            </div>

          </div>
        </section>

      </motion.main>

      {/* Floating Wallpaper Customization Widget */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
        <AnimatePresence>
          {isWallpaperOpen && (
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.95 }}
              className="mb-3 w-80 bg-white/95 dark:bg-[#161618]/95 backdrop-blur-2xl border border-zinc-200/60 dark:border-white/10 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 text-zinc-800 dark:text-[#EDEDED]"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-white/5 pb-2">
                <div className="flex items-center gap-2 font-medium text-xs uppercase tracking-wider text-zinc-400 dark:text-white/40">
                  <Sliders className="w-3.5 h-3.5 text-[#FF6B4A]" />
                  <span>Ambient Workspace</span>
                </div>
                <button 
                  onClick={() => setIsWallpaperOpen(false)}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-white text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>

              {/* Wallpaper Presets Grid */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase tracking-widest text-zinc-400 dark:text-white/40 font-semibold block">Presets</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { id: 'ferns', name: '🌿', url: moodyFernsBg, title: 'Ferns' },
                    { id: 'cosmic', name: '🌌', url: cosmicDustBg, title: 'Cosmic' },
                    { id: 'dunes', name: '🏜️', url: minimalDunesBg, title: 'Dunes' },
                    { id: 'mist', name: '⛰️', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=600&auto=format&fit=crop', title: 'Mountains' },
                    { id: 'obsidian', name: '🖤', url: '', title: 'Solid' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setCurrentWallpaper(p.url);
                        sound.playClick();
                        triggerVibration();
                      }}
                      title={p.title}
                      className={`h-11 rounded-xl flex items-center justify-center text-lg transition-all border cursor-pointer ${
                        currentWallpaper === p.url 
                          ? 'border-[#FF6B4A] bg-white/10 shadow-md scale-105' 
                          : 'border-zinc-200/50 dark:border-white/5 hover:border-zinc-400 dark:hover:border-white/20 bg-black/5 dark:bg-white/5'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Image URL and File Upload Field */}
              <div className="space-y-3.5 pt-1 border-t border-zinc-100 dark:border-white/5">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-zinc-400 dark:text-white/40 font-semibold block mb-1.5">Custom Background Image URL</span>
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const parsedUrl = parseImageUrl(customWallpaperUrl);
                      if (parsedUrl) {
                        setCurrentWallpaper(parsedUrl);
                        sound.playSuccess();
                        triggerVibration();
                      }
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      type="text"
                      placeholder="Paste image link (URL)..."
                      value={customWallpaperUrl}
                      onChange={(e) => setCustomWallpaperUrl(e.target.value)}
                      className="flex-1 text-xs bg-black/5 dark:bg-white/5 border border-zinc-200/50 dark:border-white/5 rounded-xl px-3 py-2 text-zinc-800 dark:text-[#EDEDED] placeholder-zinc-400 focus:outline-none focus:border-[#FF6B4A]/50"
                    />
                    <button
                      type="submit"
                      className="px-3 bg-[#FF6B4A] hover:bg-[#FF7D60] text-white text-xs font-semibold rounded-xl shadow-md transition-colors cursor-pointer flex items-center justify-center"
                    >
                      Apply
                    </button>
                  </form>
                  {wallpaperError && (
                    <p className="text-[10px] text-amber-500 mt-1.5 leading-relaxed bg-amber-500/10 border border-amber-500/20 p-2 rounded-lg">
                      ⚠️ This URL could not be loaded as an image (make sure it is a direct image file ending in .jpg, .png, or try uploading the file below!).
                    </p>
                  )}
                </div>

                {/* Local File Upload */}
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase tracking-widest text-zinc-400 dark:text-white/40 font-semibold block">Or Upload Image File</span>
                  <label className="flex items-center justify-center gap-2 w-full py-2 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 border border-dashed border-zinc-200/50 dark:border-white/10 hover:border-zinc-400 dark:hover:border-white/30 rounded-xl cursor-pointer text-xs text-zinc-600 dark:text-[#EDEDED] font-medium transition-all">
                    <Upload className="w-3.5 h-3.5 text-[#FF6B4A]" />
                    <span>Choose Local Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 4.5 * 1024 * 1024) {
                            alert("Image is too large! Please choose an image smaller than 4.5MB.");
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const result = event.target?.result as string;
                            if (result) {
                              setCurrentWallpaper(result);
                              sound.playSuccess();
                              triggerVibration();
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-3 pt-1 border-t border-zinc-100 dark:border-white/5">
                {/* Blur slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] uppercase tracking-widest text-zinc-400 dark:text-white/40 font-semibold">
                    <span>Background Blur</span>
                    <span className="font-mono text-[9px]">{bgBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    value={bgBlur}
                    onChange={(e) => setBgBlur(parseInt(e.target.value))}
                    className="w-full accent-[#FF6B4A] h-1 bg-zinc-200 dark:bg-zinc-800 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Dark Dimmer Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] uppercase tracking-widest text-zinc-400 dark:text-white/40 font-semibold">
                    <span>Overlay Dimmer</span>
                    <span className="font-mono text-[9px]">{bgDim}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="85"
                    value={bgDim}
                    onChange={(e) => setBgDim(parseInt(e.target.value))}
                    className="w-full accent-[#FF6B4A] h-1 bg-zinc-200 dark:bg-zinc-800 rounded-lg cursor-pointer"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Toggle Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setIsWallpaperOpen(!isWallpaperOpen);
            sound.playClick();
            triggerVibration();
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#FF6B4A] hover:bg-[#FF7D60] text-white text-xs font-semibold rounded-full shadow-lg shadow-[#FF6B4A]/30 transition-all cursor-pointer border border-white/10"
        >
          <Sliders className="w-4 h-4" />
          <span>Ambient Workspace</span>
        </motion.button>
      </div>
    </div>
  );
}
