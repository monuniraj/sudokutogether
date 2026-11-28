import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export type MoModalVariant = "center" | "bottom-sheet";

export interface MoModalProps {
  isOpen: boolean;
  onClose?: () => void;
  variant?: MoModalVariant;
  dialogRef?: React.Ref<HTMLDivElement>;
  id?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  zIndexClass?: string;
  maxWidthClass?: string;
  backdropClassName?: string;
  surfaceClassName?: string;
  panelClassName?: string;
  boxShadow?: string;
  closeOnBackdropClick?: boolean;
  overflowClassName?: string;
  panelProps?: React.HTMLAttributes<HTMLDivElement> & Record<string, any>;
  onExitComplete?: () => void;
  children: React.ReactNode;
}

const getInitialIsDesktop = (): boolean => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(min-width: 640px)").matches;
};

export const MoModal: React.FC<MoModalProps> = ({
  isOpen,
  onClose,
  variant = "center",
  dialogRef,
  id,
  ariaLabel,
  ariaLabelledBy,
  zIndexClass = "z-[10000]",
  maxWidthClass = "max-w-[440px]",
  backdropClassName = "bg-black/50 backdrop-blur-[2px]",
  surfaceClassName = "",
  panelClassName = "",
  boxShadow,
  closeOnBackdropClick = true,
  overflowClassName = "overflow-hidden",
  panelProps,
  onExitComplete,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState<boolean>(getInitialIsDesktop);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(min-width: 640px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  const isBottomSheet = variant === "bottom-sheet";
  const useMobileSheetMotion = isBottomSheet && !isDesktop;

  const backdropVariants = prefersReducedMotion
    ? {
        initial: { opacity: 0 },
        open: { opacity: 1, transition: { duration: 0.08 } },
        exit: { opacity: 0, transition: { duration: 0.06 } },
      }
    : {
        initial: { opacity: 0 },
        open: {
          opacity: 1,
          transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
        },
        exit: {
          opacity: 0,
          transition: { duration: useMobileSheetMotion ? 0.18 : 0.16, ease: [0.4, 0, 1, 1] as const },
        },
      };

  const panelVariants = prefersReducedMotion
    ? {
        initial: { opacity: 0 },
        open: { opacity: 1, transition: { duration: 0.08 } },
        exit: { opacity: 0, transition: { duration: 0.06 } },
      }
    : useMobileSheetMotion
      ? {
          initial: { y: "100%", opacity: 1, scale: 1 },
          open: {
            y: 0,
            opacity: 1,
            scale: 1,
            transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] as const },
          },
          exit: {
            y: "100%",
            opacity: 1,
            scale: 1,
            transition: { duration: 0.18, ease: [0.4, 0, 1, 1] as const },
          },
        }
      : isBottomSheet
        ? {
            initial: { opacity: 0, scale: 0.93, y: 12 },
            open: {
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
            },
            exit: {
              opacity: 0,
              scale: 0.95,
              y: 8,
              transition: { duration: 0.16, ease: [0.4, 0, 1, 1] as const },
            },
          }
        : {
            initial: { opacity: 0, scale: 0.93, y: 8 },
            open: {
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
            },
            exit: {
              opacity: 0,
              scale: 0.95,
              y: 8,
              transition: { duration: 0.16, ease: [0.4, 0, 1, 1] as const },
            },
          };

  const containerLayoutCls = isBottomSheet
    ? "items-end sm:items-center justify-center p-0 sm:p-4 pt-[max(48px,env(safe-area-inset-top,0px))] sm:pt-[max(72px,env(safe-area-inset-top,0px))] pb-0 sm:pb-[max(14px,env(safe-area-inset-bottom,0px))]"
    : "items-center justify-center p-4 pt-[max(72px,env(safe-area-inset-top,0px))] pb-[max(16px,env(safe-area-inset-bottom,0px))]";

  const panelRadiusCls = isBottomSheet ? "rounded-t-3xl sm:rounded-3xl" : "rounded-3xl";

  return (
    <AnimatePresence onExitComplete={onExitComplete}>
      {isOpen && (
        <motion.div
          key="mo-modal-portal"
          initial="initial"
          animate="open"
          exit="exit"
          variants={{ initial: {}, open: {}, exit: {} }}
          className={`fixed inset-0 ${zIndexClass} flex ${containerLayoutCls} select-none`}
        >
          {/* Separate sibling backdrop so scrim opacity fades cleanly in its own GPU layer */}
          <motion.div
            aria-hidden="true"
            variants={backdropVariants}
            style={{ willChange: "opacity" }}
            onClick={() => {
              if (closeOnBackdropClick) {
                onClose?.();
              }
            }}
            className={`absolute inset-0 ${backdropClassName} ${
              closeOnBackdropClick ? "cursor-pointer" : "cursor-default"
            }`}
          />

          <motion.div
            ref={dialogRef}
            id={id}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            {...panelProps}
            variants={panelVariants}
            style={{
              ...(boxShadow ? { boxShadow } : {}),
              willChange: useMobileSheetMotion ? "transform" : "transform, opacity",
            }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[88dvh] flex flex-col ${overflowClassName} ${panelRadiusCls} transform-gpu [backface-visibility:hidden] ${surfaceClassName} ${panelClassName}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
