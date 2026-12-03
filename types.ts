
export type DocumentStatus = 'active' | 'warning' | 'critical' | 'expired';

export interface VehicleDocument {
  expiryDate: string;
  lastRenewalDate: string;
  status: DocumentStatus;
  url?: string;
  daysPending?: number;
}

export interface Corrective {
  id: string;
  date: string;
  contractor: string;
  cd: string;
  plate: string;
  system: string;
  novelty: string;
  workshop: string;
  status: string;
  exitDate: string;
  evidence1?: string;
  evidence2?: string;
  evidence3?: string;
  evidence4?: string;
}

export interface TirePressures {
  p1i?: string;
  p1f?: string;
  p2i?: string;
  p2f?: string;
  p3i?: string;
  p3f?: string;
  p4i?: string;
  p4f?: string;
  p5i?: string;
  p5f?: string;
  p6i?: string;
  p6f?: string;
  p1_inicial?: string;
  p1_final?: string;
  p2_inicial?: string;
  p2_final?: string;
  p3_inicial?: string;
  p3_final?: string;
  p4_inicial?: string;
  p4_final?: string;
  p5_inicial?: string;
  p5_final?: string;
  p6_inicial?: string;
  p6_final?: string;
}

export type CalibrationSemaforo = 'VIGENTE' | 'POR_VENCER' | 'VENCIDA';

export interface Calibration {
  id: string;
  plate: string;
  equipment: string;
  cd?: string;
  contractor?: string;
  calibrationDate: string;
  expiryDate: string;
  certificateUrl?: string;
  status: DocumentStatus;
  semaforo?: CalibrationSemaforo;
  daysPending?: number;
  daysToExpiry?: number;
  month?: string;
  week?: string;
  estado?: string;
  year?: number;
  pressures?: TirePressures;
}

export interface Fine {
  id: string;
  date: string; // Fecha Infracción (Index 12)
  month?: string; // Mes (Index 0)
  registrationDate?: string; // Fecha Registro (Index 1)
  plate: string; // Placa (Index 14 - Hidden/App Logic)
  infractionCode: string; // N° Comp (Index 11)
  description: string; // Concepto (Index 13)
  amount: number; // Valor (Index 10)
  status: 'PENDIENTE' | 'PAGADO'; // Tiene SI/NO (Index 8)
  evidenceUrl?: string; // Comprobante (Index 7)
  cd?: string; // CD (Index 2)
  contractor?: string; // Contratista (Index 3)
  driverName?: string; // Nombres (Index 4)
  driverId?: string; // Cédula (Index 5)
  driverPosition?: string; // Cargo (Index 6)
  paymentAgreement?: string; // Acuerdo de Pago (Index 9)
  week?: string;
  // Campos de Seguimiento Documental (Extraídos de la misma hoja)
  soatExpiry?: string;   // Index 15
  rtmExpiry?: string;    // Index 16
  extExpiry?: string;    // Index 17
}

export interface Driver {
  id: string;
  name: string;
  identification: string;
  hireDate: string;
  position?: string;
  status?: string;
  experienceTime?: string;
  licenseIssueDate?: string;
  photoUrl?: string;
  cd?: string;
  contractor?: string;
  license: VehicleDocument;
  defensiveDriving: VehicleDocument;
  medicalExam: VehicleDocument;
}

export interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  cd?: string;
  contractor?: string;
  week?: string;
  soat: VehicleDocument;
  rtm: VehicleDocument;
  plc: VehicleDocument;
  extinguisher: VehicleDocument;
  calibration?: VehicleDocument;
  currentMileage?: number;
  lastMileageUpdate?: string;
  propertyCardUrl?: string;
  lastUpdate: string;
}

export interface MileageLog {
  id?: string;
  date: string;
  plate: string;
  mileage: number;
  cd: string;
  contractor: string;
  week?: string;
}

export interface WorkshopRecord {
  id: string;
  month: string;
  week: string;
  date: string;
  plate: string;
  status: string;
  novelty: string;
  evidence1Url?: string;
  evidence2Url?: string;
  workshopName: string;
}

export interface NoveltyReport {
  ot: string;            // ORDEN DE TRABAJO
  fecha: string;
  cd: string;
  contratista: string;
  plate: string;
  conductor: string;
  novedad: string;
  taller: string;
  evidenciaReporte1: string;
  evidenciaReporte2: string;
  estado: string;        // ABIERTO / CERRADO
  evidenciaCierre1: string;
  evidenciaCierre2: string;
}

