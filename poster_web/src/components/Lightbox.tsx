import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface LightboxProps {
  open: boolean;
  onClose: () => void;
  caption?: string;
  children: ReactNode;
}

/** Visor a pantalla completa. Se cierra con Esc, con la X o haciendo clic fuera del contenido. */
export function Lightbox({ open, onClose, caption, children }: LightboxProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={caption ?? 'Imagen ampliada'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-slate-950/85 backdrop-blur-sm p-4 cursor-zoom-out"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute top-3 right-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="cursor-default"
          >
            {children}
          </motion.div>
          {caption && (
            <p className="max-w-3xl text-center text-sm text-slate-200 pointer-events-none">{caption}</p>
          )}
          <p className="text-[11px] text-slate-400 pointer-events-none">Esc o clic fuera para cerrar</p>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

interface ZoomableImageProps {
  src: string;
  alt: string;
  className?: string;
  caption?: string;
  onError?: () => void;
}

/** Imagen que se amplía a pantalla completa al hacer clic. */
export function ZoomableImage({ src, alt, className = '', caption, onError }: ZoomableImageProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Clic para ampliar"
        aria-label={`Ampliar: ${alt}`}
        className="group relative block w-full p-0 border-0 bg-transparent cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
      >
        <img src={src} alt={alt} onError={onError} draggable={false} className={`${className} transition-[filter] group-hover:brightness-105`} />
      </button>
      <Lightbox open={open} onClose={() => setOpen(false)} caption={caption ?? alt}>
        <img src={src} alt={alt} className="block max-h-[82vh] max-w-[92vw] w-auto h-auto object-contain rounded bg-white" />
      </Lightbox>
    </>
  );
}
