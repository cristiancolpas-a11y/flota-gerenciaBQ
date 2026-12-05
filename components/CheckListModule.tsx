import React, { useState, useEffect, useMemo } from 'react';
import { CheckList, NovedadCheckList } from '../types';
import { 
  Search, Filter, Calendar, Truck, User, ClipboardList, Clock, Building2, Hash, 
  ChevronLeft, ChevronRight, TrendingUp, Award, AlertCircle, ArrowUpDown, ArrowUp, 
  ArrowDown, LayoutGrid, AlertTriangle, UserX, XCircle, RefreshCw, CheckCircle2, ShieldAlert, FileText, Check, X, Sparkles, Tag 
} from 'lucide-react';
import { normalizePlate } from '../utils';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend, LabelList, LineChart, Line, ComposedChart
} from 'recharts';
import { fetchNovedadesCheckListFromSheet } from '../services/sheetService';

interface CheckListModuleProps {
  checkLists: CheckList[];
  onRefresh?: () => Promise<void>;
  isSyncing?: boolean;
}

interface FilterState {
  cds: string[]; // ['ARENOSA'], ['GALAPA'], or []
  desde: string;
  hasta: string;
  contratistas: string[];
  transportadoras: string[];
  placas: string[];
  conductores: string[];
  sistemas: string[];
  criticidades: number[]; // [1, 2, 3] or subset
  categorias: string[];
  tipos: string[];
  incluirSinNovedad: boolean; // criticidad 0, por defecto false
  ocultarComentariosSimples: boolean;
  busqueda: string;
}

