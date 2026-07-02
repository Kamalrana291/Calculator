import React from 'react';
import { motion } from 'motion/react';

export type ButtonVariant = 'digit' | 'operator' | 'function' | 'action' | 'equals' | 'memory';

interface KeypadButtonProps {
  id: string;
  value: string;
  displayValue?: React.ReactNode;
  onClick: () => void;
  variant: ButtonVariant;
  isPressed?: boolean;
  ariaLabel: string;
}

export const KeypadButton: React.FC<KeypadButtonProps> = ({
  id,
  value,
  displayValue,
  onClick,
  variant,
  isPressed = false,
  ariaLabel,
}) => {
  // Styles based on variants
  const getVariantStyles = () => {
    switch (variant) {
      case 'digit':
        return `
          bg-transparent
          text-zinc-800 dark:text-white
          hover:bg-black/5 dark:hover:bg-white/5
          text-2xl sm:text-3xl font-light
        `;
      case 'operator':
        return `
          bg-transparent
          text-[#FF6B4A] dark:text-[#FF6B4A]
          hover:bg-black/5 dark:hover:bg-white/5
          text-2xl sm:text-3xl font-light
        `;
      case 'function':
        return `
          bg-black/5 dark:bg-white/5
          text-zinc-600 dark:text-white/60
          hover:bg-black/10 dark:hover:bg-white/10
          border border-black/5 dark:border-white/5
          text-[11px] font-semibold uppercase tracking-wider
        `;
      case 'action':
        return `
          bg-transparent
          text-[#FF6B4A] dark:text-[#FF6B4A]
          hover:bg-black/5 dark:hover:bg-white/5
          text-2xl font-light
        `;
      case 'equals':
        return `
          bg-[#FF6B4A] hover:bg-[#FF7D60]
          text-white
          shadow-lg shadow-[#FF6B4A]/25
          text-2xl sm:text-3xl font-light
        `;
      case 'memory':
        return `
          flex-1
          bg-transparent
          text-zinc-500 dark:text-white/50
          hover:text-zinc-800 dark:hover:text-white
          hover:bg-black/5 dark:hover:bg-white/5
          text-[11px] font-bold tracking-wider uppercase
        `;
      default:
        return '';
    }
  };

  return (
    <motion.button
      id={id}
      onClick={onClick}
      aria-label={ariaLabel}
      type="button"
      className={`
        relative flex items-center justify-center
        ${variant === 'memory' ? 'h-11 sm:h-12 rounded-xl' : variant === 'equals' ? 'h-14 sm:h-16 rounded-full' : 'h-14 sm:h-16 rounded-2xl'}
        transition-colors duration-150 ease-in-out
        focus:outline-none focus:ring-2 focus:ring-[#FF6B4A]/50
        select-none cursor-pointer overflow-hidden
        ${getVariantStyles()}
        ${isPressed ? 'scale-95 bg-black/10 dark:bg-white/10 shadow-inner' : ''}
      `}
      whileTap={{ scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
    >
      {/* Visual Ripple Glow on Pressed Keyboard State */}
      {isPressed && (
        <span className="absolute inset-0 bg-[#FF6B4A]/20 animate-ping rounded-2xl pointer-events-none" />
      )}
      
      <span className="relative z-10 font-sans">
        {displayValue !== undefined ? displayValue : value}
      </span>
    </motion.button>
  );
};