export interface Report {
  id: string;
  date: string;
  plate: string;
  source: string;
  cd?: string;
  contractor?: string;
  conductor?: string;
  driver?: string;
  workshopDate?: string;
  initialEvidence?: string;
  evidence1?: string;
  evidence2?: string;
  novelty: string;
  daysToAttend?: number;
  entryMap?: string;
  status: 'PENDIENTES' | 'COMPLETADOS' | 'ABIERTO' | 'CERRADO';
  workshopEvidence?: string;
  closureDate?: string;
  solutionEvidence?: string;
  evidenceClose1?: string;
  evidenceClose2?: string;
  exitMap?: string;
  daysInShop?: number;
  closureComments?: string;
  workshop?: string;
  week?: string;
  driverName?: string;
}

export interface WashReport {
  id: string;
  month: string;
  week: string;
  date: string;
  plate: string;
  evidenceUrl: string;
  initialEvidenceUrl?: string;
  finalEvidenceUrl?: string;
  mapUrl: string;
  workshop: string;
  status?: 'ABIERTO' | 'CERRADO' | 'PENDIENTE';
  closureDate?: string;
}

export interface Preventive {
  id: string;
  placa: string;                    // Idx 0: PLACA
  cd: string;                       // Idx 1: CD (Galapa / La Arenosa)
  contratista: string;              // Idx 2: CONTRATISTA
  linea: string;                    // Idx 3: MARCA/LINEA
  marca?: string;                   // Alias marca/linea
  ultimaRevision?: string | number; // Idx 4: ULTIMA REVISION
  proximaRevision?: string | number;// Idx 5: PROXIMA REVISION
  criterio?: string;                // Idx 9: CRITERIO DE ACTIVACION
  ultimoContador?: string | number; // Idx 10: ULTIMO CONTADOR
  semanaProgramada?: string;        // Idx 12: SEMANA PROGRAMADA
  rutina: string;                   // Idx 13: RUTINA (Rutina 1/2/3/4 / Sin Dato)
  estado: string;                   // Idx 14: ESTADO (EJECUTADO)
  fechaEjecucion: string;           // Idx 15: FECHA DE EJECUCION (dd/mm/yyyy)
  fechaEjecucionIso?: string;        // Formato ISO interno (YYYY-MM-DD)
  mesClave?: string;                // YYYY-MM para agrupación cronológica
  mes: string;                      // Derivado de fecha de ejecución (Enero, Febrero, etc.)
  mesNumero: number;                // 1 a 12 para orden cronológico
  semanaEjecucion: string;          // Idx 16: SEMANA DE EJECUCION
  semanaEjecucionNumero: number;    // Número de semana para orden ascendente
  kmEjecucion?: string | number;    // Idx 17: KILOMETRAJE DE EJECUCION
  diferencia?: string | number;     // Idx 18: Diferencia de ejecucion
  cumplimiento: 'CUMPLE' | 'NO CUMPLE' | string; // Idx 19: CUMPLIMIENTO ("CUMPLE" / "NO CUMPLE")

  // Campos de compatibilidad y auxiliares
  evidenceUrl?: string;
  semProgramado?: string;
  fechaProgramada?: string;
  semEjecucion?: string;
  frecuencia?: number;
  ultimoKm?: number;
  proximoKm?: number;
  kmRegistrado?: number;
  tipo?: string;
  cumplimientoRango?: string;
  validaccionCumplimiento?: number;
  cumplimientoProgramacion?: number;
  status?: 'ok' | 'warning' | 'critical';
}

export interface FleetComposition {
  cd: string;
  contractor: string;
  count: number;
}

export interface AvailabilityRecord {
  id: string;
  fecha: string;               // Col 1 (B)
  cd: string;                  // Col 2 (C)
  cdRegistro?: string;         // Alias
  sistema: string;             // Col 3 (D)
  detalle: string;             // Col 4 (E)
  placa: string;               // Col 5 (F) o Col 9 (J)
  taller: string;              // Col 6 (G)
  fechaIngreso: string;        // Col 7 (H)
  fechaEstimadaSalida: string; // Col 8 (I)
  placasKey?: string;          // Col 9 (J)
  contratista: string;         // Col 10 (K)
  diasIndisponible?: number;   // Col L
  totalVH?: number;            // Col M
  vehiculoIndisponible?: number;// Col N
  vehiculosDisponibles?: number;// Col O
  indisponibilidadPrc?: number;// Col P
  disponibilidadPrc?: number;  // Col Q
  vhsCd?: number;              // Col R
  cdOriginal?: string;         // Col C
  mes?: string;
  semana?: string;
}

