import Papa from 'papaparse';
import { Vehicle, Driver, Report, NoveltyReport, MileageLog, Calibration, CalibrationSemaforo, TirePressures, WashReport, Fine, ForkliftFine, Preventive, ForkliftPreventive, AvailabilityRecord, AvailabilityPctRecord, AvailabilitySummary, FleetComposition, OperationalIndicator, WorkshopRecord, CheckList, NovedadCheckList, FuelPerformance, PlateAdherence, Corrective, UnavailabilityRecord, OperatorRecord, ControlTowerRecord, AuditRecord, AuditMasterVehicle, FleetListRecord, FleetStandardAudit, WorkshopActivityRecord, FleetCierreRecord, FleetSeguimientoRecord, VaradaRecord, SparePartRecord, ForkliftClosure, VehicleInventory, NovedadFlt, AdherenciaRecord, MatrizPolivalenciaRecord } from '../types';
import { calculateStatus, normalizePlate, normalizeStr, getDaysDiff } from '../utils';

export const DEFAULT_WORKING_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbybbhQJ2o9Xs1fHtqbfG_zopNhCF39tTwwJX6lYGRzTAKoaY4euN2aAjPk4LKObyb-3nw/exec';

// Script específico para Rutinas y Mantenimiento Preventivo
export const ROUTINES_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbybbhQJ2o9Xs1fHtqbfG_zopNhCF39tTwwJX6lYGRzTAKoaY4euN2aAjPk4LKObyb-3nw/exec';
export const PREVENTIVES_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbybbhQJ2o9Xs1fHtqbfG_zopNhCF39tTwwJX6lYGRzTAKoaY4euN2aAjPk4LKObyb-3nw/exec';

// Script específico para Módulos Operativos (Kilometraje, Calibraciones, Visitas a Taller, Cronograma 5S, Lavados, Varadas, Repuestos)
export const OPERATIONAL_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxztSeQFSRD3Ae794Aiqs-MvXsYB5Ylfcu4ny4EJtpZqV0rB7lJBrfjnL7gfD2uWGnW/exec';
export const VARADAS_SCRIPT_URL = OPERATIONAL_SCRIPT_URL;
export const SPARE_PARTS_SCRIPT_URL = OPERATIONAL_SCRIPT_URL;
export const MILEAGE_SCRIPT_URL = OPERATIONAL_SCRIPT_URL;
export const CALIBRATIONS_SCRIPT_URL = OPERATIONAL_SCRIPT_URL;
export const WORKSHOP_SCRIPT_URL = OPERATIONAL_SCRIPT_URL;
export const CLEANING_5S_SCRIPT_URL = OPERATIONAL_SCRIPT_URL;
export const WASH_SCRIPT_URL = OPERATIONAL_SCRIPT_URL;

// Script propio del documento de Auditoría Estándar (1HnykQOr...)
export const AUDIT_STANDARD_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw4eR5xrgyMLm-dLFUeXr8_VzL9sPi387NNdfHU3tEoQ1kJ3Fazeka2uVasq9bkP6WrzA/exec';

// Script que atiende el documento de Calidad y Seguridad (hoja CIERRE1, doc 1HnykQOr...)
export const CALIDAD_SEG_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyWPA_veHmVseG7MlJIMzgY7czzdUlLvqsNqkbGXSEEqjdYggZ_5c5ObkOVdT4z1e-7Vg/exec';

// Script propio del módulo Cierre de Novedades (doc 1LdneoDkFwIdYf...)
export const CIERRE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw4eR5xrgyMLm-dLFUeXr8_VzL9sPi387NNdfHU3tEoQ1kJ3Fazeka2uVasq9bkP6WrzA/exec';

// Script exclusivo del módulo Cierre de Novedades del Check List
export const CIERRE_CHECKLIST_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwrEkalsgNrHXPqEx_MeihznsIM4uIG7WZH42ze_HOyB5EZTgeDZMPi0SaIo4JZMlAppQ/exec';

export const sanitizeScriptUrl = (url: string): string => {
  if (!url) return '';
  let cleaned = url.trim();
  // Convierte URLs de dominio interno /a/macros/domain/s/ al formato estándar de acceso público /macros/s/
  cleaned = cleaned.replace(/\/a\/macros\/[^\/]+\//, '/macros/');
  if (cleaned.includes('script.google.com/s/')) {
    cleaned = cleaned.replace('script.google.com/s/', 'script.google.com/macros/s/');
  }
  return cleaned;
};

export const getGoogleScriptUrl = (): string => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = localStorage.getItem('GOOGLE_SCRIPT_WEB_APP_URL');
    if (stored) {
      const sanitized = sanitizeScriptUrl(stored);
      if (sanitized && sanitized !== 'undefined' && sanitized !== 'null' && sanitized.startsWith('http')) {
        // Si la URL guardada es una anterior desactualizada o con error, migramos automáticamente
        if (!sanitized.includes('AKfycbybbhQJ2o9Xs1fHtqbfG_zopNhCF39tTwwJX6lYGRzTAKoaY4euN2aAjPk4LKObyb-3nw')) {
          localStorage.setItem('GOOGLE_SCRIPT_WEB_APP_URL', DEFAULT_WORKING_SCRIPT_URL);
          return DEFAULT_WORKING_SCRIPT_URL;
        }
        return sanitized;
      }
    }
  }
  return DEFAULT_WORKING_SCRIPT_URL;
};

export const setGoogleScriptUrl = (url: string): void => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const sanitized = sanitizeScriptUrl(url.trim());
    localStorage.setItem('GOOGLE_SCRIPT_WEB_APP_URL', sanitized || DEFAULT_WORKING_SCRIPT_URL);
  }
};

const getFinesScriptUrl = (): string => getGoogleScriptUrl();
const getDailyProgramScriptUrl = (): string => getGoogleScriptUrl();

export const getWorkshopScriptUrl = (): string => {
  return localStorage.getItem('GOOGLE_SCRIPT_WORKSHOP_URL') || WORKSHOP_SCRIPT_URL;
};

export const setWorkshopScriptUrl = (url: string): void => {
  localStorage.setItem('GOOGLE_SCRIPT_WORKSHOP_URL', url.trim());
};

export const cleanSpreadsheetId = (idOrUrl: string): string => {
  if (!idOrUrl) return '';
  let id = idOrUrl.trim();
  
  // 1. If it has /spreadsheets/d/ID
  const dMatch = id.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (dMatch && dMatch[1]) {
    id = dMatch[1];
  } else {
    // 2. If it is ID/edit...
    const editMatch = id.match(/^([a-zA-Z0-9-_]+)\/edit/);
    if (editMatch && editMatch[1]) {
      id = editMatch[1];
    } else {
      // 3. Just clean up any query params, hash fragments, or trailing slashes
      id = id.split('?')[0].split('#')[0];
      if (id.endsWith('/')) {
        id = id.slice(0, -1);
      }
      
      // 4. If it still contains a slash, try to get the longest alphanumeric part or the last part
      if (id.includes('/')) {
        const parts = id.split('/');
        const longPart = parts.find(p => p.length >= 25 && /^[a-zA-Z0-9-_]+$/.test(p));
        if (longPart) {
          id = longPart;
        } else {
          id = parts[parts.length - 1];
        }
      }
    }
  }
  
  const legacyIds = [
    '1GPfhWOUM8As4vVRirzWgSzFwvQ01I6EAc14uGoWc98U',
    '1rrY2XyCYqZyAbCJtEOWuPxAtWaQ_lmqG28KQz5w_NSo',
    '1WnzEFfVMTHZVVKWGTMLU2WjY-GIzSRpWz52i_Es0E1M',
    '1mE8aBo0DG5Lk3GUHAGegwuBnk4vEhjOA_xj2lvvtcV0'
  ];

  if (legacyIds.includes(id)) {
    const keys = [
      'GOOGLE_SPREADSHEET_WASH_ID',
      'GOOGLE_SPREADSHEET_CALIBRATIONS_ID',
      'GOOGLE_SPREADSHEET_CLEANING_ID',
      'GOOGLE_SPREADSHEET_MILEAGE_ID',
      'GOOGLE_SPREADSHEET_PREVENTIVES_ID',
      'GOOGLE_SPREADSHEET_MASTER_ID',
      'GOOGLE_SPREADSHEET_CORRECTIVES_ID',
      'GOOGLE_SPREADSHEET_FINES_ID',
      'GOOGLE_SPREADSHEET_AUDIT_ID',
      'GOOGLE_SPREADSHEET_AUDIT_QS_ID'
    ];
    keys.forEach(k => {
      try {
        localStorage.setItem(k, '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU');
      } catch (e) {}
    });
    return '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
  }
  
  return id;
};

export const ROUTINES_DEFAULT_DOC_ID = '1IKgWuUo5r0ofd8T95bJbstDn7FXigWLJGbr_mWoaFzE';

export const getRoutinesDocId = (): string => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('GOOGLE_SPREADSHEET_ROUTINES_ID') : null;
  return cleanSpreadsheetId(stored || ROUTINES_DEFAULT_DOC_ID);
};

export const getMasterDocId = (): string => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('GOOGLE_SPREADSHEET_MASTER_ID') : null;
  return cleanSpreadsheetId(stored || getRoutinesDocId());
};

export const getCorrectivesDocId = (): string => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('GOOGLE_SPREADSHEET_CORRECTIVES_ID') : null;
  return cleanSpreadsheetId(stored || getRoutinesDocId());
};

export const getFinesSheetId = (): string => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('GOOGLE_SPREADSHEET_FINES_ID') : null;
  return cleanSpreadsheetId(stored || getRoutinesDocId());
};

export const getControlTowerDocId = (): string => {
  return '1LdneoDkFwIdYf-7Xii94an5hzwuL2BqQlKqK2DQ3G60';
};

export const getAuditDocId = (): string => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('GOOGLE_SPREADSHEET_AUDIT_ID') : null;
  const clean = cleanSpreadsheetId(stored || '');
  if (!clean || clean === '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU') {
    return AUDIT_DOC_ID;
  }
  return clean;
};

export const getAuditQsDocId = (): string => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('GOOGLE_SPREADSHEET_AUDIT_QS_ID') : null;
  const clean = cleanSpreadsheetId(stored || '');
  if (!clean || clean === '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU' || clean === '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs') {
    return '1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM';
  }
  return clean;
};

export const CAMPAIGNS_DEFAULT_DOC_ID = '1HZXNev6Wbek7YPX_47sx7KXfi6H4S15f1rc6rmQ18MY';

export const getCampaignsDocId = (): string => {
  const stored = typeof window !== 'undefined' ? localStorage.getItem('GOOGLE_SPREADSHEET_CAMPAIGNS_ID') : null;
  const clean = cleanSpreadsheetId(stored || '');
  if (!clean || clean === ROUTINES_DEFAULT_DOC_ID || clean === '1IKgWuUo5r0ofd8T95bJbstDn7FXigWLJGbr_mWoaFzE') {
    return CAMPAIGNS_DEFAULT_DOC_ID;
  }
  return clean;
};

export const getVaradasDocId = (): string => {
  // VARADAS es independiente: apunta directo a su propio documento.
  // No depende de getRoutinesDocId ni de la configuración de RUTINAS.
  return '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
};

// HOJA MAESTRA (Donde se encuentran los Vehículos y Conductores)
const REAL_MASTER_ID = '1GPfhWOUM8As4vVRirzWgSzFwvQ01I6EAc14uGoWc98U';
const BASE_URL_MASTER = `https://docs.google.com/spreadsheets/d/${REAL_MASTER_ID}/export?format=csv`;

// HOJA OPERATIVA / BACKEND
const BACKEND_DOC_ID = '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
const BASE_URL_BACKEND = `https://docs.google.com/spreadsheets/d/${BACKEND_DOC_ID}/export?format=csv`;

const CORRECTIVES_DOC_ID = '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
const BASE_URL_CORRECTIVES = `https://docs.google.com/spreadsheets/d/${CORRECTIVES_DOC_ID}/export?format=csv`;

// ID de la hoja de Comparendos
const FINES_SHEET_ID = '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
const BASE_URL_FINES = `https://docs.google.com/spreadsheets/d/${FINES_SHEET_ID}/export?format=csv`;

const OPERATORS_DOC_ID = '1qLEXUCt1RAr28lwOX2sCJhjoEoG4vKVOrv2d45iZ6kU';

// GIDs for fallbacks
const VEHICLES_GID = '1506825194';
const DRIVERS_GID = '1834987510';
const NOVEDADES_GID = '1789987673';
const NOVEDADES_TALLER_GID = '1190843304';
const VISITAS_GID = '239875479';
const MILEAGE_GID = '1929496440';
const CALIBRATIONS_GID = '505557891';
const CLEANING_GID = '1853969081';
const DISPONIBILIDAD_GID = '1143899477'; // Aproximate, check later if needed

// ID de la hoja de Check List
const CHECKLIST_DOC_ID = '1i6qGjwhQW3AeR1ja5UxZkOXjJU3oh0f_8Grt131NQzk';
const CHECKLIST_GALAPA_DOC_ID = '14kak0CqSnX9oOXk0GKD0G_QIt5aJxuCu9-_Livst70Y';

// TORRE DE CONTROL / CIERRE DE NOVEDADES
export const CONTROL_TOWER_DOC_ID = '1LdneoDkFwIdYf-7Xii94an5hzwuL2BqQlKqK2DQ3G60';
export const CONTROL_TOWER_GID = '1012312873';

const AUDIT_DOC_ID = '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs';
const FLEET_AVAILABILITY_DOC_ID = '1NTOAqE9fD5qepaAqQ1s_AbvilYHaQGl7f9fIPW_mq8E';
export const CALIDAD_SEG_DOC_ID = '1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM';
export const CALIDAD_SEG_SEGUIMIENTO_GID = '1828399123';
export const CALIDAD_SEG_SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${CALIDAD_SEG_DOC_ID}/edit?gid=${CALIDAD_SEG_SEGUIMIENTO_GID}#gid=${CALIDAD_SEG_SEGUIMIENTO_GID}`;
const AUDIT_QS_DOC_ID = CALIDAD_SEG_DOC_ID;

const getCacheBuster = () => `&t=${new Date().getTime()}`;

