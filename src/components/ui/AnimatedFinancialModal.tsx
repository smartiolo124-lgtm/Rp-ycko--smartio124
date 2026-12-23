import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const ENTER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EXIT_EASE: [number, number, number, number] = [0.4, 0, 1, 1];

interface AnimatedFinancialModalProps {
  isOpen: boolean;
  onClose?: () => void;
  zIndexClass?: string;
  backdropClassName?: string;
  panelClassName?: string;
  panelStyle?: React.CSSProperties;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

export const AnimatedFinancialModal: React.FC<AnimatedFinancialModalProps> = ({
  isOpen,
  onClose,
  zIndexClass = 'z-50',
  backdropClassName = 'bg-slate-950/85 backdrop-blur-sm p-2.5 sm:p-4',
  panelClassName = '',
  panelStyle,
  closeOnBackdrop = true,
  closeOnEscape = true,
  ariaLabelledBy,
  ariaLabel,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen || !closeOnEscape || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeOnEscape, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="financial-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={ariaLabelledBy}
          aria-label={ariaLabel}
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: {
              duration: prefersReducedMotion ? 0.1 : 0.2,
              ease: ENTER_EASE,
            },
          }}
          exit={{
            opacity: 0,
            transition: {
              duration: prefersReducedMotion ? 0.08 : 0.15,
              ease: EXIT_EASE,
            },
          }}
          className={`fixed inset-0 ${zIndexClass} flex items-center justify-center ${backdropClassName}`}
          onClick={closeOnBackdrop && onClose ? onClose : undefined}
        >
          <motion.div
            key="financial-modal-panel"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 14 }
            }
            animate={
              prefersReducedMotion
                ? {
                    opacity: 1,
                    transition: { duration: 0.1, ease: ENTER_EASE },
                  }
                : {
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    transition: { duration: 0.22, ease: ENTER_EASE },
                  }
            }
            exit={
              prefersReducedMotion
                ? {
                    opacity: 0,
                    transition: { duration: 0.08, ease: EXIT_EASE },
                  }
                : {
                    opacity: 0,
                    scale: 0.97,
                    y: 10,
                    transition: { duration: 0.16, ease: EXIT_EASE },
                  }
            }
            style={panelStyle}
            className={panelClassName}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface AnimatedNoticeBannerProps {
  show: boolean;
  bannerKey?: string | number;
  className?: string;
  children: React.ReactNode;
}

export const AnimatedNoticeBanner: React.FC<AnimatedNoticeBannerProps> = ({
  show,
  bannerKey = 'banner',
  className,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          key={bannerKey}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: -6, scale: 0.985 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1, transition: { duration: 0.1 } }
              : {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.18, ease: ENTER_EASE },
                }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.08 } }
              : {
                  opacity: 0,
                  y: -4,
                  scale: 0.985,
                  transition: { duration: 0.14, ease: EXIT_EASE },
                }
          }
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface AnimatedViewTransitionProps {
  viewKey: string | number;
  className?: string;
  children: React.ReactNode;
}

export const AnimatedViewTransition: React.FC<AnimatedViewTransitionProps> = ({
  viewKey,
  className,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={viewKey}
        initial={
          prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
        }
        animate={
          prefersReducedMotion
            ? { opacity: 1, transition: { duration: 0.08 } }
            : {
                opacity: 1,
                y: 0,
                transition: { duration: 0.16, ease: ENTER_EASE },
              }
        }
        exit={
          prefersReducedMotion
            ? { opacity: 0, transition: { duration: 0.06 } }
            : {
                opacity: 0,
                y: -6,
                transition: { duration: 0.11, ease: EXIT_EASE },
              }
        }
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

interface AnimatedTransactionListProps {
  className?: string;
  children: React.ReactNode;
}

export const AnimatedTransactionList: React.FC<AnimatedTransactionListProps> = ({
  className = '',
  children,
}) => (
  <div className={`relative overflow-x-hidden ${className}`}>
    <AnimatePresence initial={false} mode="popLayout">
      {children}
    </AnimatePresence>
  </div>
);

interface AnimatedTransactionRowProps {
  amount: number;
  index?: number;
  className?: string;
  children: React.ReactNode;
}

export const AnimatedTransactionRow: React.FC<AnimatedTransactionRowProps> = ({
  amount,
  index = 0,
  className = '',
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isIncoming = amount >= 0;
  const enterDelay = Math.min(Math.max(0, index), 8) * 0.022;

  return (
    <motion.div
      layout={prefersReducedMotion ? false : 'position'}
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, x: isIncoming ? -18 : 18 }
      }
      animate={
        prefersReducedMotion
          ? {
              opacity: 1,
              transition: { duration: 0.08, ease: ENTER_EASE },
            }
          : {
              opacity: 1,
              x: 0,
              transition: {
                duration: 0.22,
                delay: enterDelay,
                ease: ENTER_EASE,
                layout: { duration: 0.2, ease: ENTER_EASE },
              },
            }
      }
      exit={
        prefersReducedMotion
          ? {
              opacity: 0,
              transition: { duration: 0.08, ease: EXIT_EASE },
            }
          : {
              opacity: 0,
              x: isIncoming ? -14 : 14,
              transition: { duration: 0.14, ease: EXIT_EASE },
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};

