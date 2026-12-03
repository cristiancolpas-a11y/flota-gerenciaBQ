import React, { useState, useEffect, useMemo } from 'react';
import { CheckList, NovedadCheckList } from '../types';
import { 
  Search, Filter, Calendar, Truck, User, ClipboardList, Clock, Building2, Hash, 
  ChevronLeft, ChevronRight, TrendingUp, Award, AlertCircle, ArrowUpDown, ArrowUp, 
  ArrowDown, LayoutGrid, AlertTriangle, UserX, XCircle, ExternalLink, RefreshCw, CheckCircle2, ShieldAlert, FileText, Check 
} from 'lucide-react';
import { normalizePlate } from '../utils';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend, LabelList, LineChart, Line, ComposedChart
} from 'recharts';
import { fetchNovedadesCheckListFromSheet, CHECKLIST_NEW_DOC_ID } from '../services/sheetService';

interface CheckListModuleProps {
  checkLists: CheckList[];
  onRefresh?: () => Promise<void>;
  isSyncing?: boolean;
}

const CheckListModule: React.FC<CheckListModuleProps> = ({ checkLists, onRefresh, isSyncing }) => {
  const [subView, setSubView] = useState<'ADHERENCIA' | 'NOVEDADES'>('ADHERENCIA');
  const [activeTab, setActiveTab] = useState<'ALL' | 'ARENOSA' | 'GALAPA'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedContractor, setSelectedContractor] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedPlateFilter, setSelectedPlateFilter] = useState('');
  const [onlyCritical, setOnlyCritical] = useState(false);
  const [hideSimpleComments, setHideSimpleComments] = useState(true);

  const [novedades, setNovedades] = useState<NovedadCheckList[]>([]);
  const [loadingNovedades, setLoadingNovedades] = useState(false);

  const [sortConfig, setSortConfig] = useState<{ key: string | null, direction: 'asc' | 'desc' }>({ key: 'fecha', direction: 'desc' });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Cargar novedades de la pestaña NOVEDADES
  useEffect(() => {
    let active = true;
    const loadNov = async () => {
      setLoadingNovedades(true);
      try {
        const data = await fetchNovedadesCheckListFromSheet();
        if (active) setNovedades(data);
      } catch (e) {
        console.error("Error cargando novedades de checklist:", e);
      } finally {
        if (active) setLoadingNovedades(false);
      }
    };
    loadNov();
    return () => { active = false; };
  }, []);

  // Filtrado de Adherencia (pestaña RUTA)
  const tabFilteredCheckLists = useMemo(() => {
    return checkLists.filter(c => {
      if (activeTab === 'ALL') return true;
      if (activeTab === 'ARENOSA') return c.source === 'ARENOSA';
      if (activeTab === 'GALAPA') return c.source === 'GALAPA';
      return true;
    });
  }, [checkLists, activeTab]);

  const contractors = useMemo(() => {
    const unique = new Set(tabFilteredCheckLists.map(c => c.contratista).filter(Boolean));
    return Array.from(unique).sort();
  }, [tabFilteredCheckLists]);

  const categories = useMemo(() => {
    const unique = new Set(novedades.map(n => n.categoria).filter(Boolean));
    return Array.from(unique).sort();
  }, [novedades]);

  // Filtrado de datos Adherencia
  const filteredAdherencia = useMemo(() => {
    const startObj = startDate ? new Date(startDate) : null;
    if (startObj) startObj.setHours(0, 0, 0, 0);
    const endObj = endDate ? new Date(endDate) : null;
    if (endObj) endObj.setHours(0, 0, 0, 0);
    const searchLower = searchTerm.toLowerCase();

    return tabFilteredCheckLists.filter(item => {
      const matchesSearch = searchTerm === '' || 
        normalizePlate(item.vehiculo).includes(normalizePlate(searchTerm)) ||
        item.conductor.toLowerCase().includes(searchLower) ||
        item.contratista.toLowerCase().includes(searchLower);
      
      if (!matchesSearch) return false;
      if (selectedContractor && item.contratista !== selectedContractor) return false;
      if (selectedPlateFilter && normalizePlate(item.vehiculo) !== normalizePlate(selectedPlateFilter)) return false;

      if (startObj || endObj) {
        if (!item.fecha) return false;
        const itemDate = new Date(item.fecha);
        itemDate.setHours(0, 0, 0, 0);
        if (startObj && itemDate < startObj) return false;
        if (endObj && itemDate > endObj) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortConfig.key) {
        let valA: any = a[sortConfig.key as keyof CheckList];
        let valB: any = b[sortConfig.key as keyof CheckList];

        if (sortConfig.key === 'salida' || sortConfig.key === 'retorno') {
          valA = parseInt(valA?.replace('%', '') || '0');
          valB = parseInt(valB?.replace('%', '') || '0');
        } else if (sortConfig.key === 'fecha') {
          valA = a.fecha || '';
          valB = b.fecha || '';
        }

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      }
      return (b.fecha || '').localeCompare(a.fecha || '');
    });
  }, [tabFilteredCheckLists, searchTerm, startDate, endDate, selectedContractor, selectedPlateFilter, sortConfig]);

  // Filtrado de datos Novedades
  const filteredNovedades = useMemo(() => {
    const startObj = startDate ? new Date(startDate) : null;
    if (startObj) startObj.setHours(0, 0, 0, 0);
    const endObj = endDate ? new Date(endDate) : null;
    if (endObj) endObj.setHours(0, 0, 0, 0);
    const searchLower = searchTerm.toLowerCase();

    return novedades.filter(item => {
      // Filtro CD tab
      if (activeTab === 'ARENOSA' && !item.cd.toUpperCase().includes('ARENOSA')) return false;
      if (activeTab === 'GALAPA' && !item.cd.toUpperCase().includes('GALAPA')) return false;

      // Filtro solo críticas
      if (onlyCritical && !item.critico) return false;

      // Ocultar comentarios sin contenido
      if (hideSimpleComments && item.isComentario) return false;

      // Filtros de categoría y placa
      if (selectedCategory && item.categoria !== selectedCategory) return false;
      if (selectedPlateFilter && normalizePlate(item.placa) !== normalizePlate(selectedPlateFilter)) return false;

      // Filtro contratista / transportadora
      if (selectedContractor && !item.transportadora.toLowerCase().includes(selectedContractor.toLowerCase())) return false;

      // Búsqueda
      const matchesSearch = searchTerm === '' ||
        normalizePlate(item.placa).includes(normalizePlate(searchTerm)) ||
        item.conductor.toLowerCase().includes(searchLower) ||
        item.transportadora.toLowerCase().includes(searchLower) ||
        item.pregunta.toLowerCase().includes(searchLower) ||
        item.respuesta.toLowerCase().includes(searchLower);

      if (!matchesSearch) return false;

      // Fechas
      if (startObj || endObj) {
        if (!item.fechaIso) return false;
        const itemDate = new Date(item.fechaIso);
        itemDate.setHours(0, 0, 0, 0);
        if (startObj && itemDate < startObj) return false;
        if (endObj && itemDate > endObj) return false;
      }

      return true;
    }).sort((a, b) => (b.fechaHora || '').localeCompare(a.fechaHora || ''));
  }, [novedades, activeTab, onlyCritical, hideSimpleComments, selectedCategory, selectedPlateFilter, selectedContractor, searchTerm, startDate, endDate]);

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
    setCurrentPage(1);
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sortConfig.key !== column) return <ArrowUpDown size={14} className="opacity-40" />;
    return sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
  };

  // Estadísticas Adherencia
  const adherenciaStats = useMemo(() => {
    let total = filteredAdherencia.length;
    let salidas100 = 0;
    let retornos100 = 0;
    let sinSalida = 0;

    const weeklyMap: Record<string, { total: number, salida100: number, retorno100: number }> = {};
    const monthlyMap: Record<string, { total: number, salida100: number, retorno100: number, year: number, monthNum: number }> = {};
    const dailyMap: Record<string, { total: number, salida100: number, retorno100: number }> = {};
    const contractorMap: Record<string, { total: number, salida100: number, retorno100: number }> = {};
    const plateNoSalidaMap: Record<string, { count: number, total: number }> = {};

    filteredAdherencia.forEach(d => {
      const isSalida = d.salida === '100%';
      const isRetorno = d.retorno === '100%';

      if (isSalida) salidas100++;
      else sinSalida++;

      if (isRetorno) retornos100++;

      // Contratista
      const cont = d.contratista || 'GENERAL';
      if (!contractorMap[cont]) contractorMap[cont] = { total: 0, salida100: 0, retorno100: 0 };
      contractorMap[cont].total++;
      if (isSalida) contractorMap[cont].salida100++;
      if (isRetorno) contractorMap[cont].retorno100++;

      // Placa sin salida
      const placa = d.vehiculo || 'S/P';
      if (!plateNoSalidaMap[placa]) plateNoSalidaMap[placa] = { count: 0, total: 0 };
      plateNoSalidaMap[placa].total++;
      if (!isSalida) plateNoSalidaMap[placa].count++;

      // Semana (últimas 12)
      const week = d.semana ? `S${d.semana}` : 'N/A';
      if (!weeklyMap[week]) weeklyMap[week] = { total: 0, salida100: 0, retorno100: 0 };
      weeklyMap[week].total++;
      if (isSalida) weeklyMap[week].salida100++;
      if (isRetorno) weeklyMap[week].retorno100++;

      // Mensual y Diario
      if (d.fecha) {
        const parts = d.fecha.split('-');
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          if (!isNaN(y) && !isNaN(m) && m >= 1 && m <= 12) {
            const monthsNames = ['DIC', 'ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
            // Para ordenamiento correcto YYYY-MM
            const keyMonth = `${y}-${String(m).padStart(2, '0')}`;
            const labelMonth = `${monthsNames[m]} ${String(y).slice(-2)}`;
            if (!monthlyMap[keyMonth]) {
              monthlyMap[keyMonth] = { total: 0, salida100: 0, retorno100: 0, year: y, monthNum: m };
            }
            monthlyMap[keyMonth].total++;
            if (isSalida) monthlyMap[keyMonth].salida100++;
            if (isRetorno) monthlyMap[keyMonth].retorno100++;
          }
        }

        // Diario (últimos 31 días)
        const dayKey = d.fecha;
        if (!dailyMap[dayKey]) dailyMap[dayKey] = { total: 0, salida100: 0, retorno100: 0 };
        dailyMap[dayKey].total++;
        if (isSalida) dailyMap[dayKey].salida100++;
        if (isRetorno) dailyMap[dayKey].retorno100++;
      }
    });

    // Top 8 placas sin salida
    const topPlacasSinSalida = Object.entries(plateNoSalidaMap)
      .map(([plate, data]) => ({
        plate,
        count: data.count,
        total: data.total,
        ratio: data.total > 0 ? Math.round((data.count / data.total) * 100) : 0
      }))
      .filter(p => p.count > 0)
      .sort((a, b) => b.count - a.count || b.ratio - a.ratio)
      .slice(0, 8);

    // Semanal (últimas 12)
    const weeklyChart = Object.entries(weeklyMap)
      .map(([week, vals]) => ({
        name: week,
        Salida: vals.total > 0 ? Math.round((vals.salida100 / vals.total) * 100) : 0,
        Retorno: vals.total > 0 ? Math.round((vals.retorno100 / vals.total) * 100) : 0
      }))
      .slice(-12);

    // Mensual ordenado cronológicamente (últimos 12)
    const monthlyChart = Object.entries(monthlyMap)
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
      .map(([key, vals]) => {
        const parts = key.split('-');
        const monthsFull = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
        const mIdx = parseInt(parts[1], 10) - 1;
        const label = `${monthsFull[mIdx]} ${parts[0].slice(-2)}`;
        return {
          name: label,
          Salida: vals.total > 0 ? Math.round((vals.salida100 / vals.total) * 100) : 0,
          Retorno: vals.total > 0 ? Math.round((vals.retorno100 / vals.total) * 100) : 0
        };
      })
      .slice(-12);

    // Diario (últimos 31 días ordenados)
    const dailyChart = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, vals]) => {
        const parts = date.split('-');
        const label = parts.length === 3 ? `${parts[2]}/${parts[1]}` : date;
        return {
          name: label,
          Salida: vals.total > 0 ? Math.round((vals.salida100 / vals.total) * 100) : 0,
          Retorno: vals.total > 0 ? Math.round((vals.retorno100 / vals.total) * 100) : 0
        };
      })
      .slice(-31);

    // Contratistas bar data
    const contractorBars = Object.entries(contractorMap)
      .map(([name, vals]) => ({
        name: name.length > 15 ? name.slice(0, 15) + '...' : name,
        fullName: name,
        total: vals.total,
        Salida: vals.total > 0 ? Math.round((vals.salida100 / vals.total) * 100) : 0,
        Retorno: vals.total > 0 ? Math.round((vals.retorno100 / vals.total) * 100) : 0
      }))
      .sort((a, b) => b.total - a.total);

    const salidaPrc = total > 0 ? Math.round((salidas100 / total) * 100) : 0;
    const retornoPrc = total > 0 ? Math.round((retornos100 / total) * 100) : 0;

    return {
      total,
      salidas100,
      retornos100,
      sinSalida,
      salidaPrc,
      retornoPrc,
      weeklyChart,
      monthlyChart,
      dailyChart,
      contractorBars,
      topPlacasSinSalida
    };
  }, [filteredAdherencia]);

  // Estadísticas Novedades
  const novedadesStats = useMemo(() => {
    let total = filteredNovedades.length;
    let criticas = 0;
    const placasSet = new Set<string>();
    let comentariosCount = 0;

    const catMap: Record<string, number> = {};
    const plateNovMap: Record<string, { total: number, critico: number }> = {};
    const weeklyNovMap: Record<string, { criticas: number, noCriticas: number, comentarios: number }> = {};
    const monthlyNovMap: Record<string, { criticas: number, noCriticas: number, comentarios: number }> = {};

    filteredNovedades.forEach(n => {
      placasSet.add(n.placa);
      if (n.critico) criticas++;
      if (n.isComentario) comentariosCount++;

      // Categorías
      const cat = n.categoria || 'GENERAL';
      catMap[cat] = (catMap[cat] || 0) + 1;

      // Placas con novedad
      if (!plateNovMap[n.placa]) plateNovMap[n.placa] = { total: 0, critico: 0 };
      plateNovMap[n.placa].total++;
      if (n.critico) plateNovMap[n.placa].critico++;

      // Semanal (últimas 12)
      // Agrupar por semana iso aproximada o fecha
      const weekKey = 'Semana'; // Se puede derivar si existe
      // Simplificado por fecha
    });

    const topPlacasNovedades = Object.entries(plateNovMap)
      .map(([plate, data]) => ({
        plate,
        total: data.total,
        critico: data.critico
      }))
      .sort((a, b) => b.total - a.total || b.critico - a.critico)
      .slice(0, 8);

    const categoriaBars = Object.entries(catMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return {
      total,
      criticas,
      placasCount: placasSet.size,
      comentariosCount,
      topPlacasNovedades,
      categoriaBars
    };
  }, [filteredNovedades]);

  const getSemaforoColor = (prc: number) => {
    if (prc === 100) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (prc >= 90) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-rose-600 bg-rose-50 border-rose-200';
  };

  const totalPagesAdherencia = Math.ceil(filteredAdherencia.length / itemsPerPage);
  const paginatedAdherencia = filteredAdherencia.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const totalPagesNovedades = Math.ceil(filteredNovedades.length / itemsPerPage);
  const paginatedNovedades = filteredNovedades.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="flex flex-col h-full bg-slate-50 text-slate-800 font-sans">
      {/* Header Superior */}
      <div className="bg-white border-b border-slate-200 px-6 py-5 sticky top-0 z-20 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Check List de Vehículos</h2>
              <a 
                href={`https://docs.google.com/spreadsheets/d/${CHECKLIST_NEW_DOC_ID}/edit`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition shadow-xs"
                title="Abrir hoja de cálculo en Google Sheets"
              >
                <ExternalLink size={14} /> 
                <span>Ver Hoja</span>
              </a>
            </div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mt-1">
              Seguimiento operativo de adherencia al preoperacional y registro de novedades
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Selector de Vista: ADHERENCIA | NOVEDADES */}
            <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button
                onClick={() => { setSubView('ADHERENCIA'); setCurrentPage(1); }}
                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                  subView === 'ADHERENCIA' 
                  ? 'bg-white text-sky-600 shadow-md font-extrabold' 
                  : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardList size={16} />
                Adherencia
              </button>
              <button
                onClick={() => { setSubView('NOVEDADES'); setCurrentPage(1); }}
                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                  subView === 'NOVEDADES' 
                  ? 'bg-white text-sky-600 shadow-md font-extrabold' 
                  : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldAlert size={16} />
                Novedades ({novedades.length})
              </button>
            </div>

            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isSyncing}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-sm disabled:opacity-50"
              >
                <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
                <span>Actualizar</span>
              </button>
            )}
          </div>
        </div>

        {/* Pestañas de CD & Filtros */}
        <div className="mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">Centro:</span>
            <button
              onClick={() => { setActiveTab('ALL'); setCurrentPage(1); }}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                activeTab === 'ALL' ? 'bg-slate-900 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Ambos CD
            </button>
            <button
              onClick={() => { setActiveTab('GALAPA'); setCurrentPage(1); }}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                activeTab === 'GALAPA' ? 'bg-sky-500 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Galapa
            </button>
            <button
              onClick={() => { setActiveTab('ARENOSA'); setCurrentPage(1); }}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                activeTab === 'ARENOSA' ? 'bg-sky-500 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              La Arenosa
            </button>

            {/* Filtros específicos según vista */}
            {subView === 'ADHERENCIA' ? (
              <select
                value={selectedContractor}
                onChange={e => { setSelectedContractor(e.target.value); setCurrentPage(1); }}
                className="bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none cursor-pointer"
              >
                <option value="">Todos los contratistas</option>
                {contractors.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            ) : (
              <select
                value={selectedCategory}
                onChange={e => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
                className="bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none cursor-pointer"
              >
                <option value="">Todas las categorías</option>
                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            )}

            {selectedPlateFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-50 text-sky-700 border border-sky-200 rounded-xl text-xs font-bold">
                Placa: {selectedPlateFilter}
                <button onClick={() => setSelectedPlateFilter('')} className="hover:text-red-500 font-bold ml-1">×</button>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Controles de Novedades específicos */}
            {subView === 'NOVEDADES' && (
              <div className="flex items-center gap-4 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyCritical}
                    onChange={e => setOnlyCritical(e.target.checked)}
                    className="rounded text-sky-500 focus:ring-sky-400 w-4 h-4"
                  />
                  Solo críticas
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer border-l border-slate-300 pl-3">
                  <input
                    type="checkbox"
                    checked={hideSimpleComments}
                    onChange={e => setHideSimpleComments(e.target.checked)}
                    className="rounded text-sky-500 focus:ring-sky-400 w-4 h-4"
                  />
                  Ocultar comentarios simples
                </label>
              </div>
            )}

            {/* Fechas */}
            <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
              <span className="font-bold text-slate-500">Desde:</span>
              <input
                type="date"
                value={startDate}
                onChange={e => { setStartDate(e.target.value); setCurrentPage(1); }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none font-medium"
              />
              <span className="font-bold text-slate-500 ml-1">Hasta:</span>
              <input
                type="date"
                value={endDate}
                onChange={e => { setEndDate(e.target.value); setCurrentPage(1); }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none font-medium"
              />
            </div>

            {/* Buscador */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={subView === 'ADHERENCIA' ? "Buscar placa, conductor..." : "Buscar placa, novedad, respuesta..."}
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:bg-white focus:border-sky-500 w-64 shadow-inner"
              />
            </div>

            {(startDate || endDate || selectedContractor || selectedCategory || selectedPlateFilter || searchTerm) && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setSelectedContractor('');
                  setSelectedCategory('');
                  setSelectedPlateFilter('');
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contenido Principal */}
      <div className="p-6 space-y-6 overflow-y-auto flex-grow">
        {subView === 'ADHERENCIA' ? (
          <>
            {/* 4 KPIs Adherencia */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center font-black">
                  <Truck size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Viajes Programados</p>
                  <p className="text-2xl font-black text-slate-900">{adherenciaStats.total}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black border ${getSemaforoColor(adherenciaStats.salidaPrc)}`}>
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">% Adherencia Salida</p>
                  <div className="flex items-baseline gap-2">
                    <p className="text-2xl font-black text-slate-900">{adherenciaStats.salidaPrc}%</p>
                    <span className="text-xs font-bold text-slate-500">({adherenciaStats.salidas100} de {adherenciaStats.total})</span>
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black border ${getSemaforoColor(adherenciaStats.retornoPrc)}`}>
                  <Award size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">% Adherencia Retorno</p>
                  <div className="flex items-baseline gap-2">
                    <p className="text-2xl font-black text-slate-900">{adherenciaStats.retornoPrc}%</p>
                    <span className="text-xs font-bold text-slate-500">({adherenciaStats.retornos100} de {adherenciaStats.total})</span>
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-black">
                  <XCircle size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Salidas Sin Checklist</p>
                  <p className="text-2xl font-black text-rose-600">{adherenciaStats.sinSalida}</p>
                </div>
              </div>
            </div>

            {/* Gráficas Adherencia */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Gráfica Semanal */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                    <TrendingUp size={16} className="text-sky-500" />
                    Tendencia Semanal (Últimas 12 Semanas)
                  </h3>
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    Meta: 100%
                  </span>
                </div>
                <div className="h-72">
                  {adherenciaStats.weeklyChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={adherenciaStats.weeklyChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                        <XAxis dataKey="name" tick={{fontSize: 10, fill: '#64748B'}} />
                        <YAxis domain={[0, 105]} tick={{fontSize: 10, fill: '#64748B'}} unit="%" />
                        <Tooltip formatter={(v: any) => [`${v}%`]} />
                        <Legend wrapperStyle={{fontSize: '11px'}} />
                        <Bar dataKey="Salida" fill="#60A5FA" radius={[4, 4, 0, 0]} barSize={16}>
                          <LabelList dataKey="Salida" position="top" style={{fontSize: '9px', fill: '#1e293b', fontWeight: 'bold'}} formatter={(v: number) => v > 0 ? `${v}%` : ''} />
                        </Bar>
                        <Bar dataKey="Retorno" fill="#34D399" radius={[4, 4, 0, 0]} barSize={16}>
                          <LabelList dataKey="Retorno" position="top" style={{fontSize: '9px', fill: '#1e293b', fontWeight: 'bold'}} formatter={(v: number) => v > 0 ? `${v}%` : ''} />
                        </Bar>
                        <Line type="monotone" dataKey={() => 100} stroke="#F59E0B" strokeDasharray="4 4" strokeWidth={2} name="Meta (100%)" dot={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold uppercase">Sin datos para mostrar</div>
                  )}
                </div>
              </div>

              {/* Gráfica Mensual */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                    <Calendar size={16} className="text-sky-500" />
                    Tendencia Mensual (Últimos 12 Meses)
                  </h3>
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    Meta: 100%
                  </span>
                </div>
                <div className="h-72">
                  {adherenciaStats.monthlyChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={adherenciaStats.monthlyChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                        <XAxis dataKey="name" tick={{fontSize: 10, fill: '#64748B'}} />
                        <YAxis domain={[0, 105]} tick={{fontSize: 10, fill: '#64748B'}} unit="%" />
                        <Tooltip formatter={(v: any) => [`${v}%`]} />
                        <Legend wrapperStyle={{fontSize: '11px'}} />
                        <Bar dataKey="Salida" fill="#60A5FA" radius={[4, 4, 0, 0]} barSize={18}>
                          <LabelList dataKey="Salida" position="top" style={{fontSize: '9px', fill: '#1e293b', fontWeight: 'bold'}} formatter={(v: number) => v > 0 ? `${v}%` : ''} />
                        </Bar>
                        <Bar dataKey="Retorno" fill="#34D399" radius={[4, 4, 0, 0]} barSize={18}>
                          <LabelList dataKey="Retorno" position="top" style={{fontSize: '9px', fill: '#1e293b', fontWeight: 'bold'}} formatter={(v: number) => v > 0 ? `${v}%` : ''} />
                        </Bar>
                        <Line type="monotone" dataKey={() => 100} stroke="#F59E0B" strokeDasharray="4 4" strokeWidth={2} name="Meta (100%)" dot={false} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold uppercase">Sin datos para mostrar</div>
                  )}
                </div>
              </div>
            </div>

            {/* Tendencia Diaria y Contratistas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Tendencia Diaria (31 días) */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                  <Clock size={16} className="text-sky-500" />
                  Tendencia Diaria (Últimos 31 Días)
                </h3>
                <div className="h-64">
                  {adherenciaStats.dailyChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={adherenciaStats.dailyChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                        <XAxis dataKey="name" tick={{fontSize: 9, fill: '#64748B'}} />
                        <YAxis domain={[0, 105]} tick={{fontSize: 10, fill: '#64748B'}} unit="%" />
                        <Tooltip formatter={(v: any) => [`${v}%`]} />
                        <Legend wrapperStyle={{fontSize: '11px'}} />
                        <Line type="monotone" dataKey="Salida" stroke="#60A5FA" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" dataKey="Retorno" stroke="#34D399" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" dataKey={() => 100} stroke="#F59E0B" strokeDasharray="3 3" strokeWidth={1.5} name="Meta" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold uppercase">Sin datos diarios</div>
                  )}
                </div>
              </div>

              {/* Adherencia por Contratista */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                  <Building2 size={16} className="text-sky-500" />
                  Adherencia por Contratista
                </h3>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                  {adherenciaStats.contractorBars.length > 0 ? (
                    adherenciaStats.contractorBars.map(c => (
                      <div key={c.fullName} className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-800">{c.fullName}</span>
                          <span className="text-slate-500">{c.total} viajes</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                          <div>
                            <div className="flex justify-between text-sky-600 mb-0.5">
                              <span>Salida: {c.Salida}%</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                              <div className="bg-[#60A5FA] h-full rounded-full" style={{ width: `${c.Salida}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-emerald-600 mb-0.5">
                              <span>Retorno: {c.Retorno}%</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                              <div className="bg-[#34D399] h-full rounded-full" style={{ width: `${c.Retorno}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold uppercase">Sin contratistas</div>
                  )}
                </div>
              </div>
            </div>

            {/* Top 8 Placas sin checklist */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                <AlertTriangle size={16} className="text-rose-500" />
                Top 8 Placas que Más Salen sin Checklist
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                {adherenciaStats.topPlacasSinSalida.length > 0 ? (
                  adherenciaStats.topPlacasSinSalida.map(p => (
                    <div 
                      key={p.plate} 
                      onClick={() => setSelectedPlateFilter(p.plate)}
                      className="bg-rose-50/60 border border-rose-200 p-3 rounded-xl text-center cursor-pointer hover:bg-rose-100 transition shadow-xs"
                      title="Clic para filtrar tabla"
                    >
                      <p className="text-xs font-black text-slate-900">{p.plate}</p>
                      <p className="text-lg font-black text-rose-600 mt-1">{p.count}</p>
                      <p className="text-[9px] font-bold text-slate-500 uppercase">Sin salida ({p.ratio}%)</p>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full py-6 text-center text-slate-400 text-xs font-bold uppercase">
                    ¡Ninguna placa registra salidas sin checklist en este período!
                  </div>
                )}
              </div>
            </div>

            {/* Tabla de Adherencia */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
                  Detalle de Viajes y Adherencia ({filteredAdherencia.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-black uppercase tracking-wider">
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSort('fecha')}>
                        <div className="flex items-center gap-1.5">Fecha <SortIcon column="fecha" /></div>
                      </th>
                      <th className="px-6 py-3">CD</th>
                      <th className="px-6 py-3">Placa</th>
                      <th className="px-6 py-3">Contratista</th>
                      <th className="px-6 py-3">Conductor</th>
                      <th className="px-6 py-3 text-center cursor-pointer hover:text-sky-600" onClick={() => handleSort('salida')}>
                        <div className="flex items-center justify-center gap-1.5">Salida <SortIcon column="salida" /></div>
                      </th>
                      <th className="px-6 py-3 text-center cursor-pointer hover:text-sky-600" onClick={() => handleSort('retorno')}>
                        <div className="flex items-center justify-center gap-1.5">Retorno <SortIcon column="retorno" /></div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {paginatedAdherencia.length > 0 ? (
                      paginatedAdherencia.map(item => (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-3 font-bold text-slate-600">{item.fecha || '—'}</td>
                          <td className="px-6 py-3 font-semibold text-slate-700">{item.cd || '—'}</td>
                          <td className="px-6 py-3">
                            <span 
                              onClick={() => setSelectedPlateFilter(item.vehiculo)}
                              className="font-black text-sky-600 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100 cursor-pointer hover:bg-sky-100"
                            >
                              {item.vehiculo}
                            </span>
                          </td>
                          <td className="px-6 py-3 font-semibold text-slate-600">{item.contratista}</td>
                          <td className="px-6 py-3 font-medium text-slate-700 uppercase">{item.conductor}</td>
                          <td className="px-6 py-3 text-center">
                            {item.salida === '100%' ? (
                              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg font-black text-[10px] tracking-wider uppercase">
                                REALIZADO
                              </span>
                            ) : (
                              <span className="inline-block px-3 py-1 bg-rose-100 text-rose-800 rounded-lg font-black text-[10px] tracking-wider uppercase">
                                PENDIENTE
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-3 text-center">
                            {item.retorno === '100%' ? (
                              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg font-black text-[10px] tracking-wider uppercase">
                                REALIZADO
                              </span>
                            ) : (
                              <span className="inline-block px-3 py-1 bg-rose-100 text-rose-800 rounded-lg font-black text-[10px] tracking-wider uppercase">
                                PENDIENTE
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-slate-400 font-bold uppercase text-xs">
                          No se encontraron registros con los filtros seleccionados
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {totalPagesAdherencia > 1 && (
                <div className="bg-slate-50 px-6 py-3 flex items-center justify-between border-t border-slate-200 text-xs">
                  <span className="font-bold text-slate-500">
                    Mostrando página {currentPage} de {totalPagesAdherencia} ({filteredAdherencia.length} registros)
                  </span>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                      disabled={currentPage === 1}
                      className="p-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button 
                      onClick={() => setCurrentPage(p => Math.min(totalPagesAdherencia, p + 1))} 
                      disabled={currentPage === totalPagesAdherencia}
                      className="p-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* 4 KPIs Novedades */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center font-black">
                  <ShieldAlert size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Novedades</p>
                  <p className="text-2xl font-black text-slate-900">{novedadesStats.total}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-black">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Novedades Críticas</p>
                  <p className="text-2xl font-black text-rose-600">{novedadesStats.criticas}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-black">
                  <Truck size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Placas con Novedad</p>
                  <p className="text-2xl font-black text-slate-900">{novedadesStats.placasCount}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black">
                  <FileText size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Comentarios</p>
                  <p className="text-2xl font-black text-slate-900">{novedadesStats.comentariosCount}</p>
                </div>
              </div>
            </div>

            {/* Gráficas Novedades: Categorías y Top Placas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Novedades por Categoría */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                  <Filter size={16} className="text-sky-500" />
                  Novedades por Categoría
                </h3>
                <div className="h-72">
                  {novedadesStats.categoriaBars.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={novedadesStats.categoriaBars} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                        <XAxis type="number" tick={{fontSize: 10, fill: '#64748B'}} />
                        <YAxis dataKey="name" type="category" tick={{fontSize: 10, fill: '#64748B'}} width={90} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#FCD34D" radius={[0, 4, 4, 0]} barSize={14}>
                          <LabelList dataKey="count" position="right" style={{fontSize: '10px', fontWeight: 'bold', fill: '#1e293b'}} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold uppercase">Sin datos</div>
                  )}
                </div>
              </div>

              {/* Top 8 Placas con más novedades */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                  <Truck size={16} className="text-rose-500" />
                  Top 8 Placas con Más Novedades (Críticas en Rojo)
                </h3>
                <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
                  {novedadesStats.topPlacasNovedades.length > 0 ? (
                    novedadesStats.topPlacasNovedades.map(p => (
                      <div 
                        key={p.plate} 
                        onClick={() => setSelectedPlateFilter(p.plate)}
                        className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer transition"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-black text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
                            {p.plate}
                          </span>
                          {p.critico > 0 && (
                            <span className="text-[10px] font-black bg-rose-100 text-rose-700 px-2 py-0.5 rounded-md">
                              {p.critico} críticas
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-slate-800">{p.total} total</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold uppercase">Sin placas con novedades</div>
                  )}
                </div>
              </div>
            </div>

            {/* Tabla de Novedades */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
                  Registro Detallado de Novedades ({filteredNovedades.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-black uppercase tracking-wider">
                      <th className="px-6 py-3">Fecha y Hora</th>
                      <th className="px-6 py-3">Placa / Transportadora</th>
                      <th className="px-6 py-3">CD</th>
                      <th className="px-6 py-3">Conductor</th>
                      <th className="px-6 py-3">Tipo</th>
                      <th className="px-6 py-3">Categoría</th>
                      <th className="px-6 py-3">Pregunta / Respuesta</th>
                      <th className="px-6 py-3 text-center">Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {loadingNovedades ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-slate-400 font-bold uppercase text-xs">
                          Cargando novedades desde Google Sheets...
                        </td>
                      </tr>
                    ) : paginatedNovedades.length > 0 ? (
                      paginatedNovedades.map(item => {
                        // Color de categoría según reglas
                        let catBg = 'bg-amber-100 text-amber-800 border-amber-200';
                        if (item.critico) catBg = 'bg-rose-100 text-rose-800 border-rose-200';
                        else if (item.isComentario) catBg = 'bg-indigo-100 text-indigo-800 border-indigo-200';

                        return (
                          <tr key={item.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-6 py-3 font-medium text-slate-600 whitespace-nowrap">{item.fechaHora}</td>
                            <td className="px-6 py-3">
                              <span 
                                onClick={() => setSelectedPlateFilter(item.placa)}
                                className="font-black text-sky-600 bg-sky-50 px-2 py-0.5 rounded-lg border border-sky-100 cursor-pointer hover:bg-sky-100 mr-1.5"
                              >
                                {item.placa}
                              </span>
                              <span className="text-slate-500 text-[11px] font-semibold">{item.transportadora}</span>
                            </td>
                            <td className="px-6 py-3 font-semibold text-slate-700">{item.cd}</td>
                            <td className="px-6 py-3 font-medium text-slate-700 uppercase">{item.conductor}</td>
                            <td className="px-6 py-3 font-bold text-slate-600">{item.tipo}</td>
                            <td className="px-6 py-3">
                              <span className={`inline-block px-2.5 py-1 rounded-lg font-black text-[10px] uppercase border ${catBg}`}>
                                {item.categoria} {item.critico && '• CRÍTICO'}
                              </span>
                            </td>
                            <td className="px-6 py-3 max-w-xs">
                              <p className="font-bold text-slate-800 truncate">{item.pregunta}</p>
                              <p className="text-slate-600 italic truncate mt-0.5">{item.respuesta}</p>
                            </td>
                            <td className="px-6 py-3 text-center">
                              {item.link ? (
                                <a 
                                  href={item.link} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="inline-flex p-2 bg-sky-50 text-sky-600 hover:bg-sky-100 rounded-xl transition"
                                  title="Abrir evidencia / formulario en vecfleet"
                                >
                                  <ExternalLink size={14} />
                                </a>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-slate-400 font-bold uppercase text-xs">
                          No se encontraron novedades con los filtros seleccionados
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {totalPagesNovedades > 1 && (
                <div className="bg-slate-50 px-6 py-3 flex items-center justify-between border-t border-slate-200 text-xs">
                  <span className="font-bold text-slate-500">
                    Mostrando página {currentPage} de {totalPagesNovedades} ({filteredNovedades.length} registros)
                  </span>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                      disabled={currentPage === 1}
                      className="p-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button 
                      onClick={() => setCurrentPage(p => Math.min(totalPagesNovedades, p + 1))} 
                      disabled={currentPage === totalPagesNovedades}
                      className="p-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-100"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CheckListModule;