export interface AvailabilityPctRecord {
  id?: string;
  llave?: string;              // Col 0 (A)
  mes?: string;                // Col 1 (B)
  anio?: string;               // Col 2 (C)
  fecha: string;               // Col 3 (D)
  cd: string;                  // Col 4 (E)
  contratista: string;         // Col 5 (F)
  indisponibles: number;       // Col 6 (G)
  disponibles: number;         // Col 7 (H)
  total: number;               // Col 8 (I)
  promedio: number;            // Col 9 (J) % Promedio (0-100)
  semana: string;              // Col 10 (K)
}

export type AvailabilitySummary = AvailabilityPctRecord;

export interface FleetListRecord {
  placa: string;               // INDICE 0
  cd: string;                  // INDICE 1
  canal: string;               // INDICE 2
  distribuidor: string;        // INDICE 3
  contratista: string;         // INDICE 4
}

export interface OperationalIndicator {
  id: string;
  month: string;
  week: string;
  cd: string;
  indicator: string;
  actual: number;
  trigger: number;
  meta: number;
}

export interface CheckList {
  id: string;
  fecha: string;
  hora?: string;
  timestamp?: number;
  vehiculo: string;
  salida: string;
  retorno: string;
  estado: string;
  contratista: string;
  empresa: string;
  conductor: string;
  semana: string;
  novedades: string;
  cd?: string;
  codigoCd?: string;
  source?: 'ARENOSA' | 'GALAPA' | string;
}

export interface NovedadCheckList {
  id: string;
  fechaHora: string;       // FECHA Y HORA formateada
  fecha: string;           // YYYY-MM-DD
  hora: string;            // HH:mm
  timestamp: number;       // numérico para ordenar
  placa: string;           // PLACA
  cd: string;              // CD normalizado
  codigoCd: string;        // AV74 / AV76
  source: 'ARENOSA' | 'GALAPA' | string;
  transportadora: string;  // TRANSPORTADORA
  conductor: string;       // CONDUCTOR
  tipo: string;            // TIPO
  categoria: string;       // CATEGORÍA
  critico: boolean;        // CRÍTICO
  pregunta: string;        // PREGUNTA
  respuesta: string;       // RESPUESTA
  isComentario: boolean;   // Si es comentario simple
}

export interface FuelPerformance {
  cd: string;
  proveedor: string;
  placa: string;
  fechaInicial: string;
  fechaFinal: string;
  mes: string;
  kmRecorridos: number;
  galones: number;
  rendimiento: number;   // km/galón
  totalCostos: number;   // pesos
}

export interface PlateAdherence {
  id: string;
  date: string;
  plate: string;
  driverName: string;
  isValid: boolean; // Column J: 1 = true, 0 = false
}

export interface ControlTowerRecord {
  id: string;
  contractor: string;        // Indice 0: TRANSPORTISTA
  cd: string;                // Indice 1: CD
  reportDate: string;        // Indice 2: FECHA REPORTE
  week: string;              // Indice 3: SEMANA
  month: string;             // Indice 4: MES
  plate: string;             // Indice 5: PLACA
  source: string;            // Indice 6: FUENTE
  novelty: string;           // Indice 7: REPORTE
  system: string;            // Indice 8: SISTEMA
  status: string;            // Indice 9: ESTADO
  criticality: string;       // Indice 10: CRITICIDAD
  solutionDate: string;      // Indice 11: FECHA SOLUCIÓN
  closureDays: number;       // Indice 12: DÍAS DE CIERRE
  daysToClose: number;       // Indice 13: DÍAS PARA CIERRE
  maintenanceCompliance: string; // Indice 14: CUMPLIMIENTO MTTO COR
  maintenanceGoal: number;   // Indice 15: META
  workshopGoal: number;      // Indice 16: META RT
  workshopResponsePercentage: number; // Indice 17: PORCENTAJE DE RESPUESTA TALLER
  observations: string;      // Indice 18: OBSERVACIONES
  evidenceBefore?: string;   // Indice 19: EVIDENCIA ANTES (Col T)
  evidenceAfter?: string;    // Indice 20: EVIDENCIA DESPUES (Col U)
}

