/* ========================================================
   CUADERNO DE PROMPTS - Google Apps Script Backend
   ========================================================
   
   INSTRUCCIONES:
   1. Crea una nueva Google Sheet
   2. Ve a Extensiones > Apps Script
   3. Copia todo este código en el editor
   4. Ejecuta la función setupSheet() una vez para crear las columnas
   5. Despliega como Web App (Implementar > Nueva implementación)
   6. Copia la URL y pégala en CONFIG.API_URL en app.js
   
   ======================================================== */

// ID de la hoja de cálculo (se completa automáticamente si el script está vinculado)
const SPREADSHEET_ID = SpreadsheetApp.getActiveSpreadsheet().getId();
const SHEET_NAME = 'Prompts';

// ==========================================
// SETUP - Ejecutar una sola vez
// ==========================================

/**
 * Crea la hoja "Prompts" con las columnas necesarias.
 * Ejecutar esta función una sola vez para inicializar la estructura.
 */
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  
  // Crear la hoja si no existe
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  
  // Definir headers
  const headers = ['ID', 'Categoría', 'Nombre Prompt', 'Prompt', 'Ejemplos', 'Fecha Creación', 'Última Modificación'];
  
  // Escribir headers en la primera fila
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setValues([headers]);
  
  // Formatear headers
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#4F46E5');
  headerRange.setFontColor('#FFFFFF');
  headerRange.setFontFamily('Inter');
  headerRange.setFontSize(11);
  headerRange.setHorizontalAlignment('center');
  headerRange.setVerticalAlignment('middle');
  
  // Ajustar anchos de columna
  sheet.setColumnWidth(1, 120);  // ID
  sheet.setColumnWidth(2, 150);  // Categoría
  sheet.setColumnWidth(3, 200);  // Nombre Prompt
  sheet.setColumnWidth(4, 400);  // Prompt
  sheet.setColumnWidth(5, 300);  // Ejemplos
  sheet.setColumnWidth(6, 160);  // Fecha Creación
  sheet.setColumnWidth(7, 160);  // Última Modificación
  
  // Congelar la primera fila
  sheet.setFrozenRows(1);
  
  // Ajustar altura de la fila de headers
  sheet.setRowHeight(1, 40);
  
  // Agregar filtro automático
  const lastCol = headers.length;
  sheet.getRange(1, 1, 1, lastCol).createFilter();
  
  // Agregar datos de ejemplo
  const sampleData = [
    [generateId(), 'Marketing', 'Generador de Copy para Redes', 'Actúa como un experto en marketing digital. Genera 5 variaciones de copy para una publicación de [PLATAFORMA] sobre [TEMA]. El tono debe ser [TONO].', 'Plataforma=Instagram, Tema=lanzamiento, Tono=entusiasta', new Date(), new Date()],
    [generateId(), 'Código', 'Revisor de Código', 'Analiza el siguiente código y proporciona: 1) Errores potenciales, 2) Mejoras de rendimiento, 3) Mejores prácticas.', '', new Date(), new Date()],
    [generateId(), 'Creatividad', 'Brainstorming de Ideas', 'Genera 10 ideas creativas e innovadoras para [PROYECTO]. Para cada idea incluye: nombre, descripción y factibilidad.', 'Proyecto=mejorar experiencia del cliente en cafetería', new Date(), new Date()],
  ];
  
  if (sheet.getLastRow() <= 1) {
    sheet.getRange(2, 1, sampleData.length, headers.length).setValues(sampleData);
  }
  
  SpreadsheetApp.flush();
  Logger.log('✅ Hoja "Prompts" configurada exitosamente con ' + sampleData.length + ' registros de ejemplo.');
}

// ==========================================
// WEB APP HANDLERS
// ==========================================

/**
 * Handler para peticiones GET
 * Soporta acciones: getAll, getCategories, create, update, delete
 */
