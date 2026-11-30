import React, { useState } from 'react';
import { CircleDot, ExternalLink, Loader2, RefreshCw } from 'lucide-react';

/**
 * Módulo Llantas — Seguimiento de llantas y registro de milimetrajes.
 * La página vive en /public/llantas y se carga en modo embebido (?embed=1):
 * sin video de bienvenida ni selector de Combustible; pide el PIN de Llantas
 * una vez por pestaña. Los milimetrajes se guardan vía /api/registros.
 */
const SRC = '/llantas/index.html?embed=1';

const LlantasModule: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [frameKey, setFrameKey] = useState(0);

  return (
    <div className="max-w-[1600px] mx-auto pb-20 xl:pb-0 space-y-4 animate-in fade-in duration-500">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black text-slate-900 uppercase tracking-tighter flex items-center gap-3">
          <CircleDot size={24} className="text-emerald-600" /> Seguimiento de Llantas
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setLoading(true); setFrameKey(k => k + 1); }}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-sm hover:bg-slate-50 transition-all"
          >
            <RefreshCw size={14} /> Recargar
          </button>
          <a
            href={SRC}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
          >
            <ExternalLink size={14} /> Pantalla completa
          </a>
        </div>
      </div>

      <div className="relative bg-[#1b1d20] rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden h-[calc(100dvh-13rem)] min-h-[620px]">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-300 z-10">
            <Loader2 size={36} className="animate-spin" />
            <span className="text-[10px] font-black uppercase tracking-widest">Cargando módulo de llantas…</span>
          </div>
        )}
        <iframe
          key={frameKey}
          src={SRC}
          title="Seguimiento de llantas"
          onLoad={() => setLoading(false)}
          className="absolute inset-0 w-full h-full border-0"
          allow="clipboard-write; fullscreen"
        />
      </div>
    </div>
  );
};

export default LlantasModule;