export interface UnavailabilityRecord {
  id: string;
  fecha: string;
  semana: string;
  placa: string;
  contratista: string;
  cd: string;
  estado: string;
  sistema: string;
  novedad: string;
  criticidad: string;
  taller: string;
  fechaIngreso: string;
  fechaSalida: string;
  diasTaller: number;
}

export interface OperatorRecord {
  id: string;
  cd: string;                // Indice 1
  provider: string;          // Indice 2
  name: string;              // Indice 3
  identification: string;    // Indice 4
  position: string;          // Indice 5
  hireDate: string;          // Indice 7
  licenseExpiry: string;     // Indice 14
  licenseDaysPending: number;// Indice 15
  category: string;          // Indice 16
  restrictions: string;      // Indice 17
  fines: string;             // Indice 18
  courseExpiry: string;      // Indice 22
  courseDaysPending: number; // Indice 23
  entity: string;            // Indice 24
  examStatus: string;        // Indice 25
  examExpiry: string;        // Indice 26
  examDaysPending: number;   // Indice 27
  opmCourseDate: string;     // Indice 28
  opmExpiry: string;         // Indice 29
  opmDaysPending: number;    // Indice 30
  opmEntity: string;         // Indice 31
  licenseUrl?: string;       // Indice 32 (AG)
  courseUrl?: string;        // Indice 33 (AH)
  examUrl?: string;          // Indice 34 (AI)
  opmUrl?: string;           // Indice 35 (AJ)
  photoUrl?: string;         // Indice 36 (AK)
}

export interface FleetStandardAudit {
  id: string;               // Col A
  startTime: string;        // Col B
  endTime: string;          // Col C
  email: string;            // Col D
  regional: string;         // Col E
  centro: string;           // Col F
  tipoAuditoria: string;    // Col G
  auditor: string;          // Col H
  placa: string;            // Col I
  // Security Items (Scores AU-BQ)
  securityScores: number[]; // AU to BQ (27 cols)
  // Quality Items (Scores BR-BW)
  qualityScores: number[];  // BR to BW (6 cols)
  // Scores Finales
  scoreSegNoMand: number;   // Col BX
  scoreCalNoMand: number;   // Col BY
  scoreTotalNoMand: number; // Col BZ
  scoreSegMand: number;     // Col CA
  scoreCalMand: number;     // Col CB
  scoreTotalMand: number;   // Col CC
  // Meta
  observations: string;     // Col AQ
  mes: string;              // Col AR
  año: number;              // Col AS
  tiempoMin: number;        // Col AT
  // Novedades
  estado?: string;          // Col CK
  fechaCierre?: string;     // Col CI
  diasCierre?: number;      // Col CJ
  evidenciaAntes?: string;  // Col CH
  evidenciaDespues?: string; // Col CL
}

export interface AuditRecord {
  id: string;
  regional: string;
  cd: string;
  auditType: string;
  auditor: string;
  plate: string;
  observations: string;
  month: string;
  year: number;
  docBin: number[]; 
  signBin: number[]; 
  imgBin: number[]; 
  docNoMand: number;
  signNoMand: number;
  imgNoMand: number;
  totalNoMand: number;
  docMand: number;
  signMand: number;
  imgMand: number;
  totalMand: number;
  date: string;
  status: string;
  noveltyDate: string;
  evidence?: string;
  noveltyObservation?: string;
  verification?: string;
  isCierre?: boolean;
  executionTime?: number;
}

export interface AuditMasterVehicle {
  plate: string;
  contractor: string;
  cd: string;
}

export interface ForkliftFine {
  id: string;
  month: string;              // MES Col A
  date: string;               // FECHA Col B
  cd: string;                 // CD Col C
  contractor: string;         // CONTRATISTA Col D
  driverName: string;         // NOMBRES Col E
  driverId: string;           // CÉDULA Col F
  driverPosition: string;     // CARGO Col G
  revision01To15Pdf?: string; // REVISION DEL 01 - 15 Col H (links to PDF)
  revisionDate?: string;      // FECHA Col I
  revision15To30Pdf?: string; // REVISION 15 - 30 Col J (links to PDF)
  hasFine: string;            // TIENE SI/NO Col K
  observation: string;        // OBSERVACION Col L
  paymentAgreement: string;   // ACUERDO DE PAGO Col M
  receiptPdf?: string;        // COMPROBANTE Col N
  amount: number;             // VALOR Col O
  receiptNo: string;          // N° COMP Col P
  concept: string;            // CONCEPTO Col Q
}

