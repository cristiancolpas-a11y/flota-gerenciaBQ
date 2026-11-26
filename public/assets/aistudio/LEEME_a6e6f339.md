# Visual Mantenimientos Preventivos y Correctivos Flota — app para Vercel

Sitio estático: `index.html` trae los datos procesados (corte 17/11/2026, 5.810 filas de programación) y funciona sin servidor.

## Publicar en Vercel
**Opción A, arrastrar:** entra a https://vercel.com/new, elige "Deploy" sin repositorio (o usa `vercel deploy` desde esta carpeta) y sube esta carpeta tal cual. No hace falta comando de build; el directorio de salida es la raíz.

**Opción B, con la CLI:**
```
npm i -g vercel
cd app
vercel --prod
```

**Opción C, con GitHub:** sube la carpeta a un repositorio e impórtalo en Vercel (Framework: "Other", sin build command, output directory vacío).

## Actualizar datos dentro de la app
- **Actualizar datos**: lee en ese momento la hoja «PRUEBA PILOTO correctivos y preventivos» (https://docs.google.com/spreadsheets/d/1v7iCDfvkYsy3JvHBCKpFTObO-UVCI-6T7XCYEj_QaT8/edit?gid=1557991006) y recalcula todo con las mismas reglas de la actualización diaria. Primero intenta descargar el libro completo; si el navegador no lo permite, lee cada pestaña. La hoja debe seguir compartida como «Cualquier persona con el enlace puede ver» (así está hoy).
- **Abrir la hoja ↗**: abre la hoja de Google en otra pestaña.
- **Cargar Excel de la hoja**: si la hoja no es pública, descárgala en Google Sheets (Archivo › Descargar › Microsoft Excel) y ábrela con este botón. Debe tener la pestaña PROGRAMACION (PREVENTIVO y LISTA son opcionales). La hoja INDISPONIBILIDAD ya no se usa.
- Los cambios de intervalo del plan preventivo se recuerdan en el navegador de cada persona.

- **Cargar Hoja de vida renting (Excel)**: abre el Excel de la hoja de vida (pestaña «Hoja de Vida Detallada»). La pestaña «Programado vs ejecutado» cruza cada ingreso de PROGRAMACION con la hoja de vida (misma placa, entrada a taller entre 3 días antes y 14 días después) y compara las actividades programadas con las cargadas. En esta versión el archivo queda guardado solo en el navegador de quien lo carga.