function doGet(e) {
  const action = e.parameter.action || 'getAll';
  let result;
  
  try {
    switch (action) {
      case 'getAll':
        result = getAllPrompts();
        break;
        
      case 'getCategories':
        result = getCategories();
        break;
        
      case 'create':
        result = createPrompt({
          category: e.parameter.category || '',
          name: e.parameter.name || '',
          prompt: e.parameter.prompt || '',
          examples: e.parameter.examples || '',
        });
        break;
        
      case 'update':
        result = updatePrompt(e.parameter.id, {
          category: e.parameter.category || '',
          name: e.parameter.name || '',
          prompt: e.parameter.prompt || '',
          examples: e.parameter.examples || '',
        });
        break;
        
      case 'delete':
        result = deletePrompt(e.parameter.id);
        break;
        
      default:
        result = { success: false, error: 'Acción no reconocida: ' + action };
    }
  } catch (error) {
    result = { success: false, error: error.toString() };
  }
  
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Handler para peticiones POST
 */
function doPost(e) {
  let result;
  
  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    
    switch (action) {
      case 'create':
        result = createPrompt(payload);
        break;
        
      case 'update':
        result = updatePrompt(payload.id, payload);
        break;
        
      case 'delete':
        result = deletePrompt(payload.id);
        break;
        
      default:
        result = { success: false, error: 'Acción POST no reconocida: ' + action };
    }
  } catch (error) {
    result = { success: false, error: error.toString() };
  }
  
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==========================================
// CRUD OPERATIONS
// ==========================================

/**
 * Obtener todos los prompts
 */
function getAllPrompts() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) {
    return { success: true, data: [] };
  }
  
  const data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  
  const prompts = data
    .filter(row => row[0]) // Filtrar filas vacías
    .map(row => ({
      id: row[0].toString(),
      category: row[1].toString(),
      name: row[2].toString(),
      prompt: row[3].toString(),
      examples: row[4].toString(),
      createdAt: row[5] instanceof Date ? row[5].toISOString() : row[5].toString(),
      lastModified: row[6] instanceof Date ? row[6].toISOString() : row[6].toString(),
    }));
  
  return { success: true, data: prompts };
}

/**
 * Crear un nuevo prompt
 */
function createPrompt(data) {
  const sheet = getSheet();
  const id = generateId();
  const now = new Date();
  
  const newRow = [
    id,
    data.category || '',
    data.name || '',
    data.prompt || '',
    data.examples || '',
    now,
    now,
  ];
  
  sheet.appendRow(newRow);
  
  return { 
    success: true, 
    message: 'Prompt creado exitosamente',
    id: id,
  };
}

/**
 * Actualizar un prompt existente
 */
function updatePrompt(id, data) {
  const sheet = getSheet();
  const rowIndex = findRowById(sheet, id);
  
  if (rowIndex === -1) {
    return { success: false, error: 'Prompt no encontrado con ID: ' + id };
  }
  
  const now = new Date();
  
  // Actualizar columnas B-E (2-5) y G (7)
  sheet.getRange(rowIndex, 2).setValue(data.category || '');
  sheet.getRange(rowIndex, 3).setValue(data.name || '');
  sheet.getRange(rowIndex, 4).setValue(data.prompt || '');
  sheet.getRange(rowIndex, 5).setValue(data.examples || '');
  sheet.getRange(rowIndex, 7).setValue(now);
  
  return { 
    success: true, 
    message: 'Prompt actualizado exitosamente',
  };
}

/**
 * Eliminar un prompt
 */
function deletePrompt(id) {
  const sheet = getSheet();
  const rowIndex = findRowById(sheet, id);
  
  if (rowIndex === -1) {
    return { success: false, error: 'Prompt no encontrado con ID: ' + id };
  }
  
  sheet.deleteRow(rowIndex);
  
  return { 
    success: true, 
    message: 'Prompt eliminado exitosamente',
  };
}

/**
 * Obtener categorías únicas
 */
function getCategories() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) {
    return { success: true, data: [] };
  }
  
  const categories = sheet.getRange(2, 2, lastRow - 1, 1).getValues()
    .flat()
    .filter(c => c && c.toString().trim())
    .map(c => c.toString().trim());
  
  const unique = [...new Set(categories)].sort();
  
  return { success: true, data: unique };
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

/**
 * Obtener referencia a la hoja de Prompts
 */
function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  
  if (!sheet) {
    throw new Error('La hoja "' + SHEET_NAME + '" no existe. Ejecuta setupSheet() primero.');
  }
  
  return sheet;
}

/**
 * Buscar el número de fila por ID
 * @returns {number} Número de fila (1-indexed) o -1 si no se encuentra
 */
function findRowById(sheet, id) {
  const lastRow = sheet.getLastRow();
  
  if (lastRow <= 1) return -1;
  
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  
  for (let i = 0; i < ids.length; i++) {
    if (ids[i].toString() === id.toString()) {
      return i + 2; // +2 porque empezamos en fila 2 y el array es 0-indexed
    }
  }
  
  return -1;
}

/**
 * Generar un ID único corto
 */
function generateId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const timestamp = Date.now().toString(36);
  let random = '';
  
  for (let i = 0; i < 5; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return timestamp + random;
}