export interface WorkshopActivityRecord {
  contratista: string;
  placa: string;
  sucursal: string;
  vehiculo: string;
  proveedor: string;
  revision: number;
  fechaIngreso: string; // YYYY-MM-DD
  fechaSalida: string; // YYYY-MM-DD
  diasTaller: number;
  horasTaller: number;
  cd: string;
  componentes: string;
  sistema: string;
  insumosMenores: string;
  actividad: string;
  tipoIngreso: 'PREVENTIVO' | 'CORRECTIVO';
}

export interface VclBillingRecord {
  id: string;
  cd: string;
  fecha: string;
  proveedor: string;
  sistema: string;
  empresaAsume: string;
  valor: number;
}

export interface FleetCierreRecord {
  id: string;
  fecha: string;        // Columna A (FECHA)
  cd: string;           // Columna B (CD)
  placa: string;        // Columna C (PLACA)
  item: string;         // Columna D (ITEM)
  verificacion: string; // Columna E (VERIFICACION)
  evidencia: string;    // Columna F (EVIDENCIA)
  estado: string;       // Columna G (ESTADO)
  contratista?: string;  // Derived or optional
  rowIndex?: number;    // Fila real en Google Sheets (1-indexed)
}

export interface FleetSeguimientoRecord {
  id: string;
  llave?: string;       // Indice 0 (LLAVE)
  fecha?: string;       // Indice 1 (FECHA)
  mes: string;          // Indice 2 (MES)
  cd: string;           // Indice 3 (CD)
  contratista: string;  // Indice 4 (contratista)
  placa: string;        // Indice 5 (PLACA / MATRÍCULA)
  validador: string;    // Indice 6 (VALIDADOR)
  encargado: string;    // Indice 7 (ENCARCADO / ENCARGADO)
}

export interface VaradaRecord {
  id?: string;
  week: string;            // Indice 0: SEMANA
  breakdownDate: string;   // Indice 1: FECHA DE VARADA
  plate: string;           // Indice 2: PLACA
  location: string;        // Indice 3: LUGAR DE VARADA
  system: string;          // Indice 4: SISTEMA
  component: string;       // Indice 5: COMPONENTE
  description: string;     // Indice 6: DESCRIPCION
  workshop: string;        // Indice 7: TALLER QUE PRESTA EL SERVICIO
  towed: string;           // Indice 8: TRANSPORTADO EN GRUA
  solutionDate?: string;   // Indice 9: FECHA DE SOLUCION
  observation?: string;    // Indice 10: OBSERVACION
  hoursDown?: number | string; // Indice 11: HORAS VARADOS
  evidence?: string;       // Indice 12: EVIDENCIA
  status?: 'ABIERTO' | 'CERRADO' | string;
}

export interface SparePartRecord {
  id: string;
  fecha: string;         // FECHA
  inspector: string;     // INSPECTOR
  proveedor: string;     // PROVEEDOR
  taller: string;        // TALLER
  repuesto: string;      // REPUESTO
  cantidad: number;      // CANTIDAD ENCONTRADA
  minimo: number;        // MINIMO REQUERIDO
  und: string;           // UND
  estado: string;        // ESTADO (OK / ALERTA)
  observacion: string;   // OBSERVACION
  evidencia?: string;    // EVIDENCIA
}

export interface SparePartDefinition {
  name: string;
  min: number;
  unit: string;
}

export interface ForkliftAuditRecord {
  id: string;
  fecha: string;
  regional: string;
  centro: string;
  maquina: string;
  // Categorías pre-calculadas (DW:EH, en porcentaje 0-100)
  documentacion: number;
  espejos: number;
  marchaAtras: number;
  controlVelocidad: number;
  luces: number;
  asiento: number;
  cinturon: number;
  cabina: number;
  mandos: number;
  otros: number;
  senalizacion: number;
  gts: number;
  // Totales
  cumplimientoGeneral: number;   // EI * 100
  cumplimientoMandatorio: number; // (1s mandatorios) / 37 * 100
  cumplimientoNoMandatorio: number; // (1s no mandatorios) / 20 * 100
  // Detalle de ítems individuales para top fallos
  itemFailures: Record<string, boolean>; // true si falló (valor 0)
}