const CheckListModule: React.FC<CheckListModuleProps> = ({ checkLists, onRefresh, isSyncing }) => {
  const [subView, setSubView] = useState<'ADHERENCIA' | 'NOVEDADES'>('ADHERENCIA');
  
  const [filters, setFilters] = useState<FilterState>({
    cds: [],
    desde: '',
    hasta: '',
    contratistas: [],
    transportadoras: [],
    placas: [],
    conductores: [],
    sistemas: [],
    criticidades: [],
    categorias: [],
    tipos: [],
    incluirSinNovedad: false, // por defecto excluye 0
    ocultarComentariosSimples: true,
    busqueda: ''
  });

  const [novedades, setNovedades] = useState<NovedadCheckList[]>([]);
  const [loadingNovedades, setLoadingNovedades] = useState(false);

  const [sortViajes, setSortViajes] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'fecha', direction: 'desc' });
  const [sortNovedades, setSortNovedades] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'timestamp', direction: 'desc' });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Cargar novedades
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

  const toggleFilter = (key: keyof FilterState, val: any) => {
    setFilters(prev => {
      const list = (prev[key] as any[]) || [];
      const exists = list.includes(val);
      const updated = exists ? list.filter(item => item !== val) : [...list, val];
      return { ...prev, [key]: updated };
    });
    setCurrentPage(1);
  };

  const setCdFilter = (source: string | null) => {
    setFilters(prev => ({
      ...prev,
      cds: source ? [source] : []
    }));
    setCurrentPage(1);
  };

  // Viajes filtrados (Adherencia)
  const viajesFiltrados = useMemo(() => {
    const startObj = filters.desde ? new Date(filters.desde) : null;
    if (startObj) startObj.setHours(0, 0, 0, 0);
    const endObj = filters.hasta ? new Date(filters.hasta) : null;
    if (endObj) endObj.setHours(0, 0, 0, 0);
    const searchLower = filters.busqueda.toLowerCase();

    return checkLists.filter(item => {
      if (filters.cds.length > 0) {
        if (!filters.cds.includes(item.source || '')) return false;
      }
      if (filters.contratistas.length > 0 && !filters.contratistas.includes(item.contratista)) return false;
      if (filters.placas.length > 0 && !filters.placas.includes(normalizePlate(item.vehiculo))) return false;
      if (filters.conductores.length > 0 && !filters.conductores.includes(item.conductor)) return false;

      if (startObj || endObj) {
        if (!item.fecha) return false;
        const itemDate = new Date(item.fecha);
        itemDate.setHours(0, 0, 0, 0);
        if (startObj && itemDate < startObj) return false;
        if (endObj && itemDate > endObj) return false;
      }

      if (filters.busqueda) {
        const matches = normalizePlate(item.vehiculo).includes(normalizePlate(searchLower)) ||
          item.conductor.toLowerCase().includes(searchLower) ||
          item.contratista.toLowerCase().includes(searchLower) ||
          (item.cd || '').toLowerCase().includes(searchLower) ||
          (item.codigoCd || '').toLowerCase().includes(searchLower);
        if (!matches) return false;
      }
      return true;
    }).sort((a, b) => {
      let valA: any = a[sortViajes.key as keyof CheckList] || '';
      let valB: any = b[sortViajes.key as keyof CheckList] || '';
      if (sortViajes.key === 'salida' || sortViajes.key === 'retorno') {
        valA = parseInt(valA.replace('%', '') || '0');
        valB = parseInt(valB.replace('%', '') || '0');
      }
      if (valA < valB) return sortViajes.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortViajes.direction === 'asc' ? 1 : -1;
      return (b.fecha || '').localeCompare(a.fecha || '');
    });
  }, [checkLists, filters, sortViajes]);

  // Novedades filtradas
  const novedadesFiltradas = useMemo(() => {
    const startObj = filters.desde ? new Date(filters.desde) : null;
    if (startObj) startObj.setHours(0, 0, 0, 0);
    const endObj = filters.hasta ? new Date(filters.hasta) : null;
    if (endObj) endObj.setHours(0, 0, 0, 0);
    const searchLower = filters.busqueda.toLowerCase();

    return novedades.filter(item => {
      if (filters.cds.length > 0) {
        if (!filters.cds.includes(item.source || '')) return false;
      }

      // Excluir criticidad 0 a menos que incluirSinNovedad sea true
      if (item.criticidad === 0 && !filters.incluirSinNovedad) return false;

      // Filtro de criticidades específicas (1, 2, 3, 0)
      if (filters.criticidades.length > 0 && !filters.criticidades.includes(item.criticidad)) return false;

      // Ocultar comentarios simples
      if (filters.ocultarComentariosSimples && item.isComentario) return false;

      // Sistemas
      if (filters.sistemas.length > 0 && !filters.sistemas.includes(item.sistema)) return false;

      // Categorías
      if (filters.categorias.length > 0 && !filters.categorias.includes(item.categoria)) return false;

      // Placas
      if (filters.placas.length > 0 && !filters.placas.includes(normalizePlate(item.placa))) return false;

      // Transportadoras
      if (filters.transportadoras.length > 0 && !filters.transportadoras.includes(item.transportadora)) return false;

      // Conductores
      if (filters.conductores.length > 0 && !filters.conductores.includes(item.conductor)) return false;

      // Fechas
      if (startObj || endObj) {
        if (!item.fecha) return false;
        const itemDate = new Date(item.fecha);
        itemDate.setHours(0, 0, 0, 0);
        if (startObj && itemDate < startObj) return false;
        if (endObj && itemDate > endObj) return false;
      }

      // Búsqueda
      if (filters.busqueda) {
        const matches = normalizePlate(item.placa).includes(normalizePlate(searchLower)) ||
          item.conductor.toLowerCase().includes(searchLower) ||
          item.transportadora.toLowerCase().includes(searchLower) ||
          item.pregunta.toLowerCase().includes(searchLower) ||
          item.respuesta.toLowerCase().includes(searchLower) ||
          item.sistema.toLowerCase().includes(searchLower) ||
          item.categoria.toLowerCase().includes(searchLower) ||
          (item.codigoCd || '').toLowerCase().includes(searchLower) ||
          (item.cd || '').toLowerCase().includes(searchLower);
        if (!matches) return false;
      }
      return true;
    }).sort((a, b) => {
      let valA: any = a[sortNovedades.key as keyof NovedadCheckList] || '';
      let valB: any = b[sortNovedades.key as keyof NovedadCheckList] || '';
      if (valA < valB) return sortNovedades.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortNovedades.direction === 'asc' ? 1 : -1;
      return (b.timestamp || 0) - (a.timestamp || 0);
    });
  }, [novedades, filters, sortNovedades]);

  // Listas con conteos en cascada
  const availableContractors = useMemo(() => {
    const counts: Record<string, number> = {};
    viajesFiltrados.forEach(v => {
      const c = v.contratista || 'GENERAL';
      counts[c] = (counts[c] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [viajesFiltrados]);

  const availableSistemas = useMemo(() => {
    const counts: Record<string, number> = {};
    novedadesFiltradas.forEach(n => {
      const s = n.sistema || 'GENERAL';
      counts[s] = (counts[s] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [novedadesFiltradas]);

  const availableCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    novedadesFiltradas.forEach(n => {
      const cat = n.categoria || 'GENERAL';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [novedadesFiltradas]);

  const handleSortViajes = (key: string) => {
    setSortViajes(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
    setCurrentPage(1);
  };

  const handleSortNovedades = (key: string) => {
    setSortNovedades(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
    setCurrentPage(1);
  };

  const SortIconViajes = ({ column }: { column: string }) => {
    if (sortViajes.key !== column) return <ArrowUpDown size={14} className="opacity-40" />;
    return sortViajes.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
  };

  const SortIconNovedades = ({ column }: { column: string }) => {
    if (sortNovedades.key !== column) return <ArrowUpDown size={14} className="opacity-40" />;
    return sortNovedades.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
  };

  const getSemaforoColor = (prc: number) => {
    if (prc === 100) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (prc >= 90) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-rose-600 bg-rose-50 border-rose-200';
  };

  // Estadísticas Adherencia
  const adherenciaStats = useMemo(() => {
    let total = viajesFiltrados.length;
    let salidas100 = 0;
    let retornos100 = 0;
    let sinSalida = 0;

    const weeklyMap: Record<string, { total: number, salida100: number, retorno100: number }> = {};
    const monthlyMap: Record<string, { total: number, salida100: number, retorno100: number }> = {};
    const dailyMap: Record<string, { total: number, salida100: number, retorno100: number }> = {};
    const contractorMap: Record<string, { total: number, salida100: number, retorno100: number }> = {};
    const plateNoSalidaMap: Record<string, { count: number, total: number }> = {};

    viajesFiltrados.forEach(d => {
      const isSalida = d.salida === '100%';
      const isRetorno = d.retorno === '100%';

      if (isSalida) salidas100++;
      else sinSalida++;
      if (isRetorno) retornos100++;

      const cont = d.contratista || 'GENERAL';
      if (!contractorMap[cont]) contractorMap[cont] = { total: 0, salida100: 0, retorno100: 0 };
      contractorMap[cont].total++;
      if (isSalida) contractorMap[cont].salida100++;
      if (isRetorno) contractorMap[cont].retorno100++;

      const placa = d.vehiculo || 'S/P';
      if (!plateNoSalidaMap[placa]) plateNoSalidaMap[placa] = { count: 0, total: 0 };
      plateNoSalidaMap[placa].total++;
      if (!isSalida) plateNoSalidaMap[placa].count++;

      const week = d.semana ? `S${d.semana}` : 'N/A';
      if (!weeklyMap[week]) weeklyMap[week] = { total: 0, salida100: 0, retorno100: 0 };
      weeklyMap[week].total++;
      if (isSalida) weeklyMap[week].salida100++;
      if (isRetorno) weeklyMap[week].retorno100++;

      if (d.fecha) {
        const parts = d.fecha.split('-');
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          if (!isNaN(y) && !isNaN(m) && m >= 1 && m <= 12) {
            const monthsNames = ['DIC', 'ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
            const keyMonth = `${y}-${String(m).padStart(2, '0')}`;
            if (!monthlyMap[keyMonth]) {
              monthlyMap[keyMonth] = { total: 0, salida100: 0, retorno100: 0 };
            }
            monthlyMap[keyMonth].total++;
            if (isSalida) monthlyMap[keyMonth].salida100++;
            if (isRetorno) monthlyMap[keyMonth].retorno100++;
          }
        }

        const dayKey = d.fecha;
        if (!dailyMap[dayKey]) dailyMap[dayKey] = { total: 0, salida100: 0, retorno100: 0 };
        dailyMap[dayKey].total++;
        if (isSalida) dailyMap[dayKey].salida100++;
        if (isRetorno) dailyMap[dayKey].retorno100++;
      }
    });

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

    const weeklyChart = Object.entries(weeklyMap)
      .map(([week, vals]) => ({
        name: week,
        Salida: vals.total > 0 ? Math.round((vals.salida100 / vals.total) * 100) : 0,
        Retorno: vals.total > 0 ? Math.round((vals.retorno100 / vals.total) * 100) : 0
      }))
      .slice(-12);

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

    const dailyChart = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, vals]) => {
        const parts = date.split('-');
        const label = parts.length === 3 ? `${parts[2]}/${parts[1]}` : date;
        return {
          name: label,
          dateRaw: date,
          Salida: vals.total > 0 ? Math.round((vals.salida100 / vals.total) * 100) : 0,
          Retorno: vals.total > 0 ? Math.round((vals.retorno100 / vals.total) * 100) : 0
        };
      })
      .slice(-31);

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
  }, [viajesFiltrados]);

  // Estadísticas Novedades
  const novedadesStats = useMemo(() => {
    let total = novedadesFiltradas.length;
    let crit1 = 0;
    let crit2 = 0;
    let crit3 = 0;
    const placasSet = new Set<string>();

    const sistemaMap: Record<string, number> = {};
    const plateNovMap: Record<string, { total: number, crit1: number }> = {};
    const weeklyNovMap: Record<string, { c1: number, c2: number, c3: number, c0: number }> = {};
    const monthlyNovMap: Record<string, { c1: number, c2: number, c3: number, c0: number, keyStr: string }> = {};

    novedadesFiltradas.forEach(n => {
      placasSet.add(n.placa);
      if (n.criticidad === 1) crit1++;
      if (n.criticidad === 2) crit2++;
      if (n.criticidad === 3) crit3++;

      const sis = n.sistema || 'GENERAL';
      sistemaMap[sis] = (sistemaMap[sis] || 0) + 1;

      if (!plateNovMap[n.placa]) plateNovMap[n.placa] = { total: 0, crit1: 0 };
      plateNovMap[n.placa].total++;
      if (n.criticidad === 1) plateNovMap[n.placa].crit1++;

      // Gráfica semanal (últimas 12 semanas)
      const wKey = n.semana ? `S${n.semana}` : 'S/N';
      if (!weeklyNovMap[wKey]) weeklyNovMap[wKey] = { c1: 0, c2: 0, c3: 0, c0: 0 };
      if (n.criticidad === 1) weeklyNovMap[wKey].c1++;
      else if (n.criticidad === 2) weeklyNovMap[wKey].c2++;
      else if (n.criticidad === 3) weeklyNovMap[wKey].c3++;
      else if (n.criticidad === 0) weeklyNovMap[wKey].c0++;

      // Gráfica mensual (últimos 12 meses)
      if (n.fecha) {
        const parts = n.fecha.split('-');
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          if (!isNaN(y) && !isNaN(m)) {
            const monthsNames = ['DIC', 'ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
            const keyM = `${y}-${String(m).padStart(2, '0')}`;
            const labelM = `${monthsNames[m]} ${String(y).slice(-2)}`;
            if (!monthlyNovMap[keyM]) {
              monthlyNovMap[keyM] = { c1: 0, c2: 0, c3: 0, c0: 0, keyStr: labelM };
            }
            if (n.criticidad === 1) monthlyNovMap[keyM].c1++;
            else if (n.criticidad === 2) monthlyNovMap[keyM].c2++;
            else if (n.criticidad === 3) monthlyNovMap[keyM].c3++;
            else if (n.criticidad === 0) monthlyNovMap[keyM].c0++;
          }
        }
      }
    });

    const topPlacasNovedades = Object.entries(plateNovMap)
      .map(([plate, data]) => ({
        plate,
        total: data.total,
        crit1: data.crit1
      }))
      .sort((a, b) => b.total - a.total || b.crit1 - a.crit1)
      .slice(0, 8);

    const sistemaBars = Object.entries(sistemaMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const weeklyNovChart = Object.entries(weeklyNovMap)
      .map(([week, v]) => ({
        name: week,
        Critica1: v.c1,
        Critica2: v.c2,
        Critica3: v.c3,
        SinNovedad: v.c0
      }))
      .slice(-12);

    const monthlyNovChart = Object.entries(monthlyNovMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([_, v]) => ({
        name: v.keyStr,
        Critica1: v.c1,
        Critica2: v.c2,
        Critica3: v.c3,
        SinNovedad: v.c0
      }))
      .slice(-12);

    return {
      total,
      crit1,
      crit2,
      crit3,
      placasCount: placasSet.size,
      topPlacasNovedades,
      sistemaBars,
      weeklyNovChart,
      monthlyNovChart
    };
  }, [novedadesFiltradas]);

  const totalPagesAdherencia = Math.ceil(viajesFiltrados.length / itemsPerPage);
  const paginatedAdherencia = viajesFiltrados.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const totalPagesNovedades = Math.ceil(novedadesFiltradas.length / itemsPerPage);
  const paginatedNovedades = novedadesFiltradas.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Barra de filtros activos
  const activeFilterChips = useMemo(() => {
    const chips: { key: string, label: string, onRemove: () => void }[] = [];
    filters.cds.forEach(c => chips.push({
      key: `cd-${c}`,
      label: `CD: ${c === 'ARENOSA' ? 'La Arenosa (AV74)' : 'Galapa (AV76)'}`,
      onRemove: () => setFilters(prev => ({ ...prev, cds: prev.cds.filter(x => x !== c) }))
    }));
    if (filters.desde) chips.push({
      key: 'desde', label: `Desde: ${filters.desde}`,
      onRemove: () => setFilters(prev => ({ ...prev, desde: '' }))
    });
    if (filters.hasta) chips.push({
      key: 'hasta', label: `Hasta: ${filters.hasta}`,
      onRemove: () => setFilters(prev => ({ ...prev, hasta: '' }))
    });
    filters.contratistas.forEach(c => chips.push({
      key: `cont-${c}`, label: `Contratista: ${c}`,
      onRemove: () => toggleFilter('contratistas', c)
    }));
    filters.sistemas.forEach(s => chips.push({
      key: `sis-${s}`, label: `Sistema: ${s}`,
      onRemove: () => toggleFilter('sistemas', s)
    }));
    filters.criticidades.forEach(crit => chips.push({
      key: `crit-${crit}`, label: `Criticidad: Nivel ${crit}`,
      onRemove: () => toggleFilter('criticidades', crit)
    }));
    filters.placas.forEach(p => chips.push({
      key: `placa-${p}`, label: `Placa: ${p}`,
      onRemove: () => toggleFilter('placas', p)
    }));
    filters.conductores.forEach(cond => chips.push({
      key: `cond-${cond}`, label: `Conductor: ${cond}`,
      onRemove: () => toggleFilter('conductores', cond)
    }));
    if (filters.busqueda) chips.push({
      key: 'busqueda', label: `Búsqueda: "${filters.busqueda}"`,
      onRemove: () => setFilters(prev => ({ ...prev, busqueda: '' }))
    });
    if (filters.incluirSinNovedad) chips.push({
      key: 'sin-nov', label: 'Incluye sin novedad (0)',
      onRemove: () => setFilters(prev => ({ ...prev, incluirSinNovedad: false }))
    });
    return chips;
  }, [filters]);

  const clearAllFilters = () => {
    setFilters({
      cds: [],
      desde: '',
      hasta: '',
      contratistas: [],
      transportadoras: [],
      placas: [],
      conductores: [],
      sistemas: [],
      criticidades: [],
      categorias: [],
      tipos: [],
      incluirSinNovedad: false,
      ocultarComentariosSimples: true,
      busqueda: ''
    });
    setCurrentPage(1);
  };

  const getCriticidadBadge = (c: number) => {
    switch (c) {
      case 1:
        return <span className="px-2.5 py-1 bg-[#FB7185]/20 text-[#FB7185] border border-[#FB7185]/30 rounded-lg font-black text-xs">Nivel 1</span>;
      case 2:
        return <span className="px-2.5 py-1 bg-[#FCD34D]/20 text-amber-800 border border-[#FCD34D]/40 rounded-lg font-black text-xs">Nivel 2</span>;
      case 3:
        return <span className="px-2.5 py-1 bg-[#86EFAC]/20 text-emerald-800 border border-[#86EFAC]/40 rounded-lg font-black text-xs">Nivel 3</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-500 border border-slate-200 rounded-lg font-bold text-xs">Nivel 0</span>;
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 text-slate-800 font-sans">
      {/* Header Superior */}
      <div className="bg-white border-b border-slate-200 px-6 py-5 sticky top-0 z-20 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Check List de Vehículos</h2>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mt-1">
              Seguimiento operativo de adherencia al preoperacional y registro de novedades por sistema y criticidad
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
                Novedades ({novedadesFiltradas.length})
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
              onClick={() => setCdFilter(null)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                filters.cds.length === 0 ? 'bg-slate-900 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Ambos CD
            </button>
            <button
              onClick={() => setCdFilter('GALAPA')}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                filters.cds.includes('GALAPA') ? 'bg-sky-500 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Galapa (AV76)
            </button>
            <button
              onClick={() => setCdFilter('ARENOSA')}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                filters.cds.includes('ARENOSA') ? 'bg-sky-500 text-white shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              La Arenosa (AV74)
            </button>

            {/* Filtros desplegables secundarios con conteo */}
            {subView === 'ADHERENCIA' ? (
              <select
                value={filters.contratistas[0] || ''}
                onChange={e => {
                  const val = e.target.value;
                  setFilters(prev => ({ ...prev, contratistas: val ? [val] : [] }));
                  setCurrentPage(1);
                }}
                className="bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none cursor-pointer"
              >
                <option value="">Todos los contratistas ({availableContractors.reduce((acc, x) => acc + x[1], 0)})</option>
                {availableContractors.map(([c, cnt]) => <option key={c} value={c}>{c} ({cnt})</option>)}
              </select>
            ) : (
              <select
                value={filters.sistemas[0] || ''}
                onChange={e => {
                  const val = e.target.value;
                  setFilters(prev => ({ ...prev, sistemas: val ? [val] : [] }));
                  setCurrentPage(1);
                }}
                className="bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none cursor-pointer"
              >
                <option value="">Todos los sistemas ({availableSistemas.reduce((acc, x) => acc + x[1], 0)})</option>
                {availableSistemas.map(([s, cnt]) => <option key={s} value={s}>{s} ({cnt})</option>)}
              </select>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {subView === 'NOVEDADES' && (
              <div className="flex items-center gap-4 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.incluirSinNovedad}
                    onChange={e => setFilters(prev => ({ ...prev, incluirSinNovedad: e.target.checked }))}
                    className="rounded text-sky-500 focus:ring-sky-400 w-4 h-4"
                  />
                  Incluir sin novedad (0)
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer border-l border-slate-300 pl-3">
                  <input
                    type="checkbox"
                    checked={filters.ocultarComentariosSimples}
                    onChange={e => setFilters(prev => ({ ...prev, ocultarComentariosSimples: e.target.checked }))}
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
                value={filters.desde}
                onChange={e => { setFilters(prev => ({ ...prev, desde: e.target.value })); setCurrentPage(1); }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none font-medium"
              />
              <span className="font-bold text-slate-500 ml-1">Hasta:</span>
              <input
                type="date"
                value={filters.hasta}
                onChange={e => { setFilters(prev => ({ ...prev, hasta: e.target.value })); setCurrentPage(1); }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none font-medium"
              />
            </div>

            {/* Buscador */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={subView === 'ADHERENCIA' ? "Buscar placa, conductor..." : "Buscar placa, sistema, respuesta..."}
                value={filters.busqueda}
                onChange={e => { setFilters(prev => ({ ...prev, busqueda: e.target.value })); setCurrentPage(1); }}
                className="pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:bg-white focus:border-sky-500 w-64 shadow-inner"
              />
            </div>

            {activeFilterChips.length > 0 && (
              <button
                onClick={clearAllFilters}
                className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                Limpiar todo
              </button>
            )}
          </div>
        </div>

        {/* Barra de filtros activos */}
        {activeFilterChips.length > 0 && (
          <div className="mt-3 flex items-center gap-2 flex-wrap pt-3 border-t border-slate-100">
            <span className="text-[10px] font-black uppercase text-slate-400">Filtros activos:</span>
            {activeFilterChips.map(chip => (
              <span key={chip.key} className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-50 text-sky-700 border border-sky-200 rounded-xl text-xs font-bold">
                {chip.label}
                <button onClick={chip.onRemove} className="hover:text-red-500 font-bold ml-1">
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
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
                  Tendencia Diaria (Últimos 31 Días) - Clic para filtrar fecha
                </h3>
                <div className="h-64">
                  {adherenciaStats.dailyChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart 
                        data={adherenciaStats.dailyChart}
                        onClick={(e: any) => {
                          if (e && e.activePayload && e.activePayload.length > 0) {
                            const dateVal = e.activePayload[0].payload.dateRaw;
                            if (dateVal) {
                              setFilters(prev => ({ ...prev, desde: dateVal, hasta: dateVal }));
                              setCurrentPage(1);
                            }
                          }
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                        <XAxis dataKey="name" tick={{fontSize: 9, fill: '#64748B'}} />
                        <YAxis domain={[0, 105]} tick={{fontSize: 10, fill: '#64748B'}} unit="%" />
                        <Tooltip formatter={(v: any) => [`${v}%`]} />
                        <Legend wrapperStyle={{fontSize: '11px'}} />
                        <Line type="monotone" dataKey="Salida" stroke="#60A5FA" strokeWidth={2.5} dot={{cursor: 'pointer', r: 4}} />
                        <Line type="monotone" dataKey="Retorno" stroke="#34D399" strokeWidth={2.5} dot={{cursor: 'pointer', r: 4}} />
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
                  Adherencia por Contratista (Clic para filtrar)
                </h3>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                  {adherenciaStats.contractorBars.length > 0 ? (
                    adherenciaStats.contractorBars.map(c => (
                      <div 
                        key={c.fullName} 
                        onClick={() => toggleFilter('contratistas', c.fullName)}
                        className={`space-y-1 p-3 rounded-xl border cursor-pointer transition ${
                          filters.contratistas.includes(c.fullName) ? 'bg-sky-50 border-sky-300 shadow-xs' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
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
                Top 8 Placas que Más Salen sin Checklist (Clic para filtrar)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                {adherenciaStats.topPlacasSinSalida.length > 0 ? (
                  adherenciaStats.topPlacasSinSalida.map(p => (
                    <div 
                      key={p.plate} 
                      onClick={() => toggleFilter('placas', p.plate)}
                      className={`p-3 rounded-xl text-center cursor-pointer transition shadow-xs border ${
                        filters.placas.includes(p.plate) ? 'bg-rose-100 border-rose-400 font-bold' : 'bg-rose-50/60 border-rose-200 hover:bg-rose-100'
                      }`}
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
                  Detalle de Viajes y Adherencia ({viajesFiltrados.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-black uppercase tracking-wider">
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortViajes('fecha')}>
                        <div className="flex items-center gap-1.5">Fecha <SortIconViajes column="fecha" /></div>
                      </th>
                      <th className="px-6 py-3">CD</th>
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortViajes('vehiculo')}>
                        <div className="flex items-center gap-1.5">Placa <SortIconViajes column="vehiculo" /></div>
                      </th>
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortViajes('contratista')}>
                        <div className="flex items-center gap-1.5">Contratista <SortIconViajes column="contratista" /></div>
                      </th>
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortViajes('conductor')}>
                        <div className="flex items-center gap-1.5">Conductor <SortIconViajes column="conductor" /></div>
                      </th>
                      <th className="px-6 py-3 text-center cursor-pointer hover:text-sky-600" onClick={() => handleSortViajes('salida')}>
                        <div className="flex items-center justify-center gap-1.5">Salida <SortIconViajes column="salida" /></div>
                      </th>
                      <th className="px-6 py-3 text-center cursor-pointer hover:text-sky-600" onClick={() => handleSortViajes('retorno')}>
                        <div className="flex items-center justify-center gap-1.5">Retorno <SortIconViajes column="retorno" /></div>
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
                              onClick={() => toggleFilter('placas', item.vehiculo)}
                              className="font-black text-sky-600 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100 cursor-pointer hover:bg-sky-100"
                            >
                              {item.vehiculo}
                            </span>
                          </td>
                          <td 
                            onClick={() => toggleFilter('contratistas', item.contratista)}
                            className="px-6 py-3 font-semibold text-slate-600 cursor-pointer hover:text-sky-600"
                          >
                            {item.contratista}
                          </td>
                          <td 
                            onClick={() => item.conductor && item.conductor !== 'Sin checklist' && toggleFilter('conductores', item.conductor)}
                            className="px-6 py-3 font-medium text-slate-700 uppercase cursor-pointer hover:text-sky-600"
                          >
                            {item.conductor}
                          </td>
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
                    Mostrando página {currentPage} de {totalPagesAdherencia} ({viajesFiltrados.length} registros)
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
              <div 
                onClick={() => setFilters(prev => ({ ...prev, criticidades: [] }))}
                className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 cursor-pointer hover:border-sky-300 transition"
              >
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center font-black">
                  <ShieldAlert size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Novedades</p>
                  <p className="text-2xl font-black text-slate-900">{novedadesStats.total}</p>
                </div>
              </div>

              <div 
                onClick={() => toggleFilter('criticidades', 1)}
                className={`bg-white p-5 rounded-2xl border shadow-sm flex items-center gap-4 cursor-pointer transition ${
                  filters.criticidades.includes(1) ? 'border-[#FB7185] bg-rose-50/40' : 'border-slate-100 hover:border-rose-300'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#FB7185]/20 text-[#FB7185] flex items-center justify-center font-black">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Criticidad 1 (1-2 días)</p>
                  <p className="text-2xl font-black text-[#FB7185]">{novedadesStats.crit1}</p>
                </div>
              </div>

              <div 
                onClick={() => toggleFilter('criticidades', 2)}
                className={`bg-white p-5 rounded-2xl border shadow-sm flex items-center gap-4 cursor-pointer transition ${
                  filters.criticidades.includes(2) ? 'border-amber-400 bg-amber-50/40' : 'border-slate-100 hover:border-amber-300'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#FCD34D]/20 text-amber-700 flex items-center justify-center font-black">
                  <AlertCircle size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Criticidad 2 (3-15 días)</p>
                  <p className="text-2xl font-black text-amber-700">{novedadesStats.crit2}</p>
                </div>
              </div>

              <div 
                onClick={() => toggleFilter('criticidades', 3)}
                className={`bg-white p-5 rounded-2xl border shadow-sm flex items-center gap-4 cursor-pointer transition ${
                  filters.criticidades.includes(3) ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-100 hover:border-emerald-300'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#86EFAC]/20 text-emerald-700 flex items-center justify-center font-black">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Criticidad 3 (15-30 días)</p>
                  <p className="text-2xl font-black text-emerald-700">{novedadesStats.crit3}</p>
                </div>
              </div>
            </div>

            {/* Gráficas Novedades Semanal y Mensual (Apiladas por criticidad) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Semanal */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                  <TrendingUp size={16} className="text-sky-500" />
                  Novedades Semanal por Criticidad (Últimas 12 Semanas)
                </h3>
                <div className="h-72">
                  {novedadesStats.weeklyNovChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={novedadesStats.weeklyNovChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                        <XAxis dataKey="name" tick={{fontSize: 10, fill: '#64748B'}} />
                        <YAxis tick={{fontSize: 10, fill: '#64748B'}} />
                        <Tooltip />
                        <Legend wrapperStyle={{fontSize: '11px'}} />
                        <Bar dataKey="Critica1" name="Nivel 1" stackId="a" fill="#FB7185" />
                        <Bar dataKey="Critica2" name="Nivel 2" stackId="a" fill="#FCD34D" />
                        <Bar dataKey="Critica3" name="Nivel 3" stackId="a" fill="#86EFAC" />
                        {filters.incluirSinNovedad && <Bar dataKey="SinNovedad" name="Nivel 0" stackId="a" fill="#CBD5E1" />}
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold uppercase">Sin datos</div>
                  )}
                </div>
              </div>

              {/* Mensual */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                  <Calendar size={16} className="text-sky-500" />
                  Novedades Mensual por Criticidad (Últimos 12 Meses)
                </h3>
                <div className="h-72">
                  {novedadesStats.monthlyNovChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={novedadesStats.monthlyNovChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                        <XAxis dataKey="name" tick={{fontSize: 10, fill: '#64748B'}} />
                        <YAxis tick={{fontSize: 10, fill: '#64748B'}} />
                        <Tooltip />
                        <Legend wrapperStyle={{fontSize: '11px'}} />
                        <Bar dataKey="Critica1" name="Nivel 1" stackId="a" fill="#FB7185" />
                        <Bar dataKey="Critica2" name="Nivel 2" stackId="a" fill="#FCD34D" />
                        <Bar dataKey="Critica3" name="Nivel 3" stackId="a" fill="#86EFAC" />
                        {filters.incluirSinNovedad && <Bar dataKey="SinNovedad" name="Nivel 0" stackId="a" fill="#CBD5E1" />}
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold uppercase">Sin datos</div>
                  )}
                </div>
              </div>
            </div>

            {/* Gráfica Novedades por Sistema y Top Placas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Novedades por Sistema */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                  <Filter size={16} className="text-sky-500" />
                  Novedades por Sistema (Clic para filtrar)
                </h3>
                <div className="h-72">
                  {novedadesStats.sistemaBars.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={novedadesStats.sistemaBars} 
                        layout="vertical" 
                        margin={{ left: 20 }}
                        onClick={(e: any) => {
                          if (e && e.activePayload && e.activePayload.length > 0) {
                            const sis = e.activePayload[0].payload.name;
                            if (sis) toggleFilter('sistemas', sis);
                          }
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F7" />
                        <XAxis type="number" tick={{fontSize: 10, fill: '#64748B'}} />
                        <YAxis dataKey="name" type="category" tick={{fontSize: 10, fill: '#64748B'}} width={110} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#60A5FA" radius={[0, 4, 4, 0]} barSize={14} cursor="pointer">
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
                  Top 8 Placas con Más Novedades (Nivel 1 en Rosa)
                </h3>
                <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
                  {novedadesStats.topPlacasNovedades.length > 0 ? (
                    novedadesStats.topPlacasNovedades.map(p => (
                      <div 
                        key={p.plate} 
                        onClick={() => toggleFilter('placas', p.plate)}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                          filters.placas.includes(p.plate) ? 'bg-sky-50 border-sky-300 shadow-xs' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-black text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
                            {p.plate}
                          </span>
                          {p.crit1 > 0 && (
                            <span className="text-[10px] font-black bg-[#FB7185]/20 text-[#FB7185] px-2 py-0.5 rounded-md">
                              {p.crit1} nivel 1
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
                  Registro Detallado de Novedades ({novedadesFiltradas.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-black uppercase tracking-wider">
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortNovedades('timestamp')}>
                        <div className="flex items-center gap-1.5">Fecha y Hora <SortIconNovedades column="timestamp" /></div>
                      </th>
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortNovedades('placa')}>
                        <div className="flex items-center gap-1.5">Placa <SortIconNovedades column="placa" /></div>
                      </th>
                      <th className="px-6 py-3">CD</th>
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortNovedades('conductor')}>
                        <div className="flex items-center gap-1.5">Conductor <SortIconNovedades column="conductor" /></div>
                      </th>
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortNovedades('sistema')}>
                        <div className="flex items-center gap-1.5">Sistema <SortIconNovedades column="sistema" /></div>
                      </th>
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortNovedades('criticidad')}>
                        <div className="flex items-center gap-1.5">Criticidad <SortIconNovedades column="criticidad" /></div>
                      </th>
                      <th className="px-6 py-3">Plazo</th>
                      <th className="px-6 py-3 cursor-pointer hover:text-sky-600" onClick={() => handleSortNovedades('categoria')}>
                        <div className="flex items-center gap-1.5">Categoría <SortIconNovedades column="categoria" /></div>
                      </th>
                      <th className="px-6 py-3">Pregunta / Respuesta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {loadingNovedades ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-slate-400 font-bold uppercase text-xs">
                          Cargando novedades desde Google Sheets...
                        </td>
                      </tr>
                    ) : paginatedNovedades.length > 0 ? (
                      paginatedNovedades.map(item => (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-3 font-medium text-slate-600 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span>{item.fechaHora}</span>
                              {item.fuente && item.fuente !== '—' && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded border border-slate-200" title={`Fuente: ${item.fuente}`}>
                                  {item.fuente}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-3">
                            <span 
                              onClick={() => toggleFilter('placas', item.placa)}
                              className="font-black text-sky-600 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100 cursor-pointer hover:bg-sky-100"
                            >
                              {item.placa}
                            </span>
                            <span className="block text-[10px] text-slate-400 font-semibold mt-0.5">{item.transportadora}</span>
                          </td>
                          <td className="px-6 py-3 font-semibold text-slate-700">
                            {item.cd}
                            {item.codigoCd && <span className="block text-[10px] text-slate-400 font-normal">{item.codigoCd}</span>}
                          </td>
                          <td 
                            onClick={() => item.conductor && toggleFilter('conductores', item.conductor)}
                            className="px-6 py-3 font-medium text-slate-700 uppercase cursor-pointer hover:text-sky-600"
                          >
                            {item.conductor}
                          </td>
                          <td 
                            onClick={() => toggleFilter('sistemas', item.sistema)}
                            className="px-6 py-3 font-bold text-slate-800 cursor-pointer hover:text-sky-600"
                          >
                            {item.sistema}
                          </td>
                          <td className="px-6 py-3">
                            {getCriticidadBadge(item.criticidad)}
                          </td>
                          <td className="px-6 py-3 font-semibold text-slate-600">{item.plazo}</td>
                          <td className="px-6 py-3">
                            <span 
                              onClick={() => toggleFilter('categorias', item.categoria)}
                              className="inline-block px-2.5 py-1 rounded-lg font-black text-[10px] uppercase border bg-amber-100 text-amber-800 border-amber-200 cursor-pointer hover:opacity-80"
                            >
                              {item.categoria}
                            </span>
                          </td>
                          <td className="px-6 py-3 max-w-xs">
                            <p className="font-bold text-slate-800 truncate">{item.pregunta}</p>
                            <p className="text-slate-600 italic truncate mt-0.5">{item.respuesta}</p>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-slate-400 font-bold uppercase text-xs">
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
                    Mostrando página {currentPage} de {totalPagesNovedades} ({novedadesFiltradas.length} registros)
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
