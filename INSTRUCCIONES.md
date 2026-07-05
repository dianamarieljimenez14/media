# 📓 Cuaderno de Prompts — Guía de Configuración

Sigue estos pasos para conectar el frontend con Google Sheets.

---

## Paso 1: Crear la Google Sheet

1. Ve a [Google Sheets](https://sheets.google.com) e inicia sesión
2. Crea una nueva hoja de cálculo en blanco
3. Ponle el nombre: **Cuaderno de Prompts** (o el que prefieras)

---

## Paso 2: Abrir el Editor de Apps Script

1. En tu Google Sheet, ve al menú **Extensiones** → **Apps Script**
2. Se abrirá una nueva pestaña con el editor de código
3. Verás un archivo `Código.gs` con una función vacía

---

## Paso 3: Copiar el Código Backend

1. **Borra** todo el contenido existente en el editor
2. Abre el archivo `Code.gs` que está en la carpeta del proyecto
3. **Copia todo** el contenido de `Code.gs`
4. **Pégalo** en el editor de Apps Script
5. Guarda con **Ctrl + S** (o Cmd + S en Mac)

---

## Paso 4: Ejecutar setupSheet()

Esta función crea la estructura de columnas en tu hoja de cálculo:

1. En el editor de Apps Script, selecciona la función **`setupSheet`** del menú desplegable (arriba)
2. Haz clic en el botón **▶ Ejecutar**
3. La primera vez te pedirá **autorizar permisos**:
   - Haz clic en "Revisar permisos"
   - Selecciona tu cuenta de Google
   - Haz clic en "Avanzado" → "Ir a Cuaderno de Prompts (no seguro)"
   - Haz clic en "Permitir"
4. Vuelve a tu Google Sheet y verifica que se creó la hoja **"Prompts"** con las columnas:
   - `ID` | `Categoría` | `Nombre Prompt` | `Prompt` | `Ejemplos` | `Fecha Creación` | `Última Modificación`

---

## Paso 5: Desplegar como Web App

1. En el editor de Apps Script, ve a **Implementar** → **Nueva implementación**
2. Haz clic en el ícono de engranaje ⚙️ y selecciona **App web**
3. Configura:
   - **Descripción**: `API Cuaderno de Prompts`
   - **Ejecutar como**: `Yo (tu correo)`
   - **Quién tiene acceso**: `Cualquier persona`
4. Haz clic en **Implementar**
5. **Copia la URL** de la Web App que te muestra (es algo como `https://script.google.com/macros/s/XXXXX/exec`)

> ⚠️ **IMPORTANTE**: Cada vez que modifiques el código de Apps Script, debes crear una **nueva versión** de implementación para que los cambios surtan efecto. Ve a Implementar → Gestionar implementaciones → Editar → Nueva versión.

---

## Paso 6: Configurar el Frontend

1. Abre el archivo **`app.js`** en tu editor de código
2. Busca la línea:
   ```javascript
   API_URL: 'TU_URL_DE_WEB_APP_AQUI',
   ```
3. Reemplaza `'TU_URL_DE_WEB_APP_AQUI'` con la URL que copiaste en el paso anterior:
   ```javascript
   API_URL: 'https://script.google.com/macros/s/TU_ID_AQUI/exec',
   ```
4. Guarda el archivo

---

## Paso 7: Abrir la Aplicación

1. Abre el archivo **`index.html`** en tu navegador (doble clic o arrastrar al navegador)
2. ¡Listo! Ya puedes gestionar tus prompts

---

## 🔧 Solución de Problemas

| Problema | Solución |
|---|---|
| **"Error de conexión"** | Verifica que la URL del Web App esté correcta en `app.js` |
| **No se guardan cambios** | Verifica que el Apps Script esté desplegado y autorizado |
| **Permisos denegados** | Vuelve a ejecutar `setupSheet()` y autoriza los permisos |
| **Datos no aparecen** | Asegúrate de que la hoja se llame exactamente "Prompts" |
| **Cambios en el código no se reflejan** | Crea una nueva versión de implementación en Apps Script |

---

## 📁 Estructura de Archivos

```
CUADERNO DE PROMPTS/
├── index.html        ← Archivo principal (abrir en navegador)
├── styles.css        ← Estilos y temas (claro/oscuro)
├── app.js            ← Lógica de la aplicación
├── Code.gs           ← Backend (copiar a Apps Script)
└── INSTRUCCIONES.md  ← Esta guía
```

---

## 🎨 Funcionalidades

- ✅ **Alta** de prompts (crear nuevos)
- ✅ **Baja** de prompts (eliminar)
- ✅ **Modificación** de prompts (editar)
- ✅ **Modo Oscuro / Claro** con persistencia
- ✅ **Filtro por Categorías** en sidebar
- ✅ **Búsqueda** en tiempo real
- ✅ **Vista detalle** de cada prompt
- ✅ **Datos de ejemplo** cargados al inicializar
- ✅ **Notificaciones toast** para feedback visual
- ✅ **Diseño responsive** para móviles