export interface ForkliftClosure {
  id?: string;
  rowIndex?: number;
  fecha: string;
  cd: string;
  placa: string;      // número de máquina
  item: string;
  verificacion: string; // NO
  evidencia: string;
  estado: string;     // PENDIENTE / REALIZADO
}

export interface VehicleInventory {
  fecha: string;
  plate: string;
  inspector: string;
  fotoFrontal: string;
  fotoLateralIzq: string;
  fotoLateralDer: string;
  fotoTrasera: string;
  carretillas: number;
  conos: number;
  fotoEstriboIzq: string;   // NUEVA (idx 9)
  fotoEstriboDer: string;   // NUEVA (idx 10)
  fotoNovedad1: string;     // idx 11
  fotoNovedad2: string;     // idx 12
  fotoNovedad3: string;     // idx 13
  observacion: string;      // idx 14
  estadoTacos: string;      // NUEVA (idx 16)
  tacos: string;            // NUEVA (idx 17)
}

export interface NovedadFlt {
  rowIndex: number;      // fila real en la hoja (para actualizar)
  transportista: string;
  cd: string;
  fechaReporte: string;
  semana: string;
  mes: string;
  placa: string;
  fuente: string;
  reporte: string;
  sistema: string;
  estado: string;        // Abierto / Cerrado
  criticidad: string;
  fechaSolucion: string;
  diasCierre?: string;
  diasParaCierre?: string;
  cumplimientoMtto?: string;
  observaciones: string;
  links: string;         // col 19
  links2?: string;       // col 20
  links3?: string;       // col 21
}

export interface ForkliftPreventive {
  id: string;
  rowIndex?: number;         // 1-based row index in Google Sheet
  maquina: string;           // Idx 0: No MÁQUINA (ej. 861, 865, CP3)
  cd: string;                // Idx 1: CD (Galapa, ...)
  tipo: string;              // Idx 2: Tipo de Mantenimiento (250, 500, 750, 1000, 2000)
  mes: string;               // Idx 3: MES ("enero", "febrero"...)
  mesNumero: number;         // 1 a 12
  mesClave?: string;         // YYYY-MM
  anio: string;              // Idx 4: AÑO (2026)
  semana: string;            // Idx 5: SEMANA
  semanaNumero: number;
  fecha: string;             // Idx 6: FECHA (dd/mm/yyyy)
  fechaIso?: string;         // YYYY-MM-DD
  proxHr?: string | number;  // Idx 7: PRÓX. MTTO PROGRAMADO [hr]
  horometro?: string | number;// Idx 8: HORÓMETRO REGISTRADO EN PREVENTIVO
  cumplimiento: '100%' | '0%' | string; // Idx 9: VALIDACIÓN CUMPLIMIENTO ("100%" = cumple, "0%" = no cumple)
  esCumple: boolean;
  meta?: string;             // Idx 10: % META
  desviacion?: string | number; // Idx 11: DESVIACIÓN
  planeadas?: string | number;  // Idx 12: # Rutinas Planeadas
  ejecutadas?: string | number; // Idx 13: # Rutinas Ejecutadas
  confiabilidad?: string;       // Idx 14: Confiabilidad del Preventivo
  observacion?: string;         // Idx 15: Observacion
  evidencia?: string;           // Idx 16: EVIDENCIAS
}

export interface AdherenciaRecord {
  id: string;
  mes: string;            // Col 0 (A): MES
  fecha: string;          // Col 1 (B): Fecha original
  fechaIso: string;       // YYYY-MM-DD normalizado
  fechaLabel: string;     // DD/MM/YYYY normalizado
  placa: string;          // Col 2 (C): Placa normalizada
  conductor: string;      // Col 3 (D): Conductor que manejó (vacío si no diligenciado)
  conductorNorm: string;  // Nombre normalizado (sin tildes, mayúsculas, espacios colapsados)
  llave: string;          // Col 5 (F): LLAVE
  estado: '1' | '0';      // Col 6 (G): ESTADO ("1" adhiere, "0" no adhiere)
  adhiere: boolean;       // estado === '1'
}

export interface MatrizPolivalenciaRecord {
  id: string;
  llave: string;          // Col 0 (A)
  mes: string;            // Col 1 (B)
  fecha: string;          // Col 2 (C)
  placa: string;          // Col 3 (D)
  conductor: string;      // Col 4 (E): Conductor asignado oficial
  conductorNorm: string;
  documento: string;      // Col 5 (F)
  llaveNombre: string;    // Col 6 (G)
}