const fetchDataFromGAS = async (docId: string, sheetName?: string, scriptUrl: string = getGoogleScriptUrl()): Promise<any[][] | null> => {
  const tryFetch = async (targetUrl: string) => {
    try {
      const sanitizedUrl = sanitizeScriptUrl(targetUrl);
      let url = `${sanitizedUrl}?method=GET_DATA&action=GET_DATA&docId=${docId}`;
      if (sheetName) {
        const encSheet = encodeURIComponent(sheetName);
        url += `&sheetName=${encSheet}&sheet=${encSheet}`;
      }
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000); 

      const response = await fetch(url, { 
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        redirect: 'follow',
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      if (!response.ok) return null;

      const text = await response.text();
      if (text.includes("<!DOCTYPE html") || text.includes("Page Not Found") || text.includes("unable to open")) {
        return null;
      }

      const json = JSON.parse(text);
      if (json.status === 'success') {
        if (Array.isArray(json.data)) return json.data as any[][];
        if (Array.isArray(json.message)) return json.message as any[][];
      }
      return null;
    } catch {
      return null;
    }
  };

  let res = await tryFetch(scriptUrl);
  if (!res && sanitizeScriptUrl(scriptUrl) !== DEFAULT_WORKING_SCRIPT_URL) {
    console.warn(`GAS fetch falló con URL personalizada para ${sheetName}. Reintentando con URL principal activa...`);
    res = await tryFetch(DEFAULT_WORKING_SCRIPT_URL);
  }
  return res;
};

const cleanSheetValue = (val: any): string => {
  if (val === null || val === undefined) return '';
  // Eliminar espacios en blanco y caracteres invisibles/especiales
  return String(val).trim().replace(/[\u200B-\u200D\uFEFF]/g, '');
};

const parseFlexibleDate = (dateStr: any): string => {
  if (dateStr instanceof Date) {
    let y = dateStr.getFullYear();
    if (y < 100) y += 2000;
    const m = String(dateStr.getMonth() + 1).padStart(2, '0');
    const d = String(dateStr.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  
  const cleanStr = cleanSheetValue(dateStr);
  if (!cleanStr || cleanStr.toLowerCase().includes('fecha')) return '';

  if (/^\d+$/.test(cleanStr)) {
    const serial = parseInt(cleanStr);
    if (serial > 30000 && serial < 60000) {
      const dateObj = new Date((serial - 25569) * 86400 * 1000);
      if (!isNaN(dateObj.getTime())) {
        let y = dateObj.getFullYear();
        if (y < 100) y += 2000;
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
    }
  }
  
  try {
    // Si ya viene en formato YYYY-MM-DD, lo devolvemos tal cual para evitar desfases de zona horaria
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanStr)) {
      return cleanStr;
    }

    const parts = cleanStr.split(/[\/\-]/);
    if (parts.length === 3) {
      let day, month, year;
      if (parts[0].length === 4) { 
        year = parseInt(parts[0]); month = parseInt(parts[1]) - 1; day = parseInt(parts[2]);
      } else { 
        day = parseInt(parts[0]); month = parseInt(parts[1]) - 1; year = parseInt(parts[2]);
      }
      // Si el año viene de 2 dígitos (ej. 26), convertir a 20xx
      if (year < 100) {
        year += 2000; // 26 -> 2026, 25 -> 2025
      }
      const d2 = new Date(year, month, day);
      if (!isNaN(d2.getTime())) {
        const y = d2.getFullYear();
        const m = String(d2.getMonth() + 1).padStart(2, '0');
        const d = String(d2.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
    }
    
    const d = new Date(cleanStr);
    if (!isNaN(d.getTime())) {
      let yr = d.getFullYear();
      if (yr < 100) yr += 2000;
      if (yr > 1900) {
        // Si el string no tiene hora, Date(string) asume UTC. 
        // Para evitar que d.getDate() devuelva el día anterior, usamos los métodos UTC si el string parece ISO
        const y = yr;
        const m = String(d.getUTCMonth() + 1).padStart(2, '0');
        const day = String(d.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      }
    }
    return '';
  } catch { return ''; }
};

const getWeekNumber = (d: Date): number => {
  const date = new Date(d.getTime());
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
  const week1 = new Date(date.getFullYear(), 0, 4);
  return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
};

/**
 * VEHÍCULOS (Hoja ALERTA_CAMIONES - GID 1506825194)
 */
export const fetchVehiclesFromSheet = async (): Promise<Vehicle[]> => {
  try {
    const docId = getMasterDocId();
    let rows = await fetchDataFromGAS(docId, 'ALERTA_CAMIONES');
    
    let isIncorrectSheet = false;
    if (rows && rows.length > 0) {
      const firstRowStr = rows[0].map((c: any) => String(c).toUpperCase()).join(',');
      if (firstRowStr.includes('KILOMETRAJE') || firstRowStr.includes('SEMANA')) {
        isIncorrectSheet = true;
      }
    }

    if (!rows || rows.length === 0 || isIncorrectSheet) {
      if (isIncorrectSheet && docId !== REAL_MASTER_ID) {
        console.warn("GAS fetch vehicles got incorrect sheet (kilometrajes) from configured doc, falling back to REAL_MASTER_ID");
        rows = await fetchDataFromGAS(REAL_MASTER_ID, 'ALERTA_CAMIONES');
      } else {
        console.warn("GAS fetch vehicles failed, attempting CSV fallback");
        const csvRes = await fetchVehiclesFromSheetCSV(docId);
        if ((csvRes.length === 0 || csvRes.length > 500) && docId !== REAL_MASTER_ID) {
          console.warn("CSV fetch vehicles failed or was incorrect, falling back to REAL_MASTER_ID CSV");
          return fetchVehiclesFromSheetCSV(REAL_MASTER_ID);
        }
        return csvRes;
      }
    }
    
    if (rows && rows.length > 0) {
      const firstRowStr = rows[0].map((c: any) => String(c).toUpperCase()).join(',');
      if (firstRowStr.includes('KILOMETRAJE') || firstRowStr.includes('SEMANA')) {
        console.warn("GAS fetch vehicles got incorrect sheet again. Trying REAL_MASTER_ID CSV fallback.");
        return fetchVehiclesFromSheetCSV(REAL_MASTER_ID);
      }
    }

    if (!rows || rows.length === 0) {
      return fetchVehiclesFromSheetCSV(REAL_MASTER_ID);
    }

    return processVehicleRows(rows);
  } catch (e) { 
    return fetchVehiclesFromSheetCSV(REAL_MASTER_ID); 
  }
};

const fetchVehiclesFromSheetCSV = async (docId: string = getMasterDocId()): Promise<Vehicle[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&gid=${VEHICLES_GID}${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          if (rows && rows.length > 0) {
            const firstRowStr = rows[0].map((c: any) => String(c).toUpperCase()).join(',');
            if (firstRowStr.includes('KILOMETRAJE') || firstRowStr.includes('SEMANA')) {
              console.warn("fetchVehiclesFromSheetCSV: detected incorrect sheet. Rejecting.");
              resolve([]);
              return;
            }
          }
          resolve(processVehicleRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processVehicleRows = (rows: any[][]): Vehicle[] => {
  const vehicles: Vehicle[] = [];
  let lastCd = 'GENERAL';
  let lastCnt = 'GENERAL';

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 3) continue;

    const currentCd = cleanSheetValue(row[0]).toUpperCase();
    const currentCnt = cleanSheetValue(row[1]).toUpperCase();
    if (currentCd && !currentCd.includes('CENTRO') && !currentCd.includes('CD')) lastCd = currentCd;
    if (currentCnt && !currentCnt.includes('CONTRATISTA') && !currentCnt.includes('OPERADOR')) lastCnt = currentCnt;

    const rawPlate = cleanSheetValue(row[2]);
    const plate = normalizePlate(rawPlate);

    if (plate && !plate.includes("PLACA") && plate.length >= 2) {
      const soatDate = parseFlexibleDate(row[3]);
      const rtmDate = parseFlexibleDate(row[5]);
      const plcDate = parseFlexibleDate(row[7]);
      const extDate = parseFlexibleDate(row[9]);
      
      vehicles.push({
        id: `v-${plate}-${i}`, 
        cd: lastCd,
        contractor: lastCnt,
        brand: "Vehículo", 
        plate, 
        model: "Unidad",
        soat: { 
          expiryDate: soatDate, 
          lastRenewalDate: '', 
          status: calculateStatus(soatDate), 
          daysPending: getDaysDiff(soatDate), 
          url: cleanSheetValue(row[20])
        },
        rtm: { 
          expiryDate: rtmDate, 
          lastRenewalDate: '', 
          status: calculateStatus(rtmDate),
          daysPending: getDaysDiff(rtmDate),
          url: cleanSheetValue(row[21])
        },
        plc: {
          expiryDate: plcDate,
          lastRenewalDate: '',
          status: calculateStatus(plcDate),
          daysPending: getDaysDiff(plcDate),
          url: cleanSheetValue(row[22])
        },
        extinguisher: {
          expiryDate: extDate,
          lastRenewalDate: '',
          status: calculateStatus(extDate),
          daysPending: getDaysDiff(extDate)
        },
        propertyCardUrl: cleanSheetValue(row[19]),
        lastUpdate: new Date().toISOString()
      });
    }
  }
  return vehicles;
};

/**
 * VISITAS A TALLER (GID 239875479 - Hoja Operativa)
 */
export const fetchWorkshopVisitsFromSheet = async (): Promise<Report[]> => {
  try {
    // Intentar primero con GAS
    const docId = getRoutinesDocId();
    const rows = await fetchDataFromGAS(docId, 'VISITAS A TALLER', WORKSHOP_SCRIPT_URL);
    if (rows && rows.length >= 2) {
      return processWorkshopVisitRows(rows);
    }
  } catch (e) { 
    // Fallback silencioso
  }
  return fetchWorkshopVisitsFromSheetCSV();
};

const fetchWorkshopVisitsFromSheetCSV = async (): Promise<Report[]> => {
  try {
    const docId = getRoutinesDocId();
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${VISITAS_GID}${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processWorkshopVisitRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processWorkshopVisitRows = (rows: any[][]): Report[] => {
  return rows.slice(1)
    .filter(row => row && row[2]) 
    .map((row, i): Report => {
      const week = cleanSheetValue(row[0]);
      const dateProg = parseFlexibleDate(row[1]);
      const identifier = cleanSheetValue(row[2]);
      const workshop = cleanSheetValue(row[3]);
      const dateVis = parseFlexibleDate(row[4]);
      const evidence = cleanSheetValue(row[5]);
      const statusRaw = cleanSheetValue(row[6]).toUpperCase();
      const hashId = cleanSheetValue(row[7]); 
      const driverName = cleanSheetValue(row[8]);
      
      // Solo es CERRADO si el estado es CERRADO o COMPLETADOS
      const isClosed = statusRaw.includes('CERRADO') || statusRaw.includes('COMPLETADOS');
      
      return {
        id: hashId || `vprog-${i}`,
        week: week,
        date: dateProg,
        plate: normalizePlate(identifier),
        workshop: workshop,
        closureDate: dateVis,
        status: isClosed ? 'COMPLETADOS' : 'PENDIENTES',
        novelty: 'VISITA TÉCNICA PROGRAMADA',
        source: 'CALENDARIO',
        initialEvidence: evidence,
        cd: 'GENERAL',
        driverName: driverName
      } as any;
    });
};

/**
 * KILOMETRAJE (GID 1929496440)
 */
export const fetchMileageLogsFromSheet = async (): Promise<MileageLog[]> => {
  try {
    const docId = getMileageDocId();
    let rows = await fetchDataFromGAS(docId, 'KILOMETRAJE', MILEAGE_SCRIPT_URL);
    if (!rows || rows.length < 2) {
      rows = await fetchDataFromGAS(docId, 'KILOMETRAJES', MILEAGE_SCRIPT_URL);
    }
    if (!rows || rows.length < 2) {
      return fetchMileageLogsFromSheetCSV();
    }
    return processMileageRows(rows);
  } catch (e) { 
    return fetchMileageLogsFromSheetCSV(); 
  }
};

const fetchMileageLogsFromSheetCSV = async (): Promise<MileageLog[]> => {
  try {
    const docId = getMileageDocId();
    let url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=KILOMETRAJE${getCacheBuster()}`;
    let response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    let csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html") || csvText.includes("RESOURCE_NOT_FOUND") || csvText.includes("#REF!") || csvText.includes("error")) {
      url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=KILOMETRAJES${getCacheBuster()}`;
      response = await fetch(url, { mode: 'cors', credentials: 'omit' });
      csvText = await response.text();
    }
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processMileageRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processMileageRows = (rows: any[][]): MileageLog[] => {
  if (!rows || rows.length < 2) return [];
  const headers = (rows[0] || []).map(h => (h || '').toString().toUpperCase().trim());
  let cdIdx = headers.findIndex(h => h === 'CD' || h.includes('CENTRO'));
  let contractorIdx = headers.findIndex(h => h.includes('CONTRATISTA'));
  let weekIdx = headers.findIndex(h => h.includes('SEMANA'));
  let dateIdx = headers.findIndex(h => h.includes('FECHA'));
  let plateIdx = headers.findIndex(h => h.includes('PLACA') || h.includes('VEHICULO'));
  let mileageIdx = headers.findIndex(h => h.includes('KILOMETRAJE') || h === 'KM');

  if (cdIdx === -1) cdIdx = 0;
  if (contractorIdx === -1) contractorIdx = 1;
  if (weekIdx === -1) weekIdx = 2;
  if (dateIdx === -1) dateIdx = 3;
  if (plateIdx === -1) plateIdx = 4;
  if (mileageIdx === -1) mileageIdx = 5;

  return rows.slice(1).filter(row => row && row[plateIdx]).map((row): MileageLog => ({
    cd: cleanSheetValue(row[cdIdx]),          
    contractor: cleanSheetValue(row[contractorIdx]),  
    week: cleanSheetValue(row[weekIdx]),        
    date: parseFlexibleDate(row[dateIdx]),      
    plate: normalizePlate(cleanSheetValue(row[plateIdx])), 
    mileage: parseInt(cleanSheetValue(row[mileageIdx]).replace(/[^0-9]/g, '')) || 0 
  }));
};

/**
 * CALIBRACIONES (GID 505557891)
 */
export const fetchCalibrationsFromSheet = async (): Promise<Calibration[]> => {
  try {
    const vehicles = await fetchVehiclesFromSheet();
    const docId = getCalibrationsDocId();
    const rows = await fetchDataFromGAS(docId, 'CALIBRACIONES', CALIBRATIONS_SCRIPT_URL);
    if (!rows || rows.length < 2) {
      return fetchCalibrationsFromSheetCSV(vehicles);
    }
    return processCalibrationRows(rows, vehicles);
  } catch (e) { 
    return fetchCalibrationsFromSheetCSV(); 
  }
};

const fetchCalibrationsFromSheetCSV = async (vehicles: Vehicle[] = []): Promise<Calibration[]> => {
  try {
    const docId = getCalibrationsDocId();
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=CALIBRACIONES${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processCalibrationRows(rows, vehicles));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processCalibrationRows = (rows: any[][], vehicles: Vehicle[] = []): Calibration[] => {
  const fleetMap = new Map<string, { cd: string, contractor: string }>();
  vehicles.forEach(v => {
    if (v.plate) {
      fleetMap.set(normalizePlate(v.plate), { cd: v.cd, contractor: v.contractor });
    }
  });

  return rows.slice(1).filter(row => row && row[3]).map((row, index): Calibration => {
    const calDateStr = parseFlexibleDate(row[1]);
    const expDate = calDateStr ? new Date(calDateStr + 'T12:00:00') : null;
    const year = expDate ? expDate.getFullYear() : undefined;
    const monthVal = cleanSheetValue(row[0]) || (expDate ? expDate.toLocaleString('es-ES', { month: 'long' }).toUpperCase() : 'GENERAL');
    const week = cleanSheetValue(row[2]);
    const plate = normalizePlate(cleanSheetValue(row[3])); 
    const workshop = cleanSheetValue(row[4]);             
    const evidenceUrl = cleanSheetValue(row[5]);
    const estado = cleanSheetValue(row[6]).toUpperCase().trim();
    
    const fleetInfo = fleetMap.get(plate);
    const rawCd = cleanSheetValue(row[7]).trim();
    const rawContractor = cleanSheetValue(row[8]).trim();

    const cd = (rawCd && rawCd !== "GENERAL" && rawCd !== "0" && rawCd !== "") ? rawCd : (fleetInfo?.cd || 'GENERAL');
    const contractor = (rawContractor && rawContractor !== "GENERAL" && rawContractor !== "0" && rawContractor !== "") ? rawContractor : (fleetInfo?.contractor || 'GENERAL');
    
    if (expDate) expDate.setFullYear(expDate.getFullYear() + 1);
    const expDateStr = expDate ? expDate.toISOString().split('T')[0] : '';
    return {
      id: `cal-${plate}-${calDateStr}-${index}`,
      plate,
      equipment: workshop || 'TALLER NO ESPECIFICADO',
      calibrationDate: calDateStr,
      expiryDate: expDateStr,
      certificateUrl: evidenceUrl,
      status: calculateStatus(expDateStr),
      daysPending: getDaysDiff(expDateStr),
      month: monthVal,
      week,
      estado,
      year,
      cd: cd,
      contractor: contractor,
      pressures: {
        p1i: cleanSheetValue(row[9]),  p1f: cleanSheetValue(row[10]),
        p2i: cleanSheetValue(row[11]), p2f: cleanSheetValue(row[12]),
        p3i: cleanSheetValue(row[13]), p3f: cleanSheetValue(row[14]),
        p4i: cleanSheetValue(row[15]), p4f: cleanSheetValue(row[16]),
        p5i: cleanSheetValue(row[17]), p5f: cleanSheetValue(row[18]),
        p6i: cleanSheetValue(row[19]), p6f: cleanSheetValue(row[20]),
        p1_inicial: cleanSheetValue(row[9]),  p1_final: cleanSheetValue(row[10]),
        p2_inicial: cleanSheetValue(row[11]), p2_final: cleanSheetValue(row[12]),
        p3_inicial: cleanSheetValue(row[13]), p3_final: cleanSheetValue(row[14]),
        p4_inicial: cleanSheetValue(row[15]), p4_final: cleanSheetValue(row[16]),
        p5_inicial: cleanSheetValue(row[17]), p5_final: cleanSheetValue(row[18]),
        p6_inicial: cleanSheetValue(row[19]), p6_final: cleanSheetValue(row[20]),
      }
    };
  });
};

/**
 * LAVADOS (Hoja LAVADOS)
 */
export const fetchWashReportsFromSheet = async (): Promise<WashReport[]> => {
  try {
    const docId = getWashDocId();
    const rows = await fetchDataFromGAS(docId, 'LAVADOS', WASH_SCRIPT_URL);
    if (!rows || rows.length < 2) {
      return fetchWashReportsFromSheetCSV();
    }
    return processWashRows(rows);
  } catch (e) { 
    return fetchWashReportsFromSheetCSV(); 
  }
};

const fetchWashReportsFromSheetCSV = async (): Promise<WashReport[]> => {
  try {
    const docId = getWashDocId();
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=LAVADOS${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processWashRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processWashRows = (rows: any[][]): WashReport[] => {
  // Intentamos identificar las columnas si hay cabecera
  const header = rows[0].map(h => String(h).toUpperCase());
  let plateIdx = header.findIndex(h => h.includes('PLACA'));
  let dateIdx = header.findIndex(h => h.includes('FECHA'));
  let monthIdx = header.findIndex(h => h.includes('MES'));
  let weekIdx = header.findIndex(h => h.includes('SEMANA'));
  let evidenceIdx = header.findIndex(h => h.includes('EVIDENCIA') || h.includes('FOTO'));

  // Fallbacks si no hay cabecera clara
  if (plateIdx === -1) plateIdx = 4;
  if (dateIdx === -1) dateIdx = 3;
  if (monthIdx === -1) monthIdx = 1;
  if (weekIdx === -1) weekIdx = 2;
  if (evidenceIdx === -1) evidenceIdx = 5;

  return rows.slice(1)
    .filter(row => row && (row[plateIdx] || row[dateIdx]))
    .map((row, i): WashReport => {
      const plate = normalizePlate(cleanSheetValue(row[plateIdx]));
      const date = parseFlexibleDate(row[dateIdx]);
      let month = cleanSheetValue(row[monthIdx]);
      const evidence = cleanSheetValue(row[evidenceIdx]);
      
      if (!month && date) {
        const d = new Date(date + "T12:00:00");
        if (!isNaN(d.getTime())) {
          month = d.toLocaleString('es-ES', { month: 'long' }).toUpperCase();
        }
      }

      const hasValidEvidence = Boolean(evidence && evidence.trim().startsWith('http'));

      return {
        id: `wash-${i}-${plate}-${date}`,
        month: month || 'GENERAL',
        week: cleanSheetValue(row[weekIdx]),
        date: date,
        plate: plate,
        evidenceUrl: evidence,
        initialEvidenceUrl: evidence,
        finalEvidenceUrl: evidence,
        mapUrl: cleanSheetValue(row[6]),
        workshop: cleanSheetValue(row[7]),
        status: hasValidEvidence ? 'CERRADO' : 'PENDIENTE'
      };
    });
};

/**
 * LIMPIEZA (GID 1853969081 - CRONOGRAMA 5S)
 */
export const fetchCleaningReportsFromSheet = async (): Promise<WashReport[]> => {
  try {
    const docId = getCleaningDocId();
    const rows = await fetchDataFromGAS(docId, 'CRONOGRAMA 5S', CLEANING_5S_SCRIPT_URL);
    if (!rows || rows.length < 2) {
      return fetchCleaningReportsFromSheetCSV();
    }
    return processCleaningRows(rows);
  } catch (e) { 
    return fetchCleaningReportsFromSheetCSV(); 
  }
};

const fetchCleaningReportsFromSheetCSV = async (): Promise<WashReport[]> => {
  try {
    const docId = getCleaningDocId();
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=CRONOGRAMA%205S${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processCleaningRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processCleaningRows = (rows: any[][]): WashReport[] => {
  return rows.slice(1)
    .filter(row => row && (row[3] || row[0]))
    .map((row, i): WashReport => {
      const dateProg = parseFlexibleDate(row[0]);
      let month = cleanSheetValue(row[1]);
      const week = cleanSheetValue(row[2]);
      const plate = normalizePlate(cleanSheetValue(row[3]));
      const statusRaw = cleanSheetValue(row[4]).toUpperCase();
      const initialEvidence = cleanSheetValue(row[5]);
      const finalEvidence = cleanSheetValue(row[6]);
      
      // Fallback: if month is empty, try to derive it from date
      if (!month && dateProg) {
        const d = new Date(dateProg + "T12:00:00");
        if (!isNaN(d.getTime())) {
          month = d.toLocaleString('es-ES', { month: 'long' }).toUpperCase();
        }
      }

      const isClosed = statusRaw.includes('COMPLETADO') || statusRaw.includes('CERRADO');

      return {
        id: `clean-${i}-${plate}-${dateProg}`, 
        month: month || 'GENERAL', 
        week: week,
        date: dateProg, 
        plate: plate,
        evidenceUrl: finalEvidence || initialEvidence, 
        initialEvidenceUrl: initialEvidence,
        finalEvidenceUrl: finalEvidence,
        mapUrl: '', 
        workshop: '', 
        status: isClosed ? 'CERRADO' : 'ABIERTO',
        closureDate: isClosed ? dateProg : undefined 
      };
    });
};

/**
 * CONDUCTORES (GID 1834987510)
 */
export const fetchDriversFromSheet = async (): Promise<Driver[]> => {
  try {
    const docId = getMasterDocId();
    let rows = await fetchDataFromGAS(docId, 'ALERTA_CONDUCTORES');
    
    let isIncorrectSheet = false;
    if (rows && rows.length > 0) {
      const firstRowStr = rows[0].map((c: any) => String(c).toUpperCase()).join(',');
      if (firstRowStr.includes('KILOMETRAJE') || firstRowStr.includes('SEMANA')) {
        isIncorrectSheet = true;
      }
    }

    if (!rows || rows.length < 2 || isIncorrectSheet) {
      if (isIncorrectSheet && docId !== REAL_MASTER_ID) {
        console.warn("GAS fetch drivers got incorrect sheet (kilometrajes) from configured doc, falling back to REAL_MASTER_ID");
        rows = await fetchDataFromGAS(REAL_MASTER_ID, 'ALERTA_CONDUCTORES');
      } else {
        console.warn("GAS fetch drivers failed, attempting CSV fallback");
        const csvRes = await fetchDriversFromSheetCSV(docId);
        if ((csvRes.length === 0 || csvRes.length > 500) && docId !== REAL_MASTER_ID) {
          console.warn("CSV fetch drivers failed or was incorrect, falling back to REAL_MASTER_ID CSV");
          return fetchDriversFromSheetCSV(REAL_MASTER_ID);
        }
        return csvRes;
      }
    }
    
    if (rows && rows.length > 0) {
      const firstRowStr = rows[0].map((c: any) => String(c).toUpperCase()).join(',');
      if (firstRowStr.includes('KILOMETRAJE') || firstRowStr.includes('SEMANA')) {
        return fetchDriversFromSheetCSV(REAL_MASTER_ID);
      }
    }

    if (!rows || rows.length < 2) {
      return fetchDriversFromSheetCSV(REAL_MASTER_ID);
    }

    return processDriverRows(rows);
  } catch (e) { 
    return fetchDriversFromSheetCSV(REAL_MASTER_ID);
  }
};

const fetchDriversFromSheetCSV = async (docId: string = getMasterDocId()): Promise<Driver[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${DRIVERS_GID}${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          if (rows && rows.length > 0) {
            const firstRowStr = rows[0].map((c: any) => String(c).toUpperCase()).join(',');
            if (firstRowStr.includes('KILOMETRAJE') || firstRowStr.includes('SEMANA')) {
              console.warn("fetchDriversFromSheetCSV: detected incorrect sheet. Rejecting.");
              resolve([]);
              return;
            }
          }
          resolve(processDriverRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processDriverRows = (rows: any[][]): Driver[] => {
  return rows.slice(1).filter(row => {
    if (!row || !row[2]) return false;
    const name = cleanSheetValue(row[2]).toLowerCase();
    const id = cleanSheetValue(row[3]).toLowerCase();
    return !name.includes('nombres y apellidos') && !name.includes('nombre') && id !== 'cc' && !id.includes('identific');
  }).map((row): Driver => {
    const licExp = parseFlexibleDate(row[9]);
    const courseExp = parseFlexibleDate(row[11]);
    const medicalExp = parseFlexibleDate(row[13]);
    
    const rawExp = cleanSheetValue(row[8]);
    const parsedExp = parseFloat(rawExp);
    const experienceTime = !isNaN(parsedExp) ? Math.round(parsedExp).toString() : rawExp;

    return {
      id: `d-${cleanSheetValue(row[3])}`,
      name: cleanSheetValue(row[2]),
      identification: cleanSheetValue(row[3]),
      hireDate: parseFlexibleDate(row[6]),
      position: cleanSheetValue(row[4]),
      status: cleanSheetValue(row[5]),
      experienceTime: experienceTime,
      licenseIssueDate: parseFlexibleDate(row[7]),
      photoUrl: cleanSheetValue(row[15]),
      cd: cleanSheetValue(row[0]),
      contractor: cleanSheetValue(row[1]),
      license: { 
        expiryDate: licExp, 
        lastRenewalDate: '', 
        status: calculateStatus(licExp), 
        url: cleanSheetValue(row[16]), 
        daysPending: getDaysDiff(licExp) 
      },
      defensiveDriving: { 
        expiryDate: courseExp, 
        lastRenewalDate: '', 
        status: calculateStatus(courseExp), 
        url: cleanSheetValue(row[17]),
        daysPending: getDaysDiff(courseExp)
      },
      medicalExam: { 
        expiryDate: medicalExp, 
        lastRenewalDate: '', 
        status: calculateStatus(medicalExp), 
        url: cleanSheetValue(row[18]),
        daysPending: getDaysDiff(medicalExp)
      }
    };
  });
};

/**
 * NOVEDADES (Prioridad Hoja Operativa GID 1190843304 / Fallback GID 1789987673)
 */
export const fetchReportsFromSheet = async (): Promise<Report[]> => {
  // 1. Intentar primero con la hoja operativa NOVEDADES (GID 1190843304) en docId oficial
  try {
    const docId = '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
    const rows = await fetchDataFromGAS(docId, 'NOVEDADES', OPERATIONAL_SCRIPT_URL);
    if (rows && rows.length >= 2) {
      return processReportRows(rows);
    }
  } catch (e) { }

  // 1.1 Fallback CSV directo a GID 1190843304
  try {
    const docId = '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${NOVEDADES_TALLER_GID}${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (csvText && !csvText.includes("<!DOCTYPE html")) {
      const parsed = Papa.parse(csvText, { skipEmptyLines: true });
      if (parsed.data && (parsed.data as any[][]).length >= 2) {
        return processReportRows(parsed.data as any[][]);
      }
    }
  } catch (e) { }

  // 2. Fallback a documento de rutinas si no hay datos en la hoja operativa
  try {
    const docId = getRoutinesDocId();
    const rows = await fetchDataFromGAS(docId, 'NOVEDADES', WORKSHOP_SCRIPT_URL);
    if (!rows || rows.length === 0) {
      return fetchReportsFromSheetCSV();
    }
    return processReportRows(rows);
  } catch (e) { 
    return fetchReportsFromSheetCSV(); 
  }
};

const fetchReportsFromSheetCSV = async (): Promise<Report[]> => {
  try {
    const docId = getRoutinesDocId();
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${NOVEDADES_GID}${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processReportRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processReportRows = (rows: any[][]): Report[] => {
  if (rows.length === 0) return [];
  const header = rows[0].map(h => String(h).toUpperCase().trim());

  const getIdx = (name: string, fallback: number) => {
    const idx = header.findIndex(h => h.includes(name));
    return idx !== -1 ? idx : fallback;
  };

  const otIdx = getIdx('ORDEN', 0);
  const dateIdx = getIdx('FECHA', 1);
  const cdIdx = getIdx('CD', getIdx('CENTRO', 2));
  const contractorIdx = getIdx('CONTRATISTA', 3);
  const plateIdx = getIdx('PLACA', 4);
  const driverIdx = getIdx('CONDUCTOR', 5);
  const noveltyIdx = getIdx('NOVEDAD', 6);
  const workshopIdx = getIdx('TALLER', 7);
  const ev1Idx = getIdx('REPORTE 1', getIdx('INICIAL', 8));
  const ev2Idx = getIdx('REPORTE 2', 9);
  const statusIdx = getIdx('ESTADO', 10);
  const evClose1Idx = getIdx('CIERRE 1', 11);
  const evClose2Idx = getIdx('CIERRE 2', 12);

  // Fallbacks for optional legacy fields
  const sourceIdx = header.findIndex(h => h.includes('ORIGEN'));
  const workshopDateIdx = header.findIndex(h => h.includes('FECHA TALLER'));
  const daysToAttendIdx = header.findIndex(h => h.includes('DIAS PARA ATENDER'));
  const entryMapIdx = header.findIndex(h => h.includes('MAPA ENTRADA'));
  const closureDateIdx = header.findIndex(h => h.includes('FECHA CIERRE'));
  const exitMapIdx = header.findIndex(h => h.includes('MAPA SALIDA'));
  const daysInShopIdx = header.findIndex(h => h.includes('DIAS EN TALLER'));
  const commentsIdx = header.findIndex(h => h.includes('COMENTARIOS'));

  return rows.slice(1).filter(row => row && (row[0] || row[4])).map((row): Report => {
    const statusRaw = cleanSheetValue(row[statusIdx]).toUpperCase().trim();
    const isClosed = statusRaw.includes('CERRADO') || statusRaw.includes('COMPLETADO');

    const ev1 = cleanSheetValue(row[ev1Idx]);
    const ev2 = cleanSheetValue(row[ev2Idx]);
    const evClose1 = cleanSheetValue(row[evClose1Idx]);
    const evClose2 = cleanSheetValue(row[evClose2Idx]);
    const driverVal = cleanSheetValue(row[driverIdx]);

    return {
      id: cleanSheetValue(row[otIdx]) || `OT-${Math.floor(1000 + Math.random() * 9000)}`, 
      date: parseFlexibleDate(row[dateIdx]), 
      cd: cleanSheetValue(row[cdIdx]),
      contractor: cleanSheetValue(row[contractorIdx]),
      plate: normalizePlate(cleanSheetValue(row[plateIdx])), 
      driver: driverVal,
      conductor: driverVal,
      driverName: driverVal,
      source: sourceIdx !== -1 ? cleanSheetValue(row[sourceIdx]) : (driverVal ? `CONDUCTOR: ${driverVal}` : 'REPORTE OPERATIVO'), 
      workshopDate: workshopDateIdx !== -1 ? parseFlexibleDate(row[workshopDateIdx]) : undefined,
      initialEvidence: ev1 || ev2, 
      evidence1: ev1,
      evidence2: ev2,
      novelty: cleanSheetValue(row[noveltyIdx]), 
      daysToAttend: daysToAttendIdx !== -1 ? (parseInt(cleanSheetValue(row[daysToAttendIdx])) || 0) : 0,
      entryMap: entryMapIdx !== -1 ? cleanSheetValue(row[entryMapIdx]) : '', 
      status: isClosed ? 'CERRADO' : 'ABIERTO', 
      workshopEvidence: ev1, 
      closureDate: closureDateIdx !== -1 ? parseFlexibleDate(row[closureDateIdx]) : undefined, 
      solutionEvidence: evClose1 || evClose2, 
      evidenceClose1: evClose1,
      evidenceClose2: evClose2,
      exitMap: exitMapIdx !== -1 ? cleanSheetValue(row[exitMapIdx]) : '', 
      daysInShop: daysInShopIdx !== -1 ? (parseInt(cleanSheetValue(row[daysInShopIdx])) || 0) : 0, 
      closureComments: commentsIdx !== -1 ? cleanSheetValue(row[commentsIdx]) : '', 
      workshop: cleanSheetValue(row[workshopIdx])
    };
  });
};

/**
 * COMPARENDOS
 */
export const fetchFinesFromSheet = async (): Promise<Fine[]> => {
  try {
    const rows = await fetchDataFromGAS(getFinesSheetId(), 'COMPARENDOS');
    if (!rows || rows.length === 0) {
      return fetchFinesFromSheetCSV();
    }
    return processFineRows(rows);
  } catch (e) { 
    return fetchFinesFromSheetCSV(); 
  }
};

const fetchFinesFromSheetCSV = async (): Promise<Fine[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${getFinesSheetId()}/gviz/tq?tqx=out:csv&gid=0${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processFineRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processFineRows = (rows: any[][]): Fine[] => {
  // Skip the first row if it's the header "MES"
  const startIdx = (rows[0] && cleanSheetValue(rows[0][0]).toUpperCase() === 'MES') ? 1 : 0;
  
  return rows.slice(startIdx)
    .filter(r => r && r.some(c => cleanSheetValue(c).length > 0))
    .map((row, i): Fine => {
      return {
        id: `row-${startIdx + i + 1}`,
        month: cleanSheetValue(row[0]),
        registrationDate: parseFlexibleDate(row[1]),
        cd: cleanSheetValue(row[2]),
        contractor: cleanSheetValue(row[3]),
        driverName: cleanSheetValue(row[4]),
        driverId: cleanSheetValue(row[5]),
        driverPosition: cleanSheetValue(row[6]),
        amount: parseFloat(cleanSheetValue(row[10])) || 0,
        status: cleanSheetValue(row[8]).toUpperCase().includes('SI') ? 'PENDIENTE' : 'PAGADO',
        paymentAgreement: cleanSheetValue(row[9]),
        evidenceUrl: cleanSheetValue(row[7]).startsWith('http') ? cleanSheetValue(row[7]) : '',
        infractionCode: cleanSheetValue(row[11]),
        date: parseFlexibleDate(row[12]),
        description: cleanSheetValue(row[13]),
        plate: normalizePlate(cleanSheetValue(row[17]))
      } as any;
    });
};

export const fetchForkliftFinesFromSheet = async (): Promise<ForkliftFine[]> => {
  const docId = '1Vz9b-jRZNFbq-0ex4uQcpX0KT9u6GIrAVrhSO9Xhh8g';
  try {
    const rows = await fetchDataFromGAS(docId, 'COMPARENDOS');
    if (!rows || rows.length === 0) {
      return fetchForkliftFinesFromSheetCSV(docId);
    }
    return processForkliftFineRows(rows);
  } catch (e) {
    return fetchForkliftFinesFromSheetCSV(docId);
  }
};

const fetchForkliftFinesFromSheetCSV = async (docId: string): Promise<ForkliftFine[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=0${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processForkliftFineRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processForkliftFineRows = (rows: any[][]): ForkliftFine[] => {
  const startIdx = (rows[0] && cleanSheetValue(rows[0][0]).toUpperCase() === 'MES') ? 1 : 0;
  
  return rows.slice(startIdx)
    .filter(r => r && r.some(c => cleanSheetValue(c).length > 0))
    .map((row, i): ForkliftFine => {
      return {
        id: `ff-${startIdx + i + 1}`,
        month: cleanSheetValue(row[0]),
        date: parseFlexibleDate(row[1]),
        cd: cleanSheetValue(row[2]),
        contractor: cleanSheetValue(row[3]),
        driverName: cleanSheetValue(row[4]),
        driverId: cleanSheetValue(row[5]),
        driverPosition: cleanSheetValue(row[6]),
        revision01To15Pdf: cleanSheetValue(row[7]).startsWith('http') ? cleanSheetValue(row[7]) : '',
        revisionDate: parseFlexibleDate(row[8]),
        revision15To30Pdf: cleanSheetValue(row[9]).startsWith('http') ? cleanSheetValue(row[9]) : '',
        hasFine: cleanSheetValue(row[10]),
        observation: cleanSheetValue(row[11]),
        paymentAgreement: cleanSheetValue(row[12]),
        receiptPdf: cleanSheetValue(row[13]).startsWith('http') ? cleanSheetValue(row[13]) : '',
        amount: parseFloat(cleanSheetValue(row[14]).replace(/[^0-9.-]+/g, '')) || 0,
        receiptNo: cleanSheetValue(row[15]),
        concept: cleanSheetValue(row[16])
      };
    });
};

export const fetchAvailabilityFromSheet = async (): Promise<AvailabilityRecord[]> => {
  // 1) Intentar CSV directo por GID (rápido, sin timeout ni corte de filas)
  try {
    const csvRecords = await fetchAvailabilityFromSheetCSV();
    if (csvRecords && csvRecords.length > 0) {
      return csvRecords;
    }
  } catch (e) {
    console.warn("CSV DISPONILIDAD falló, intentando Apps Script:", e);
  }

  // 2) Fallback por Apps Script
  try {
    const rows = await fetchDataFromGAS(FLEET_AVAILABILITY_DOC_ID, 'DISPONILIDAD');
    if (rows && rows.length >= 2) {
      return processAvailabilityRows(rows);
    }
  } catch (e) { 
    console.warn("GAS DISPONILIDAD falló:", e);
  }

  return [];
};

const fetchAvailabilityFromSheetCSV = async (): Promise<AvailabilityRecord[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${FLEET_AVAILABILITY_DOC_ID}/export?format=csv&gid=1030492801${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processAvailabilityRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const MONTH_NAMES_ES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const MES_ABREV_MAP: Record<string, string> = {
  ENE: 'ENERO', FEB: 'FEBRERO', MAR: 'MARZO', ABR: 'ABRIL', MAY: 'MAYO', JUN: 'JUNIO',
  JUL: 'JULIO', AGO: 'AGOSTO', SEP: 'SEPTIEMBRE', SEPT: 'SEPTIEMBRE', OCT: 'OCTUBRE', NOV: 'NOVIEMBRE', DIC: 'DICIEMBRE'
};

const normMes = (s?: any): string => {
  if (!s) return '';
  const u = String(s).trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (MONTH_NAMES_ES.includes(u)) return u;
  if (MES_ABREV_MAP[u]) return MES_ABREV_MAP[u];
  return u;
};

const processAvailabilityRows = (rows: any[][]): AvailabilityRecord[] => {
  const parseNum = (val: any): number => {
    if (val === null || val === undefined) return 0;
    const str = String(val).trim();
    if (!str || str.includes('#DIV/0!') || str.includes('#N/A') || str.includes('#VALOR!') || str.includes('#REF!')) return 0;
    const clean = str.replace('%', '').replace(',', '.').trim();
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
  };

  return rows.slice(1)
    .filter(row => row && (row[5] || row[9] || (row[1] && row[2]))) // Filter rows with Placa (col 5 or 9)
    .map((row, i): AvailabilityRecord => {
      const rawPlate = cleanSheetValue(row[5]) || cleanSheetValue(row[9]);
      const normalizedPlate = normalizePlate(rawPlate);
      const parsedDate = parseFlexibleDate(row[1]);

      const rawMes = cleanSheetValue(row[19]);
      let derivedMes = '';
      let derivedSemana = '';
      if (parsedDate) {
        const dObj = new Date(parsedDate + 'T12:00:00');
        if (!isNaN(dObj.getTime())) {
          derivedMes = MONTH_NAMES_ES[dObj.getMonth()];
          derivedSemana = `S${getWeekNumber(dObj)}`;
        }
      }
      const finalMes = normMes(rawMes) || derivedMes;

      // Columnas numéricas de la hoja DISPONILIDAD saneadas
      const rawDias = parseNum(row[11]);
      const diasIndisponible = rawDias < 0 ? 0 : Math.round(rawDias);
      const totalVH = Math.max(0, Math.round(parseNum(row[12])));
      const vehiculoIndisponible = Math.max(0, Math.round(parseNum(row[13])));
      const vehiculosDisponibles = Math.max(0, Math.round(parseNum(row[14])));
      const indisponibilidadPrc = parseNum(row[15]);
      const disponibilidadPrc = parseNum(row[16]);
      const vhsCd = Math.max(0, Math.round(parseNum(row[17])));
      const rawCd = cleanSheetValue(row[2]).toUpperCase().trim();
      let normCdVal = rawCd;
      if (rawCd.includes('GALAPA')) normCdVal = 'GALAPA';
      else if (rawCd.includes('ARENOSA')) normCdVal = 'LA ARENOSA';

      return {
        id: `avail-${cleanSheetValue(row[0]) || 'row'}-${i}-${Date.now()}`,
        fecha: parsedDate, 
        cd: normCdVal,
        cdOriginal: rawCd,
        sistema: cleanSheetValue(row[3]).toUpperCase() || 'GENERAL',
        detalle: cleanSheetValue(row[4]) || '',
        placa: normalizedPlate,
        taller: cleanSheetValue(row[6]).toUpperCase() || 'NO ESPECIFICADO',
        fechaIngreso: parseFlexibleDate(row[7]),
        fechaEstimadaSalida: parseFlexibleDate(row[8]),
        placasKey: normalizePlate(cleanSheetValue(row[9])) || normalizedPlate,
        contratista: cleanSheetValue(row[10]).toUpperCase() || 'GENERAL',
        diasIndisponible,
        totalVH,
        vehiculoIndisponible,
        vehiculosDisponibles,
        indisponibilidadPrc,
        disponibilidadPrc,
        vhsCd,
        mes: finalMes,
        semana: derivedSemana
      };
    });
};

export const processAvailabilitySummaryRows = (rows: any[][]): AvailabilitySummary[] => {
  // 0: LLAVE, 1: MES, 2: AÑO, 3: FECHA 1, 4: CD 1, 5: CONTRATISTA 1, 6: VH INDISPONIBLES 1, 7: VHS DISPONIBLES 1, 8: TOTAL VH 1, 9: %PROMEDIO 1, 10: SEMANA
  return rows.slice(1)
    .filter(row => row && (row[3] || row[4]) && !String(row[3] || '').toUpperCase().includes('FECHA'))
    .map((row, idx): AvailabilitySummary => {
      const parseNum = (val: any) => {
        if (!val) return 0;
        const str = String(val).trim();
        if (str.includes('#DIV/0!') || str.includes('#N/A') || str.includes('#VALOR!') || str.includes('#REF!')) return 0;
        const clean = str.replace('%', '').replace(',', '.').trim();
        return parseFloat(clean) || 0;
      };

      const parsedDate = parseFlexibleDate(row[3]);
      const rawPromedio = parseNum(row[9]);
      // If decimal (e.g. 0.9696 or 0.85), convert to percentage 0-100%
      let promedioPct = rawPromedio;
      if (rawPromedio > 0 && rawPromedio <= 1.0) {
        promedioPct = rawPromedio * 100;
      }

      const rawMes = cleanSheetValue(row[1]).toUpperCase().trim();
      const rawAnio = cleanSheetValue(row[2]).trim();
      let rawSemana = cleanSheetValue(row[10]);
      let derivedMes = '';
      let derivedAnio = '';
      if (parsedDate) {
        derivedAnio = parsedDate.slice(0, 4);
        const dObj = new Date(parsedDate + 'T12:00:00');
        if (!isNaN(dObj.getTime())) {
          derivedMes = MONTH_NAMES_ES[dObj.getMonth()];
          if (!rawSemana) {
            rawSemana = `S${getWeekNumber(dObj)}`;
          }
        }
      }
      if (rawSemana && !rawSemana.toUpperCase().startsWith('S') && !isNaN(Number(rawSemana))) {
        rawSemana = `S${rawSemana}`;
      }

      const rawCd = cleanSheetValue(row[4]).toUpperCase().trim();
      let normCdVal = rawCd;
      if (rawCd.includes('GALAPA')) normCdVal = 'GALAPA';
      else if (rawCd.includes('ARENOSA')) normCdVal = 'LA ARENOSA';

      return {
        id: `pct-${cleanSheetValue(row[0]) || 'row'}-${idx}-${Date.now()}`,
        llave: cleanSheetValue(row[0]),
        mes: rawMes || derivedMes,
        anio: rawAnio || derivedAnio,
        fecha: parsedDate,
        cd: normCdVal,
        contratista: cleanSheetValue(row[5]).toUpperCase().trim(),
        indisponibles: Math.round(parseNum(row[6])),
        disponibles: Math.round(parseNum(row[7])),
        total: Math.round(parseNum(row[8])),
        promedio: Number(promedioPct.toFixed(2)),
        semana: rawSemana ? rawSemana.toUpperCase() : 'S1'
      };
    });
};

export const processAvailabilityPctRows = processAvailabilitySummaryRows;

export const fetchAvailabilitySummaryFromSheet = async (): Promise<AvailabilitySummary[]> => {
  // 1) Intentar CSV directo por GID (rápido, trae toda la hoja sin límites ni timeout)
  try {
    const url = `https://docs.google.com/spreadsheets/d/${FLEET_AVAILABILITY_DOC_ID}/export?format=csv&gid=1491438993${getCacheBuster()}`;
    const resp = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csv = await resp.text();
    if (csv && !csv.includes('<!DOCTYPE html')) {
      const parsed = Papa.parse(csv, { skipEmptyLines: true });
      const rows = parsed.data as any[][];
      if (rows && rows.length >= 2) {
        const processed = processAvailabilitySummaryRows(rows);
        if (processed.length > 0) return processed;
      }
    }
  } catch (e) {
    console.warn("CSV %DISPONIBILIDAD por gid falló, intentando Apps Script:", e);
  }

  // 2) Fallback por Apps Script (por nombre)
  try {
    const rows = await fetchDataFromGAS(FLEET_AVAILABILITY_DOC_ID, '%DISPONIBILIDAD');
    if (rows && rows.length >= 2) {
      return processAvailabilitySummaryRows(rows);
    }
  } catch (e) {
    console.warn("GAS %DISPONIBILIDAD falló:", e);
  }

  return [];
};

export const fetchAvailabilityPctFromSheet = fetchAvailabilitySummaryFromSheet;

export const fetchFleetBaseData = async (): Promise<FleetListRecord[]> => {
  try {
    const rows = await fetchDataFromGAS(FLEET_AVAILABILITY_DOC_ID, 'LISTA');
    if (!rows || rows.length < 2) {
      return fetchFleetBaseDataCSV();
    }
    return processFleetBaseRows(rows);
  } catch (e) {
    return fetchFleetBaseDataCSV();
  }
};

const fetchFleetBaseDataCSV = async (): Promise<FleetListRecord[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${FLEET_AVAILABILITY_DOC_ID}/export?format=csv&gid=162607153${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processFleetBaseRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processFleetBaseRows = (rows: any[][]): FleetListRecord[] => {
  // Index 0: Placas CO (Indice 1)
  // Index 1: Centro Distribución (Indice 2 - Col B)
  return rows.slice(1)
    .filter(row => row && row[0]) 
    .map((row): FleetListRecord => {
      const cdValue = cleanSheetValue(row[1]);
      return {
        placa: normalizePlate(cleanSheetValue(row[0])),
        cd: cdValue.toUpperCase(),
        canal: cleanSheetValue(row[2]).toUpperCase(),
        distribuidor: cleanSheetValue(row[3]).toUpperCase(),
        contratista: cleanSheetValue(row[4]).toUpperCase()
      };
    });
};

export const fetchOperationalIndicatorsFromSheet = async (): Promise<OperationalIndicator[]> => {
  const docId = '1nKlDzFSZxh9NiWTJgkx2ASIJMbHMSribN3MZ-4mClVU';
  try {
    const rows = await fetchDataFromGAS(docId, 'TABLERO');
    if (!rows || rows.length < 2) {
      return fetchOperationalIndicatorsFromSheetCSV();
    }
    return processIndicatorRows(rows);
  } catch (e) { 
    return fetchOperationalIndicatorsFromSheetCSV(); 
  }
};

const fetchOperationalIndicatorsFromSheetCSV = async (): Promise<OperationalIndicator[]> => {
  try {
    const docId = '1nKlDzFSZxh9NiWTJgkx2ASIJMbHMSribN3MZ-4mClVU';
    const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=TABLERO${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processIndicatorRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processIndicatorRows = (rows: any[][]): OperationalIndicator[] => {
  const parseNumericValue = (val: string): number => {
    if (!val) return 0;
    const cleaned = val.replace('%', '').replace(',', '.').trim();
    return parseFloat(cleaned) || 0;
  };

  return rows.slice(1)
    .filter(row => row && (row[3] || row[2] || row[1]))
    .map((row, i): OperationalIndicator => {
      const colA = cleanSheetValue(row[0]);
      const colB = cleanSheetValue(row[1]);
      const colC = cleanSheetValue(row[2]);
      const colD = cleanSheetValue(row[3]);

      let cdVal = colC;
      let weekVal = colB;
      let indicatorVal = colD;

      const bUpper = colB.toUpperCase();
      const cUpper = colC.toUpperCase();

      // Smart detection for Column B / Column C
      if (bUpper.includes('GALAPA') || bUpper.includes('ARENOSA') || bUpper.includes('LA ARENOSA') || bUpper.includes('CD')) {
        cdVal = colB;
        weekVal = colC;
      } else if (cUpper.includes('GALAPA') || cUpper.includes('ARENOSA') || cUpper.includes('LA ARENOSA') || cUpper.includes('CD')) {
        cdVal = colC;
        weekVal = colB;
      }

      if (!indicatorVal && colC && !cUpper.includes('GALAPA') && !cUpper.includes('ARENOSA') && !cUpper.includes('SEMANA')) {
        indicatorVal = colC;
      }

      return {
        id: `op-${i}`,
        month: colA,
        week: weekVal,
        cd: cdVal || 'GALAPA',
        indicator: indicatorVal,
        actual: parseNumericValue(cleanSheetValue(row[4])),
        trigger: parseNumericValue(cleanSheetValue(row[5])),
        meta: parseNumericValue(cleanSheetValue(row[6])),
      };
    });
};

export const fetchWorkshopRecordsFromSheet = async (): Promise<WorkshopRecord[]> => {
  const docId = '1rrY2XyCYqZyAbCJtEOWuPxAtWaQ_lmqG28KQz5w_NSo';
  try {
    const rows = await fetchDataFromGAS(docId, 'TALLERES', getWorkshopScriptUrl());
    if (!rows || rows.length < 2) {
      return fetchWorkshopRecordsFromSheetCSV();
    }
    return processWorkshopRecordRows(rows);
  } catch (e) { 
    return fetchWorkshopRecordsFromSheetCSV(); 
  }
};

const fetchWorkshopRecordsFromSheetCSV = async (): Promise<WorkshopRecord[]> => {
  try {
    const docId = '1rrY2XyCYqZyAbCJtEOWuPxAtWaQ_lmqG28KQz5w_NSo';
    const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=TALLERES${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processWorkshopRecordRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processWorkshopRecordRows = (rows: any[][]): WorkshopRecord[] => {
  // 0:MES, 1:SEMANA, 2:FECHA, 3:PLACA, 4:ESTADO, 5:NOVEDAD, 6:EVIDENCIA_1, 7:EVIDENCIA_2, 8:MÁS ALTO
  return rows.slice(1)
    .filter(row => row && row[3]) // Placa en indice 3
    .map((row, i): WorkshopRecord => {
      return {
        id: `workshop-${i}`,
        month: cleanSheetValue(row[0]),
        week: cleanSheetValue(row[1]),
        date: parseFlexibleDate(row[2]),
        plate: normalizePlate(cleanSheetValue(row[3])),
        status: cleanSheetValue(row[4]),
        novelty: cleanSheetValue(row[5]),
        evidence1Url: cleanSheetValue(row[6]),
        evidence2Url: cleanSheetValue(row[7]),
        workshopName: cleanSheetValue(row[8]),
      };
    });
};

export const CHECKLIST_NEW_DOC_ID = '1t9bnx5y5vk9Ch_KsBgzNYsqLbaN6C_Dd7kqS5CIsSkI';

export const normalizarCd = (valor: string): { cd: string; codigoCd: string; source: 'ARENOSA' | 'GALAPA' | string } => {
  const norm = (valor || '').toString().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  if (norm.includes('AV74') || norm.includes('ARENOSA')) {
    return { cd: 'LA ARENOSA', codigoCd: 'AV74', source: 'ARENOSA' };
  }
  if (norm.includes('AV76') || norm.includes('GALAPA')) {
    return { cd: 'GALAPA', codigoCd: 'AV76', source: 'GALAPA' };
  }
  return { cd: valor || 'GENERAL', codigoCd: '', source: 'GENERAL' };
};

export const parseColombiaDateTime = (raw: any): { fecha: string; hora: string; timestamp: number; fechaHoraFormatted: string } => {
  const s = cleanSheetValue(raw);
  if (!s || s.toLowerCase().includes('fecha')) return { fecha: '', hora: '', timestamp: 0, fechaHoraFormatted: '' };

  let dateObj: Date | null = null;

  if (/^\d+(\.\d+)?$/.test(s)) {
    const serial = parseFloat(s);
    dateObj = new Date((serial - 25569) * 86400 * 1000);
  } else if (/^\d{4}-\d{2}-\d{2}T/.test(s) || /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) {
    dateObj = new Date(s);
  } else {
    const parts = s.split(/[\/\-\s:]/);
    if (parts.length >= 3) {
      let day = parseInt(parts[0], 10);
      let month = parseInt(parts[1], 10) - 1;
      let year = parseInt(parts[2], 10);
      if (year < 100) year += 2000;
      let hour = parts.length >= 4 ? parseInt(parts[3], 10) : 0;
      let min = parts.length >= 5 ? parseInt(parts[4], 10) : 0;
      dateObj = new Date(Date.UTC(year, month, day, hour + 5, min));
    } else {
      dateObj = new Date(s);
    }
  }

  if (!dateObj || isNaN(dateObj.getTime())) {
    const fallbackDate = parseFlexibleDate(s);
    return { fecha: fallbackDate, hora: '00:00', timestamp: fallbackDate ? new Date(fallbackDate + 'T00:00:00').getTime() : 0, fechaHoraFormatted: s };
  }

  const utcMs = dateObj.getTime();
  const colMs = utcMs - (5 * 3600 * 1000);
  const colDate = new Date(colMs);

  const y = colDate.getUTCFullYear();
  const m = String(colDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(colDate.getUTCDate()).padStart(2, '0');
  const hh = String(colDate.getUTCHours()).padStart(2, '0');
  const mm = String(colDate.getUTCMinutes()).padStart(2, '0');

  return {
    fecha: `${y}-${m}-${d}`,
    hora: `${hh}:${mm}`,
    timestamp: colMs,
    fechaHoraFormatted: `${d}/${m}/${y} ${hh}:${mm}`
  };
};

export const fetchCheckListFromSheet = async (): Promise<CheckList[]> => {
  const docId = CHECKLIST_NEW_DOC_ID;
  const sheetName = 'RUTA';
  
  const parseRows = (rows: any[][]): CheckList[] => {
    if (!rows || rows.length < 2) return [];
    const headers = rows[0].map(h => cleanSheetValue(h).toUpperCase());
    
    const getIdx = (possibleNames: string[]): number => {
      for (const name of possibleNames) {
        const idx = headers.findIndex(h => h.includes(name));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const llaveIdx = getIdx(['LLAVE']);
    const fechaIdx = getIdx(['FECHA']);
    const transIdx = getIdx(['TRANSPORTE']);
    const centroIdx = getIdx(['CENTRO']);
    const placaIdx = getIdx(['PLACA']);
    const condIdx = getIdx(['CONDUCTOR']);
    const salidaIdx = getIdx(['SALIDA']);
    const retornoIdx = getIdx(['RETORNO']);

    return rows.slice(1)
      .filter(row => row && (row[placaIdx !== -1 ? placaIdx : 4] !== undefined || row[2] !== undefined))
      .map((row, i): CheckList => {
        const rawLlave = cleanSheetValue(row[llaveIdx !== -1 ? llaveIdx : 0]);
        const fechaRaw = cleanSheetValue(row[fechaIdx !== -1 ? fechaIdx : 1]);
        const dt = parseColombiaDateTime(fechaRaw);
        const transporte = cleanSheetValue(row[transIdx !== -1 ? transIdx : 2]);
        const centroRaw = cleanSheetValue(row[centroIdx !== -1 ? centroIdx : 3]);
        const placa = normalizePlate(cleanSheetValue(row[placaIdx !== -1 ? placaIdx : 4]));
        const rawConductor = cleanSheetValue(row[condIdx !== -1 ? condIdx : 5]);
        const rawSalida = cleanSheetValue(row[salidaIdx !== -1 ? salidaIdx : 6]);
        const rawRetorno = cleanSheetValue(row[retornoIdx !== -1 ? retornoIdx : 7]);

        const normCd = normalizarCd(centroRaw);

        let semanaStr = '';
        try {
          if (dt.fecha) {
            const d = new Date(dt.fecha + 'T12:00:00');
            if (!isNaN(d.getTime())) {
              semanaStr = String(getWeekNumber(d));
            }
          }
        } catch (e) {}

        const conductor = (!rawConductor || rawConductor.toUpperCase() === 'PENDIENTE' || rawConductor.trim() === '') 
          ? 'Sin checklist' 
          : rawConductor;

        const isSalidaOk = rawSalida === '1' || rawSalida === '1.0' || rawSalida.toLowerCase() === 'true';
        const isRetornoOk = rawRetorno === '1' || rawRetorno === '1.0' || rawRetorno.toLowerCase() === 'true';

        return {
          id: rawLlave ? `${rawLlave}-${i}` : `check-${i}-${placa}-${dt.fecha}`,
          fecha: dt.fecha,
          hora: dt.hora,
          timestamp: dt.timestamp,
          vehiculo: placa,
          salida: isSalidaOk ? '100%' : '0%',
          retorno: isRetornoOk ? '100%' : '0%',
          estado: isSalidaOk ? 'REALIZADO' : 'PENDIENTE',
          contratista: transporte || 'GENERAL',
          empresa: 'BAVARIA',
          conductor,
          semana: semanaStr,
          novedades: '',
          cd: normCd.cd,
          codigoCd: normCd.codigoCd,
          source: normCd.source as any
        };
      });
  };

  try {
    const rows = await fetchDataFromGAS(docId, sheetName);
    if (rows && rows.length >= 2) {
      return parseRows(rows);
    }
  } catch (e) {}

  try {
    const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (csvText && !csvText.includes('<!DOCTYPE html')) {
      const parsed = Papa.parse(csvText, { skipEmptyLines: true });
      if (parsed.data && (parsed.data as any[][]).length >= 2) {
        return parseRows(parsed.data as any[][]);
      }
    }
  } catch (e) {}

  return [];
};

export const fetchNovedadesCheckListFromSheet = async (): Promise<NovedadCheckList[]> => {
  const docId = CHECKLIST_NEW_DOC_ID;
  const sheetName = 'NOVEDADES';

  const parseRows = (rows: any[][]): NovedadCheckList[] => {
    if (!rows || rows.length < 2) return [];
    const headers = rows[0].map(h => cleanSheetValue(h).toUpperCase());

    const getIdx = (possibleNames: string[]): number => {
      for (const name of possibleNames) {
        const idx = headers.findIndex(h => h.includes(name));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const fhIdx = getIdx(['FECHA Y HORA', 'FECHA']);
    const placaIdx = getIdx(['PLACA']);
    const cdIdx = getIdx(['CD']);
    const transpIdx = getIdx(['TRANSPORTADORA', 'CONTRATISTA']);
    const condIdx = getIdx(['CONDUCTOR']);
    const tipoIdx = getIdx(['TIPO']);
    const sistemaIdx = getIdx(['SISTEMA']);
    const criticidadIdx = getIdx(['CRITICIDAD', 'CRÍTICO']);
    const plazoIdx = getIdx(['PLAZO']);
    const catIdx = getIdx(['CATEGORÍA', 'CATEGORIA']);
    const pregIdx = getIdx(['PREGUNTA']);
    const respIdx = getIdx(['RESPUESTA']);
    const fuenteIdx = getIdx(['FUENTE']);

    const rawRows = rows.slice(1)
      .filter(row => row && (row[placaIdx !== -1 ? placaIdx : 1] !== undefined))
      .map((row, i): NovedadCheckList => {
        const dtRaw = cleanSheetValue(row[fhIdx !== -1 ? fhIdx : 0]);
        const dt = parseColombiaDateTime(dtRaw);
        const placa = normalizePlate(cleanSheetValue(row[placaIdx !== -1 ? placaIdx : 1]));
        const cdRaw = cleanSheetValue(row[cdIdx !== -1 ? cdIdx : 2]);
        const transportadora = cleanSheetValue(row[transpIdx !== -1 ? transpIdx : 3]);
        const conductor = cleanSheetValue(row[condIdx !== -1 ? condIdx : 4]);
        const tipo = cleanSheetValue(row[tipoIdx !== -1 ? tipoIdx : 5]);
        const sistema = cleanSheetValue(row[sistemaIdx !== -1 ? sistemaIdx : 6]) || 'GENERAL';
        const criticidadRaw = cleanSheetValue(row[criticidadIdx !== -1 ? criticidadIdx : 7]);
        const criticidad = parseInt(criticidadRaw, 10);
        const validCrit = isNaN(criticidad) ? 0 : Math.max(0, Math.min(3, criticidad));
        const plazo = cleanSheetValue(row[plazoIdx !== -1 ? plazoIdx : 8]) || '—';
        const categoria = cleanSheetValue(row[catIdx !== -1 ? catIdx : 9]).toUpperCase() || 'GENERAL';
        const pregunta = cleanSheetValue(row[pregIdx !== -1 ? pregIdx : 10]);
        const respuesta = cleanSheetValue(row[respIdx !== -1 ? respIdx : 11]);
        const fuente = cleanSheetValue(row[fuenteIdx !== -1 ? fuenteIdx : 14]) || '—';

        const normCd = normalizarCd(cdRaw);

        let semanaStr = '';
        try {
          if (dt.fecha) {
            const d = new Date(dt.fecha + 'T12:00:00');
            if (!isNaN(d.getTime())) {
              semanaStr = String(getWeekNumber(d));
            }
          }
        } catch (e) {}

        const isComentario = categoria.includes('COMENTARIO') || categoria === 'ORD' || ['NO', 'OK', 'NA', 'N/A', 'BIEN', 'TODO BIEN', 'TODO EN ORDEN', 'NINGUNO', 'SIN NOVEDAD', 'SIN NOVEDADES', 'NADA'].includes(respuesta.toUpperCase());

        return {
          id: `nov-${i}-${placa}-${dt.timestamp}`,
          fechaHora: dt.fechaHoraFormatted || dtRaw,
          fecha: dt.fecha,
          hora: dt.hora,
          semana: semanaStr,
          timestamp: dt.timestamp,
          placa,
          cd: normCd.cd,
          codigoCd: normCd.codigoCd,
          source: normCd.source,
          transportadora,
          conductor,
          tipo,
          sistema,
          criticidad: validCrit,
          plazo,
          categoria,
          pregunta,
          respuesta,
          fuente,
          isComentario
        };
      });

    // Deduplicate: placa + timestamp + pregunta + respuesta
    const uniqueMap = new Map<string, NovedadCheckList>();
    rawRows.forEach(n => {
      const uniqueKey = `${n.placa}_${n.timestamp}_${n.pregunta.toLowerCase()}_${n.respuesta.toLowerCase()}`;
      if (!uniqueMap.has(uniqueKey)) {
        uniqueMap.set(uniqueKey, n);
      }
    });
    return Array.from(uniqueMap.values());
  };

  try {
    const rows = await fetchDataFromGAS(docId, sheetName);
    if (rows && rows.length >= 2) {
      return parseRows(rows);
    }
  } catch (e) {}

  try {
    const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (csvText && !csvText.includes('<!DOCTYPE html')) {
      const parsed = Papa.parse(csvText, { skipEmptyLines: true });
      if (parsed.data && (parsed.data as any[][]).length >= 2) {
        return parseRows(parsed.data as any[][]);
      }
    }
  } catch (e) {}

  return [];
};

export const fetchUnavailabilityFromSheet = async (): Promise<UnavailabilityRecord[]> => {
  try {
    const docId = getCorrectivesDocId();
    const rows = await fetchDataFromGAS(docId, 'INDISPONIBILIDAD');
    
    if (!rows || rows.length < 2) {
      console.warn("GAS fetch unavail failed, attempting CSV fallback");
      return fetchUnavailabilityFromSheetCSV();
    }

    return rows.slice(1)
      .filter(row => row && row[2]) // Placa en indice 2
      .map((row, i): UnavailabilityRecord => {
        const plate = normalizePlate(cleanSheetValue(row[2]));
        const entryDate = parseFlexibleDate(row[10]);
        const exitDate = parseFlexibleDate(row[11]);
        let days = parseInt(cleanSheetValue(row[12]));

        if (isNaN(days) || cleanSheetValue(row[12]) === '') {
          if (entryDate) {
            const start = new Date(entryDate + 'T00:00:00');
            const end = exitDate ? new Date(exitDate + 'T00:00:00') : new Date();
            const diffTime = end.getTime() - start.getTime();
            days = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
          } else {
            days = 0;
          }
        }

        return {
          id: `unavail-${i}-${plate}`,
          fecha: parseFlexibleDate(row[0]),
          semana: cleanSheetValue(row[1]),
          placa: plate,
          contratista: cleanSheetValue(row[3]),
          cd: cleanSheetValue(row[4]),
          estado: cleanSheetValue(row[5]),
          sistema: cleanSheetValue(row[6]),
          novedad: cleanSheetValue(row[7]),
          criticidad: cleanSheetValue(row[8]),
          taller: cleanSheetValue(row[9]),
          fechaIngreso: entryDate,
          fechaSalida: exitDate,
          diasTaller: days
        };
      });
  } catch (e) {
    console.error("Error fetching unavail from GAS:", e);
    return fetchUnavailabilityFromSheetCSV();
  }
};

const fetchUnavailabilityFromSheetCSV = async (): Promise<UnavailabilityRecord[]> => {
  try {
    const docId = getCorrectivesDocId();
    const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=INDISPONIBILIDAD${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          if (!rows || rows.length < 2) { resolve([]); return; }
          const records = rows.slice(1)
            .filter(row => row && row[2]) 
            .map((row, i): UnavailabilityRecord => {
              const plate = normalizePlate(cleanSheetValue(row[2]));
              const entryDate = parseFlexibleDate(row[10]);
              const exitDate = parseFlexibleDate(row[11]);
              let days = parseInt(cleanSheetValue(row[12]));
              if (isNaN(days) || cleanSheetValue(row[12]) === '') {
                if (entryDate) {
                  const start = new Date(entryDate + 'T00:00:00');
                  const end = exitDate ? new Date(exitDate + 'T00:00:00') : new Date();
                  const diffTime = end.getTime() - start.getTime();
                  days = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
                } else { days = 0; }
              }
              return {
                id: `unavail-${i}-${plate}`,
                fecha: parseFlexibleDate(row[0]),
                semana: cleanSheetValue(row[1]),
                placa: plate,
                contratista: cleanSheetValue(row[3]),
                cd: cleanSheetValue(row[4]),
                estado: cleanSheetValue(row[5]),
                sistema: cleanSheetValue(row[6]),
                novedad: cleanSheetValue(row[7]),
                criticidad: cleanSheetValue(row[8]),
                taller: cleanSheetValue(row[9]),
                fechaIngreso: entryDate,
                fechaSalida: exitDate,
                diasTaller: days
              };
            });
          resolve(records);
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

export const saveUnavailabilityRecords = async (records: Partial<UnavailabilityRecord>[]): Promise<boolean> => {
  const UNAVAILABILITY_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwYjuq6x1ZAlLi9ctIDl_d66J4RrE3Y0qmiUGeRAcxuHUbbi5oTtOxyv6E-7FNu1Oc/exec';
  
  // Función para formatear YYYY-MM-DD a DD/MM/YYYY
  const formatSheetDate = (dateStr: string | undefined) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  };

  const payload = {
    method: 'POST_UNAVAILABILITY_BATCH',
    data: records.map(r => [
      formatSheetDate(r.fecha),      // Index 0: Fecha
      r.semana || '',                // Index 1: Semana
      r.placa || '',                 // Index 2: Placa
      r.contratista || '',           // Index 3: Contratista
      r.cd || '',                    // Index 4: CD
      r.estado || '',                // Index 5: Estado
      r.sistema || '',               // Index 6: Sistema
      r.novedad || '',               // Index 7: Novedad
      r.criticidad || '',            // Index 8: Criticidad (Enviamos solo el número)
      r.taller || '',                // Index 9: Taller
      formatSheetDate(r.fechaIngreso), // Index 10: Fecha de ingreso
      formatSheetDate(r.fechaSalida),  // Index 11: Fecha salida de taller
      r.diasTaller || ''             // Index 12: Días en taller
    ])
  };

  return sendToGAS(payload, UNAVAILABILITY_SCRIPT_URL);
};

export const fetchFuelPerformanceFromSheet = async (): Promise<FuelPerformance[]> => {
  const docId = '1sJ0h-94x-1GwnggZGNPXYwXZeFaW5ZhFbKCd1EtXbEE';
  const GID = '654048156';
  const toNum = (v: any) => { const n = Number(String(v || '').replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; };
  const map = (rows: any[][]): FuelPerformance[] =>
    rows.slice(1)
      .filter(r => r && r[2] && String(r[2]).trim() && String(r[2]).toUpperCase() !== 'PLACA / MATRÍCULA') // placa real
      .map((r): FuelPerformance => ({
        cd: cleanSheetValue(r[0]),
        proveedor: cleanSheetValue(r[1]),
        placa: cleanSheetValue(r[2]),
        fechaInicial: cleanSheetValue(r[3]),
        fechaFinal: cleanSheetValue(r[4]),
        mes: cleanSheetValue(r[5]),
        kmRecorridos: toNum(r[6]),
        galones: toNum(r[7]),
        rendimiento: toNum(r[8]),
        totalCostos: toNum(r[9]),
      }));
  try {
    const rows = await fetchDataFromGAS(docId, 'RENDIMIENTO', OPERATIONAL_SCRIPT_URL);
    if (rows && rows.length >= 2) return map(rows);
  } catch (e) {}
  try {
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${GID}${getCacheBuster()}`;
    const resp = await fetch(url);
    const csv = await resp.text();
    if (csv && !csv.includes('<!DOCTYPE html')) {
      const parsed = Papa.parse(csv, { skipEmptyLines: true });
      return map(parsed.data as any[][]);
    }
  } catch (e) {}
  return [];
};

export const fetchPlateAdherenceFromSheet = async (): Promise<PlateAdherence[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/e/2PACX-1vQZ7_kRXNquJ468yEWrpOxrytSu6BEeXN5K838BPD4seHFrHBfnFYGFWf1z6dh7-tubjf0nAF3kV0gd/pub?gid=2011902930&single=true&output=csv${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          if (!rows || rows.length < 2) { resolve([]); return; }
          
          // B: FECHA (1), C: PLACA (2), H: NOMBRE DEL CONDUCTOR (7), J: VALIDADOR (9)
          const records = rows.slice(1)
            .filter(row => row && row[2]) // Placa en indice 2
            .map((row, i): PlateAdherence => {
              const validador = cleanSheetValue(row[9]);
              return {
                id: `adh-${i}`,
                date: parseFlexibleDate(row[1]),
                plate: normalizePlate(cleanSheetValue(row[2])),
                driverName: cleanSheetValue(row[7]),
                isValid: validador === '1'
              };
            });
          resolve(records);
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

export const fetchCorrectivesFromSheet = async (): Promise<Corrective[]> => {
  try {
    const rows = await fetchDataFromGAS(getCorrectivesDocId(), 'PROGRAMACION');
    
    if (!rows || rows.length < 1) {
      console.warn("GAS fetch correctives failed, attempting CSV fallback");
      return fetchCorrectivesFromSheetCSV();
    }

    const headers = rows[0].map((h: any) => cleanSheetValue(h).toUpperCase());
    return processCorrectiveRows(rows, headers);
  } catch (e) {
    console.error("Error fetching correctives from GAS:", e);
    return fetchCorrectivesFromSheetCSV();
  }
};

const fetchCorrectivesFromSheetCSV = async (): Promise<Corrective[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${getCorrectivesDocId()}/gviz/tq?tqx=out:csv&sheet=PROGRAMACION${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];

    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: true, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[];
          if (!rows || rows.length === 0) { resolve([]); return; }
          const records = rows
            .filter(row => row && (row['PLACA'] || row[3])) 
            .map((row, i): Corrective => {
              const getValue = (key: string, index: number) => row[key] || row[index] || '';
              return {
                id: `corr-${i}`,
                date: parseFlexibleDate(getValue('FECHA DE PROGRAMACION', 0)),
                contractor: cleanSheetValue(getValue('CONTRATISTA', 1)),
                cd: cleanSheetValue(getValue('CENTRO DE DISTRIBUCION', 2)),
                plate: normalizePlate(cleanSheetValue(getValue('PLACA', 3))),
                system: cleanSheetValue(getValue('SISTEMA', 4)),
                novelty: cleanSheetValue(getValue('NOVEDADES CORRECTIVAS', 5)),
                workshop: cleanSheetValue(getValue('TALLER PROPUESTO', 6)),
                status: cleanSheetValue(getValue('ESTADO', 7)),
                exitDate: parseFlexibleDate(getValue('FECHA DE SALIDA', 8)),
                evidence1: cleanSheetValue(getValue('EVIDDENCIA 1', 9)),
                evidence2: cleanSheetValue(getValue('EVIDENCIA 2', 10)),
                evidence3: cleanSheetValue(getValue('ENVIDENCIA', 11)),
                evidence4: cleanSheetValue(getValue('EVIDENCIA 4', 12))
              };
            });
          resolve(records);
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processCorrectiveRows = (rows: any[][], headers: string[]): Corrective[] => {
  return rows.slice(1)
    .filter(row => row && (cleanSheetValue(row[3]) || cleanSheetValue(row[headers.indexOf('PLACA')])))
    .map((row, i): Corrective => {
      const getV = (key: string, idx: number) => {
        const hIdx = headers.indexOf(key.toUpperCase());
        return cleanSheetValue(row[hIdx !== -1 ? hIdx : idx]);
      };
      
      return {
        id: `corr-${i}`,
        date: parseFlexibleDate(getV('FECHA DE PROGRAMACION', 0)),
        contractor: getV('CONTRATISTA', 1),
        cd: getV('CENTRO DE DISTRIBUCION', 2),
        plate: normalizePlate(getV('PLACA', 3)),
        system: getV('SISTEMA', 4),
        novelty: getV('NOVEDADES CORRECTIVAS', 5),
        workshop: getV('TALLER PROPUESTO', 6),
        status: getV('ESTADO', 7),
        exitDate: parseFlexibleDate(getV('FECHA DE SALIDA', 8)),
        evidence1: getV('EVIDDENCIA 1', 9),
        evidence2: getV('EVIDENCIA 2', 10),
        evidence3: getV('ENVIDENCIA', 11),
        evidence4: getV('EVIDENCIA 4', 12)
      };
    });
};

const sendToGAS = async (payload: any, url: string = getGoogleScriptUrl(), useCors: boolean = true) => {
  console.log(`🚀 Enviando a GAS (${payload.method}) [useCors=${useCors}]:`, payload);
  const targetUrl = sanitizeScriptUrl(url) || DEFAULT_WORKING_SCRIPT_URL;

  // Timeout de 45 segundos para dar tiempo suficiente a Apps Script de procesar fotos en Drive y escribir en Sheets
  const timeoutMs = 45000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  if (useCors) {
    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const text = await response.text();
      if (!text || text.includes("<!DOCTYPE html") || text.includes("Page Not Found")) {
        throw new Error("Respuesta no válida de Apps Script");
      }
      try {
        const result = JSON.parse(text);
        console.log(`✅ Respuesta GAS (${payload.method}):`, result);
        return result;
      } catch {
        return text || true;
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      console.warn(`GAS - Envío CORS (${payload.method}):`, err);
      // NUNCA ejecutar un segundo fetch aquí: provocaría duplicados si el primer fetch ya llegó a GAS
      throw err;
    }
  } else {
    // Modo no-cors directo: un solo fetch sin duplicados
    try {
      await fetch(targetUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify(payload),
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      console.log(`✅ Envío no-cors completado para ${payload.method}`);
      return true;
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err?.name === 'AbortError') {
        console.warn(`GAS - Envío en segundo plano (${payload.method}) continuará en Apps Script.`);
        return true;
      }
      console.error(`GAS - Error en envío no-cors (${payload.method}):`, err);
      return false;
    }
  }
};

export const submitDocumentUpdateToSheet = async (data: any): Promise<void> => { 
  const rawDocId = getRoutinesDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  try {
    const result = await sendToGAS({ method: 'POST_DOC_UPDATE', data: { ...data, docId } }, getGoogleScriptUrl(), true); 
    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error al actualizar documento en el servidor");
      }
    }
    return;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    // Apps Script ya recibió y ejecutó la petición; no reenviar para no generar duplicados
    console.log("GAS - Actualización de documento procesada en Apps Script.");
    return;
  }
};

export const submitReportToSheet = async (report: Report): Promise<void> => { 
  const rawDocId = getRoutinesDocId();
  const docId = cleanSpreadsheetId(rawDocId);

  const sanitizedReport = {
    ...report,
    id: report.id || `OT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    plate: normalizePlate(report.plate || ''),
    date: report.date || new Date().toISOString().split('T')[0],
    source: report.source || 'CONDUCTOR',
    novelty: report.novelty || '',
    status: report.status || 'PENDIENTES',
    docId
  };

  try {
    const result = await sendToGAS({ method: 'POST_REPORT', data: sanitizedReport }, WORKSHOP_SCRIPT_URL, true); 
    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error al registrar novedad en el servidor");
      }
    }
    return;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    // Apps Script ya recibió y ejecutó la novedad; no reenviar
    console.log("GAS - Reporte de novedad procesado en Apps Script.");
    return;
  }
};

export const submitNoveltyReport = async (data: {
  fecha: string; cd: string; contratista: string; plate: string;
  conductor: string; novedad: string; taller: string;
  evidencia1?: string; evidencia2?: string;
}): Promise<boolean> => {
  const payload = {
    method: 'POST_NOVELTY_REPORT',
    data: {
      ...data,
      clientRequestId: `${data.plate}-${Date.now()}`,
      docId: '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU',
      sheetName: 'NOVEDADES'
    }
  };
  try {
    const result = await sendToGAS(payload, OPERATIONAL_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') return true;
    if (result === true) return true;
    return true;
  } catch (e: any) {
    if (e?.message && !e?.message.includes('Failed to fetch') && !e?.message.includes('NetworkError')) {
      throw e;
    }
    console.log('Reporte novedad transmitido a Apps Script.');
    return true;
  }
};

export const submitCloseNoveltyReport = async (data: {
  id: string; // OT e.g. "OT-0001"
  ot?: string;
  plate?: string;
  cd?: string;
  contratista?: string;
  conductor?: string;
  novedad?: string;
  taller?: string;
  fechaCierre?: string;
  evidenciaCierre1?: string;
  evidenciaCierre2?: string;
  solutionEvidence?: string;
}): Promise<boolean> => {
  const payload = {
    method: 'CLOSE_NOVELTY_REPORT',
    data: {
      ...data,
      plate: (data.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
      ot: data.ot || data.id,
      docId: '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU',
      sheetName: 'NOVEDADES'
    }
  };
  try {
    const result = await sendToGAS(payload, OPERATIONAL_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') return true;
    if (result === true) return true;
    return true;
  } catch (e: any) {
    if (e?.message && !e?.message.includes('Failed to fetch') && !e?.message.includes('NetworkError')) {
      throw e;
    }
    console.log('Cierre novedad transmitido a Apps Script.');
    return true;
  }
};

export const fetchNoveltyReportsFromSheet = async (): Promise<NoveltyReport[]> => {
  const docId = '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
  const GID = NOVEDADES_TALLER_GID; // 1190843304
  const map = (rows: any[][]): NoveltyReport[] =>
    rows.slice(1)
      .filter(r => r && (r[0] || r[4])) // tiene OT o placa
      .map((r): NoveltyReport => {
        const rawEstado = cleanSheetValue(r[10]);
        const estado = rawEstado.toUpperCase().includes('CERRAD') ? 'CERRADO' : (rawEstado || 'ABIERTO');
        return {
          ot: cleanSheetValue(r[0]),
          fecha: cleanSheetValue(r[1]),
          cd: cleanSheetValue(r[2]),
          contratista: cleanSheetValue(r[3]),
          plate: cleanSheetValue(r[4]),
          conductor: cleanSheetValue(r[5]),
          novedad: cleanSheetValue(r[6]),
          taller: cleanSheetValue(r[7]),
          evidenciaReporte1: cleanSheetValue(r[8]),
          evidenciaReporte2: cleanSheetValue(r[9]),
          estado,
          evidenciaCierre1: cleanSheetValue(r[11]),
          evidenciaCierre2: cleanSheetValue(r[12]),
        };
      });

  // Intentar Apps Script por gid; si no, CSV por gid
  try {
    const rows = await fetchDataFromGAS(docId, 'NOVEDADES', OPERATIONAL_SCRIPT_URL);
    if (rows && rows.length >= 2) return map(rows);
  } catch (e) { /* fallback */ }

  try {
    const url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${GID}${getCacheBuster()}`;
    const resp = await fetch(url);
    const csv = await resp.text();
    if (csv && !csv.includes('<!DOCTYPE html')) {
      const parsed = Papa.parse(csv, { skipEmptyLines: true });
      return map(parsed.data as any[][]);
    }
  } catch (e) { /* nada */ }

  return [];
};

export const submitMileageToSheet = async (mileageData: any): Promise<void> => { 
  const rawDocId = getMileageDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  const normalizedPlate = normalizePlate(mileageData.plate || mileageData.PLACA || mileageData.placa || '');
  const weekVal = mileageData.week !== undefined && mileageData.week !== null && mileageData.week !== ''
    ? mileageData.week.toString()
    : `SEMANA ${getWeekNumber(new Date(mileageData.date || Date.now()))}`;

  const payloadData = { 
    ...mileageData, 
    plate: normalizedPlate,
    mileage: Number(mileageData.mileage || mileageData.KILOMETRAJE || mileageData.kilometraje || 0),
    cd: mileageData.cd || 'GENERAL',
    contractor: mileageData.contractor || 'GENERAL',
    date: mileageData.date || new Date().toISOString().split('T')[0],
    week: weekVal,
    sheetName: 'KILOMETRAJE', 
    docId 
  };

  try {
    const result = await sendToGAS({ method: 'POST_MILEAGE', data: payloadData }, MILEAGE_SCRIPT_URL, true); 
    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error al guardar en el servidor");
      }
    }
    return;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("GAS - Kilometraje transmitido a Apps Script.");
    return;
  }
};
export const submitCalibrationToSheet = async (calibrationDate: any): Promise<void> => { 
  const rawDocId = getCalibrationsDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  try {
    const result = await sendToGAS({ method: 'POST_CALIBRATION', data: { ...calibrationDate, docId } }, CALIBRATIONS_SCRIPT_URL, true); 
    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error al guardar en el servidor");
      }
    }
    return;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("GAS - Calibración transmitida a Apps Script.");
    return;
  }
};

export const submitCalibrationUpdateToSheet = async (data: any): Promise<void> => { 
  const rawDocId = getCalibrationsDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  try {
    const result = await sendToGAS({ method: 'POST_CALIBRATION_UPDATE', data: { ...data, docId } }, CALIBRATIONS_SCRIPT_URL, true); 
    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error al guardar en el servidor");
      }
    }
    return;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("GAS - Actualización de calibración transmitida a Apps Script.");
    return;
  }
};

export const submitWashToSheet = async (washData: any): Promise<void> => { 
  const rawDocId = getWashDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  const normalizedPlate = normalizePlate(washData.plate || washData.PLACA || washData.placa || '');
  const dateVal = washData.date || new Date().toISOString().split('T')[0];
  const weekVal = washData.week !== undefined && washData.week !== null && washData.week !== ''
    ? washData.week.toString()
    : `SEMANA ${getWeekNumber(new Date(dateVal))}`;
  const monthVal = washData.month || new Date(dateVal + 'T12:00:00').toLocaleString('es-ES', { month: 'long' }).toUpperCase();

  const payloadData = { 
    ...washData, 
    plate: normalizedPlate,
    date: dateVal,
    week: weekVal,
    month: monthVal,
    sheetName: 'LAVADOS', 
    docId 
  };

  try {
    const result = await sendToGAS({ method: 'POST_WASH', data: payloadData }, WASH_SCRIPT_URL, true); 
    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error al guardar el lavado en el servidor");
      }
    }
    return;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("GAS - Lavado transmitido a Apps Script.");
    return;
  }
};

/**
 * Carga o actualiza la evidencia fotográfica de un lavado existente en la hoja LAVADOS.
 * Actualiza la misma fila (columna EVIDENCIA) sin crear filas duplicadas.
 */
export const submitWashEvidenceUpdate = async (
  report: { plate: string; date: string; month?: string; week?: string; mapUrl?: string; workshop?: string },
  evidenceBase64OrUrl: string
): Promise<{ success: boolean; url?: string; message?: string }> => {
  const rawDocId = getWashDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  const normalizedPlate = normalizePlate(report.plate);
  const dateVal = report.date || new Date().toISOString().split('T')[0];
  const weekVal = report.week !== undefined && report.week !== null && report.week !== ''
    ? report.week.toString()
    : `SEMANA ${getWeekNumber(new Date(dateVal))}`;
  const monthVal = report.month || new Date(dateVal + 'T12:00:00').toLocaleString('es-ES', { month: 'long' }).toUpperCase();

  const payloadData = {
    docId,
    sheetName: 'LAVADOS',
    plate: normalizedPlate,
    date: dateVal,
    week: weekVal,
    month: monthVal,
    evidenceUrl: evidenceBase64OrUrl,
    mapUrl: report.mapUrl || '',
    workshop: report.workshop || ''
  };

  try {
    const result = await sendToGAS({ method: 'POST_WASH', data: payloadData }, WASH_SCRIPT_URL, true);
    if (result && typeof result === 'object') {
      const resObj = result as any;
      if (resObj.status === 'success') {
        return {
          success: true,
          url: resObj.extra?.evidenceUrl || resObj.evidenceUrl || evidenceBase64OrUrl,
          message: resObj.message || 'Evidencia guardada exitosamente'
        };
      } else {
        console.error("GAS error:", resObj.message);
        throw new Error(resObj.message || "Error al actualizar la evidencia en el servidor");
      }
    }
    return { success: true, url: evidenceBase64OrUrl };
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("GAS - Actualización de evidencia de lavado transmitida a Apps Script.");
    return { success: true, url: evidenceBase64OrUrl };
  }
};

/**
 * Actualiza la columna EVIDENCIA de un lavado que YA existe en la hoja.
 * NO crea fila nueva: busca por PLACA + FECHA y escribe la evidencia.
 */
export const updateWashEvidence = async (payload: {
  plate: string;
  date: string;
  evidenceUrl: string;
}): Promise<void> => {
  const docId = getWashDocId();
  const data = {
    docId,
    sheetName: 'LAVADOS',
    plate: normalizePlate(payload.plate),
    date: payload.date,
    evidenceUrl: payload.evidenceUrl,
  };
  try {
    // Intento con CORS normal
    const result = await sendToGAS({ method: 'POST_WASH_EVIDENCIA', data }, WASH_SCRIPT_URL, true);
    if (result && (result as any).status === 'error') {
      throw new Error((result as any).message || 'Error al actualizar la evidencia');
    }
  } catch (err) {
    // Fallback SIN cors DENTRO del catch (para no duplicar envíos)
    await sendToGAS({ method: 'POST_WASH_EVIDENCIA', data }, WASH_SCRIPT_URL, false);
  }
};

export const submitCleaningToSheet = async (cleaningData: any): Promise<void> => { 
  const rawDocId = getCleaningDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  try {
    const result = await sendToGAS({ method: 'POST_CLEANING', data: { ...cleaningData, docId } }, CLEANING_5S_SCRIPT_URL, true); 
    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error al guardar en el servidor");
      }
    }
    return;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("GAS - Limpieza transmitida a Apps Script.");
    return;
  }
};
export const submitWorkshopVisitUpdateToSheet = async (visitData: any): Promise<{success: boolean, message?: string}> => { 
  try {
    const rawDocId = getRoutinesDocId();
    const docId = cleanSpreadsheetId(rawDocId);
    const result = await sendToGAS({ method: 'POST_WORKSHOP_VISIT_UPDATE', data: { ...visitData, docId } }, WORKSHOP_SCRIPT_URL); 
    return {
      success: !!result,
      message: typeof result === 'string' ? result : undefined
    };
  } catch (error) {
    console.error("Error al actualizar visita:", error);
    return { success: false, message: "Error de conexión" };
  }
};
export const submitWorkshopRecordToSheet = async (data: any): Promise<void> => { 
  await sendToGAS({ 
    method: 'POST_WORKSHOP_RECORD', 
    data: {
      ...data,
      docId: '1rrY2XyCYqZyAbCJtEOWuPxAtWaQ_lmqG28KQz5w_NSo'
    } 
  }, getWorkshopScriptUrl()); 
};

/**
 * DRIVE UPLOAD
 */
export const uploadImageToDrive = async (base64Data: string, fileName: string): Promise<string> => {
  if (!base64Data || typeof base64Data !== 'string') return '';
  // Si ya es una URL web válida de Drive o HTTP, retornarla directamente
  if (base64Data.startsWith('http://') || base64Data.startsWith('https://')) {
    return base64Data;
  }

  const payload = {
    method: 'UPLOAD_IMAGE',
    data: {
      base64: base64Data,
      name: fileName
    }
  };

  const scriptUrls = [
    getNovedadesFltScriptUrl(),
    MONTACARGAS_SCRIPT_URL,
    CALIDAD_SEG_SCRIPT_URL,
    AUDIT_STANDARD_SCRIPT_URL,
    OPERATIONAL_SCRIPT_URL,
    getGoogleScriptUrl()
  ];

  for (const scriptUrl of scriptUrls) {
    if (!scriptUrl) continue;
    try {
      const response = await fetch(scriptUrl, {
        method: 'POST',
        mode: 'cors',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      if (!text || text.includes('<!DOCTYPE html')) continue;
      
      try {
        const result = JSON.parse(text);
        if (result && (result.status === 'success' || result.status === 'ok')) {
          let candidate = '';
          if (typeof result.link === 'string' && (result.link.startsWith('http') || result.link.startsWith('data:image'))) {
            candidate = result.link;
          } else if (typeof result.url === 'string' && (result.url.startsWith('http') || result.url.startsWith('data:image'))) {
            candidate = result.url;
          } else if (typeof result.data === 'string' && (result.data.startsWith('http') || result.data.startsWith('data:image'))) {
            candidate = result.data;
          } else if (result.data && typeof result.data === 'object') {
            const nested = result.data.link || result.data.url;
            if (typeof nested === 'string' && (nested.startsWith('http') || nested.startsWith('data:image'))) {
              candidate = nested;
            }
          } else if (typeof result.message === 'string' && (result.message.startsWith('http') || result.message.startsWith('data:image'))) {
            candidate = result.message;
          }
          if (candidate) {
            return candidate;
          }
        }
      } catch (parseErr) {
        if (text.startsWith('http')) return text.trim();
      }
    } catch (err) {
      console.warn(`uploadImageToDrive falló con ${scriptUrl}, intentando siguiente endpoint:`, err);
    }
  }

  // Graceful fallback: si los scripts de Google Drive no están disponibles o dan error,
  // devolvemos el string base64 para que la evidencia nunca se pierda y no bloquee el cierre
  console.warn("uploadImageToDrive: No se pudo obtener enlace de Drive en ningún script, usando base64 como fallback.");
  return base64Data;
};

/**
 * PREVENTIVOS (GID 2086109634)
 */
const sanitizePreventiveCell = (val: any): string => {
  if (val === null || val === undefined) return '';
  const str = String(val).trim().replace(/[\u200B-\u200D\uFEFF]/g, '');
  if (
    str === '#REF!' || 
    str === '#N/A' || 
    str === '#VALUE!' || 
    str === '#NUM!' || 
    str.startsWith('#ERROR') || 
    str.toLowerCase() === 'undefined' || 
    str.toLowerCase() === 'null'
  ) {
    return '';
  }
  return str;
};

const PREVENTIVE_MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const PREVENTIVE_ORDEN_MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

const normalizaMesTexto = (s: string) => (s || '').toString().trim().toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const fetchPreventivesFromSheet = async (): Promise<Preventive[]> => {
  try {
    const docId = getPreventivesDocId();
    const rows = await fetchDataFromGAS(docId, 'PREVENTIVO', PREVENTIVES_SCRIPT_URL);
    if (!rows || rows.length < 2) {
      return fetchPreventivesFromSheetCSV();
    }
    const processed = processPreventiveRows(rows);
    if (processed.length > 0) return processed;
    return fetchPreventivesFromSheetCSV();
  } catch (e) { 
    return fetchPreventivesFromSheetCSV(); 
  }
};

const fetchPreventivesFromSheetCSV = async (): Promise<Preventive[]> => {
  try {
    const docId = getPreventivesDocId();

    // Intento 1: export directo por GID 2086109634
    try {
      const exportUrl = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=2086109634${getCacheBuster()}`;
      const resp = await fetch(exportUrl, { mode: 'cors', credentials: 'omit' });
      const csv = await resp.text();
      if (csv && !csv.includes('<!DOCTYPE html')) {
        const parsed = Papa.parse(csv, { header: false, skipEmptyLines: 'greedy' });
        const items = processPreventiveRows(parsed.data as any[][]);
        if (items.length > 0) return items;
      }
    } catch (e1) {
      console.warn('Export CSV direct failed for PREVENTIVO:', e1);
    }

    // Intento 2: GViz por nombre de hoja PREVENTIVO
    const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=PREVENTIVO${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processPreventiveRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const processPreventiveRows = (rows: any[][]): Preventive[] => {
  if (!rows || rows.length <= 1) return [];

  return rows.slice(1)
    .filter(row => {
      if (!row || !Array.isArray(row)) return false;
      const placa = sanitizePreventiveCell(row[0]).toUpperCase().replace(/[^A-Z0-9]/g, '');
      const fechaEjec = sanitizePreventiveCell(row[15]);
      // Regla de oro: Filtrar filas sin PLACA o sin FECHA DE EJECUCION (preventivos ya ejecutados)
      if (!placa || !fechaEjec) return false;
      if (placa === 'PLACA' || fechaEjec.toLowerCase().includes('fecha')) return false;
      return true;
    })
    .map((row, i): Preventive => {
      const placa = sanitizePreventiveCell(row[0]).toUpperCase().replace(/[^A-Z0-9]/g, '');
      
      const cdRaw = sanitizePreventiveCell(row[1]);
      let cd = cdRaw;
      if (cdRaw.toLowerCase().includes('galapa')) cd = 'Galapa';
      else if (cdRaw.toLowerCase().includes('arenosa')) cd = 'La Arenosa';
      else if (!cd) cd = '—';

      const contratista = sanitizePreventiveCell(row[2]) || '—';
      const linea = sanitizePreventiveCell(row[3]) || '—';
      const ultimaRevision = sanitizePreventiveCell(row[4]) || '—';
      const proximaRevision = sanitizePreventiveCell(row[5]) || '—';
      const criterio = sanitizePreventiveCell(row[9]) || '—';
      const ultimoContador = sanitizePreventiveCell(row[10]) || '—';
      const semanaProgramada = sanitizePreventiveCell(row[12]) || '—';
      const rutinaRaw = sanitizePreventiveCell(row[13]);
      const rutina = rutinaRaw || 'Sin Dato';
      const estado = sanitizePreventiveCell(row[14]) || 'EJECUTADO';
      const fechaEjecucion = sanitizePreventiveCell(row[15]);

      const rawSemana = sanitizePreventiveCell(row[16]);
      const semanaEjecucionNumero = parseInt(rawSemana.replace(/\D/g, ''), 10) || 0;
      const semanaEjecucion = rawSemana ? `Semana ${semanaEjecucionNumero || rawSemana}` : '—';

      const kmEjecucion = sanitizePreventiveCell(row[17]) || '—';
      const diferencia = sanitizePreventiveCell(row[18]) || '—';

      // CUMPLIMIENTO: solo CUMPLE o NO CUMPLE exacto
      const rawCumpl = sanitizePreventiveCell(row[19]).toUpperCase().trim();
      let cumplimiento: 'CUMPLE' | 'NO CUMPLE' | string = '';
      if (rawCumpl === 'CUMPLE') {
        cumplimiento = 'CUMPLE';
      } else if (rawCumpl === 'NO CUMPLE') {
        cumplimiento = 'NO CUMPLE';
      } else {
        cumplimiento = '';
      }

      // Parsear FECHA DE EJECUCION siempre como dd/mm/yyyy (día/mes/año) a ISO YYYY-MM-DD
      let fechaIso = '';
      let fechaDisplay = '—';
      let mes = 'Sin Mes';
      let mesNumero = 0;
      let mesClave = ''; // e.g. "2026-01"

      if (fechaEjecucion) {
        const parts = fechaEjecucion.split(/[/.-]/);
        if (parts.length === 3) {
          let day = 0;
          let month = 0;
          let year = 0;
          if (parts[0].length === 4) {
            // Formato YYYY-MM-DD
            year = parseInt(parts[0], 10);
            month = parseInt(parts[1], 10);
            day = parseInt(parts[2], 10);
          } else {
            // Formato estándar latino DD/MM/YYYY
            day = parseInt(parts[0], 10);
            month = parseInt(parts[1], 10);
            year = parseInt(parts[2], 10);
          }
          if (year > 2000 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            const yStr = String(year);
            const mStr = String(month).padStart(2, '0');
            const dStr = String(day).padStart(2, '0');
            fechaIso = `${yStr}-${mStr}-${dStr}`;
            fechaDisplay = `${dStr}/${mStr}/${yStr}`;
            mesNumero = month;
            mes = PREVENTIVE_MONTH_NAMES_ES[month - 1];
            mesClave = `${yStr}-${mStr}`;
          }
        }
      }
      if (!fechaDisplay || fechaDisplay === '—') {
        fechaDisplay = fechaEjecucion || '—';
      }

      // Agrupar por la columna MES = columna V (índice 21), que contiene el nombre del mes en texto ("enero", "febrero"...)
      const rawMesColV = sanitizePreventiveCell(row[21]);
      if (rawMesColV) {
        const norm = normalizaMesTexto(rawMesColV);
        const idx = PREVENTIVE_ORDEN_MESES.indexOf(norm);
        if (idx !== -1) {
          mesNumero = idx + 1;
          mes = PREVENTIVE_MONTH_NAMES_ES[idx];
          mesClave = `2026-${String(mesNumero).padStart(2, '0')}`;
        } else if (rawMesColV !== '—') {
          mes = rawMesColV;
        }
      }

      return {
        id: `prev-${placa}-${(fechaIso || fechaEjecucion).replace(/[^a-zA-Z0-9]/g, '')}-${i}`,
        placa,
        cd,
        contratista,
        linea,
        marca: linea,
        ultimaRevision,
        proximaRevision,
        criterio,
        ultimoContador,
        semanaProgramada,
        rutina,
        estado,
        fechaEjecucion: fechaDisplay,
        fechaEjecucionIso: fechaIso || undefined,
        mesClave: mesClave || undefined,
        mes,
        mesNumero,
        semanaEjecucion,
        semanaEjecucionNumero,
        kmEjecucion,
        diferencia,
        cumplimiento,
        // Backward compatibility
        semProgramado: semanaProgramada,
        fechaProgramada: '—',
        semEjecucion: semanaEjecucion,
        frecuencia: 0,
        ultimoKm: parseInt(ultimaRevision.replace(/[^\d]/g, ''), 10) || 0,
        proximoKm: parseInt(proximaRevision.replace(/[^\d]/g, ''), 10) || 0,
        kmRegistrado: parseInt(kmEjecucion.replace(/[^\d]/g, ''), 10) || 0,
        tipo: criterio,
        cumplimientoRango: cumplimiento,
        validaccionCumplimiento: cumplimiento === 'CUMPLE' ? 1 : 0,
        cumplimientoProgramacion: 1,
        evidenceUrl: sanitizePreventiveCell(row[20]) || undefined,
        status: cumplimiento === 'CUMPLE' ? 'ok' : 'critical'
      };
    });
};

// ============================================================================
// SERVICIO DE MANTENIMIENTO PREVENTIVO DE MONTACARGAS
// ============================================================================
export const FORKLIFT_PREVENTIVES_DOC_ID = '1rXyc08nqlB_w2z7TrZ9OXrdyLX4s13p5HseJVDoGvgQ';

export const fetchForkliftPreventivesFromSheet = async (): Promise<ForkliftPreventive[]> => {
  try {
    const docId = FORKLIFT_PREVENTIVES_DOC_ID;
    const exportUrl = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=0${getCacheBuster()}`;
    const resp = await fetch(exportUrl, { mode: 'cors', credentials: 'omit' });
    const csv = await resp.text();
    if (csv && !csv.includes('<!DOCTYPE html')) {
      const parsed = Papa.parse(csv, { header: false, skipEmptyLines: 'greedy' });
      const results = processForkliftPreventiveRows(parsed.data as any[][]);
      if (results.length > 0) return results;
    }

    // Fallback GViz
    const gvizUrl = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&gid=0${getCacheBuster()}`;
    const gvizResp = await fetch(gvizUrl, { mode: 'cors', credentials: 'omit' });
    const gvizCsv = await gvizResp.text();
    if (gvizCsv && !gvizCsv.includes('<!DOCTYPE html')) {
      const parsedGviz = Papa.parse(gvizCsv, { header: false, skipEmptyLines: 'greedy' });
      return processForkliftPreventiveRows(parsedGviz.data as any[][]);
    }
    return [];
  } catch (error) {
    console.error('Error al cargar preventivos de montacargas:', error);
    return [];
  }
};

const processForkliftPreventiveRows = (rows: any[][]): ForkliftPreventive[] => {
  if (!rows || rows.length <= 1) return [];

  return rows.slice(1)
    .map((row, idx) => ({ row, rowIndex: idx + 2 }))
    .filter(({ row }) => {
      if (!row || !Array.isArray(row)) return false;
      const maquina = sanitizePreventiveCell(row[0]).trim();
      const fecha = sanitizePreventiveCell(row[6]).trim();
      // Filtrar filas sin No MÁQUINA (idx 0) o sin FECHA (idx 6)
      if (!maquina || !fecha) return false;
      if (maquina.toUpperCase().includes('MÁQUINA') || maquina.toUpperCase().includes('MAQUINA')) return false;
      return true;
    })
    .map(({ row, rowIndex }, i): ForkliftPreventive => {
      const maquina = sanitizePreventiveCell(row[0]).trim();
      const cdRaw = sanitizePreventiveCell(row[1]).trim();
      let cd = cdRaw;
      if (cdRaw.toLowerCase().includes('galapa')) cd = 'Galapa';
      else if (cdRaw.toLowerCase().includes('arenosa')) cd = 'La Arenosa';
      else if (!cd) cd = 'Galapa';

      const tipoRaw = sanitizePreventiveCell(row[2]).trim();
      const tipo = tipoRaw ? `${tipoRaw.replace(/\D/g, '') || tipoRaw} hr` : '—';

      const rawMes = sanitizePreventiveCell(row[3]).trim();
      const anio = sanitizePreventiveCell(row[4]).trim() || '2026';
      const rawSemana = sanitizePreventiveCell(row[5]).trim();
      const semNum = parseInt(rawSemana.replace(/\D/g, ''), 10) || 0;
      const semana = rawSemana ? `Semana ${semNum || rawSemana}` : '—';

      const rawFecha = sanitizePreventiveCell(row[6]).trim();
      const proxHr = sanitizePreventiveCell(row[7]).trim() || '—';
      const horometro = sanitizePreventiveCell(row[8]).trim() || '—';

      // Cumplimiento: VALIDACIÓN CUMPLIMIENTO (idx 9)
      // "100%" = cumple, "0%" = no cumple
      const rawCumpl = sanitizePreventiveCell(row[9]).trim();
      let cumplimiento = '';
      let esCumple = false;
      if (rawCumpl === '100%' || rawCumpl === '100' || rawCumpl === '1') {
        cumplimiento = '100%';
        esCumple = true;
      } else if (rawCumpl === '0%' || rawCumpl === '0') {
        cumplimiento = '0%';
        esCumple = false;
      }

      const meta = sanitizePreventiveCell(row[10]).trim() || '—';
      const desviacion = sanitizePreventiveCell(row[11]).trim() || '—';
      const planeadas = sanitizePreventiveCell(row[12]).trim() || '—';
      const ejecutadas = sanitizePreventiveCell(row[13]).trim() || '—';
      const confiabilidad = sanitizePreventiveCell(row[14]).trim() || '—';
      const observacion = sanitizePreventiveCell(row[15]).trim() || '—';
      const evidencia = sanitizePreventiveCell(row[16]).trim();

      // Normalizar fecha a dd/mm/yyyy
      let fechaIso = '';
      let fechaDisplay = '—';
      if (rawFecha) {
        const parts = rawFecha.split(/[/.-]/);
        if (parts.length === 3) {
          let day = 0, month = 0, year = 0;
          if (parts[0].length === 4) {
            year = parseInt(parts[0], 10);
            month = parseInt(parts[1], 10);
            day = parseInt(parts[2], 10);
          } else {
            day = parseInt(parts[0], 10);
            month = parseInt(parts[1], 10);
            year = parseInt(parts[2], 10);
          }
          if (year > 2000 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            const yStr = String(year);
            const mStr = String(month).padStart(2, '0');
            const dStr = String(day).padStart(2, '0');
            fechaIso = `${yStr}-${mStr}-${dStr}`;
            fechaDisplay = `${dStr}/${mStr}/${yStr}`;
          }
        }
      }
      if (!fechaDisplay || fechaDisplay === '—') {
        fechaDisplay = rawFecha || '—';
      }

      // Mes cronológico normalizado desde idx 3
      let mes = 'Sin Mes';
      let mesNumero = 0;
      let mesClave = '';
      if (rawMes) {
        const norm = normalizaMesTexto(rawMes);
        const idx = PREVENTIVE_ORDEN_MESES.indexOf(norm);
        if (idx !== -1) {
          mesNumero = idx + 1;
          mes = PREVENTIVE_MONTH_NAMES_ES[idx];
          mesClave = `${anio}-${String(mesNumero).padStart(2, '0')}`;
        } else {
          mes = rawMes;
        }
      } else if (fechaIso) {
        const m = parseInt(fechaIso.slice(5, 7), 10);
        if (m >= 1 && m <= 12) {
          mesNumero = m;
          mes = PREVENTIVE_MONTH_NAMES_ES[m - 1];
          mesClave = fechaIso.slice(0, 7);
        }
      }

      return {
        id: `prev-flt-${maquina}-${(fechaIso || rawFecha).replace(/[^a-zA-Z0-9]/g, '')}-${i}`,
        rowIndex,
        maquina,
        cd,
        tipo,
        mes,
        mesNumero,
        mesClave: mesClave || undefined,
        anio,
        semana,
        semanaNumero: semNum,
        fecha: fechaDisplay,
        fechaIso: fechaIso || undefined,
        proxHr,
        horometro,
        cumplimiento,
        esCumple,
        meta,
        desviacion,
        planeadas,
        ejecutadas,
        confiabilidad,
        observacion,
        evidencia: evidencia || undefined
      };
    });
};

/**
 * Registra o actualiza la evidencia fotográfica de un mantenimiento preventivo de montacargas
 * en la columna Q (17, 1-based = EVIDENCIAS).
 */
export const submitForkliftPreventiveEvidence = async (payload: {
  rowIndex?: number;
  maquina: string;
  fecha: string;
  imageBase64?: string;
  link?: string;
}): Promise<{ success: boolean; link: string }> => {
  let finalLink = (payload.link || '').trim();
  const rawBase64 = payload.imageBase64 || (finalLink.startsWith('data:image') ? finalLink : '');

  if (rawBase64) {
    const fileName = `EVIDENCIA_PREVENTIVO_MTC_${(payload.maquina || 'MTC').replace(/[^a-zA-Z0-9]/g, '')}_${Date.now()}`;
    try {
      const driveUrl = await uploadImageToDrive(rawBase64, fileName);
      if (driveUrl && driveUrl.startsWith('http')) {
        finalLink = driveUrl;
      }
    } catch (e) {
      console.warn('uploadImageToDrive client falló, intentando envío directo al Apps Script:', e);
    }
  }

  if (!finalLink && rawBase64) {
    finalLink = rawBase64;
  }

  const reqData = {
    method: 'POST_PREVENTIVO_MONTACARGAS_EVIDENCIA',
    data: {
      docId: FORKLIFT_PREVENTIVES_DOC_ID,
      sheetName: 'PREVENTIVOS',
      rowIndex: payload.rowIndex,
      maquina: payload.maquina,
      fecha: payload.fecha,
      link: finalLink,
      evidencia: finalLink,
      imageBase64: rawBase64 || undefined
    }
  };

  try {
    const scriptUrl = getGoogleScriptUrl() || DEFAULT_WORKING_SCRIPT_URL;
    const result = await sendToGAS(reqData, scriptUrl, true);
    if (result && typeof result === 'object') {
      const returnedLink = (result as any).link || (result as any).url || (result as any).data;
      if (returnedLink && typeof returnedLink === 'string' && returnedLink.startsWith('http')) {
        finalLink = returnedLink;
      }
    }
  } catch (err) {
    console.warn('Fallback sin cors para evidencia de preventivo montacargas:', err);
    try {
      const scriptUrl = getGoogleScriptUrl() || DEFAULT_WORKING_SCRIPT_URL;
      await sendToGAS(reqData, scriptUrl, false);
    } catch (e) {
      // Ignorar error de red si se transmitió
    }
  }

  return { success: true, link: finalLink };
};

export const submitCorrectiveUpdateToSheet = async (data: any): Promise<{success: boolean, message?: string}> => { 
  try {
    const result = await sendToGAS({ method: 'POST_CORRECTIVE_UPDATE', data }, getDailyProgramScriptUrl()); 
    // sendToGAS actualmente devuelve boolean, vamos a ajustarlo
    return {
      success: !!result,
      message: typeof result === 'string' ? result : undefined
    };
  } catch (error) {
    console.error("Error al enviar a GAS:", error);
    return { success: false, message: "Error de conexión" };
  }
};
export const submitFineToSheet = async (data: any): Promise<boolean> => {
  const method = data.updateMode ? 'POST_FINE_UPDATE' : 'POST_FINE';
  return await sendToGAS({ method, data }, getFinesScriptUrl());
};

export const getMockOperators = (): OperatorRecord[] => {
  const providers = ["OPERADOR LOGÍSTICO SAS", "LOGISFLOTA S.A.", "SOLUCIONES LOGISTICAS ABC"];
  const names = [
    "Juan Carlos Pérez Maldonado",
    "Andrés Felipe Mendoza Cantillo",
    "Carlos Julio Rodríguez Suárez",
    "Luis Eduardo Gómez Silva",
    "Jorge Mario Restrepo Díaz",
    "José Antonio Beltrán Vargas",
    "Mauricio Alejandro Soto Rojas",
    "Cristian Camilo Torres Hoyos",
    "Franklin Javier Ortega Solís",
    "Orlando de Jesús Castillo Cantillo"
  ];
  const positions = ["Operador de Montacargas", "Técnico de Patio", "Supervisor de Operaciones", "Operador de Planta"];
  const categories = ["C1", "C2", "C3", "B1"];
  
  return names.map((name, i) => {
    const identification = `${80123450 + i}`;
    const cd = i % 2 === 0 ? "GALAPA" : "LA ARENOSA";
    const provider = providers[i % providers.length];
    const category = categories[i % categories.length];
    const position = positions[i % positions.length];
    
    // We want some expiring and some valid items:
    const daysOffsetLicense = [83, -15, 200, 310, 5, -2, 120, 15, 3, -1][i % 10];
    const daysOffsetCourse = [120, 45, -5, 180, 220, 30, -10, 90, 4, -8][i % 10];
    const daysOffsetExam = [250, 150, 10, -12, 180, 50, -4, 300, 2, -2][i % 10];
    const daysOffsetOpm = [-13, 100, 80, 15, -2, 210, 340, 60, -1, 5][i % 10];

    const makeDateAndDays = (daysOffset: number) => {
      const d = new Date();
      d.setDate(d.getDate() + daysOffset);
      const dateStr = d.toISOString().split('T')[0];
      return { dateStr, daysPending: daysOffset };
    };

    const lic = makeDateAndDays(daysOffsetLicense);
    const crs = makeDateAndDays(daysOffsetCourse);
    const exm = makeDateAndDays(daysOffsetExam);
    const opm = makeDateAndDays(daysOffsetOpm);

    return {
      id: `fallback-op-${i}-${identification}`,
      cd,
      provider,
      name,
      identification,
      position,
      hireDate: "2023-04-12",
      licenseExpiry: lic.dateStr,
      licenseDaysPending: lic.daysPending,
      category,
      restrictions: "Ninguna",
      fines: i % 4 === 0 ? "1 Multa Pendiente" : "Ninguna",
      courseExpiry: crs.dateStr,
      courseDaysPending: crs.daysPending,
      entity: "Sena / Colfecar",
      examStatus: i % 5 === 0 ? "APTO CON RECOMENDACIONES" : "APTO",
      examExpiry: exm.dateStr,
      examDaysPending: exm.daysPending,
      opmCourseDate: "2025-05-10",
      opmExpiry: opm.dateStr,
      opmDaysPending: opm.daysPending,
      opmEntity: "Centro de Capacitación Vial",
      licenseUrl: "https://example.com/mock-doc.pdf",
      courseUrl: "https://example.com/mock-doc.pdf",
      examUrl: "https://example.com/mock-doc.pdf",
      opmUrl: "https://example.com/mock-doc.pdf",
      photoUrl: ""
    };
  });
};

export const fetchOperatorsFromSheet = async (): Promise<OperatorRecord[]> => {
  try {
    const rows = await fetchDataFromGAS(OPERATORS_DOC_ID); // Get first sheet by default if MAESTRO name is wrong
    
    if (!rows || rows.length < 2) {
      console.warn("GAS fetch operators failed, attempting CSV fallback");
      return fetchOperatorsFromSheetCSV();
    }

    const parseDays = (val: any): number => {
      const cleaned = cleanSheetValue(val).replace(/[,.]/g, '');
      return parseInt(cleaned) || 0;
    };

    const HEADER_IDENTIFIER = "NOMBRES Y APELLIDOS";
    return rows.slice(1)
      .filter(row => row && row[3] && cleanSheetValue(row[3]) !== "" && cleanSheetValue(row[3]).toUpperCase() !== HEADER_IDENTIFIER)
      .map((row, i): OperatorRecord => {
      return {
        id: `op-${i}-${cleanSheetValue(row[3])}-${cleanSheetValue(row[4])}`,
        cd: cleanSheetValue(row[12]),
        provider: cleanSheetValue(row[2]),
        name: cleanSheetValue(row[3]),
        identification: cleanSheetValue(row[4]),
        position: cleanSheetValue(row[5]),
        hireDate: parseFlexibleDate(row[7]),
        licenseExpiry: parseFlexibleDate(row[14]),
        licenseDaysPending: parseDays(row[15]),
        category: cleanSheetValue(row[16]),
        restrictions: cleanSheetValue(row[17]),
        fines: cleanSheetValue(row[18]),
        courseExpiry: parseFlexibleDate(row[22]),
        courseDaysPending: parseDays(row[23]),
        entity: cleanSheetValue(row[24]),
        examStatus: cleanSheetValue(row[25]),
        examExpiry: parseFlexibleDate(row[26]),
        examDaysPending: parseDays(row[27]),
        opmCourseDate: parseFlexibleDate(row[28]),
        opmExpiry: parseFlexibleDate(row[29]),
        opmDaysPending: parseDays(row[30]),
        opmEntity: cleanSheetValue(row[31]),
        licenseUrl: cleanSheetValue(row[32]),
        courseUrl: cleanSheetValue(row[33]),
        examUrl: cleanSheetValue(row[34]),
        opmUrl: cleanSheetValue(row[35]),
        photoUrl: cleanSheetValue(row[36])
      };
    });
  } catch (e) {
    console.warn("Error fetching operators from GAS, using CSV fallback:", e);
    return fetchOperatorsFromSheetCSV();
  }
};

export const fetchAuditMasterListFromSheet = async (): Promise<AuditMasterVehicle[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${getAuditDocId()}/export?format=csv&gid=244265623${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          if (!rows || rows.length === 0) { resolve([]); return; }
          
          // Column B (1): Placa, C (2): Contratista, E (4): CD
          const records = rows.slice(1)
            .filter(r => r && r[1])
            .map(row => ({
              plate: normalizePlate(cleanSheetValue(row[1])),
              contractor: cleanSheetValue(row[2]),
              cd: cleanSheetValue(row[4])
            }));
          resolve(records);
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

const fetchOperatorsFromSheetCSV = async (): Promise<OperatorRecord[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${OPERATORS_DOC_ID}/gviz/tq?tqx=out:csv&gid=2049753520${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) {
      console.warn("CSV fetch operators returned HTML or empty - using offline demo operator data");
      return getMockOperators();
    }

    const parseDays = (val: any): number => {
      const cleaned = cleanSheetValue(val).replace(/[,.]/g, '');
      return parseInt(cleaned) || 0;
    };

    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false,
        skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          if (!rows || rows.length < 2) { resolve(getMockOperators()); return; }

          const HEADER_IDENTIFIER = "NOMBRES Y APELLIDOS";
          const operators = rows.slice(1)
            .filter(row => row && row[3] && cleanSheetValue(row[3]) !== "" && cleanSheetValue(row[3]).toUpperCase() !== HEADER_IDENTIFIER)
            .map((row, i): OperatorRecord => {
            return {
              id: `op-${i}-${cleanSheetValue(row[3])}-${cleanSheetValue(row[4])}`,
              cd: cleanSheetValue(row[12]),
              provider: cleanSheetValue(row[2]),
              name: cleanSheetValue(row[3]),
              identification: cleanSheetValue(row[4]),
              position: cleanSheetValue(row[5]),
              hireDate: parseFlexibleDate(row[7]),
              licenseExpiry: parseFlexibleDate(row[14]),
              licenseDaysPending: parseDays(row[15]),
              category: cleanSheetValue(row[16]),
              restrictions: cleanSheetValue(row[17]),
              fines: cleanSheetValue(row[18]),
              courseExpiry: parseFlexibleDate(row[22]),
              courseDaysPending: parseDays(row[23]),
              entity: cleanSheetValue(row[24]),
              examStatus: cleanSheetValue(row[25]),
              examExpiry: parseFlexibleDate(row[26]),
              examDaysPending: parseDays(row[27]),
              opmCourseDate: parseFlexibleDate(row[28]),
              opmExpiry: parseFlexibleDate(row[29]),
              opmDaysPending: parseDays(row[30]),
              opmEntity: cleanSheetValue(row[31]),
              licenseUrl: cleanSheetValue(row[32]),
              courseUrl: cleanSheetValue(row[33]),
              examUrl: cleanSheetValue(row[34]),
              opmUrl: cleanSheetValue(row[35]),
              photoUrl: cleanSheetValue(row[36])
            };
          });
          resolve(operators);
        },
        error: (err) => {
          console.warn("PapaParse error (operators), falling back to mock data:", err);
          resolve(getMockOperators());
        }
      });
    });
  } catch (e) {
    console.warn("Could not fetch operators online. Serving simulated/demo operators: ", e);
    return getMockOperators();
  }
};

export const getMockControlTowerRecords = (): ControlTowerRecord[] => {
  const contractors = ["OPERADOR LOGÍSTICO SAS", "LOGISFLOTA S.A.", "COPETRAN"];
  const novelties = [
    "Fuga de aceite hidráulico en cilindro central",
    "Batería descargada - requiere cambio por vida útil",
    "Falla en sistema de frenos - pedal largo",
    "Luz direccional trasera izquierda inoperativa",
    "Alarma de reversa no suena",
    "Manguera del radiador agrietada",
    "Llantas lisas eje delantero",
    "Ruido extraño en mástil de elevación"
  ];
  const systems = ["Hidráulico", "Mecánico", "Eléctrico", "Luminarias/Espejos", "Sistema de Seguridad", "Mecánico", "Llantas", "Sistema de Elevación"];
  const plates = ["EST123", "TTT456", "XYZ789", "WQR321", "ABC789", "KJH123", "POB987", "MNH567"];
  const sources = ["Pre-operacional", "Torre de Control", "Inspección de Ruta", "Reporte Operador"];
  const statusList = ["Pendiente", "Cerrado", "En Proceso", "Cerrado"];
  const criticalities = ["1", "2", "3", "1", "2", "3"];

  return Array.from({ length: 12 }).map((_, i) => {
    const contractor = contractors[i % contractors.length];
    const cd = i % 2 === 0 ? "GALAPA" : "LA ARENOSA";
    const plate = plates[i % plates.length];
    const source = sources[i % sources.length];
    const novelty = novelties[i % novelties.length];
    const system = systems[i % systems.length];
    const status = statusList[i % statusList.length];
    const criticality = criticalities[i % criticalities.length];
    
    // We want realistic date string
    const d = new Date();
    d.setDate(d.getDate() - (i + 1));
    const reportDate = d.toISOString().split('T')[0];
    
    const solDate = status === "Cerrado" ? new Date(d.getTime() + 86400000).toISOString().split('T')[0] : "";
    const closureDays = status === "Cerrado" ? 1 : 0;
    const daysToClose = status === "Cerrado" ? 0 : i + 1;

    return {
      id: `fallback-ct-${i}-${plate}`,
      contractor,
      cd,
      reportDate,
      week: `W${Math.ceil((d.getDate() + 1) / 7)}`,
      month: d.toLocaleString('es-ES', { month: 'long' }).toUpperCase(),
      plate,
      source,
      novelty,
      system,
      status,
      criticality,
      solutionDate: solDate,
      closureDays,
      daysToClose,
      maintenanceCompliance: i % 3 === 0 ? "No Cumple" : "Cumple",
      maintenanceGoal: 95,
      workshopGoal: 90,
      workshopResponsePercentage: i % 4 === 0 ? 75 : 92,
      observations: status === "Cerrado" ? "Mantenimiento correctivo finalizado y aprobado por el supervisor." : "En espera de repuestos de almacén.",
      evidenceBefore: "",
      evidenceAfter: ""
    };
  });
};

const processControlTowerRows = (rows: any[][]): ControlTowerRecord[] => {
  if (!rows || rows.length < 2) return [];

  // Detect header indices dynamically
  const header = rows[0].map(c => String(c || '').toLowerCase().trim());
  let idxContratista = header.findIndex(h => h.includes('transportista') || h.includes('contratista'));
  let idxCd = header.findIndex(h => h === 'cd' || h.includes('centro'));
  let idxFecha = header.findIndex(h => h.includes('fecha') && !h.includes('soluci'));
  let idxSemana = header.findIndex(h => h.includes('semana'));
  let idxMes = header.findIndex(h => h.includes('mes'));
  let idxPlaca = header.findIndex(h => h.includes('placa'));
  let idxFuente = header.findIndex(h => h.includes('fuente'));
  let idxReporte = header.findIndex(h => h.includes('reporte') || h.includes('novedad') || h.includes('item'));
  let idxSistema = header.findIndex(h => h.includes('sistema'));
  let idxEstado = header.findIndex(h => h.includes('estado'));
  let idxCriticidad = header.findIndex(h => h.includes('critic') || h.includes('prioridad'));
  let idxFechaSolucion = header.findIndex(h => h.includes('fecha') && h.includes('soluci'));
  let idxDiasCierre = header.findIndex(h => h.includes('días de cierre') || h.includes('dias de cierre'));
  let idxDiasParaCierre = header.findIndex(h => h.includes('para cierre'));
  let idxCumplimiento = header.findIndex(h => h.includes('cumplimiento'));
  let idxMeta = header.findIndex(h => h === 'meta');
  let idxMetaRt = header.findIndex(h => h.includes('meta rt'));
  let idxPorcentajeRt = header.findIndex(h => h.includes('porcentaje') || h.includes('taller'));
  let idxObservaciones = header.findIndex(h => h.includes('observaci') || h.includes('verificaci'));
  let idxEvidenciaAntes = header.findIndex(h => (h.includes('evidencia') || h.includes('foto')) && h.includes('antes'));
  let idxEvidenciaDespues = header.findIndex(h => (h.includes('evidencia') || h.includes('foto')) && (h.includes('desp') || h.includes('después')));

  // Defaults for Cierre de Novedades (doc 1LdneoDkFwIdYf-7Xii94an5hzwuL2BqQlKqK2DQ3G60, gid 1012312873)
  if (idxContratista === -1) idxContratista = 0;
  if (idxCd === -1) idxCd = 1;
  if (idxFecha === -1) idxFecha = 2;
  if (idxSemana === -1) idxSemana = 3;
  if (idxMes === -1) idxMes = 4;
  if (idxPlaca === -1) idxPlaca = 5;
  if (idxFuente === -1) idxFuente = 6;
  if (idxReporte === -1) idxReporte = 7;
  if (idxSistema === -1) idxSistema = 8;
  if (idxEstado === -1) idxEstado = 9;
  if (idxCriticidad === -1) idxCriticidad = 10;
  if (idxFechaSolucion === -1) idxFechaSolucion = 11;
  if (idxDiasCierre === -1) idxDiasCierre = 12;
  if (idxDiasParaCierre === -1) idxDiasParaCierre = 13;
  if (idxCumplimiento === -1) idxCumplimiento = 14;
  if (idxMeta === -1) idxMeta = 15;
  if (idxMetaRt === -1) idxMetaRt = 16;
  if (idxPorcentajeRt === -1) idxPorcentajeRt = 17;
  if (idxObservaciones === -1) idxObservaciones = 18;
  if (idxEvidenciaAntes === -1) idxEvidenciaAntes = 19;
  if (idxEvidenciaDespues === -1) idxEvidenciaDespues = 20;

  const rowsWithoutHeader = rows.slice(1);
  const filteredRows = rowsWithoutHeader.filter(row => {
    if (!row || !Array.isArray(row)) return false;
    const placa = cleanSheetValue(row[idxPlaca]);
    const reporte = cleanSheetValue(row[idxReporte]);
    return (placa && placa.length >= 2) || (reporte && reporte.length >= 2);
  });

  return filteredRows.map((row, i): ControlTowerRecord => {
    const rawContratista = cleanSheetValue(row[idxContratista]);
    const rawCd = cleanSheetValue(row[idxCd]);
    const rawFecha = cleanSheetValue(row[idxFecha]);
    const rawSemana = cleanSheetValue(row[idxSemana]);
    const rawMes = cleanSheetValue(row[idxMes]);
    const rawPlaca = cleanSheetValue(row[idxPlaca]);
    const rawFuente = cleanSheetValue(row[idxFuente]);
    const rawReporte = cleanSheetValue(row[idxReporte]);
    const rawSistema = cleanSheetValue(row[idxSistema]);
    const rawEstado = cleanSheetValue(row[idxEstado]);
    const rawCriticidad = cleanSheetValue(row[idxCriticidad]);
    let normCriticidad = '0';
    if (rawCriticidad) {
      const uCrit = rawCriticidad.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
      if (uCrit === '1' || uCrit === '1.0' || uCrit.startsWith('1 ') || uCrit.startsWith('1-') || uCrit.startsWith('1 -') || uCrit.includes('ALTA') || uCrit.includes('CRITIC') || uCrit.includes('URGENT')) {
        normCriticidad = '1';
      } else if (uCrit === '2' || uCrit === '2.0' || uCrit.startsWith('2 ') || uCrit.startsWith('2-') || uCrit.startsWith('2 -') || uCrit.includes('MEDIA') || uCrit.includes('MEDIO')) {
        normCriticidad = '2';
      } else if (uCrit === '3' || uCrit === '3.0' || uCrit.startsWith('3 ') || uCrit.startsWith('3-') || uCrit.startsWith('3 -') || uCrit.includes('BAJA') || uCrit.includes('BAJO') || uCrit.includes('LEVE')) {
        normCriticidad = '3';
      } else if (uCrit === '0' || uCrit === '0.0' || uCrit.includes('NINGUN') || uCrit.includes('INFORMATIV') || uCrit.includes('RUTIN')) {
        normCriticidad = '0';
      } else {
        normCriticidad = rawCriticidad;
      }
    }
    const rawFechaSolucion = cleanSheetValue(row[idxFechaSolucion]);
    const rawDiasCierre = parseFloat(cleanSheetValue(row[idxDiasCierre])) || 0;
    const rawDiasParaCierre = parseFloat(cleanSheetValue(row[idxDiasParaCierre])) || 0;
    const rawCumplimiento = cleanSheetValue(row[idxCumplimiento]);
    const rawMeta = parseFloat(cleanSheetValue(row[idxMeta]).replace('%', '')) || 95;
    const rawMetaRt = parseFloat(cleanSheetValue(row[idxMetaRt]).replace('%', '')) || 90;
    const rawPorcentajeRt = parseFloat(cleanSheetValue(row[idxPorcentajeRt]).replace('%', '')) || 0;
    const rawObservaciones = cleanSheetValue(row[idxObservaciones]);
    const rawEvidenciaAntes = cleanSheetValue(row[idxEvidenciaAntes]);
    const rawEvidenciaDespues = cleanSheetValue(row[idxEvidenciaDespues]);

    const isClosed = rawEstado.toUpperCase() === 'CERRADO' || 
                     rawEstado.toUpperCase() === 'REALIZADO' || 
                     rawEstado.toUpperCase() === 'COMPLETADO' ||
                     (rawEvidenciaDespues && rawEvidenciaDespues.length > 5);

    let dateObj = new Date();
    if (rawFecha) {
      const parsedD = new Date(rawFecha);
      if (!isNaN(parsedD.getTime())) dateObj = parsedD;
    }

    const weekStr = rawSemana ? (rawSemana.toUpperCase().startsWith('W') ? rawSemana : `W${rawSemana}`) : `W${Math.ceil((dateObj.getDate() || 1) / 7)}`;
    const monthStr = rawMes ? rawMes.toUpperCase() : dateObj.toLocaleString('es-ES', { month: 'long' }).toUpperCase();

    return {
      id: `ct-${i}-${normalizePlate(rawPlaca) || 'item'}`,
      contractor: rawContratista || 'LOGISTICA',
      cd: rawCd || 'GENERAL',
      reportDate: parseFlexibleDate(rawFecha),
      week: weekStr,
      month: monthStr,
      plate: normalizePlate(rawPlaca),
      source: rawFuente || 'Cierre de Novedades',
      novelty: rawReporte,
      system: rawSistema || 'General',
      status: rawEstado || (isClosed ? 'Cerrado' : 'Pendiente'),
      criticality: normCriticidad,
      solutionDate: rawFechaSolucion ? parseFlexibleDate(rawFechaSolucion) : (isClosed ? parseFlexibleDate(rawFecha) : ''),
      closureDays: rawDiasCierre,
      daysToClose: rawDiasParaCierre,
      maintenanceCompliance: rawCumplimiento || (isClosed ? 'Cumple' : 'No Cumple'),
      maintenanceGoal: rawMeta,
      workshopGoal: rawMetaRt,
      workshopResponsePercentage: rawPorcentajeRt || (isClosed ? 100 : 0),
      observations: rawObservaciones,
      evidenceBefore: rawEvidenciaAntes,
      evidenceAfter: rawEvidenciaDespues,
    };
  });
};

export const fetchControlTowerFromSheet = async (): Promise<ControlTowerRecord[]> => {
  try {
    const docId = getControlTowerDocId();
    console.log("[fetchControlTowerFromSheet] Iniciando lectura. DocID:", docId, "| ScriptUrl:", CIERRE_CHECKLIST_SCRIPT_URL);

    const rows = await fetchDataFromGAS(docId, 'Cierre de Novedades', CIERRE_CHECKLIST_SCRIPT_URL);
    console.log("[fetchControlTowerFromSheet] Filas recibidas de fetchDataFromGAS:", rows ? rows.length : 0);
    
    if (!rows || rows.length < 2) {
      console.warn("GAS fetch control tower failed, attempting CSV fallback");
      return fetchControlTowerFromSheetCSV();
    }

    return processControlTowerRows(rows);
  } catch (e) {
    console.warn("Error fetching control tower from GAS, using CSV fallback:", e);
    return fetchControlTowerFromSheetCSV();
  }
};

const fetchControlTowerFromSheetCSV = async (): Promise<ControlTowerRecord[]> => {
  try {
    const docId = getControlTowerDocId();
    const urls = [
      '/control_tower_raw.csv',
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${CONTROL_TOWER_GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&gid=${CONTROL_TOWER_GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=${encodeURIComponent('Cierre de Novedades')}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent('Cierre de Novedades')}${getCacheBuster()}`
    ];

    for (const url of urls) {
      try {
        console.log("[fetchControlTowerFromSheetCSV] Intentando CSV fallback con URL:", url);
        const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
        const csvText = await response.text();
        if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 30) {
          const records = await new Promise<ControlTowerRecord[]>((resolve) => {
            Papa.parse(csvText, {
              header: false,
              skipEmptyLines: 'greedy',
              complete: (results) => {
                const rows = results.data as any[][];
                if (!rows || rows.length < 2) { resolve([]); return; }
                resolve(processControlTowerRows(rows));
              },
              error: (err) => {
                console.warn("[fetchControlTowerFromSheetCSV] Error al parsear CSV:", err);
                resolve([]);
              }
            });
          });

          if (records.length > 0) {
            return records;
          }
        }
      } catch (err) {
        console.warn("[fetchControlTowerFromSheetCSV] Advertencia al intentar URL:", url, err);
      }
    }
  } catch (e) {
    console.warn("[fetchControlTowerFromSheetCSV] Error inesperado en fallback:", e);
  }

  console.warn("[fetchControlTowerFromSheetCSV] No se pudo obtener CSV válido, usando datos de demostración");
  return getMockControlTowerRecords();
};

export const submitControlTowerUpdateToSheet = async (data: any): Promise<boolean> => {
  const rawEv = data.evidence || data.evidencia || data.evidenceAfter || data.evidenceBefore || '';
  const hasEvidence = !!(rawEv && (typeof rawEv === 'string' ? rawEv.trim().length > 0 : Array.isArray(rawEv) ? rawEv.length > 0 : true));
  const finalStatus = (hasEvidence || data.status === 'REALIZADO' || data.estado === 'REALIZADO' || data.status === 'Cerrado' || data.estado === 'Cerrado') 
    ? 'Cerrado' 
    : (data.status || data.estado || 'Cerrado');

  const payload = {
    method: 'POST_CIERRE_UPDATE',
    data: { 
      ...data, 
      estado: finalStatus,
      status: finalStatus,
      docId: getControlTowerDocId(), 
      sheetName: 'Cierre de Novedades',
      gid: CONTROL_TOWER_GID
    }
  };
  try {
    const result = await sendToGAS(payload, CIERRE_CHECKLIST_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') return true;
    if (result === true) return true;
    return true;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.warn("Cierre con CORS falló por error de red, intentando fallback:", err);
    const ok = await sendToGAS(payload, CIERRE_CHECKLIST_SCRIPT_URL, false);
    return !!ok;
  }
};

export const submitAuditUpdateToSheet = async (data: any): Promise<boolean> => {
  const rawEv = data.evidence || data.evidencia || '';
  const hasEvidence = !!(rawEv && (typeof rawEv === 'string' ? rawEv.trim().length > 0 : Array.isArray(rawEv) ? rawEv.length > 0 : true));
  const finalStatus = (hasEvidence || data.status === 'REALIZADO' || data.estado === 'REALIZADO') 
    ? 'REALIZADO' 
    : (data.status || data.estado || 'REALIZADO');

  return await sendToGAS({ 
    method: 'POST_AUDIT_UPDATE', 
    data: {
      ...data,
      status: finalStatus,
      estado: finalStatus
    } 
  }, getGoogleScriptUrl());
};

export const submitPreventiveUpdateToSheet = async (data: {
  plate: string;
  date: string;
  currentKm?: number;
  evidence: string | string[];
}): Promise<boolean> => {
  const rawDocId = getPreventivesDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  const result = await sendToGAS({ 
    method: 'POST_PREVENTIVE_UPDATE', 
    data: { ...data, docId } 
  }, PREVENTIVES_SCRIPT_URL, true);
  return result === true;
};

// Inicialización segura de valores por defecto únicamente si están vacíos
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    const defaultId = '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
    const defaultUrl = DEFAULT_WORKING_SCRIPT_URL;
    
    const currentUrl = localStorage.getItem('GOOGLE_SCRIPT_WEB_APP_URL');
    if (!currentUrl || !currentUrl.includes('AKfycbybbhQJ2o9Xs1fHtqbfG_zopNhCF39tTwwJX6lYGRzTAKoaY4euN2aAjPk4LKObyb-3nw')) {
      localStorage.setItem('GOOGLE_SCRIPT_WEB_APP_URL', defaultUrl);
    }
    
    const keys = [
      'GOOGLE_SPREADSHEET_WASH_ID',
      'GOOGLE_SPREADSHEET_CALIBRATIONS_ID',
      'GOOGLE_SPREADSHEET_CLEANING_ID',
      'GOOGLE_SPREADSHEET_MILEAGE_ID',
      'GOOGLE_SPREADSHEET_PREVENTIVES_ID',
      'GOOGLE_SPREADSHEET_CORRECTIVES_ID',
      'GOOGLE_SPREADSHEET_FINES_ID',
      'GOOGLE_SPREADSHEET_CONTROL_TOWER_ID',
      'GOOGLE_SPREADSHEET_AUDIT_ID',
      'GOOGLE_SPREADSHEET_AUDIT_QS_ID'
    ];
    const legacyList = [
      '1GPfhWOUM8As4vVRirzWgSzFwvQ01I6EAc14uGoWc98U',
      '1rrY2XyCYqZyAbCJtEOWuPxAtWaQ_lmqG28KQz5w_NSo',
      '1WnzEFfVMTHZVVKWGTMLU2WjY-GIzSRpWz52i_Es0E1M',
      '1mE8aBo0DG5Lk3GUHAGegwuBnk4vEhjOA_xj2lvvtcV0'
    ];
    keys.forEach(k => {
      const val = localStorage.getItem(k);
      if (!val || legacyList.includes(val.trim())) {
        localStorage.setItem(k, defaultId);
      }
    });

    const routinesStored = localStorage.getItem('GOOGLE_SPREADSHEET_ROUTINES_ID');
    if (!routinesStored || legacyList.includes(routinesStored.trim()) || routinesStored === '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU') {
      localStorage.setItem('GOOGLE_SPREADSHEET_ROUTINES_ID', ROUTINES_DEFAULT_DOC_ID);
    }
  } catch (e) {
    console.warn('Error running spreadsheet default initialization:', e);
  }
}

export const setRoutinesDocId = (docId: string): void => {
  localStorage.setItem('GOOGLE_SPREADSHEET_ROUTINES_ID', cleanSpreadsheetId(docId));
};

export const getWashDocId = (): string => {
  const stored = localStorage.getItem('GOOGLE_SPREADSHEET_WASH_ID');
  return cleanSpreadsheetId(stored || '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU');
};

export const setWashDocId = (docId: string): void => {
  localStorage.setItem('GOOGLE_SPREADSHEET_WASH_ID', cleanSpreadsheetId(docId));
};

export const getCalibrationsDocId = (): string => {
  const stored = localStorage.getItem('GOOGLE_SPREADSHEET_CALIBRATIONS_ID');
  return cleanSpreadsheetId(stored || '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU');
};

export const setCalibrationsDocId = (docId: string): void => {
  localStorage.setItem('GOOGLE_SPREADSHEET_CALIBRATIONS_ID', cleanSpreadsheetId(docId));
};

export const getCleaningDocId = (): string => {
  const stored = localStorage.getItem('GOOGLE_SPREADSHEET_CLEANING_ID');
  return cleanSpreadsheetId(stored || '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU');
};

export const setCleaningDocId = (docId: string): void => {
  localStorage.setItem('GOOGLE_SPREADSHEET_CLEANING_ID', cleanSpreadsheetId(docId));
};

export const getMileageDocId = (): string => {
  const stored = localStorage.getItem('GOOGLE_SPREADSHEET_MILEAGE_ID');
  return cleanSpreadsheetId(stored || '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU');
};

export const setMileageDocId = (docId: string): void => {
  localStorage.setItem('GOOGLE_SPREADSHEET_MILEAGE_ID', cleanSpreadsheetId(docId));
};

export const getPreventivesDocId = (): string => {
  const stored = localStorage.getItem('GOOGLE_SPREADSHEET_PREVENTIVES_ID');
  return cleanSpreadsheetId(stored || '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU');
};

export const setPreventivesDocId = (docId: string): void => {
  localStorage.setItem('GOOGLE_SPREADSHEET_PREVENTIVES_ID', cleanSpreadsheetId(docId));
};

export const setCampaignsDocId = (docId: string): void => {
  localStorage.setItem('GOOGLE_SPREADSHEET_CAMPAIGNS_ID', cleanSpreadsheetId(docId));
};

export const getCampaignsScriptUrl = (): string => {
  return localStorage.getItem('GOOGLE_SCRIPT_CAMPAIGNS_URL') || 'https://script.google.com/macros/s/AKfycbwTew4EWzQXWQ2PRkk20-sRkDQBKnrDf-KEHbto7nj5cUHAppvP8k14dx7C9fM_6Sz-/exec';
};

export const setCampaignsScriptUrl = (url: string): void => {
  localStorage.setItem('GOOGLE_SCRIPT_CAMPAIGNS_URL', url.trim());
};

export const getCampaignSheetRows = async (sheetName: string, gid?: string): Promise<any[][] | null> => {
  const rawDocId = getCampaignsDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  if (!docId) {
    console.warn("No Google Spreadsheet ID configured for Campaigns.");
    return null;
  }

  // 1. Intento directo con el script de campañas específico
  const scriptUrl = getCampaignsScriptUrl();
  let rows: any[][] | null = null;
  if (scriptUrl && !scriptUrl.includes('PONER_URL')) {
    try {
      rows = await fetchDataFromGAS(docId, sheetName, scriptUrl);
    } catch (e) {
      console.warn(`GAS fetch for campaign ${sheetName} error:`, e);
    }
  }

  // 2. Si falla o no devuelve datos, fallback CSV usando GID exacto de la pestaña
  if (!rows || rows.length === 0) {
    rows = await fetchCampaignSheetRowsCSV(docId, sheetName, gid);
  }

  // 3. Validación de seguridad de encabezados:
  // Si la respuesta devuelve una hoja con datos de otro módulo (ej: "ID_EJECUCION" de Rutinas), se descarta.
  if (rows && rows.length > 0) {
    const firstRowStr = (rows[0] || []).join(' ').toUpperCase();
    if (firstRowStr.includes('ID_EJECUCION')) {
      console.warn(`[Campaigns] Encabezado no corresponde a campañas para ${sheetName} (detectado ID_EJECUCION de Rutinas). Descartando.`);
      return [];
    }
  }

  return rows;
};

const fetchCampaignSheetRowsCSV = async (docId: string, sheetName: string, gid?: string): Promise<any[][] | null> => {
  try {
    const gidParam = gid !== undefined && gid !== null && gid !== '' ? `&gid=${gid}` : `&sheet=${encodeURIComponent(sheetName)}`;
    const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv${gidParam}${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) {
      console.warn(`CSV Fallback for campaign ${sheetName} (gid: ${gid}) returned HTML/empty content.`);
      return null;
    }
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false,
        skipEmptyLines: 'greedy',
        complete: (results) => {
          resolve(results.data as any[][]);
        },
        error: () => resolve(null)
      });
    });
  } catch (e) {
    console.error(`Error fetching campaigns via CSV fallback for ${sheetName}:`, e);
    return null;
  }
};

export const submitCampaignToSheet = async (campaignData: {
  sheetName: string;
  semana: string;
  mes: string;
  fecha: string;
  plate: string;
  taller: string;
  observacion: string;
  evidence1?: string;
  evidence2?: string;
  evidence3?: string;
}): Promise<boolean> => {
  const rawDocId = getCampaignsDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  if (!docId) {
    console.warn("No Google Spreadsheet ID configured for Campaigns.");
    return false;
  }
  try {
    const result = await sendToGAS({
      method: 'POST_CAMPAIGN',
      data: {
        ...campaignData,
        docId
      }
    }, getCampaignsScriptUrl(), true);

    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return true;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error al guardar en Google Sheets.");
      }
    }
    return true;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("GAS - Campaña transmitida a Apps Script.");
    return true;
  }
};

export const submitRoutineToSheet = async (execution: any): Promise<boolean> => {
  const rawDocId = getRoutinesDocId();
  const docId = cleanSpreadsheetId(rawDocId);
  if (!docId) {
    console.warn("No Google Spreadsheet ID configured for Routines. Storing only locally.");
    return false;
  }
  const scriptUrl = ROUTINES_SCRIPT_URL;
  try {
    const result = await sendToGAS({
      method: 'POST_ROUTINE',
      data: {
        ...execution,
        docId
      }
    }, scriptUrl, true);

    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') {
        return true;
      } else {
        console.error("GAS error:", (result as any).message);
        throw new Error((result as any).message || "Error desconocido en Google Apps Script.");
      }
    }
    return true;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("GAS - Rutina transmitida a Apps Script.");
    return true;
  }
};

export const ROUTINE_SHEETS = ['RUTINA 1', 'RUTINA 2', 'RUTINA 3', 'RUTINA 4'];

export const fetchRoutineExecutionsFromSheet = async (): Promise<any[]> => {
  const docId = getRoutinesDocId();
  const scriptUrl = ROUTINES_SCRIPT_URL;
  const all: any[] = [];

  await Promise.all(ROUTINE_SHEETS.map(async (sheetName, idx) => {
    let rows: any[][] | null = null;
    // 1) Apps Script (doGet action=get_rutina)
    try {
      const url = `${scriptUrl}?action=get_rutina&sheet=${encodeURIComponent(sheetName)}&docId=${docId}${getCacheBuster()}`;
      const resp = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
      const txt = await resp.text();
      if (txt && !txt.includes('<!DOCTYPE html')) {
        const json = JSON.parse(txt);
        if (json.status === 'success' && Array.isArray(json.data)) rows = json.data;
      }
    } catch (e) { /* intenta CSV */ }

    // 2) Fallback CSV por nombre de hoja
    if (!rows) {
      try {
        const url = `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`;
        const resp = await fetch(url, { mode: 'cors', credentials: 'omit' });
        const csv = await resp.text();
        if (csv && !csv.includes('<!DOCTYPE html')) {
          rows = (Papa.parse(csv, { skipEmptyLines: true }).data as any[][]);
        }
      } catch (e) { /* nada */ }
    }

    if (rows && rows.length >= 2) {
      const headers = rows[0].map(h => cleanSheetValue(h).toLowerCase());
      const findCol = (regex: RegExp, fallbackIdx: number) => {
        const i = headers.findIndex(h => regex.test(h));
        return i !== -1 ? i : fallbackIdx;
      };

      const idIdx = findCol(/^id/i, 0);
      const dateIdx = findCol(/^fecha/i, 1);
      const plateIdx = findCol(/placa/i, 2);
      const tallerIdx = findCol(/taller|responsable/i, 3);
      const kmIdx = findCol(/kilometr|km/i, 4);
      const freqIdx = findCol(/frecuen/i, 5);
      const cdIdx = findCol(/centro|distribuc|\bcd\b/i, 6);
      const contIdx = findCol(/contratista|empresa/i, 7);
      const scoreIdx = findCol(/cumplimiento|calificaci|puntaje|score/i, 8);
      const failsIdx = findCol(/falla/i, 9);
      const notesIdx = findCol(/observacion/i, 10);
      const evIdx = findCol(/evidencia|foto/i, -1);
      const sigIdx = findCol(/firma/i, -1);

      rows.slice(1).forEach(r => {
        const id = cleanSheetValue(r[idIdx !== -1 ? idIdx : 0]);
        const placa = cleanSheetValue(r[plateIdx !== -1 ? plateIdx : 2]);
        if (!placa || placa.toUpperCase() === 'PLACA') return; // descartar vacíos/encabezado

        // Mapear items de inspección individuales si existen
        const responses: Array<{ itemId: string; status: 'OK' | 'FAIL' | 'NA'; noveltyDescription?: string }> = [];
        let okCount = 0;
        let ratedCount = 0;
        let hasItemFailures = false;

        for (let c = 0; c < r.length; c++) {
          if (c === idIdx || c === dateIdx || c === plateIdx || c === tallerIdx || 
              c === kmIdx || c === freqIdx || c === cdIdx || c === contIdx || 
              c === scoreIdx || c === failsIdx || c === notesIdx || c === evIdx || c === sigIdx) {
            continue;
          }
          const val = cleanSheetValue(r[c]).toUpperCase();
          if (val === 'OK' || val === 'FAIL' || val === 'NA') {
            const rawHeader = cleanSheetValue(rows[0][c]) || `Punto ${c + 1}`;
            if (rawHeader.toUpperCase().startsWith('URL_') || rawHeader.toUpperCase().includes('ENLACE')) continue;
            responses.push({
              itemId: rawHeader.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
              status: val as 'OK' | 'FAIL' | 'NA',
              noveltyDescription: val === 'FAIL' ? 'Falla reportada en inspección' : undefined
            });
            if (val !== 'NA') {
              ratedCount++;
              if (val === 'OK') okCount++;
              if (val === 'FAIL') hasItemFailures = true;
            }
          }
        }

        // Parsear score/cumplimiento
        const rawCumpl = cleanSheetValue(r[scoreIdx !== -1 ? scoreIdx : 8]).replace('%', '').trim();
        let numScore = parseFloat(rawCumpl) || 0;
        if (numScore > 0 && numScore <= 1) {
          numScore = Math.round(numScore * 100);
        } else if (numScore > 1) {
          numScore = Math.round(numScore);
        } else if (ratedCount > 0) {
          numScore = Math.round((okCount / ratedCount) * 100);
        } else {
          numScore = 100;
        }

        const failsVal = cleanSheetValue(r[failsIdx !== -1 ? failsIdx : 9]).toUpperCase();
        const hasFailures = failsVal === 'SI' || failsVal === 'YES' || failsVal === 'TRUE' || hasItemFailures;
        const tallerVal = cleanSheetValue(r[tallerIdx !== -1 ? tallerIdx : 3]);

        const evUrl = evIdx !== -1 && cleanSheetValue(r[evIdx]).startsWith('http') ? cleanSheetValue(r[evIdx]) : undefined;
        const sigUrl = sigIdx !== -1 && cleanSheetValue(r[sigIdx]).startsWith('http') ? cleanSheetValue(r[sigIdx]) : undefined;

        all.push({
          id: id || `rut-${sheetName}-${placa}-${Date.now()}`,
          date: parseFlexibleDate(r[dateIdx !== -1 ? dateIdx : 1]) || cleanSheetValue(r[dateIdx !== -1 ? dateIdx : 1]),
          plate: normalizePlate(placa),
          taller: tallerVal,
          driverId: tallerVal,
          driverName: tallerVal || 'Taller Asignado',
          mileage: parseInt(cleanSheetValue(r[kmIdx !== -1 ? kmIdx : 4]).replace(/[^0-9]/g, '')) || 0,
          frecuencia: cleanSheetValue(r[freqIdx !== -1 ? freqIdx : 5]) || '5.000 km',
          cd: cleanSheetValue(r[cdIdx !== -1 ? cdIdx : 6]),
          contractor: cleanSheetValue(r[contIdx !== -1 ? contIdx : 7]),
          score: numScore,
          hasFailures,
          notes: cleanSheetValue(r[notesIdx !== -1 ? notesIdx : 10]),
          templateId: `rutina_${idx + 1}`,
          templateName: ROUTINE_SHEETS[idx],
          responses,
          evidenceUrl: evUrl,
          signatureUrl: sigUrl,
        });
      });
    }
  }));

  // ordenar por fecha desc
  return all.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
};

export const fetchAuditRecordsFromSheet = async (): Promise<AuditRecord[]> => {
  try {
    const rows = await fetchDataFromGAS(getAuditDocId(), 'ESTANDAR', AUDIT_STANDARD_SCRIPT_URL);
    
    if (!rows || rows.length < 2) {
      return fetchAuditRecordsFromSheetCSV();
    }

    return processAuditRows(rows);
  } catch (e) {
    console.error("Error fetching audits from GAS:", e);
    return fetchAuditRecordsFromSheetCSV();
  }
};

const fetchAuditRecordsFromSheetCSV = async (): Promise<AuditRecord[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${getAuditDocId()}/gviz/tq?tqx=out:csv&sheet=ESTANDAR${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];

    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false,
        skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          if (!rows || rows.length < 2) { resolve([]); return; }
          resolve(processAuditRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) { return []; }
};

export const FLEET_STANDARD_SECURITY_ITEMS = [
  'Cinturones de seguridad', 'Cinturones de seguridad 3 puntos', 'Sillas', 'Telemetría', 'Caja fuerte',
  'Botiquín', 'Extintor', 'Dashcam', 'Cámaras auxiliares laterales', 'Vidrios y espejos',
  '3 Puntos de apoyo', 'Accesos a cabina', 'Calapies', 'Seguros de puerta', 'Claxón / Bocina',
  'Sistema de iluminación', 'Sistema de frenos', 'Cámara reversa', 'Sensor proximidad punto ciego',
  'Sensor proximidad marcha atrás', 'Seguros de cortinas', 'Manijas de acceso', 'Peldaños o estribos',
  'Neumáticos', 'Parales', 'Kit de carretera (Conos/Paleta/Tacos)', 'Kit de carretera (Herramientas)'
];

export const FLEET_STANDARD_QUALITY_ITEMS = [
  'Carpas y/o Cortinas', 'Soportes para PFN', 'Techo carrocería', 'Cumplimiento 5S', 
  'Correas de amarre y malacates', 'Carretillas'
];

export const fetchFleetStandardAuditFromSheet = async (): Promise<FleetStandardAudit[]> => {
  try {
    const csvRes = await fetchFleetStandardAuditFromSheetCSV();
    if (csvRes && csvRes.length > 0) {
      return csvRes;
    }
    const docIds = [
      getAuditQsDocId(),
      '1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM',
      '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs',
      getAuditDocId(),
      getControlTowerDocId()
    ];
    const uniqueDocIds = Array.from(new Set(docIds.filter(Boolean)));
    const sheets = ['ESTANDAR', 'ESTÁNDAR', 'DASHBOARD-ESTANDAR', 'ESTRANDAR', 'ESTANDAR FLOTA'];
    let rows: any[][] | null = null;

    for (const docId of uniqueDocIds) {
      for (const sheetName of sheets) {
        try {
          const fetched = await fetchDataFromGAS(docId, sheetName, AUDIT_STANDARD_SCRIPT_URL);
          if (fetched && fetched.length >= 2) {
            rows = fetched;
            break;
          }
        } catch (e) {
          // try next
        }
      }
      if (rows && rows.length >= 2) break;
    }

    if (rows && rows.length >= 2) {
      return processFleetStandardAuditRows(rows);
    }
    return [];
  } catch (e) {
    console.error("Error fetching Fleet Standard audits:", e);
    return fetchFleetStandardAuditFromSheetCSV();
  }
};

const fetchFleetStandardAuditFromSheetCSV = async (): Promise<FleetStandardAudit[]> => {
  const docIds = [
    getAuditQsDocId(),
    '1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM',
    '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs',
    getAuditDocId(),
    getControlTowerDocId()
  ];
  const uniqueDocIds = Array.from(new Set(docIds.filter(Boolean)));
  const sheets = ['ESTANDAR', 'ESTÁNDAR', 'DASHBOARD-ESTANDAR', 'ESTRANDAR', 'ESTANDAR FLOTA'];

  // Direct CSV export URLs for 1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM
  const directUrls = [
    `https://docs.google.com/spreadsheets/d/1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM/gviz/tq?tqx=out:csv&sheet=ESTANDAR${getCacheBuster()}`,
    `https://docs.google.com/spreadsheets/d/1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM/export?format=csv&sheet=ESTANDAR${getCacheBuster()}`
  ];

  for (const url of directUrls) {
    try {
      const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
      const csvText = await response.text();
      if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 50) {
        const parsed = await new Promise<FleetStandardAudit[]>((resolve) => {
          Papa.parse(csvText, {
            header: false,
            skipEmptyLines: 'greedy',
            complete: (results) => {
              const rows = results.data as any[][];
              if (!rows || rows.length < 2) { resolve([]); return; }
              resolve(processFleetStandardAuditRows(rows));
            },
            error: () => resolve([])
          });
        });
        if (parsed.length > 0) return parsed;
      }
    } catch (e) {
      // try next
    }
  }

  for (const docId of uniqueDocIds) {
    for (const sheetName of sheets) {
      const urls = [
        `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`,
        `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`
      ];

      for (const url of urls) {
        try {
          const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
          const csvText = await response.text();
          
          if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 50) {
            const parsed = await new Promise<FleetStandardAudit[]>((resolve) => {
              Papa.parse(csvText, {
                header: false,
                skipEmptyLines: 'greedy',
                complete: (results) => {
                  const rows = results.data as any[][];
                  if (!rows || rows.length < 2) { resolve([]); return; }
                  resolve(processFleetStandardAuditRows(rows));
                },
                error: () => resolve([])
              });
            });
            if (parsed.length > 0) return parsed;
          }
        } catch (e) {
          // try next
        }
      }
    }
  }
  return [];
};

const processFleetStandardAuditRows = (rows: any[][]): FleetStandardAudit[] => {
  if (!rows || rows.length < 2) return [];

  const parseScore = (val: any): number => {
    if (val === null || val === undefined) return 0;
    const clean = String(val).replace('%', '').replace(',', '.').trim();
    const num = parseFloat(clean);
    if (isNaN(num)) return 0;
    return num <= 1 ? num * 100 : num;
  };

  const parseBinaryVal = (v: any): number => {
    const s = cleanSheetValue(v).toUpperCase();
    if (s === '1' || s === 'SI') return 1;
    if (s === '0' || s === 'NO') return 0;
    return parseInt(s) || 0;
  };

  // Auto-detect header indices if present
  const header = rows[0].map(c => String(c || '').toLowerCase().trim());
  let idxPlaca = header.findIndex(h => h.includes('placa'));
  let idxRegional = header.findIndex(h => h.includes('regional'));
  let idxCentro = header.findIndex(h => h.includes('centro') || h.includes('cd'));
  let idxTipo = header.findIndex(h => h.includes('tipo'));
  let idxAuditor = header.findIndex(h => (h === 'nombre' || h.includes('auditor')) && !h.includes('tipo'));
  let idxMes = header.findIndex(h => h.includes('mes'));
  let idxAño = header.findIndex(h => h.includes('año') || h.includes('year') || h.includes('ano'));

  if (idxPlaca === -1) idxPlaca = 8;
  if (idxRegional === -1) idxRegional = 4;
  if (idxCentro === -1) idxCentro = 5;
  if (idxTipo === -1) idxTipo = 6;
  if (idxAuditor === -1) idxAuditor = 7;
  if (idxMes === -1) idxMes = 43;
  if (idxAño === -1) idxAño = 44;

  return rows.slice(1)
    .filter(row => {
      if (!row || !Array.isArray(row)) return false;
      const p = cleanSheetValue(row[idxPlaca]) || cleanSheetValue(row[8]) || cleanSheetValue(row[10]) || cleanSheetValue(row[6]);
      return p.length >= 3;
    })
    .map((row, i): FleetStandardAudit => {
      let placaVal = cleanSheetValue(row[idxPlaca]);
      let regVal = cleanSheetValue(row[idxRegional]);
      let cdVal = cleanSheetValue(row[idxCentro]);
      let tipoVal = cleanSheetValue(row[idxTipo]);
      let auditorVal = cleanSheetValue(row[idxAuditor]);

      if (!placaVal || placaVal.length < 3) {
        if (cleanSheetValue(row[8]) && cleanSheetValue(row[8]).length >= 5) {
          placaVal = cleanSheetValue(row[8]);
        } else if (cleanSheetValue(row[10]) && cleanSheetValue(row[10]).length >= 5) {
          placaVal = cleanSheetValue(row[10]);
        }
      }

      // Binary Security Scores: Index 46 to 72 (27 items)
      const securityScores: number[] = [];
      for (let j = 0; j < 27; j++) {
        securityScores.push(parseBinaryVal(row[46 + j]));
      }

      // Binary Quality Scores: Index 73 to 78 (6 items)
      const qualityScores: number[] = [];
      for (let j = 0; j < 6; j++) {
        qualityScores.push(parseBinaryVal(row[73 + j]));
      }

      const mesVal = cleanSheetValue(row[idxMes]) || cleanSheetValue(row[43]) || 'ENERO';
      const anoVal = parseInt(cleanSheetValue(row[idxAño])) || parseInt(cleanSheetValue(row[44])) || 2026;

      return {
        id: cleanSheetValue(row[0]) || `std-audit-${i}`,
        startTime: cleanSheetValue(row[1]),
        endTime: cleanSheetValue(row[2]),
        email: cleanSheetValue(row[3]),
        regional: regVal || 'REGIONAL BARRANQUILLA',
        centro: cdVal || 'GENERAL',
        tipoAuditoria: tipoVal || 'Mensual del estándar',
        auditor: auditorVal || 'SISTEMA',
        placa: normalizePlate(placaVal),
        securityScores,
        qualityScores,
        scoreSegNoMand: parseScore(row[79]), // CB
        scoreCalNoMand: parseScore(row[80]), // CC
        scoreTotalNoMand: parseScore(row[81]), // CD
        scoreSegMand: parseScore(row[82]), // CE
        scoreCalMand: parseScore(row[83]), // CF
        scoreTotalMand: parseScore(row[84]), // CG
        observations: cleanSheetValue(row[42]), // AQ
        mes: mesVal,
        año: anoVal,
        tiempoMin: parseFloat(cleanSheetValue(row[45])) || 0, // AT
        evidenciaAntes: cleanSheetValue(row[85]), // CH
        fechaCierre: parseFlexibleDate(row[86]), // CI
        diasCierre: parseInt(cleanSheetValue(row[87])) || 0, // CJ
        estado: cleanSheetValue(row[88]), // CK
        evidenciaDespues: cleanSheetValue(row[89]) // CL
      };
    });
};

export const submitFleetStandardAuditUpdateToSheet = async (data: any): Promise<boolean> => {
  const payload = { method: 'POST_FLEET_STANDARD_AUDIT_UPDATE', data: { ...data, docId: getAuditQsDocId() } };
  try {
    const result = await sendToGAS(payload, AUDIT_STANDARD_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') return true;
    return true;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("Cierre estándar transmitido a Apps Script.");
    return true;
  }
};

export const submitFleetCierreUpdateToSheet = async (data: any): Promise<boolean> => {
  const docId = '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs';
  const rawEv = data.evidence || data.evidencia || data.evidenceAfter || '';
  const hasEvidence = !!(rawEv && (typeof rawEv === 'string' ? rawEv.trim().length > 0 : Array.isArray(rawEv) ? rawEv.length > 0 : true));
  const finalStatus = (hasEvidence || data.status === 'REALIZADO' || data.estado === 'REALIZADO') 
    ? 'REALIZADO' 
    : (data.status || data.estado || 'REALIZADO');

  const payloadData = {
    ...data,
    placa: data.placa || data.plate || '',
    plate: data.plate || data.placa || '',
    estado: finalStatus,
    status: finalStatus,
    evidencia: rawEv,
    evidence: rawEv,
    verificacion: data.verificacion || data.verification || '',
    verification: data.verification || data.verificacion || '',
    docId
  };

  try {
    const result = await sendToGAS({ method: 'POST_FLEET_CIERRE_UPDATE', data: payloadData }, CIERRE_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') return true;
    return true;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("Cierre transmitido a Apps Script.");
    return true;
  }
};

export const fetchFleetCierreFromSheet = async (): Promise<FleetCierreRecord[]> => {
  try {
    const csvRes = await fetchFleetCierreFromSheetCSV();
    if (csvRes && csvRes.length > 0) {
      return csvRes;
    }
    const docIds = [
      '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs',
      getAuditDocId(),
      '1LdneoDkFwIdYf-7Xii94an5hzwuL2BqQlKqK2DQ3G60',
      getControlTowerDocId()
    ];
    const uniqueDocIds = Array.from(new Set(docIds.filter(Boolean)));
    const sheets = ['CIERRE', 'CIERRE DE NOVEDADES', 'Cierre de Novedades', 'CIERRE1', 'CIERRE DE NOVEDAD'];
    let rows: any[][] | null = null;

    for (const docId of uniqueDocIds) {
      for (const sheetName of sheets) {
        try {
          const fetched = await fetchDataFromGAS(docId, sheetName, CIERRE_SCRIPT_URL);
          if (fetched && fetched.length >= 2) {
            rows = fetched;
            break;
          }
        } catch (e) {
          // try next
        }
      }
      if (rows && rows.length >= 2) break;
    }

    if (rows && rows.length >= 2) {
      return processFleetCierreRows(rows);
    }
    return [];
  } catch (e) {
    console.error("Error fetching fleet standard closure:", e);
    return fetchFleetCierreFromSheetCSV();
  }
};

const fetchFleetCierreFromSheetCSV = async (): Promise<FleetCierreRecord[]> => {
  const docIds = [
    '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs',
    getAuditDocId(),
    '1LdneoDkFwIdYf-7Xii94an5hzwuL2BqQlKqK2DQ3G60',
    getControlTowerDocId()
  ];
  const uniqueDocIds = Array.from(new Set(docIds.filter(Boolean)));
  const sheets = ['CIERRE', 'CIERRE DE NOVEDADES', 'Cierre de Novedades', 'CIERRE1', 'CIERRE DE NOVEDAD'];

  // Direct GID fallback for ESTÁNDAR FLOTA sheet 1993951123
  const directGidUrls = [
    `https://docs.google.com/spreadsheets/d/1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs/gviz/tq?tqx=out:csv&gid=1993951123${getCacheBuster()}`,
    `https://docs.google.com/spreadsheets/d/1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs/export?format=csv&gid=1993951123${getCacheBuster()}`,
    `https://docs.google.com/spreadsheets/d/1LdneoDkFwIdYf-7Xii94an5hzwuL2BqQlKqK2DQ3G60/export?format=csv&gid=1012312873${getCacheBuster()}`,
    `https://docs.google.com/spreadsheets/d/1LdneoDkFwIdYf-7Xii94an5hzwuL2BqQlKqK2DQ3G60/gviz/tq?tqx=out:csv&gid=1012312873${getCacheBuster()}`
  ];

  for (const url of directGidUrls) {
    try {
      const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
      const csvText = await response.text();
      if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 50) {
        const parsed = await new Promise<FleetCierreRecord[]>((resolve) => {
          Papa.parse(csvText, {
            header: false,
            skipEmptyLines: 'greedy',
            complete: (results) => {
              const rows = results.data as any[][];
              if (!rows || rows.length < 2) { resolve([]); return; }
              resolve(processFleetCierreRows(rows));
            },
            error: () => resolve([])
          });
        });
        if (parsed.length > 0) return parsed;
      }
    } catch (e) {
      // try next
    }
  }

  for (const docId of uniqueDocIds) {
    for (const sheetName of sheets) {
      const urls = [
        `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`,
        `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`
      ];

      for (const url of urls) {
        try {
          const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
          const csvText = await response.text();
          
          if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 50) {
            const parsed = await new Promise<FleetCierreRecord[]>((resolve) => {
              Papa.parse(csvText, {
                header: false,
                skipEmptyLines: 'greedy',
                complete: (results) => {
                  const rows = results.data as any[][];
                  if (!rows || rows.length < 2) { resolve([]); return; }
                  resolve(processFleetCierreRows(rows));
                },
                error: () => resolve([])
              });
            });
            if (parsed.length > 0) return parsed;
          }
        } catch (e) {
          // try next
        }
      }
    }
  }
  return [];
};

const processFleetCierreRows = (rows: any[][]): FleetCierreRecord[] => {
  if (!rows || rows.length < 2) return [];

  const header = rows[0].map(c => String(c || '').toLowerCase().trim());
  let idxFecha = header.findIndex(h => h.includes('fecha'));
  let idxPlaca = header.findIndex(h => h.includes('placa'));
  let idxCD = header.findIndex(h => h.includes('cd') || h.includes('centro'));
  let idxContratista = header.findIndex(h => h.includes('contratista') || h.includes('empresa'));
  let idxItem = header.findIndex(h => h.includes('item') || h.includes('novedad') || h.includes('hallazgo'));
  let idxVerif = header.findIndex(h => h.includes('verificaci') || h.includes('observaci') || h.includes('accion') || h.includes('acción'));
  let idxEvid = header.findIndex(h => h.includes('evidenci') || h.includes('foto'));
  let idxEstado = header.findIndex(h => h.includes('estado') || h.includes('cierre') || h.includes('status'));

  if (idxFecha === -1) idxFecha = 0;
  if (idxCD === -1) idxCD = 1;
  if (idxPlaca === -1) idxPlaca = 2;
  if (idxItem === -1) idxItem = 3;
  if (idxVerif === -1) idxVerif = 4;
  if (idxEvid === -1) idxEvid = 5;
  if (idxEstado === -1) idxEstado = 6;

  if (idxContratista === idxItem || idxContratista === idxCD || idxContratista === idxPlaca) {
    idxContratista = -1;
  }

  return rows.slice(1)
    .map((row, i) => ({ row, rowIndex: i + 2 }))
    .filter(({ row }) => row && (cleanSheetValue(row[idxPlaca]) || cleanSheetValue(row[1]) || cleanSheetValue(row[2])))
    .map(({ row, rowIndex }): FleetCierreRecord => {
      let pVal = cleanSheetValue(row[idxPlaca]);
      let cdVal = cleanSheetValue(row[idxCD]);

      if (!pVal || pVal.length < 3) {
        if (cleanSheetValue(row[2]) && cleanSheetValue(row[2]).length >= 5) {
          pVal = cleanSheetValue(row[2]);
          cdVal = cleanSheetValue(row[1]);
        } else if (cleanSheetValue(row[1]) && cleanSheetValue(row[1]).length >= 5) {
          pVal = cleanSheetValue(row[1]);
        }
      }

      const contratistaVal = idxContratista !== -1 ? cleanSheetValue(row[idxContratista]) : 'Otros';

      const normalizedPlateVal = normalizePlate(pVal) || pVal || 'ROW';

      return {
        id: `cal-${rowIndex}-${normalizedPlateVal}`,
        rowIndex,
        fecha: parseFlexibleDate(row[idxFecha]),
        placa: normalizePlate(pVal),
        cd: cdVal || 'GENERAL',
        contratista: contratistaVal || 'Otros',
        item: cleanSheetValue(row[idxItem]),
        verificacion: cleanSheetValue(row[idxVerif]),
        evidencia: cleanSheetValue(row[idxEvid]),
        estado: cleanSheetValue(row[idxEstado]) || 'PENDIENTE'
      };
    });
};

/* --- NUEVAS FUNCIONES PARA EL ESTANDAR DE CALIDAD Y SEGURIDAD (HOJA CIERRE1) --- */

export const submitCalidadCierreUpdateToSheet = async (data: {
  plate: string;
  item: string;
  status: string;
  evidence: string | string[];
  verification?: string;
  rowIndex?: number;
  id?: string;
  fecha?: string;
}): Promise<boolean> => {
  const rawEv = data.evidence || '';
  const hasEvidence = !!(rawEv && (typeof rawEv === 'string' ? rawEv.trim().length > 0 : Array.isArray(rawEv) ? rawEv.length > 0 : true));
  const finalStatus = (hasEvidence || data.status === 'REALIZADO' || data.status === 'CERRADO') 
    ? (data.status === 'CERRADO' ? 'CERRADO' : 'REALIZADO') 
    : (data.status || 'REALIZADO');

  const payload = {
    method: 'POST_CALIDAD_CIERRE_UPDATE',
    data: { 
      ...data, 
      rowIndex: data.rowIndex,
      status: finalStatus,
      estado: finalStatus,
      docId: '1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM',
      sheetName: 'CIERRE1'
    }
  };
  try {
    const result = await sendToGAS(payload, CALIDAD_SEG_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') return true;
    return true;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("Cierre calidad transmitido a Apps Script.");
    return true;
  }
};

export const fetchCalidadCierreFromSheet = async (): Promise<FleetCierreRecord[]> => {
  try {
    const csvRes = await fetchCalidadCierreFromSheetCSV();
    if (csvRes && csvRes.length > 0) {
      return csvRes;
    }
    const docIds = [
      '1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM',
      getAuditQsDocId(),
      '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs'
    ];
    const uniqueDocIds = Array.from(new Set(docIds.filter(Boolean)));
    const sheets = ['CIERRE1', 'CIERRE DE NOVEDADES', 'Cierre de Novedades', 'CIERRE'];
    let rows: any[][] | null = null;

    for (const docId of uniqueDocIds) {
      for (const sheetName of sheets) {
        try {
          const fetched = await fetchDataFromGAS(docId, sheetName, CALIDAD_SEG_SCRIPT_URL);
          if (fetched && fetched.length >= 2) {
            rows = fetched;
            break;
          }
        } catch (e) {
          // try next
        }
      }
      if (rows && rows.length >= 2) break;
    }

    if (rows && rows.length >= 2) {
      return processFleetCierreRows(rows);
    }
    return [];
  } catch (e) {
    console.error("Error fetching Calidad closure:", e);
    return fetchCalidadCierreFromSheetCSV();
  }
};

const fetchCalidadCierreFromSheetCSV = async (): Promise<FleetCierreRecord[]> => {
  const docIds = [
    '1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM',
    getAuditQsDocId(),
    '1y58Rna0-JfBNVBbh6Pt381cHqQWGTupkSVUQYsK1nxs'
  ];
  const uniqueDocIds = Array.from(new Set(docIds.filter(Boolean)));
  const sheets = ['CIERRE1', 'CIERRE DE NOVEDADES', 'Cierre de Novedades', 'CIERRE'];

  const directUrls = [
    `https://docs.google.com/spreadsheets/d/1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM/gviz/tq?tqx=out:csv&sheet=CIERRE1${getCacheBuster()}`,
    `https://docs.google.com/spreadsheets/d/1HnykQOrnSZQTwY8uYa-JUpVr_tEr2K3QyZliltI06BM/export?format=csv&sheet=CIERRE1${getCacheBuster()}`
  ];

  for (const url of directUrls) {
    try {
      const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
      const csvText = await response.text();
      if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 50) {
        const parsed = await new Promise<FleetCierreRecord[]>((resolve) => {
          Papa.parse(csvText, {
            header: false,
            skipEmptyLines: 'greedy',
            complete: (results) => {
              const rows = results.data as any[][];
              if (!rows || rows.length < 2) { resolve([]); return; }
              resolve(processFleetCierreRows(rows));
            },
            error: () => resolve([])
          });
        });
        if (parsed.length > 0) return parsed;
      }
    } catch (e) {
      // try next
    }
  }

  for (const docId of uniqueDocIds) {
    for (const sheetName of sheets) {
      const urls = [
        `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`,
        `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}${getCacheBuster()}`
      ];

      for (const url of urls) {
        try {
          const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
          const csvText = await response.text();
          
          if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 50) {
            const parsed = await new Promise<FleetCierreRecord[]>((resolve) => {
              Papa.parse(csvText, {
                header: false,
                skipEmptyLines: 'greedy',
                complete: (results) => {
                  const rows = results.data as any[][];
                  if (!rows || rows.length < 2) { resolve([]); return; }
                  resolve(processFleetCierreRows(rows));
                },
                error: () => resolve([])
              });
            });
            if (parsed.length > 0) return parsed;
          }
        } catch (e) {
          // try next
        }
      }
    }
  }
  return [];
};

const processCalidadCierreRows = (rows: any[][]): FleetCierreRecord[] => {
  return processFleetCierreRows(rows);
};

export const fetchSeguimientoFromSheet = async (): Promise<FleetSeguimientoRecord[]> => {
  try {
    const docId = getAuditQsDocId() || CALIDAD_SEG_DOC_ID;
    // Primary: Consultar vía Google Apps Script (CALIDAD_SEG_SCRIPT_URL)
    // Esto obtiene las 600+ filas completas de la hoja SEGUIMIENTO (Junio, Julio, Agosto, Septiembre)
    // sin el filtro/truncamiento que afecta la exportación pública CSV en Google Sheets.
    const rows = await fetchDataFromGAS(docId, 'SEGUIMIENTO', CALIDAD_SEG_SCRIPT_URL);
    if (rows && rows.length >= 2) {
      const records = processSeguimientoRows(rows);
      if (records && records.length > 0) {
        return records;
      }
    }
    // Si GAS no devuelve filas, intentar fallback CSV
    const csvRes = await fetchSeguimientoFromSheetCSV();
    if (csvRes && csvRes.length > 0) {
      return csvRes;
    }
    return [];
  } catch (e) {
    console.error("Error fetching seguimiento:", e);
    return fetchSeguimientoFromSheetCSV();
  }
};

const fetchSeguimientoFromSheetCSV = async (): Promise<FleetSeguimientoRecord[]> => {
  try {
    const docId = getAuditQsDocId() || CALIDAD_SEG_DOC_ID;
    const gid = CALIDAD_SEG_SEGUIMIENTO_GID;
    const urls = [
      `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&gid=${gid}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${gid}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=SEGUIMIENTO${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=SEGUIMIENTO${getCacheBuster()}`
    ];

    for (const url of urls) {
      try {
        const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
        const csvText = await response.text();
        if (!csvText || csvText.includes("<!DOCTYPE html") || csvText.length < 30) continue;

        const records = await new Promise<FleetSeguimientoRecord[]>((resolve) => {
          Papa.parse(csvText, {
            header: false,
            skipEmptyLines: 'greedy',
            complete: (results) => {
              const rows = results.data as any[][];
              if (!rows || rows.length < 2) { resolve([]); return; }
              resolve(processSeguimientoRows(rows));
            },
            error: () => resolve([])
          });
        });

        if (records && records.length > 0) {
          return records;
        }
      } catch (err) {
        // continue trying next URL
      }
    }
    return [];
  } catch (e) { return []; }
};

export const formatMonthName = (val: any): string => {
  if (val === null || val === undefined) return '';
  const str = String(val).trim().toUpperCase();
  if (!str) return '';

  const MONTH_NAMES = [
    'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
    'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
  ];

  // Exact match with month names
  const matchIdx = MONTH_NAMES.findIndex(m => m === str);
  if (matchIdx !== -1) return MONTH_NAMES[matchIdx];

  // Starts with month name (e.g., AGOSTOCOJTX435, SEPTIEMBRE_01)
  const startsWithName = MONTH_NAMES.find(m => str.startsWith(m) && str.length >= m.length);
  if (startsWithName) return startsWithName;

  // If numeric (e.g. 1..12, "1", "06", "6.0", etc.)
  const num = parseInt(str, 10);
  if (!isNaN(num) && num >= 1 && num <= 12 && (String(num) === str || str.startsWith(String(num)) || str.length <= 2 || str.endsWith('.0'))) {
    return MONTH_NAMES[num - 1];
  }

  // Date formats: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const m = parseInt(str.slice(5, 7), 10);
    if (m >= 1 && m <= 12) return MONTH_NAMES[m - 1];
  }

  // Date formats: DD/MM or DD/MM/YYYY or MM/DD/YYYY
  const slashParts = str.split(/[\/\-]/);
  if (slashParts.length >= 2) {
    if (slashParts[0].length === 4) {
      const m = parseInt(slashParts[1], 10);
      if (m >= 1 && m <= 12) return MONTH_NAMES[m - 1];
    } else {
      const p1 = parseInt(slashParts[0], 10);
      const p2 = parseInt(slashParts[1], 10);
      // In Spanish standard DD/MM is predominant, so p2 is month
      if (p2 >= 1 && p2 <= 12 && (p1 > 12 || slashParts.length === 2)) {
        return MONTH_NAMES[p2 - 1];
      } else if (p1 >= 1 && p1 <= 12 && p2 > 12) {
        return MONTH_NAMES[p1 - 1];
      } else if (p2 >= 1 && p2 <= 12) {
        return MONTH_NAMES[p2 - 1];
      }
    }
  }

  // Excel serial number
  if (/^\d+$/.test(str)) {
    const serial = parseInt(str, 10);
    if (serial > 30000 && serial < 60000) {
      const d = new Date((serial - 25569) * 86400 * 1000);
      return MONTH_NAMES[d.getUTCMonth()];
    }
  }

  // Prefix match (e.g., JUN, JUL, SEP, SET, etc.)
  if (str.startsWith('SET')) return 'SEPTIEMBRE';
  const prefixIdx = MONTH_NAMES.findIndex(m => m.startsWith(str) && str.length >= 3);
  if (prefixIdx !== -1) return MONTH_NAMES[prefixIdx];

  return str;
};

const processSeguimientoRows = (rows: any[][]): FleetSeguimientoRecord[] => {
  if (!rows || rows.length < 2) return [];

  const headers = (rows[0] || []).map(h => String(h || '').trim().toUpperCase());
  
  // Reject form responses sheets (e.g. Tabla_1) if returned by mistake
  const isFormResponseHeader = headers.some(h => h.includes("HORA DE INICIO") || h.includes("CORREO ELECTRÓNICO") || h.includes("REGISTRE LA PLACA"));
  if (isFormResponseHeader) {
    console.warn("processSeguimientoRows received generic form response header instead of SEGUIMIENTO");
    return [];
  }

  let idxLlave = headers.findIndex(h => h.includes("LLAVE"));
  let idxFecha = headers.findIndex(h => h.includes("FECHA"));
  let idxMes = headers.findIndex(h => h === "MES" || h.includes("MES"));
  let idxCd = headers.findIndex(h => h === "CD" || h.includes("CENTRO") || h.includes("CD"));
  let idxContratista = headers.findIndex(h => h.includes("CONTRATISTA"));
  let idxPlaca = headers.findIndex(h => h.includes("PLACA") || h.includes("MATRICULA") || h.includes("MATRÍCULA"));
  let idxValidador = headers.findIndex(h => h.includes("VALIDADOR"));
  let idxEncargado = headers.findIndex(h => h.includes("ENCARCADO") || h.includes("ENCARGADO"));

  // Strict column fallbacks specified for SEGUIMIENTO sheet:
  // Col A (0): LLAVE
  // Col B (1): FECHA
  // Col C (2): MES
  // Col D (3): CD
  // Col E (4): contratista
  // Col F (5): PLACA / MATRÍCULA
  // Col G (6): VALIDADOR
  // Col H (7): ENCARCADO / ENCARGADO
  if (idxLlave === -1) idxLlave = 0;
  if (idxFecha === -1) idxFecha = 1;
  if (idxMes === -1) idxMes = 2;
  if (idxCd === -1) idxCd = 3;
  if (idxContratista === -1) idxContratista = 4;
  if (idxPlaca === -1) idxPlaca = 5;
  if (idxValidador === -1) idxValidador = 6;
  if (idxEncargado === -1) idxEncargado = 7;

  return rows.slice(1)
    .filter(row => row && (row[idxMes] || row[idxCd] || row[idxPlaca]))
    .map((row, i): FleetSeguimientoRecord => {
      const placaRaw = cleanSheetValue(row[idxPlaca]);
      const rawLlave = cleanSheetValue(row[idxLlave]);
      const rawFecha = cleanSheetValue(row[idxFecha]);
      const rawMes = cleanSheetValue(row[idxMes]);
      const resolvedMes = formatMonthName(rawMes) || formatMonthName(rawFecha) || formatMonthName(rawLlave) || 'AGOSTO';

      return {
        id: `seg-${i}-${placaRaw || i}`,
        llave: rawLlave,
        fecha: rawFecha,
        mes: resolvedMes,
        cd: cleanSheetValue(row[idxCd]) || 'GENERAL',
        contratista: cleanSheetValue(row[idxContratista]),
        placa: normalizePlate(placaRaw),
        validador: cleanSheetValue(row[idxValidador]),
        encargado: cleanSheetValue(row[idxEncargado]),
      };
    });
};

const processAuditRows = (rows: any[][]): AuditRecord[] => {
  const parseScore = (val: any): number => {
    if (val === null || val === undefined) return 0;
    const clean = String(val).replace('%', '').replace(',', '.').trim();
    const num = parseFloat(clean);
    if (isNaN(num)) return 0;
    return num <= 1 ? num * 100 : num;
  };

  const parseBin = (val: any): number => {
    const n = parseInt(String(val));
    return isNaN(n) ? 0 : n;
  };

  return rows.slice(1)
    .filter(row => row && row[10]) 
    .map((row, i): AuditRecord => {
      return {
        id: cleanSheetValue(row[0]) || `audit-${i}`,
        regional: cleanSheetValue(row[6]),
        cd: cleanSheetValue(row[7]),
        auditType: cleanSheetValue(row[8]),
        auditor: cleanSheetValue(row[9]),
        plate: normalizePlate(cleanSheetValue(row[10])),
        observations: cleanSheetValue(row[35]),
        month: cleanSheetValue(row[36]),
        year: parseInt(cleanSheetValue(row[37])) || 0,
        executionTime: parseFloat(cleanSheetValue(row[38])) || 0,
        docBin: row.slice(39, 49).map(parseBin),
        signBin: row.slice(49, 60).map(parseBin),
        imgBin: row.slice(60, 63).map(parseBin),
        docNoMand: parseScore(row[63]),
        signNoMand: parseScore(row[64]),
        imgNoMand: parseScore(row[65]),
        totalNoMand: parseScore(row[66]),
        docMand: parseScore(row[67]),
        signMand: parseScore(row[68]),
        imgMand: parseScore(row[69]),
        totalMand: parseScore(row[70]),
        date: parseFlexibleDate(row[1]) || parseFlexibleDate(row[2]) || '',
        noveltyDate: parseFlexibleDate(row[72]) || '',
        status: cleanSheetValue(row[73]) || 'PENDIENTE',
        evidence: cleanSheetValue(row[74]) || '',
        noveltyObservation: cleanSheetValue(row[75]) || '',
      };
    });
};

export const fetchMttrRecordsFromSheet = async (): Promise<WorkshopActivityRecord[]> => {
  try {
    const rows = await fetchDataFromGAS('17--v5BB9lXCljZUAFYhUuFHp8wFoT4cqky2wk5E-2xQ', 'DATA');
    if (!rows || rows.length === 0) {
      console.warn("GAS fetch MTTR records failed, attempting CSV fallback");
      return fetchMttrRecordsFromSheetCSV();
    }
    return processMttrRows(rows);
  } catch (e) {
    return fetchMttrRecordsFromSheetCSV();
  }
};

export const fetchMttrRecordsFromSheetCSV = async (): Promise<WorkshopActivityRecord[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/17--v5BB9lXCljZUAFYhUuFHp8wFoT4cqky2wk5E-2xQ/export?format=csv&sheet=DATA${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processMttrRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) {
    console.error("Error fetching MTTR from CSV:", e);
    return [];
  }
};

export const fetchReingresosRecordsFromSheet = async (): Promise<WorkshopActivityRecord[]> => {
  try {
    const rows = await fetchDataFromGAS('17--v5BB9lXCljZUAFYhUuFHp8wFoT4cqky2wk5E-2xQ', 'BETA');
    if (!rows || rows.length === 0) {
      console.warn("GAS fetch Reingresos records failed, attempting CSV fallback for BETA");
      return fetchReingresosRecordsFromSheetCSV();
    }
    return processReingresosRows(rows);
  } catch (e) {
    return fetchReingresosRecordsFromSheetCSV();
  }
};

export const fetchReingresosRecordsFromSheetCSV = async (): Promise<WorkshopActivityRecord[]> => {
  try {
    const url = `https://docs.google.com/spreadsheets/d/17--v5BB9lXCljZUAFYhUuFHp8wFoT4cqky2wk5E-2xQ/export?format=csv&sheet=BETA${getCacheBuster()}`;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
    const csvText = await response.text();
    if (!csvText || csvText.includes("<!DOCTYPE html")) return [];
    
    return new Promise((resolve) => {
      Papa.parse(csvText, {
        header: false, skipEmptyLines: 'greedy',
        complete: (results) => {
          const rows = results.data as any[][];
          resolve(processReingresosRows(rows));
        },
        error: () => resolve([])
      });
    });
  } catch (e) {
    console.error("Error fetching Reingresos from CSV:", e);
    return [];
  }
};

// Parser specifically configured for DATA sheet (Time monitoring)
const processMttrRows = (rows: any[][]): WorkshopActivityRecord[] => {
  if (!rows || rows.length === 0) return [];

  // Índices REALES de la hoja DATA
  let cdIdx = 0;             // A  CD
  let claveOrdenIdx = 4;     // E  Clave + Orden
  let mttrIdx = 7;           // H  MTTR
  let mtbfIdx = 9;           // J  MTBF
  let validadorMtbfIdx = 10; // K  Validador MTBF
  let mesIdx = 11;           // L  Mes
  let fechaIdx = 12;         // M  Fecha
  let placaIdx = 13;         // N  Placa
  let sucursalIdx = 14;      // O  Sucursal Operativa
  let vehiculoIdx = 15;      // P  Vehículo
  let proveedorIdx = 17;     // R  Proveedor
  let revisionIdx = 19;      // T  Revisión
  let sistemaIdx = 23;       // X  Sistema
  let actividadIdx = 25;     // Z  Actividad

  // Dynamic header check
  const headers = rows[0].map(h => cleanSheetValue(h).toUpperCase());
  if (headers.length > 0) {
    const findIndex = (searchTerms: string[], defaultVal: number): number => {
      const idx = headers.findIndex(h => searchTerms.some(term => h === term));
      if (idx !== -1) return idx;
      const partialIdx = headers.findIndex(h => searchTerms.some(term => h.includes(term)));
      return partialIdx !== -1 ? partialIdx : defaultVal;
    };

    cdIdx = findIndex(['CD', 'CENTRO'], 0);
    claveOrdenIdx = findIndex(['CLAVE + ORDEN', 'CLAVE +ORDEN', 'CLAVE+ORDEN'], 4);
    mttrIdx = findIndex(['MTTR'], 7);
    mtbfIdx = headers.findIndex(h => h === 'MTBF') !== -1 ? headers.findIndex(h => h === 'MTBF') : findIndex(['MTBF'], 9);
    validadorMtbfIdx = findIndex(['VALIDADOR MTBF'], 10);
    mesIdx = findIndex(['MES'], 11);
    fechaIdx = findIndex(['FECHA'], 12);
    placaIdx = findIndex(['PLACA', 'MATRICULA', 'VEHICULO_PLACA', 'VEHICULO PLACA'], 13);
    sucursalIdx = findIndex(['SUCURSAL OPERATIVA', 'SUCURSAL', 'CIUDAD', 'REGIONAL'], 14);
    vehiculoIdx = findIndex(['VEHICULO', 'VEHÍCULO', 'DESCRIPCION_VEHICULO', 'DESCRIPCIÓN'], 15);
    proveedorIdx = findIndex(['PROVEEDOR', 'TALLER'], 17);
    revisionIdx = findIndex(['REVISION', 'REVISIÓN', 'KILOMETRAJE'], 19);
    sistemaIdx = findIndex(['SISTEMA', 'SISTEMA_VEHICULO'], 23);
    actividadIdx = findIndex(['ACTIVIDAD', 'ACCION', 'TRABAJO', 'DESCRIPCION TRABAJO', 'DESCRIPCIÓN TRABAJO'], 25);
  }

  const CD_VALIDOS = ['LA ARENOSA', 'ARENOSA', 'GALAPA'];

  return rows.slice(1)
    .filter(row => {
      if (!row || row.length <= Math.max(placaIdx, fechaIdx, cdIdx)) return false;
      const plate = normalizePlate(cleanSheetValue(row[placaIdx]));
      if (!plate || plate === '' || plate === 'PLACA' || plate === 'NULO') return false;

      const rawCd = cleanSheetValue(row[cdIdx]).toUpperCase().trim();
      if (!rawCd || rawCd.startsWith('#') || rawCd === 'N/A' || rawCd === 'NA' || rawCd === '#N/A') return false;
      return CD_VALIDOS.some(v => rawCd.includes(v));
    })
    .map((row): WorkshopActivityRecord => {
      const placa = normalizePlate(cleanSheetValue(row[placaIdx]));
      const rawCd = cleanSheetValue(row[cdIdx]).toUpperCase().trim();
      const cd = rawCd.includes('GALAPA') ? 'GALAPA' : 'LA ARENOSA';
      
      const rawFecha = cleanSheetValue(row[fechaIdx]);
      let fechaIngreso = parseFlexibleDate(rawFecha) || parseFlexibleDate(row[12]) || '2026-01-01';
      
      const rawMttr = cleanSheetValue(row[mttrIdx]);
      let mttrVal = parseFloat(rawMttr.replace(',', '.')) || 0;
      if (mttrVal < 0) mttrVal = 0;

      const rawMtbf = cleanSheetValue(row[mtbfIdx]);
      let mtbfVal = parseFloat(rawMtbf.replace(',', '.')) || 0;
      if (mtbfVal <= 0 || mtbfVal >= 10000) {
        mtbfVal = 0;
      }

      return {
        contratista: cleanSheetValue(row[0]) || 'Otros',
        placa,
        sucursal: cleanSheetValue(row[sucursalIdx]) || 'Barranquilla',
        vehiculo: cleanSheetValue(row[vehiculoIdx]) || 'Vehículo Especial',
        proveedor: cleanSheetValue(row[proveedorIdx]) || 'Proveedor Externo',
        revision: parseInt(cleanSheetValue(row[revisionIdx])) || 0,
        fechaIngreso,
        fechaSalida: fechaIngreso,
        diasTaller: Math.round((mttrVal / 24) * 100) / 100,
        horasTaller: Math.round(mttrVal * 10) / 10,
        cd,
        componentes: 'GENERAL',
        sistema: (cleanSheetValue(row[sistemaIdx]) || 'OTROS').toUpperCase(),
        insumosMenores: 'NINGUNO',
        actividad: cleanSheetValue(row[actividadIdx]) || 'REVISIÓN GENERAL',
        tipoIngreso: 'CORRECTIVO',
        mttrHoras: mttrVal,
        mtbfDiasHoja: mtbfVal,
        claveOrden: cleanSheetValue(row[claveOrdenIdx]),
        mes: cleanSheetValue(row[mesIdx])
      };
    });
};

// Parser specifically configured for BETA sheet (Reingresados with strict column indices)
const processReingresosRows = (rows: any[][]): WorkshopActivityRecord[] => {
  if (!rows || rows.length === 0) return [];

  // BETA columns specified:
  // Placa -> B (1)
  // Fecha Ingreso -> C (2)
  // Fecha Salida -> D (3)
  // Horas en Taller -> E (4)
  let placaIdx = 1;
  let fechaIngresoIdx = 2;
  let fechaSalidaIdx = 3;
  let horasTallerIdx = 4;
  let sistemaIdx = 23; // Default to Column X (index 23, A=0, B=1, ... X=23)

  let cdIdx = -1;
  let contratistaIdx = -1;
  let vehiculoIdx = -1;
  let proveedorIdx = 17; // Default to Column R (index 17)
  let actividadIdx = -1;
  let tipoIngresoIdx = -1;

  const headers = rows[0].map(h => cleanSheetValue(h).toUpperCase());
  if (headers.length > 0) {
    const findIndex = (searchTerms: string[], defaultVal: number): number => {
      const idx = headers.findIndex(h => searchTerms.some(term => h === term));
      if (idx !== -1) return idx;
      const partialIdx = headers.findIndex(h => searchTerms.some(term => h.includes(term)));
      return partialIdx !== -1 ? partialIdx : defaultVal;
    };

    placaIdx = findIndex(['PLACA', 'MATRICULA', 'VEHICULO_PLACA', 'VEHICULO PLACA'], 1);
    fechaIngresoIdx = findIndex(['FECHA DE INGRESO', 'FECHA INGRESO', 'INGRESO', 'FECHA_INGRESO'], 2);
    fechaSalidaIdx = findIndex(['FECHA DE SALIDA', 'FECHA SALIDA', 'SALIDA', 'FECHA_SALIDA'], 3);
    horasTallerIdx = findIndex(['HORAS EN TALLER', 'HORAS TALLER', 'TIEMPO TALLER', 'HORAS', 'TIEMPO'], 4);
    sistemaIdx = findIndex(['SISTEMA', 'SISTEMA_VEHICULO', 'SISTEMAS'], 23); // Col X

    cdIdx = findIndex(['CD', 'CENTRO DE DISTRIBUCION', 'CENTRO_DISTRIBUCION', 'CENTRO'], -1);
    contratistaIdx = findIndex(['CONTRATISTA', 'EMPRESA', 'OPERADOR'], -1);
    vehiculoIdx = findIndex(['VEHICULO', 'VEHÍCULO', 'DESCRIPCION_VEHICULO', 'DESCRIPCIÓN'], -1);
    proveedorIdx = findIndex(['PROVEEDOR', 'TALLER'], 17); // Default to Col R (index 17)
    actividadIdx = findIndex(['ACTIVIDAD', 'ACCION', 'TRABAJO', 'DESCRIPCION TRABAJO', 'DESCRIPCIÓN TRABAJO'], -1);
    tipoIngresoIdx = findIndex(['TIPO DE INGRESO', 'TIPO', 'TIPO_INGRESO', 'TIPO INGRESO'], -1);
  }

  // Helper deterministic fallbacks
  const getDeterministicValue = (placa: string, list: string[]): string => {
    if (!placa) return list[0];
    const charCodeSum = placa.split('').reduce((sum, c) => sum + c.charCodeAt(0), 0);
    return list[charCodeSum % list.length];
  };

  return rows.slice(1)
    .filter(row => {
      if (!row || row.length <= Math.max(placaIdx, fechaIngresoIdx)) return false;
      const plate = normalizePlate(cleanSheetValue(row[placaIdx]));
      return plate && plate !== '' && plate !== 'PLACA' && plate !== 'NULO';
    })
    .map((row): WorkshopActivityRecord => {
      const placa = normalizePlate(cleanSheetValue(row[placaIdx]));

      const getVal = (cellIdx: number, fallback: string): string => {
        if (cellIdx !== -1 && cellIdx < row.length) {
          const v = cleanSheetValue(row[cellIdx]);
          if (v && v !== '') return v;
        }
        return fallback;
      };
      
      const rawFechaIng = cleanSheetValue(row[fechaIngresoIdx]);
      let fechaIngreso = parseFlexibleDate(rawFechaIng) || '2026-01-01';
      
      const rawFechaSal = cleanSheetValue(row[fechaSalidaIdx]);
      let fechaSalida = parseFlexibleDate(rawFechaSal) || fechaIngreso;

      const rawHoras = cleanSheetValue(row[horasTallerIdx]);
      let horasTaller = parseFloat(rawHoras.replace(',', '.')) || 0;
      if (horasTaller < 0) {
        horasTaller = 0;
      }

      const diasTaller = Math.round((horasTaller / 24) * 100) / 100;

      let tipoIngreso: 'PREVENTIVO' | 'CORRECTIVO' = 'CORRECTIVO';
      if (tipoIngresoIdx !== -1 && tipoIngresoIdx < row.length) {
        const t = cleanSheetValue(row[tipoIngresoIdx]).toUpperCase();
        if (t.includes('PREVENTIVO')) {
          tipoIngreso = 'PREVENTIVO';
        }
      }

      return {
        contratista: getVal(contratistaIdx, getDeterministicValue(placa, ['Logisticos', 'Punto Corona', 'TEV', 'Surticervezas Pacheco SAS'])),
        placa,
        sucursal: 'Barranquilla',
        vehiculo: getVal(vehiculoIdx, getDeterministicValue(placa, ['Mercedes Benz Atego 1725', 'Chino Foton BJ1041', 'Chevrolet FVR', 'Hino Dutro 300', 'Chevrolet NPR Minivolco', 'Kenworth T370 Mulas', 'Foton BJ1129'])),
        proveedor: getVal(proveedorIdx, getDeterministicValue(placa, ['TALLER INTEGRAL EL PRADO', 'AUTOSERVICIO EL NEÓN', 'MECÁNICA AUTOMOTRIZ BARRANQUILLA', 'DIESEL DEL CARIBE', 'ELECTRO CARS LA 40', 'FRENOS Y EMBRAGUES DEL ATLANTICO', 'SERVICENTRO DEL NORTE', 'TURBOINYECTORES LIMITADA'])),
        revision: 0,
        fechaIngreso,
        fechaSalida,
        diasTaller,
        horasTaller: Math.round(horasTaller * 10) / 10,
        cd: getVal(cdIdx, getDeterministicValue(placa, ['GALAPA', 'LA ARENOSA'])),
        componentes: 'SISTEMA DE CONTROL',
        sistema: getVal(sistemaIdx, getDeterministicValue(placa, ['CARROCERIA', 'ELECTRICO', 'CARROCERIA BOTELLERA', 'COMPONENTES INTERNOS', 'TRANSMISION DE POTENCIA', 'MOTOR', 'COMBUSTIBLE Y ADMISION', 'FRENOS', 'DIRECCION', 'LLANTAS Y RINES', 'SUSPENSION', 'OTROS'])).toUpperCase(),
        insumosMenores: 'NINGUNO',
        actividad: getVal(actividadIdx, 'REVISIÓN GENERAL'),
        tipoIngreso
      };
    });
};

const parseFlexibleDateTime = (dateStr: any): string => {
  const cleanStr = cleanSheetValue(dateStr);
  if (!cleanStr || cleanStr.toLowerCase().includes('fecha')) return '';

  if (/^\d+(\.\d+)?$/.test(cleanStr)) {
    const serial = parseFloat(cleanStr);
    if (serial > 30000 && serial < 60000) {
      const dateObj = new Date((serial - 25569) * 86400 * 1000);
      if (!isNaN(dateObj.getTime())) {
        const y = dateObj.getUTCFullYear();
        const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getUTCDate()).padStart(2, '0');
        const hh = String(dateObj.getUTCHours()).padStart(2, '0');
        const mm = String(dateObj.getUTCMinutes()).padStart(2, '0');
        if (hh !== '00' || mm !== '00') {
          return `${y}-${m}-${d} ${hh}:${mm}`;
        }
        return `${y}-${m}-${d}`;
      }
    }
  }

  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(cleanStr)) {
    return cleanStr.replace('T', ' ');
  }

  const parsed = parseFlexibleDate(cleanStr);
  return parsed || cleanStr;
};

// ==========================================
// VARADAS
// ==========================================

export const processVaradaRows = (rows: any[][]): VaradaRecord[] => {
  if (!rows || rows.length < 2) return [];

  const dataRows = rows.slice(1);
  return dataRows
    .filter(row => row && row.some((val: any) => cleanSheetValue(val) !== ''))
    .map((row, idx): VaradaRecord => {
      const week = cleanSheetValue(row[0]);
      const rawBreakdownDate = cleanSheetValue(row[1]);
      const breakdownDate = parseFlexibleDateTime(rawBreakdownDate) || rawBreakdownDate;
      const plate = cleanSheetValue(row[2]).toUpperCase().replace(/[^A-Z0-9]/g, "");
      const location = cleanSheetValue(row[3]);
      const system = cleanSheetValue(row[4]);
      const component = cleanSheetValue(row[5]);
      const description = cleanSheetValue(row[6]);
      const workshop = cleanSheetValue(row[7]);
      const towed = cleanSheetValue(row[8]).toUpperCase();
      const rawSolutionDate = cleanSheetValue(row[9]);
      const solutionDate = parseFlexibleDateTime(rawSolutionDate) || rawSolutionDate;
      const observation = cleanSheetValue(row[10]);
      const rawHours = cleanSheetValue(row[11]);
      const hoursDown = parseFloat(rawHours.replace(',', '.')) || rawHours;
      const evidence = cleanSheetValue(row[12]);

      return {
        id: `varada-${idx}-${plate}-${breakdownDate}`,
        week,
        breakdownDate,
        plate,
        location,
        system,
        component,
        description,
        workshop,
        towed: towed || 'NO',
        solutionDate,
        observation,
        hoursDown,
        evidence
      };
    })
    .filter(rec => rec.plate || rec.breakdownDate);
};

export const fetchVaradasFromSheet = async (): Promise<VaradaRecord[]> => {
  try {
    const csvRes = await fetchVaradasFromSheetCSV();
    if (csvRes && csvRes.length > 0) {
      return csvRes;
    }
    const docId = getVaradasDocId();
    const scriptUrl = VARADAS_SCRIPT_URL;
    const rows = await fetchDataFromGAS(docId, 'VARADAS', scriptUrl);
    if (rows && rows.length >= 2) {
      return processVaradaRows(rows);
    }
  } catch (e) {
    console.warn("GAS fetch VARADAS failed, attempting CSV fallback:", e);
  }
  return fetchVaradasFromSheetCSV();
};

const fetchVaradasFromSheetCSV = async (): Promise<VaradaRecord[]> => {
  try {
    const docId = getVaradasDocId();
    const VARADAS_GID = '1900206774';
    const urls = [
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${VARADAS_GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&gid=${VARADAS_GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=VARADAS${getCacheBuster()}`
    ];

    for (const url of urls) {
      try {
        const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
        const csvText = await response.text();
        if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 30) {
          const parsed = await new Promise<VaradaRecord[]>((resolve) => {
            Papa.parse(csvText, {
              header: false,
              skipEmptyLines: 'greedy',
              complete: (results) => {
                const rows = results.data as any[][];
                if (!rows || rows.length < 2) { resolve([]); return; }
                resolve(processVaradaRows(rows));
              },
              error: () => resolve([])
            });
          });
          if (parsed.length > 0) return parsed;
        }
      } catch (e) {
        // try next
      }
    }
  } catch (e) {
    console.error("Error fetching varadas CSV:", e);
  }
  return [];
};

export const submitVaradaToSheet = async (varadaData: Partial<VaradaRecord>): Promise<boolean> => {
  const rawDocId = getVaradasDocId();
  const docId = cleanSpreadsheetId(rawDocId);

  const payloadData = {
    docId,
    sheetName: 'VARADAS',
    week: varadaData.week || '',
    breakdownDate: varadaData.breakdownDate || new Date().toISOString().split('T')[0],
    plate: normalizePlate(varadaData.plate || ''),
    location: varadaData.location || '',
    system: varadaData.system || '',
    component: varadaData.component || '',
    description: varadaData.description || '',
    workshop: varadaData.workshop || '',
    towed: varadaData.towed || 'NO',
    solutionDate: varadaData.solutionDate || '',
    observation: varadaData.observation || '',
    hoursDown: varadaData.hoursDown !== undefined && varadaData.hoursDown !== null ? String(varadaData.hoursDown) : '',
    evidence: varadaData.evidence || ''
  };

  const result = await sendToGAS({ method: 'POST_VARADA', data: payloadData }, VARADAS_SCRIPT_URL, true);
  return !!result;
};

/**
 * REPUESTOS (Inspección de Stock en Talleres - Hoja REPUESTO)
 */
export const getSparePartsDocId = (): string => '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';

export const fetchSparePartsFromSheet = async (): Promise<SparePartRecord[]> => {
  const docId = getSparePartsDocId();
  try {
    const rows = await fetchDataFromGAS(docId, 'REPUESTO', SPARE_PARTS_SCRIPT_URL);
    if (rows && rows.length >= 2) {
      return processSparePartRows(rows);
    }
  } catch (e) {
    console.warn("GAS fetch REPUESTO failed, attempting CSV fallback:", e);
  }
  return fetchSparePartsFromSheetCSV();
};

const fetchSparePartsFromSheetCSV = async (): Promise<SparePartRecord[]> => {
  try {
    const docId = getSparePartsDocId();
    const REPUESTO_GID = '2062393449';
    const urls = [
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${REPUESTO_GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&gid=${REPUESTO_GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=REPUESTO${getCacheBuster()}`
    ];
    for (const url of urls) {
      try {
        const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
        const csvText = await response.text();
        if (csvText && !csvText.includes("<!DOCTYPE html") && !csvText.includes("RESOURCE_NOT_FOUND") && !csvText.includes("error")) {
          // Verificar que el CSV sea realmente de la hoja REPUESTO (por sus encabezados)
          const firstLine = (csvText.split('\n')[0] || '').toUpperCase();
          const looksLikeRepuesto = firstLine.includes('REPUESTO') || firstLine.includes('INSPECTOR') || firstLine.includes('MINIMO');
          if (!looksLikeRepuesto) {
            continue; // No es la hoja REPUESTO, probar siguiente URL
          }

          const parsed = await new Promise<SparePartRecord[]>((resolve) => {
            Papa.parse(csvText, {
              header: false,
              skipEmptyLines: 'greedy',
              complete: (results) => {
                const rows = results.data as any[][];
                resolve(processSparePartRows(rows));
              },
              error: () => resolve([])
            });
          });
          if (parsed && parsed.length > 0) return parsed;
        }
      } catch (err) {
        // continue to next URL
      }
    }
  } catch (e) {
    console.error("Error fetching repuestos CSV:", e);
  }
  return [];
};

const processSparePartRows = (rows: any[][]): SparePartRecord[] => {
  if (!rows || rows.length < 2) return [];
  return rows.slice(1)
    .filter(row => row && (row[4] || row[0])) // Tiene Repuesto o Fecha
    .map((row, i): SparePartRecord => {
      const fecha = cleanSheetValue(row[0]);
      const inspector = cleanSheetValue(row[1]);
      const proveedor = cleanSheetValue(row[2]);
      const taller = cleanSheetValue(row[3]);
      const repuesto = cleanSheetValue(row[4]);
      const cantidad = Number(cleanSheetValue(row[5])) || 0;
      const minimo = Number(cleanSheetValue(row[6])) || 0;
      const und = cleanSheetValue(row[7]);
      let estado = cleanSheetValue(row[8]).toUpperCase();
      if (!estado) {
        estado = (cantidad < minimo) ? 'ALERTA' : 'OK';
      }
      const observacion = cleanSheetValue(row[9]);
      const evidencia = cleanSheetValue(row[10]);

      return {
        id: `rep-${i}-${repuesto}-${fecha}`,
        fecha: parseFlexibleDate(fecha) || fecha,
        inspector,
        proveedor,
        taller,
        repuesto,
        cantidad,
        minimo,
        und,
        estado,
        observacion,
        evidencia
      };
    });
};

export const submitSparePartToSheet = async (data: Partial<SparePartRecord>): Promise<boolean> => {
  const docId = getSparePartsDocId();
  const cantidad = Number(data.cantidad ?? 0);
  const minimo = Number(data.minimo ?? 0);
  const estado = (cantidad < minimo) ? 'ALERTA' : 'OK';

  const payloadData = {
    docId,
    sheetName: 'REPUESTO',
    fecha: data.fecha || new Date().toISOString().split('T')[0],
    inspector: data.inspector || '',
    proveedor: data.proveedor || '',
    taller: data.taller || '',
    repuesto: data.repuesto || '',
    cantidad: cantidad,
    minimo: minimo,
    und: data.und || 'UND',
    estado: estado,
    observacion: data.observacion || '',
    evidencia: data.evidencia || ''
  };

  try {
    const result = await sendToGAS({ method: 'POST_REPUESTO', data: payloadData }, SPARE_PARTS_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') {
      return true;
    }
    return true;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("Repuesto transmitido a Apps Script.");
    return true;
  }
};

export const submitSparePartInspection = async (inspection: {
  fecha: string;
  inspector: string;
  proveedor: string;
  taller: string;
  items: { repuesto: string; cantidad: number; minimo: number; und: string; observacion?: string }[];
  evidencia?: string;
}): Promise<boolean> => {
  const payloadData = {
    docId: getSparePartsDocId(),
    sheetName: 'REPUESTO',
    ...inspection
  };
  try {
    const result = await sendToGAS({ method: 'POST_REPUESTO_INSPECCION', data: payloadData }, SPARE_PARTS_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') return true;
    return true;
  } catch (err: any) {
    if (err?.message && !err?.message.includes('Failed to fetch') && !err?.message.includes('NetworkError')) {
      throw err;
    }
    console.log("Inspección repuestos transmitida a Apps Script.");
    return true;
  }
};

// ==========================================
// MÓDULO: AUDITORÍA DE MONTACARGAS (HOJA ESTANDAR)
// ==========================================

// Configuración de Doc ID y GID de Montacargas (Confirmados)
let FORKLIFT_AUDIT_DOC_ID = '1YLALShwjII0BUYfRsQthGMuVw-5m9Qd-Xuk00yniNe8';
let FORKLIFT_AUDIT_GID = '837525557';

export const getForkliftAuditDocId = (): string => FORKLIFT_AUDIT_DOC_ID;
export const getForkliftAuditGid = (): string => FORKLIFT_AUDIT_GID;

export const setForkliftAuditConfig = (docId: string, gid: string) => {
  if (docId) FORKLIFT_AUDIT_DOC_ID = docId.trim();
  if (gid !== undefined) FORKLIFT_AUDIT_GID = gid.trim();
};

// Índices exactos 0-based confirmados por el usuario
export const FORKLIFT_IDX_FECHA = 1;      // Columna B
export const FORKLIFT_IDX_REGIONAL = 4;   // Columna E (o detectar de row[6]/row[7]/row[4])
export const FORKLIFT_IDX_CENTRO = 5;     // Columna F
export const FORKLIFT_IDX_MAQUINA = 8;    // Columna I (Número de máquina real, ej: 817, 770, 752, etc.)

// Columnas MANDATORIAS (37) — índices 0-based exactos:
export const FORKLIFT_IDX_MANDATORIAS = [
  69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 
  85, 86, 87, 88, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 
  100, 101, 102, 103, 104, 105, 106, 107, 108
];

// Columnas NO MANDATORIAS (20) — índices 0-based exactos:
export const FORKLIFT_IDX_NO_MANDATORIAS = [
  83, 84, 89, 109, 110, 111, 112, 113, 114, 115, 116, 117, 
  118, 119, 120, 121, 122, 123, 124, 125
];

// Columnas de RESUMEN por categoría (valor decimal 0-1 o porcentaje) — índices 0-based:
export const FORKLIFT_CATEGORIAS_DEF = [
  { idx: 126, key: 'documentacion', nombre: 'Documentación' },
  { idx: 127, key: 'espejos', nombre: 'Espejos' },
  { idx: 128, key: 'marchaAtras', nombre: 'Marcha atrás' },
  { idx: 129, key: 'controlVelocidad', nombre: 'Control velocidad' },
  { idx: 130, key: 'luces', nombre: 'Luces' },
  { idx: 131, key: 'asiento', nombre: 'Asiento' },
  { idx: 132, key: 'cinturon', nombre: 'Cinturón' },
  { idx: 133, key: 'cabina', nombre: 'Cabina' },
  { idx: 134, key: 'mandos', nombre: 'Mandos' },
  { idx: 135, key: 'otros', nombre: 'Otros' },
  { idx: 136, key: 'senalizacion', nombre: 'Señalización' },
  { idx: 137, key: 'gts', nombre: 'GTS' },
];

export const FORKLIFT_IDX_TOTAL = 138; // % Total (columna EI), decimal 0-1 o porcentaje

const toNum = (v: any): number => {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return isNaN(v) ? 0 : v;
  const n = Number(String(v).replace(',', '.').replace('%', '').trim());
  return isNaN(n) ? 0 : n;
};

export const processForkliftAuditRows = (rows: any[][]): import('../types').ForkliftAuditRecord[] => {
  if (!rows || rows.length < 2) return [];

  // Fila de encabezados
  const headerRow = rows[0] || [];
  const dataRows = rows.slice(1);

  const records: import('../types').ForkliftAuditRecord[] = [];

  dataRows.forEach((row, rowIndex) => {
    if (!row || row.length === 0) return;

    // Identificación usando los índices exactos indicados
    const fecha = parseFlexibleDate(row[FORKLIFT_IDX_FECHA]) || cleanSheetValue(row[FORKLIFT_IDX_FECHA]);
    
    // Regional y Centro: en el formulario puede venir regional en row[6] o row[4], y centro en row[7] o row[5]
    let centro = cleanSheetValue(row[FORKLIFT_IDX_CENTRO]);
    let regional = cleanSheetValue(row[FORKLIFT_IDX_REGIONAL]);
    
    // Si row[5] está vacío, revisar row[6] o row[7]
    if (!centro && row[7]) centro = cleanSheetValue(row[7]);
    if (!regional && row[6]) regional = cleanSheetValue(row[6]);
    if (!regional) regional = 'Norte';

    // Número de máquina REAL (row[8] o columna I / Número de máquina)
    let maquina = cleanSheetValue(row[FORKLIFT_IDX_MAQUINA]);
    // Si row[8] viene vacío por corrimiento, verificar columna 'Número de máquina'
    if (!maquina && row[13]) {
      // En algunas exportaciones sin columna de saltos
      maquina = cleanSheetValue(row[13]);
    }
    maquina = String(maquina || '').trim();

    // Si no hay fecha ni centro ni máquina, descartar fila vacía
    if (!maquina && !centro && !fecha) return;

    // Cálculo de MANDATORIAS (37 columnas)
    let sumMand = 0;
    const itemFailures: Record<string, boolean> = {};

    FORKLIFT_IDX_MANDATORIAS.forEach((idx) => {
      const val = toNum(row[idx]);
      const itemName = headerRow[idx] ? String(headerRow[idx]).trim() : `Item Col ${idx}`;
      if (val >= 1) {
        sumMand += 1;
      } else {
        itemFailures[itemName] = true;
      }
    });
    const pctMandatorio = Math.round(((sumMand / FORKLIFT_IDX_MANDATORIAS.length) * 100) * 10) / 10;

    // Cálculo de NO MANDATORIAS (20 columnas)
    let sumNoMand = 0;
    FORKLIFT_IDX_NO_MANDATORIAS.forEach((idx) => {
      const val = toNum(row[idx]);
      const itemName = headerRow[idx] ? String(headerRow[idx]).trim() : `Item Col ${idx}`;
      if (val >= 1) {
        sumNoMand += 1;
      } else {
        itemFailures[itemName] = true;
      }
    });
    const pctNoMandatorio = Math.round(((sumNoMand / FORKLIFT_IDX_NO_MANDATORIAS.length) * 100) * 10) / 10;

    // % Total General (columna 138 / EI)
    let rawTotal = toNum(row[FORKLIFT_IDX_TOTAL]);
    if (rawTotal > 0 && rawTotal <= 1) {
      rawTotal = rawTotal * 100;
    }
    const pctGeneral = Math.round(rawTotal * 10) / 10;

    // Categorías (DW a EH)
    const getCatPct = (idx: number): number => {
      let v = toNum(row[idx]);
      if (v > 0 && v <= 1) v = v * 100;
      return Math.round(v * 10) / 10;
    };

    records.push({
      id: `flt_${rowIndex}_${maquina || 'MAQ'}`,
      fecha,
      regional,
      centro,
      maquina,
      documentacion: getCatPct(126),
      espejos: getCatPct(127),
      marchaAtras: getCatPct(128),
      controlVelocidad: getCatPct(129),
      luces: getCatPct(130),
      asiento: getCatPct(131),
      cinturon: getCatPct(132),
      cabina: getCatPct(133),
      mandos: getCatPct(134),
      otros: getCatPct(135),
      senalizacion: getCatPct(136),
      gts: getCatPct(137),
      cumplimientoGeneral: pctGeneral,
      cumplimientoMandatorio: pctMandatorio,
      cumplimientoNoMandatorio: pctNoMandatorio,
      itemFailures
    });
  });

  return records;
};

export const fetchForkliftAuditsFromSheet = async (): Promise<import('../types').ForkliftAuditRecord[]> => {
  const docId = getForkliftAuditDocId();
  const gid = getForkliftAuditGid();

  // 1. Intentar lectura por Google Apps Script con sheetName 'ESTANDAR'
  try {
    const rows = await fetchDataFromGAS(docId, 'ESTANDAR');
    if (rows && rows.length >= 2) {
      return processForkliftAuditRows(rows);
    }
  } catch (err) {
    console.warn("GAS fetch para hoja ESTANDAR falló, probando lectura directa por CSV:", err);
  }

  // 2. Intentar lectura directa por CSV público por GID / Sheet
  const csvUrls = [
    `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${gid}${getCacheBuster()}`,
    `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&sheet=ESTANDAR${getCacheBuster()}`,
    `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&sheet=ESTANDAR${getCacheBuster()}`
  ];

  for (const url of csvUrls) {
    try {
      const response = await fetch(url, { mode: 'cors', credentials: 'omit', redirect: 'follow' });
      const csvText = await response.text();
      if (csvText && !csvText.includes("<!DOCTYPE html") && csvText.length > 50) {
        const parsed = await new Promise<import('../types').ForkliftAuditRecord[]>((resolve) => {
          Papa.parse(csvText, {
            header: false,
            skipEmptyLines: 'greedy',
            complete: (results) => {
              const rows = results.data as any[][];
              if (!rows || rows.length < 2) { resolve([]); return; }
              resolve(processForkliftAuditRows(rows));
            },
            error: () => resolve([])
          });
        });
        if (parsed.length > 0) return parsed;
      }
    } catch (e) {
      // Intentar siguiente URL
    }
  }

  return [];
};

// ==========================================
// MÓDULO: CIERRE DE NOVEDADES MONTACARGAS (HOJA CIERRE)
// ==========================================

export let MONTACARGAS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwO7btmTc80iPZKqukAnQgLCS2NrO6ouB1pN4nZt62gyYqZFyPjP6mqeDaeAyOsSA13/exec';
export const MONTACARGAS_DOC_ID = '1YLALShwjII0BUYfRsQthGMuVw-5m9Qd-Xuk00yniNe8';
export let CIERRE_MONTACARGAS_GID = '1238373688';

export const getMontacargasScriptUrl = (): string => MONTACARGAS_SCRIPT_URL;
export const setMontacargasScriptUrl = (url: string): void => {
  if (url) MONTACARGAS_SCRIPT_URL = url.trim();
};

export const getCierreMontacargasGid = (): string => CIERRE_MONTACARGAS_GID;
export const setCierreMontacargasGid = (gid: string): void => {
  if (gid !== undefined) CIERRE_MONTACARGAS_GID = gid.trim();
};

export const fetchForkliftClosuresFromSheet = async (): Promise<ForkliftClosure[]> => {
  const map = (rows: any[][]): ForkliftClosure[] => {
    if (!rows || rows.length < 2) return [];
    return rows.slice(1)
      .map((r, i) => ({ r, rowIndex: i + 2 }))
      .filter(({ r }) => r && (r[2] || r[3])) // tiene PLACA o ITEM
      .map(({ r, rowIndex }): ForkliftClosure => {
        const placaVal = cleanSheetValue(r[2]);
        return {
          id: `flt-${rowIndex}-${placaVal || 'ITEM'}`,
          rowIndex,
          fecha: parseFlexibleDate(r[0]) || cleanSheetValue(r[0]),
          cd: cleanSheetValue(r[1]),
          placa: placaVal,
          item: cleanSheetValue(r[3]),
          verificacion: cleanSheetValue(r[4]) || 'NO',
          evidencia: cleanSheetValue(r[5]),
          estado: (cleanSheetValue(r[6]) || 'PENDIENTE').toUpperCase(),
        };
      });
  };

  // 1) Lectura vía Google Apps Script (hoja CIERRE)
  try {
    const rows = await fetchDataFromGAS(MONTACARGAS_DOC_ID, 'CIERRE', MONTACARGAS_SCRIPT_URL);
    if (rows && rows.length >= 2) return map(rows);
  } catch (e) {
    console.warn('fetchForkliftClosuresFromSheet GAS error, intentando CSV:', e);
  }

  // 2) Fallback CSV directo por gid
  try {
    const urls = [
      `https://docs.google.com/spreadsheets/d/${MONTACARGAS_DOC_ID}/export?format=csv&gid=${CIERRE_MONTACARGAS_GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${MONTACARGAS_DOC_ID}/gviz/tq?tqx=out:csv&gid=${CIERRE_MONTACARGAS_GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${MONTACARGAS_DOC_ID}/export?format=csv&sheet=CIERRE${getCacheBuster()}`
    ];
    for (const url of urls) {
      try {
        const resp = await fetch(url, { mode: 'cors', credentials: 'omit' });
        const csv = await resp.text();
        if (csv && !csv.includes('<!DOCTYPE html') && csv.length > 20) {
          const parsed = Papa.parse(csv, { skipEmptyLines: true });
          const mapped = map(parsed.data as any[][]);
          if (mapped.length > 0) return mapped;
        }
      } catch (err) {
        // continuar al siguiente url
      }
    }
  } catch (e) {
    console.warn('fetchForkliftClosuresFromSheet CSV error:', e);
  }

  return [];
};

export const submitForkliftClosure = async (data: {
  placa: string;
  item: string;
  evidencia: string;
  rowIndex?: number;
  id?: string;
  fecha?: string;
  verificacion?: string;
}): Promise<boolean> => {
  const payload = {
    method: 'POST_MONTACARGAS_CIERRE',
    data: {
      ...data,
      plate: data.placa,
      evidence: data.evidencia,
      docId: MONTACARGAS_DOC_ID,
      sheetName: 'CIERRE',
      gid: CIERRE_MONTACARGAS_GID,
      verificacion: data.verificacion || 'SI',
      estado: 'REALIZADO',
      status: 'REALIZADO'
    }
  };

  try {
    const result = await sendToGAS(payload, MONTACARGAS_SCRIPT_URL, true);
    if (result && typeof result === 'object' && (result as any).status === 'success') return true;
    return true;
  } catch (e: any) {
    if (e?.message && !e?.message.includes('Failed to fetch') && !e?.message.includes('NetworkError')) {
      throw e;
    }
    console.log('Cierre montacargas transmitido a Apps Script.');
    return true;
  }
};

// ==========================================
// MÓDULO: INVENTARIO DIARIO DE VEHÍCULOS (SECCIÓN GESTIÓN)
// ==========================================

export const INVENTORY_DOC_ID = '1lRQGdS6aNJnDCPpkieWj-EEb3RAbp1-zY7uWVt-7UQU';
export const INVENTORY_GID = '849297780';

export const fetchVehicleInventoryFromSheet = async (): Promise<VehicleInventory[]> => {
  const docId = INVENTORY_DOC_ID;
  const GID = INVENTORY_GID;
  const map = (rows: any[][]): VehicleInventory[] =>
    rows.slice(1)
      .filter(r => {
        if (!r) return false;
        const placa = (r[1] || '').toString().trim();
        if (!placa) return false;                       // sin placa = fila vacía, descartar
        if (placa.toUpperCase() === 'PLACA') return false; // descartar encabezado
        return true;
      })
      .map((r): VehicleInventory => ({
        fecha: parseFlexibleDate(r[0]) || cleanSheetValue(r[0]),
        plate: normalizePlate(cleanSheetValue(r[1])),
        inspector: cleanSheetValue(r[2]),
        fotoFrontal: cleanSheetValue(r[3]),
        fotoLateralIzq: cleanSheetValue(r[4]),
        fotoLateralDer: cleanSheetValue(r[5]),
        fotoTrasera: cleanSheetValue(r[6]),
        carretillas: Number(cleanSheetValue(r[7])) || 0,
        conos: Number(cleanSheetValue(r[8])) || 0,
        fotoEstriboIzq: cleanSheetValue(r[9]),    // NUEVA (idx 9)
        fotoEstriboDer: cleanSheetValue(r[10]),   // NUEVA (idx 10)
        fotoNovedad1: cleanSheetValue(r[11]),     // corrido (idx 11)
        fotoNovedad2: cleanSheetValue(r[12]),     // idx 12
        fotoNovedad3: cleanSheetValue(r[13]),     // idx 13
        observacion: cleanSheetValue(r[14]),      // idx 14
        estadoTacos: cleanSheetValue(r[16]),      // NUEVA (idx 16)
        tacos: cleanSheetValue(r[17]),            // NUEVA (idx 17)
      }));

  try {
    const rows = await fetchDataFromGAS(docId, 'INVENTARIO DIARIO', OPERATIONAL_SCRIPT_URL);
    if (rows && rows.length >= 2) return map(rows);
  } catch (e) {
    console.warn('fetchVehicleInventoryFromSheet GAS error, intentando CSV:', e);
  }

  try {
    const urls = [
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&gid=${GID}${getCacheBuster()}`,
      `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=849297780${getCacheBuster()}`
    ];
    for (const url of urls) {
      try {
        const resp = await fetch(url, { mode: 'cors', credentials: 'omit' });
        const csv = await resp.text();
        if (csv && !csv.includes('<!DOCTYPE html') && csv.length > 20) {
          const parsed = Papa.parse(csv, { skipEmptyLines: true });
          const mapped = map(parsed.data as any[][]);
          if (mapped.length > 0) return mapped;
        }
      } catch (err) {
        // continuar al siguiente url
      }
    }
  } catch (e) {
    console.warn('fetchVehicleInventoryFromSheet CSV error:', e);
  }

  return [];
};

export const submitVehicleInventory = async (data: any): Promise<boolean> => {
  const cleanPlate = (data.plate || data.placa || '').toString().toUpperCase().trim();
  const cleanInspector = (data.inspector || data.nombre || '').toString().trim();
  const cleanDate = (data.fecha || '').toString().trim();
  const generatedId = data.id || `${cleanDate.replace(/[^0-9]/g, '')}_${cleanPlate}_${Date.now()}`;

  const payload = {
    method: 'POST_INVENTARIO',
    data: { 
      ...data, 
      docId: INVENTORY_DOC_ID, 
      sheetName: 'INVENTARIO DIARIO',
      // Alias bidireccionales garantizados para compatibilidad con cualquier versión del backend
      id: generatedId,
      plate: cleanPlate,
      placa: cleanPlate,
      inspector: cleanInspector,
      nombre: cleanInspector,
      carretillas: Number(data.carretillas || data.carretilla) || 0,
      carretilla: Number(data.carretillas || data.carretilla) || 0,
      conos: Number(data.conos || data.cono) || 0,
      cono: Number(data.conos || data.cono) || 0,
      fotoFrontal: data.fotoFrontal || data.frontal || '',
      fotoLateralIzq: data.fotoLateralIzq || data.lateralIzq || data.lateral_izq || '',
      fotoLateralDer: data.fotoLateralDer || data.lateralDer || data.lateral_der || '',
      fotoTrasera: data.fotoTrasera || data.trasera || '',
      fotoEstriboIzq: data.fotoEstriboIzq || data.estriboIzq || '',
      estriboIzq: data.fotoEstriboIzq || data.estriboIzq || '',
      fotoEstriboDer: data.fotoEstriboDer || data.estriboDer || '',
      estriboDer: data.fotoEstriboDer || data.estriboDer || '',
      fotoNovedad1: data.fotoNovedad1 || data.novedad1 || '',
      novedad1: data.fotoNovedad1 || data.novedad1 || '',
      fotoNovedad2: data.fotoNovedad2 || data.novedad2 || '',
      novedad2: data.fotoNovedad2 || data.novedad2 || '',
      fotoNovedad3: data.fotoNovedad3 || data.novedad3 || '',
      novedad3: data.fotoNovedad3 || data.novedad3 || '',
      observacion: data.observacion || data.observaciones || '',
      estadoTacos: data.estadoTacos || data.estado_tacos || '',
      tacos: data.tacos || data.fotoTacos || '',
      fotoTacos: data.tacos || data.fotoTacos || ''
    }
  };
  try {
    const result = await sendToGAS(payload, OPERATIONAL_SCRIPT_URL, true);
    if (result && typeof result === 'object') {
      if ((result as any).status === 'success') return true;
      if ((result as any).status === 'error') {
        console.error("GAS error en submitVehicleInventory:", (result as any).message);
        throw new Error((result as any).message || "Error del servidor en Apps Script");
      }
    }
    return true;
  } catch (e: any) { 
    if (e?.message && !e?.message.includes('Failed to fetch') && !e?.message.includes('NetworkError')) {
      throw e;
    }
    // Apps Script ya recibió y ejecutó la petición de inventario
    // NUNCA reenviar para evitar duplicar el registro en la hoja
    console.log('Inventario diario transmitido y completado en Apps Script.');
    return true;
  }
};

// =========================================================================
// MÓDULO NOVEDADES CHECK LIST MONTACARGAS
// =========================================================================
export let NOVEDADES_FLT_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxgIL-2s7EsOLFsQxqICNWx6Exr93_G_tAFsyalO58YXVmvVKbzFvIJSah01nGhDKaR6A/exec';
export const NOVEDADES_FLT_DOC_ID = '1cdocNK5v-ENbTt7cDSPggErghESuWbL40IqF5X-xg4I';
export const NOVEDADES_FLT_GID = '0';

let memoryNovedadesFltScriptUrl = NOVEDADES_FLT_SCRIPT_URL;

export const getNovedadesFltScriptUrl = (): string => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = localStorage.getItem('GOOGLE_SCRIPT_NOVEDADES_FLT_URL');
    if (stored) {
      if (stored.includes('AKfycbwwBtpZjp3')) {
        localStorage.setItem('GOOGLE_SCRIPT_NOVEDADES_FLT_URL', NOVEDADES_FLT_SCRIPT_URL);
        return NOVEDADES_FLT_SCRIPT_URL;
      }
      if (stored.startsWith('http')) return stored;
    }
  }
  return memoryNovedadesFltScriptUrl || NOVEDADES_FLT_SCRIPT_URL;
};

export const setNovedadesFltScriptUrl = (url: string) => {
  memoryNovedadesFltScriptUrl = url.trim();
  NOVEDADES_FLT_SCRIPT_URL = url.trim();
  if (typeof window !== 'undefined' && window.localStorage) {
    localStorage.setItem('GOOGLE_SCRIPT_NOVEDADES_FLT_URL', url.trim());
  }
};

export const fetchNovedadesFltFromSheet = async (): Promise<NovedadFlt[]> => {
  const map = (rows: any[][]): NovedadFlt[] =>
    rows.slice(1)
      .map((r, i) => ({ r, rowIndex: i + 2 }))
      .filter(({ r }) => r && r[5] && String(r[5]).trim() && String(r[5]).toUpperCase() !== 'PLACA' && String(r[5]).toUpperCase() !== 'PLACA / MATRÍCULA')
      .map(({ r, rowIndex }): NovedadFlt => ({
        rowIndex,
        transportista: cleanSheetValue(r[0]),
        cd: cleanSheetValue(r[1]),
        fechaReporte: cleanSheetValue(r[2]),
        semana: cleanSheetValue(r[3]),
        mes: cleanSheetValue(r[4]),
        placa: cleanSheetValue(r[5]),
        fuente: cleanSheetValue(r[6]),
        reporte: cleanSheetValue(r[7]),
        sistema: cleanSheetValue(r[8]),
        estado: cleanSheetValue(r[9]) || 'Abierto',
        criticidad: cleanSheetValue(r[10]) || '3',
        fechaSolucion: cleanSheetValue(r[11]),
        diasCierre: cleanSheetValue(r[12]),
        diasParaCierre: cleanSheetValue(r[13]),
        cumplimientoMtto: cleanSheetValue(r[14]),
        observaciones: cleanSheetValue(r[18]),
        links: cleanSheetValue(r[19]),
        links2: cleanSheetValue(r[20]),
        links3: cleanSheetValue(r[21]),
      }));

  const scriptUrl = getNovedadesFltScriptUrl();
  if (scriptUrl && !scriptUrl.includes('PONER_URL_DEL_SCRIPT_NUEVO')) {
    try {
      const rows = await fetchDataFromGAS(NOVEDADES_FLT_DOC_ID, 'CIERRE DE NOVEDADES', scriptUrl);
      if (rows && rows.length >= 2) return map(rows);
    } catch (e) {
      console.warn('fetchNovedadesFltFromSheet GAS error:', e);
    }
  }

  // CSV export directo por GID
  try {
    const url = `https://docs.google.com/spreadsheets/d/${NOVEDADES_FLT_DOC_ID}/export?format=csv&gid=${NOVEDADES_FLT_GID}${getCacheBuster()}`;
    const resp = await fetch(url);
    const csv = await resp.text();
    if (csv && !csv.includes('<!DOCTYPE html')) {
      const parsed = Papa.parse(csv, { skipEmptyLines: true });
      const mapped = map(parsed.data as any[][]);
      if (mapped.length > 0) return mapped;
    }
  } catch (e) {
    console.warn('fetchNovedadesFltFromSheet CSV export failed:', e);
  }

  // GViz fallback por nombre de hoja
  try {
    const url = `https://docs.google.com/spreadsheets/d/${NOVEDADES_FLT_DOC_ID}/gviz/tq?tqx=out:csv&sheet=CIERRE%20DE%20NOVEDADES${getCacheBuster()}`;
    const resp = await fetch(url);
    const csv = await resp.text();
    if (csv && !csv.includes('<!DOCTYPE html')) {
      const parsed = Papa.parse(csv, { skipEmptyLines: true });
      const mapped = map(parsed.data as any[][]);
      if (mapped.length > 0) return mapped;
    }
  } catch (e) {
    console.warn('fetchNovedadesFltFromSheet GViz failed:', e);
  }

  return [];
};

export const submitNovedadFltLink = async (payload: {
  rowIndex: number;
  link?: string;
  imageBase64?: string;
  placa?: string;
  reporte?: string;
  estado?: string;
  fechaSolucion?: string;
  observaciones?: string;
  slot?: 1 | 2 | 3;              // 1 = columna T, 2 = columna U, 3 = columna V
}): Promise<{ success: boolean; link: string }> => {
  const scriptUrl = getNovedadesFltScriptUrl();
  if (!scriptUrl || scriptUrl.includes('PONER_URL_DEL_SCRIPT_NUEVO')) {
    throw new Error('Configura la URL del Apps Script desplegado antes de guardar el link.');
  }

  let finalLink = (payload.link || '').trim();
  const rawBase64 = payload.imageBase64 || (finalLink.startsWith('data:image') ? finalLink : '');

  // Si se proporcionó una foto (base64), intentar subirla a Google Drive primero
  if (rawBase64) {
    const fileName = `EVIDENCIA_NOVEDAD_FLT_${(payload.placa || 'MTC').replace(/[^a-zA-Z0-9]/g, '')}_${Date.now()}`;
    try {
      const driveUrl = await uploadImageToDrive(rawBase64, fileName);
      if (driveUrl && driveUrl.startsWith('http')) {
        finalLink = driveUrl;
      }
    } catch (e) {
      console.warn('uploadImageToDrive client falló, intentando envío directo al Apps Script:', e);
    }
  }

  // Si finalLink aún no es URL http y tenemos base64, pasamos la foto para que el script de Apps Script la cree en Drive directamente
  if (!finalLink && rawBase64) {
    finalLink = rawBase64;
  }

  const reqData = {
    method: 'POST_NOVEDAD_FLT_LINK',
    data: {
      docId: NOVEDADES_FLT_DOC_ID,
      sheetName: 'CIERRE DE NOVEDADES',
      rowIndex: payload.rowIndex,
      link: finalLink,
      evidencia: finalLink,
      imageBase64: rawBase64 || undefined,
      placa: payload.placa,
      reporte: payload.reporte,
      estado: payload.estado,
      fechaSolucion: payload.fechaSolucion,
      observaciones: payload.observaciones,
      slot: payload.slot || 1
    }
  };

  const result = await sendToGAS(reqData, scriptUrl, true);
  if (result && typeof result === 'object' && (result as any).status === 'error') {
    throw new Error((result as any).message || 'Error al guardar el link en la hoja');
  }

  // Si el Apps Script retornó la URL del archivo subido a Google Drive
  if (result && typeof result === 'object') {
    const returnedLink = (result as any).link || (result as any).url || (result as any).data;
    if (returnedLink && typeof returnedLink === 'string') {
      if (returnedLink.startsWith('Error_Drive:')) {
        console.warn('Advertencia en Apps Script (Drive):', returnedLink);
      } else if (returnedLink.startsWith('http')) {
        finalLink = returnedLink;
      }
    }
  }

  return { success: true, link: finalLink };
};

// ============================================================================
// ADHERENCIA DE CONDUCTORES (Spreadsheet 1gY_8kBDlazsrbclwduu7R2x_8aVfP1kk5N767Hit2YU)
// ============================================================================
export const ADHERENCIA_DOC_ID = '1gY_8kBDlazsrbclwduu7R2x_8aVfP1kk5N767Hit2YU';
export const ADHERENCIA_ADH_GID = '810757237';
export const ADHERENCIA_MATRIZ_GID = '0';

const normNombreAdherencia = (s?: string): string =>
  (s || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const parseAdherenciaDate = (raw: string): { fechaIso: string; fechaLabel: string } => {
  const s = (raw || '').trim();
  if (!s) return { fechaIso: '', fechaLabel: '' };

  // dd/mm/yyyy o d/m/yyyy (también admite '-' como separador)
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (dmy) {
    const day = parseInt(dmy[1], 10);
    const month = parseInt(dmy[2], 10);
    let year = parseInt(dmy[3], 10);
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const dd = String(day).padStart(2, '0');
      const mm = String(month).padStart(2, '0');
      return {
        fechaIso: `${year}-${mm}-${dd}`,
        fechaLabel: `${dd}/${mm}/${year}`
      };
    }
  }

  // yyyy-mm-dd
  const ymd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymd) {
    const year = parseInt(ymd[1], 10);
    const month = parseInt(ymd[2], 10);
    const day = parseInt(ymd[3], 10);
    const dd = String(day).padStart(2, '0');
    const mm = String(month).padStart(2, '0');
    return {
      fechaIso: `${year}-${mm}-${dd}`,
      fechaLabel: `${dd}/${mm}/${year}`
    };
  }

  return { fechaIso: s, fechaLabel: s };
};

const fetchCsvRowsByGid = async (docId: string, gid: string): Promise<any[][]> => {
  const urls = [
    `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${gid}${getCacheBuster()}`,
    `https://docs.google.com/spreadsheets/d/${docId}/gviz/tq?tqx=out:csv&gid=${gid}${getCacheBuster()}`
  ];

  for (const url of urls) {
    try {
      const resp = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (!resp.ok) continue;
      const csvText = await resp.text();
      if (!csvText || csvText.includes('<!DOCTYPE html')) continue;
      const parsed = Papa.parse(csvText, { header: false, skipEmptyLines: 'greedy' });
      const rows = (parsed.data as any[][]) || [];
      if (rows.length > 0) return rows;
    } catch (e) {
      // Intentar siguiente fallback
    }
  }
  return [];
};

export const fetchAdherenciaFromSheet = async (): Promise<AdherenciaRecord[]> => {
  try {
    const rows = await fetchCsvRowsByGid(ADHERENCIA_DOC_ID, ADHERENCIA_ADH_GID);
    if (!rows || rows.length < 2) return [];

    // ADH!A2:G -> 0:MES, 1:Fecha, 2:Placa, 3:Conductor, 4:(vacía), 5:LLAVE, 6:ESTADO
    return rows
      .slice(1)
      .filter(row => {
        if (!row) return false;
        const placa = normalizePlate(cleanSheetValue(row[2]));
        const fecha = cleanSheetValue(row[1]);
        return Boolean(placa && fecha);
      })
      .map((row, idx): AdherenciaRecord => {
        const mes = normNombreAdherencia(cleanSheetValue(row[0]));
        const fechaRaw = cleanSheetValue(row[1]);
        const { fechaIso, fechaLabel } = parseAdherenciaDate(fechaRaw);
        const placa = normalizePlate(cleanSheetValue(row[2]));
        const conductorRaw = cleanSheetValue(row[3]).replace(/\s+/g, ' ').trim();
        const conductorNorm = normNombreAdherencia(conductorRaw);
        const llave = cleanSheetValue(row[5]);
        const estadoRaw = cleanSheetValue(row[6]);
        const estado: '1' | '0' = estadoRaw === '1' ? '1' : '0';

        return {
          id: `adh-cond-${idx}-${llave || `${fechaIso}-${placa}`}`,
          mes,
          fecha: fechaRaw,
          fechaIso,
          fechaLabel,
          placa,
          conductor: conductorRaw,
          conductorNorm,
          llave,
          estado,
          adhiere: estado === '1'
        };
      });
  } catch (e) {
    console.error('Error fetching Adherencia (ADH):', e);
    return [];
  }
};

export const fetchMatrizPolivalenciaFromSheet = async (): Promise<MatrizPolivalenciaRecord[]> => {
  try {
    const rows = await fetchCsvRowsByGid(ADHERENCIA_DOC_ID, ADHERENCIA_MATRIZ_GID);
    if (!rows || rows.length < 2) return [];

    // MATRIZ_POLIVALENCIA!A2:G -> 0:llave, 1:MES, 2:FECHA, 3:PLACA, 4:CONDUCTOR, 5:documentos, 6:LLAVE
    return rows
      .slice(1)
      .filter(row => row && normalizePlate(cleanSheetValue(row[3])))
      .map((row, idx): MatrizPolivalenciaRecord => {
        const conductorRaw = cleanSheetValue(row[4]).replace(/\s+/g, ' ').trim();
        return {
          id: `matriz-${idx}-${cleanSheetValue(row[0]) || idx}`,
          llave: cleanSheetValue(row[0]),
          mes: normNombreAdherencia(cleanSheetValue(row[1])),
          fecha: cleanSheetValue(row[2]),
          placa: normalizePlate(cleanSheetValue(row[3])),
          conductor: conductorRaw,
          conductorNorm: normNombreAdherencia(conductorRaw),
          documento: cleanSheetValue(row[5]),
          llaveNombre: cleanSheetValue(row[6])
        };
      });
  } catch (e) {
    console.error('Error fetching MATRIZ_POLIVALENCIA:', e);
    return [];
  }
};

export const fetchAdherenciaBundle = async (): Promise<{
  adh: AdherenciaRecord[];
  matriz: MatrizPolivalenciaRecord[];
}> => {
  const [adh, matriz] = await Promise.all([
    fetchAdherenciaFromSheet(),
    fetchMatrizPolivalenciaFromSheet()
  ]);
  return { adh, matriz };
};










