import { useCallback, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Maximize2 } from 'lucide-react';
import { Lightbox, ZoomableImage } from './Lightbox';

const ASSETS = {
  ojo: '/assets/fives_50A_ojo.jpg',
  overlay: '/assets/fives_50A_unet_overlay.png',
  manual: '/assets/fives_50A_manual.png',
  unet: '/assets/fives_50A_unet.png',
};

const CASE_LABEL = 'FIVES 50_A · test · DMAE';
const CASE_DICE = '0,956';

/** Comparador deslizante: retinografía a un lado, misma imagen con la máscara U-Net encima al otro. */
function MaskSlider() {
  const [pos, setPos] = useState(50);
  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = useCallback((clientX: number) => {
    const box = boxRef.current;
    if (!box) return;
    const r = box.getBoundingClientRect();
    const p = ((clientX - r.left) / r.width) * 100;
    setPos(Math.min(100, Math.max(0, p)));
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(e.clientX);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - step));
    else if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + step));
    else if (e.key === 'Home') setPos(0);
    else if (e.key === 'End') setPos(100);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={boxRef}
      role="slider"
      tabIndex={0}
      aria-label="Deslizar para comparar la retinografía con la máscara de la U-Net superpuesta"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className="relative w-full aspect-square overflow-hidden rounded-md bg-black select-none touch-none cursor-ew-resize focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      {/* Base: retinografía sola */}
      <img src={ASSETS.ojo} alt="Retinografía FIVES 50_A" draggable={false} className="absolute inset-0 w-full h-full object-cover" />

      {/* Capa izquierda: retinografía + máscara U-Net, recortada hasta el tirador */}
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={ASSETS.ojo} alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover brightness-[0.55]" />
        <img src={ASSETS.overlay} alt="Máscara de vasos predicha por la U-Net" draggable={false} className="absolute inset-0 w-full h-full object-cover" />
      </div>

      {/* Etiquetas */}
      <span className="absolute top-2 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-cyan-200 pointer-events-none">
        U-Net superpuesta
      </span>
      <span className="absolute top-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white pointer-events-none">
        Retinografía
      </span>

      {/* Tirador */}
      <div className="absolute inset-y-0 pointer-events-none" style={{ left: `${pos}%` }}>
        <div className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-white/90 shadow-[0_0_4px_rgba(0,0,0,0.6)]" />
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-900/70 text-white shadow-md">
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M7.5 5 3 10l4.5 5V5Zm5 0v10l4.5-5-4.5-5Z" />
          </svg>
        </div>
      </div>
    </div>
  );
}

/** Tres paneles: retinografía, máscara manual del experto y predicción de la U-Net. */
function ThreePanels() {
  const panels = [
    { src: ASSETS.ojo, title: 'Retinografía', note: 'Imagen original' },
    { src: ASSETS.manual, title: 'Máscara manual', note: 'Validada por experto' },
    { src: ASSETS.unet, title: 'Predicción U-Net', note: `Dice ${CASE_DICE}` },
  ];
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {panels.map((p, i) => (
        <motion.figure
          key={p.title}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.06 }}
          className="m-0"
        >
          <ZoomableImage
            src={p.src}
            alt={`${p.title} · ${CASE_LABEL}`}
            caption={`${p.title} · ${CASE_LABEL} · ${p.note}`}
            className="w-full aspect-square object-cover rounded bg-black"
          />
          <figcaption className="mt-1 text-center leading-tight">
            <span className="block text-[10.5px] font-semibold text-slate-800">{p.title}</span>
            <span className="block text-[9.5px] text-slate-500">{p.note}</span>
          </figcaption>
        </motion.figure>
      ))}
    </div>
  );
}

export function VesselSegmentationViewer() {
  const [separado, setSeparado] = useState(false);
  const [grande, setGrande] = useState(false);

  return (
    <div className="rounded-md border border-slate-200 bg-white p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11.5px] font-semibold text-slate-900 truncate">Ejemplo real · {CASE_LABEL}</div>
          <div className="text-[10.5px] text-slate-500">
            {separado ? 'Imagen, máscara del experto y predicción, lado a lado' : 'Arrastra el tirador (o usa las flechas) para comparar'}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
        {!separado && (
          <button
            type="button"
            onClick={() => setGrande(true)}
            title="Ampliar el comparador"
            aria-label="Ampliar el comparador"
            className="rounded border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setSeparado((s) => !s)}
          aria-pressed={separado}
          className="shrink-0 rounded border border-blue-600 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer"
        >
          {separado ? 'Ver comparador' : 'Ver por separado'}
        </button>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={separado ? 'tres' : 'slider'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {separado ? <ThreePanels /> : <MaskSlider />}
        </motion.div>
      </AnimatePresence>

      <Lightbox open={grande} onClose={() => setGrande(false)} caption={`${CASE_LABEL} · arrastra el tirador para comparar`}>
        <div className="w-[min(82vh,92vw)]">
          <MaskSlider />
        </div>
      </Lightbox>
    </div>
  );
}
