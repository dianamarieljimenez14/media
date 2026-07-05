/* ========================================
   CUADERNO DE PROMPTS - Application Logic
   ======================================== */

// ==========================================
// CONFIGURATION
// ==========================================
const CONFIG = {
  // ⚠️ PEGA AQUÍ LA URL DE TU WEB APP DE GOOGLE APPS SCRIPT
  API_URL: 'https://script.google.com/macros/s/AKfycbyWImfqN6wtWSh3nuhWEY3G6z6gPGvkg_vZ3-_Le_pWIGltQPU72vHBkzrLvGiynfgK/exec',
  TOAST_DURATION: 4000,
  SEARCH_DEBOUNCE: 300,
};

// ==========================================
// APPLICATION STATE
// ==========================================
const state = {
  prompts: [],
  filteredPrompts: [],
  categories: [],
  activeCategory: 'all',
  searchQuery: '',
  editingId: null,
  deletingId: null,
  isLoading: false,
};

// ==========================================
// DOM REFERENCES
// ==========================================
const DOM = {
  // Sidebar
  sidebar: document.getElementById('sidebar'),
  sidebarToggleBtn: document.getElementById('sidebarToggleBtn'),
  sidebarOverlay: document.getElementById('sidebarOverlay'),
  sidebarSearchInput: document.getElementById('sidebarSearchInput'),
  categoryList: document.getElementById('categoryList'),
  countAll: document.getElementById('countAll'),
  themeCheckbox: document.getElementById('themeCheckbox'),

  // Main
  btnNewPrompt: document.getElementById('btnNewPrompt'),
  btnNewPromptEmpty: document.getElementById('btnNewPromptEmpty'),
  btnRefresh: document.getElementById('btnRefresh'),
  tableSearchInput: document.getElementById('tableSearchInput'),
  promptsTableBody: document.getElementById('promptsTableBody'),
  loadingState: document.getElementById('loadingState'),
  emptyState: document.getElementById('emptyState'),
  noResultsState: document.getElementById('noResultsState'),
  tableFooter: document.getElementById('tableFooter'),
  tableFooterInfo: document.getElementById('tableFooterInfo'),
  tableRecordCount: document.getElementById('tableRecordCount'),

  // Stats
  statTotalPrompts: document.getElementById('statTotalPrompts'),
  statTotalCategories: document.getElementById('statTotalCategories'),
  statLastUpdated: document.getElementById('statLastUpdated'),
  statWithExamples: document.getElementById('statWithExamples'),

  // Prompt Modal
  promptModal: document.getElementById('promptModal'),
  modalTitle: document.getElementById('modalTitle'),
  modalCloseBtn: document.getElementById('modalCloseBtn'),
  modalCancelBtn: document.getElementById('modalCancelBtn'),
  modalSaveBtn: document.getElementById('modalSaveBtn'),
  promptForm: document.getElementById('promptForm'),
  promptId: document.getElementById('promptId'),
  promptCategory: document.getElementById('promptCategory'),
  promptName: document.getElementById('promptName'),
  promptContent: document.getElementById('promptContent'),
  promptExamples: document.getElementById('promptExamples'),
  categorySuggestions: document.getElementById('categorySuggestions'),

  // Confirm Modal
  confirmModal: document.getElementById('confirmModal'),
  confirmMessage: document.getElementById('confirmMessage'),
  confirmCancelBtn: document.getElementById('confirmCancelBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),

  // View Modal
  viewModal: document.getElementById('viewModal'),
  viewModalTitle: document.getElementById('viewModalTitle'),
  viewModalCloseBtn: document.getElementById('viewModalCloseBtn'),
  viewModalCloseFooterBtn: document.getElementById('viewModalCloseFooterBtn'),
  viewModalEditBtn: document.getElementById('viewModalEditBtn'),
  viewCategory: document.getElementById('viewCategory'),
  viewName: document.getElementById('viewName'),
  viewPrompt: document.getElementById('viewPrompt'),
  viewExamples: document.getElementById('viewExamples'),
  viewExamplesSection: document.getElementById('viewExamplesSection'),

  // Toast
  toastContainer: document.getElementById('toastContainer'),
};

// ==========================================
// API MODULE
// ==========================================
const API = {
  async request(action, data = {}) {
    try {
      const payload = { action, ...data };

      const response = await fetch(CONFIG.API_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });

      // With no-cors mode, we can't read the response directly
      // So we use GET for reading data
      if (action === 'getAll' || action === 'getCategories') {
        return await this.get(action);
      }

      return { success: true };
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  async get(action) {
    try {
      const url = `${CONFIG.API_URL}?action=${action}&t=${Date.now()}`;
      const response = await fetch(url);
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('API GET Error:', error);
      throw error;
    }
  },

  async getAllPrompts() {
    return await this.get('getAll');
  },

  async createPrompt(promptData) {
    try {
      const url = `${CONFIG.API_URL}?action=create&category=${encodeURIComponent(promptData.category)}&name=${encodeURIComponent(promptData.name)}&prompt=${encodeURIComponent(promptData.prompt)}&examples=${encodeURIComponent(promptData.examples || '')}`;
      const response = await fetch(url);
      return await response.json();
    } catch (error) {
      console.error('Create Error:', error);
      throw error;
    }
  },

  async updatePrompt(id, promptData) {
    try {
      const url = `${CONFIG.API_URL}?action=update&id=${encodeURIComponent(id)}&category=${encodeURIComponent(promptData.category)}&name=${encodeURIComponent(promptData.name)}&prompt=${encodeURIComponent(promptData.prompt)}&examples=${encodeURIComponent(promptData.examples || '')}`;
      const response = await fetch(url);
      return await response.json();
    } catch (error) {
      console.error('Update Error:', error);
      throw error;
    }
  },

  async deletePrompt(id) {
    try {
      const url = `${CONFIG.API_URL}?action=delete&id=${encodeURIComponent(id)}`;
      const response = await fetch(url);
      return await response.json();
    } catch (error) {
      console.error('Delete Error:', error);
      throw error;
    }
  },
};

// ==========================================
// THEME MODULE
// ==========================================
const Theme = {
  init() {
    const savedTheme = localStorage.getItem('cuaderno-prompts-theme') || 'light';
    this.apply(savedTheme);
    DOM.themeCheckbox.checked = savedTheme === 'dark';

    DOM.themeCheckbox.addEventListener('change', () => {
      const theme = DOM.themeCheckbox.checked ? 'dark' : 'light';
      this.apply(theme);
      localStorage.setItem('cuaderno-prompts-theme', theme);
    });
  },

  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  },
};

// ==========================================
// TOAST NOTIFICATIONS
// ==========================================
const Toast = {
  show(type, title, message = '') {
    const icons = {
      success: '✅',
      error: '❌',
      info: 'ℹ️',
      warning: '⚠️',
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type]}</span>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        ${message ? `<div class="toast-message">${message}</div>` : ''}
      </div>
      <button class="toast-close" aria-label="Cerrar notificación">✕</button>
    `;

    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => this.remove(toast));

    DOM.toastContainer.appendChild(toast);

    setTimeout(() => this.remove(toast), CONFIG.TOAST_DURATION);
  },

  remove(toast) {
    if (!toast || toast.classList.contains('removing')) return;
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  },
};

// ==========================================
// SIDEBAR MODULE
// ==========================================
const Sidebar = {
  init() {
    // Mobile toggle
    DOM.sidebarToggleBtn.addEventListener('click', () => this.toggle());
    DOM.sidebarOverlay.addEventListener('click', () => this.close());

    // Sidebar search syncs with table search
    DOM.sidebarSearchInput.addEventListener('input', debounce((e) => {
      DOM.tableSearchInput.value = e.target.value;
      state.searchQuery = e.target.value.toLowerCase();
      UI.filterAndRender();
    }, CONFIG.SEARCH_DEBOUNCE));
  },

  toggle() {
    DOM.sidebar.classList.toggle('open');
    DOM.sidebarOverlay.classList.toggle('active');
  },

  close() {
    DOM.sidebar.classList.remove('open');
    DOM.sidebarOverlay.classList.remove('active');
  },

  renderCategories() {
    // Extract unique categories
    const categoryMap = {};
    state.prompts.forEach(p => {
      const cat = p.category || 'Sin categoría';
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    });

    state.categories = Object.keys(categoryMap).sort();

    // Update "Todas" count
    DOM.countAll.textContent = state.prompts.length;

    // Clear existing dynamic categories
    const existingItems = DOM.categoryList.querySelectorAll('.category-item:not([data-category="all"])');
    existingItems.forEach(item => item.remove());

    // Render categories
    state.categories.forEach(cat => {
      const li = document.createElement('li');
      li.className = 'category-item';
      if (state.activeCategory === cat) li.classList.add('active');
      li.dataset.category = cat;
      li.innerHTML = `
        <div class="category-item-left">
          <span class="category-dot"></span>
          <span>${escapeHtml(cat)}</span>
        </div>
        <span class="category-count">${categoryMap[cat]}</span>
      `;
      li.addEventListener('click', () => {
        state.activeCategory = cat;
        this.updateActiveCategory();
        UI.filterAndRender();
        this.close();
      });
      DOM.categoryList.appendChild(li);
    });

    // "Todas" click handler
    const allItem = DOM.categoryList.querySelector('[data-category="all"]');
    allItem.onclick = () => {
      state.activeCategory = 'all';
      this.updateActiveCategory();
      UI.filterAndRender();
      this.close();
    };

    this.updateActiveCategory();
    this.updateCategorySuggestions();
  },

  updateActiveCategory() {
    DOM.categoryList.querySelectorAll('.category-item').forEach(item => {
      item.classList.toggle('active', item.dataset.category === state.activeCategory);
    });
  },

  updateCategorySuggestions() {
    DOM.categorySuggestions.innerHTML = '';
    state.categories.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat;
      DOM.categorySuggestions.appendChild(option);
    });
  },
};

// ==========================================
// UI MODULE
// ==========================================
const UI = {
  init() {
    // Table search
    DOM.tableSearchInput.addEventListener('input', debounce((e) => {
      DOM.sidebarSearchInput.value = e.target.value;
      state.searchQuery = e.target.value.toLowerCase();
      this.filterAndRender();
    }, CONFIG.SEARCH_DEBOUNCE));

    // New Prompt buttons
    DOM.btnNewPrompt.addEventListener('click', () => Modal.openCreate());
    DOM.btnNewPromptEmpty.addEventListener('click', () => Modal.openCreate());

    // Refresh button
    DOM.btnRefresh.addEventListener('click', () => App.loadData());
  },

  filterAndRender() {
    let filtered = [...state.prompts];

    // Filter by category
    if (state.activeCategory !== 'all') {
      filtered = filtered.filter(p => p.category === state.activeCategory);
    }

    // Filter by search
    if (state.searchQuery) {
      const q = state.searchQuery;
      filtered = filtered.filter(p =>
        (p.category || '').toLowerCase().includes(q) ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.prompt || '').toLowerCase().includes(q) ||
        (p.examples || '').toLowerCase().includes(q)
      );
    }

    state.filteredPrompts = filtered;
    this.renderTable();
    this.updateStats();
  },

  renderTable() {
    const { filteredPrompts } = state;

    // Toggle states
    DOM.promptsTableBody.parentElement.style.display = filteredPrompts.length > 0 ? '' : 'none';
    DOM.tableFooter.style.display = filteredPrompts.length > 0 ? '' : 'none';

    const hasData = state.prompts.length > 0;
    const hasResults = filteredPrompts.length > 0;
    const isSearching = state.searchQuery || state.activeCategory !== 'all';

    DOM.emptyState.style.display = !hasData && !state.isLoading ? '' : 'none';
    DOM.noResultsState.style.display = hasData && !hasResults && isSearching ? '' : 'none';
    DOM.loadingState.style.display = state.isLoading ? '' : 'none';

    if (!hasResults) {
      DOM.promptsTableBody.innerHTML = '';
      return;
    }

    DOM.promptsTableBody.innerHTML = filteredPrompts.map(p => `
      <tr data-id="${p.id}">
        <td>
          <span class="category-badge">${escapeHtml(p.category || 'Sin categoría')}</span>
        </td>
        <td>
          <span class="prompt-name">${escapeHtml(p.name || '')}</span>
        </td>
        <td>
          <div class="cell-prompt">${escapeHtml(p.prompt || '')}</div>
        </td>
        <td>
          <div class="cell-truncate">${escapeHtml(p.examples || '—')}</div>
        </td>
        <td>
          <div class="row-actions">
            <button class="btn btn-ghost btn-icon" title="Ver detalle" onclick="Modal.openView('${p.id}')">👁️</button>
            <button class="btn btn-ghost btn-icon" title="Editar" onclick="Modal.openEdit('${p.id}')">✏️</button>
            <button class="btn btn-ghost btn-icon delete-btn" title="Eliminar" onclick="Modal.openDelete('${p.id}')">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');

    // Update footer info
    DOM.tableFooterInfo.textContent = `Mostrando ${filteredPrompts.length} de ${state.prompts.length} prompts`;
    DOM.tableRecordCount.textContent = `${filteredPrompts.length} registro${filteredPrompts.length !== 1 ? 's' : ''}`;
  },

  updateStats() {
    DOM.statTotalPrompts.textContent = state.prompts.length;
    DOM.statTotalCategories.textContent = state.categories.length;

    const withExamples = state.prompts.filter(p => p.examples && p.examples.trim()).length;
    DOM.statWithExamples.textContent = withExamples;

    // Last updated
    if (state.prompts.length > 0) {
      const dates = state.prompts
        .filter(p => p.lastModified)
        .map(p => new Date(p.lastModified))
        .filter(d => !isNaN(d));

      if (dates.length > 0) {
        const latest = new Date(Math.max(...dates));
        DOM.statLastUpdated.textContent = formatRelativeDate(latest);
      } else {
        DOM.statLastUpdated.textContent = 'Hoy';
      }
    } else {
      DOM.statLastUpdated.textContent = '—';
    }
  },

  showLoading() {
    state.isLoading = true;
    DOM.loadingState.style.display = '';
    DOM.promptsTableBody.parentElement.style.display = 'none';
    DOM.emptyState.style.display = 'none';
    DOM.noResultsState.style.display = 'none';
    DOM.tableFooter.style.display = 'none';
  },

  hideLoading() {
    state.isLoading = false;
    DOM.loadingState.style.display = 'none';
  },
};

// ==========================================
// MODAL MODULE
// ==========================================
const Modal = {
  init() {
    // Prompt Modal events
    DOM.modalCloseBtn.addEventListener('click', () => this.close(DOM.promptModal));
    DOM.modalCancelBtn.addEventListener('click', () => this.close(DOM.promptModal));
    DOM.modalSaveBtn.addEventListener('click', () => this.handleSave());

    // Confirm Modal events
    DOM.confirmCancelBtn.addEventListener('click', () => this.close(DOM.confirmModal));
    DOM.confirmDeleteBtn.addEventListener('click', () => this.handleDelete());

    // View Modal events
    DOM.viewModalCloseBtn.addEventListener('click', () => this.close(DOM.viewModal));
    DOM.viewModalCloseFooterBtn.addEventListener('click', () => this.close(DOM.viewModal));
    DOM.viewModalEditBtn.addEventListener('click', () => {
      const id = DOM.viewModalEditBtn.dataset.promptId;
      this.close(DOM.viewModal);
      setTimeout(() => this.openEdit(id), 300);
    });

    // Close on overlay click
    [DOM.promptModal, DOM.confirmModal, DOM.viewModal].forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.close(modal);
      });
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        [DOM.promptModal, DOM.confirmModal, DOM.viewModal].forEach(modal => {
          if (modal.classList.contains('active')) this.close(modal);
        });
      }
    });
  },

  open(modalEl) {
    modalEl.classList.add('active');
    document.body.style.overflow = 'hidden';
  },

  close(modalEl) {
    modalEl.classList.remove('active');
    document.body.style.overflow = '';
  },

  openCreate() {
    state.editingId = null;
    DOM.modalTitle.textContent = 'Nuevo Prompt';
    DOM.modalSaveBtn.innerHTML = '<span>💾</span> Guardar Prompt';
    DOM.promptForm.reset();
    DOM.promptId.value = '';
    this.open(DOM.promptModal);
    DOM.promptCategory.focus();
  },

  openEdit(id) {
    const prompt = state.prompts.find(p => p.id === id);
    if (!prompt) return;

    state.editingId = id;
    DOM.modalTitle.textContent = 'Editar Prompt';
    DOM.modalSaveBtn.innerHTML = '<span>💾</span> Actualizar Prompt';

    DOM.promptId.value = id;
    DOM.promptCategory.value = prompt.category || '';
    DOM.promptName.value = prompt.name || '';
    DOM.promptContent.value = prompt.prompt || '';
    DOM.promptExamples.value = prompt.examples || '';

    this.open(DOM.promptModal);
    DOM.promptCategory.focus();
  },

  openDelete(id) {
    const prompt = state.prompts.find(p => p.id === id);
    if (!prompt) return;

    state.deletingId = id;
    DOM.confirmMessage.innerHTML = `¿Estás seguro que deseas eliminar <strong>"${escapeHtml(prompt.name)}"</strong>? Esta acción no se puede deshacer.`;
    this.open(DOM.confirmModal);
  },

  openView(id) {
    const prompt = state.prompts.find(p => p.id === id);
    if (!prompt) return;

    DOM.viewModalTitle.textContent = prompt.name || 'Detalle del Prompt';
    DOM.viewCategory.textContent = prompt.category || 'Sin categoría';
    DOM.viewName.textContent = prompt.name || '';
    DOM.viewPrompt.textContent = prompt.prompt || '';

    if (prompt.examples && prompt.examples.trim()) {
      DOM.viewExamples.textContent = prompt.examples;
      DOM.viewExamplesSection.style.display = '';
    } else {
      DOM.viewExamplesSection.style.display = 'none';
    }

    DOM.viewModalEditBtn.dataset.promptId = id;
    this.open(DOM.viewModal);
  },

  async handleSave() {
    // Validate required fields
    const category = DOM.promptCategory.value.trim();
    const name = DOM.promptName.value.trim();
    const prompt = DOM.promptContent.value.trim();
    const examples = DOM.promptExamples.value.trim();

    if (!category || !name || !prompt) {
      Toast.show('warning', 'Campos requeridos', 'Por favor completa Categoría, Nombre y Prompt');
      return;
    }

    const promptData = { category, name, prompt, examples };

    DOM.modalSaveBtn.disabled = true;
    DOM.modalSaveBtn.innerHTML = '<span class="spinner" style="width:16px;height:16px;border-width:2px;"></span> Guardando...';

    try {
      if (state.editingId) {
        await API.updatePrompt(state.editingId, promptData);
        Toast.show('success', 'Prompt actualizado', `"${name}" se ha actualizado correctamente`);
      } else {
        await API.createPrompt(promptData);
        Toast.show('success', 'Prompt creado', `"${name}" se ha agregado a tu biblioteca`);
      }

      this.close(DOM.promptModal);
      await App.loadData();
    } catch (error) {
      Toast.show('error', 'Error al guardar', 'No se pudo conectar con el servidor. Verifica la URL del Web App.');
    } finally {
      DOM.modalSaveBtn.disabled = false;
      DOM.modalSaveBtn.innerHTML = '<span>💾</span> Guardar Prompt';
    }
  },

  async handleDelete() {
    if (!state.deletingId) return;

    DOM.confirmDeleteBtn.disabled = true;
    DOM.confirmDeleteBtn.innerHTML = '<span class="spinner" style="width:16px;height:16px;border-width:2px;"></span> Eliminando...';

    try {
      await API.deletePrompt(state.deletingId);
      Toast.show('success', 'Prompt eliminado', 'El prompt se ha eliminado correctamente');
      this.close(DOM.confirmModal);
      state.deletingId = null;
      await App.loadData();
    } catch (error) {
      Toast.show('error', 'Error al eliminar', 'No se pudo conectar con el servidor.');
    } finally {
      DOM.confirmDeleteBtn.disabled = false;
      DOM.confirmDeleteBtn.innerHTML = '<span>🗑️</span> Eliminar';
    }
  },
};

// ==========================================
// APP MODULE
// ==========================================
const App = {
  init() {
    Theme.init();
    Sidebar.init();
    UI.init();
    Modal.init();

    // Check if API URL is configured
    if (CONFIG.API_URL === 'TU_URL_DE_WEB_APP_AQUI') {
      this.showDemoMode();
    } else {
      this.loadData();
    }
  },

  async loadData() {
    UI.showLoading();

    try {
      const result = await API.getAllPrompts();

      if (result && result.success && Array.isArray(result.data)) {
        state.prompts = result.data;
      } else if (Array.isArray(result)) {
        state.prompts = result;
      } else {
        state.prompts = [];
      }

      Sidebar.renderCategories();
      UI.filterAndRender();
      UI.hideLoading();
    } catch (error) {
      UI.hideLoading();
      state.prompts = [];
      Sidebar.renderCategories();
      UI.filterAndRender();
      Toast.show('error', 'Error de conexión', 'No se pudieron cargar los datos. Verifica la URL del Web App.');
    }
  },

  showDemoMode() {
    // Load demo data so user can see the interface
    state.prompts = [
      {
        id: 'demo-1',
        category: 'Marketing',
        name: 'Generador de Copy para Redes',
        prompt: 'Actúa como un experto en marketing digital. Genera 5 variaciones de copy para una publicación de [PLATAFORMA] sobre [TEMA]. El tono debe ser [TONO] y debe incluir un call-to-action claro.',
        examples: 'Entrada: Plataforma=Instagram, Tema=lanzamiento de producto, Tono=entusiasta\nSalida: "🚀 ¡Lo que esperabas ya está aquí! Descubre [Producto] y transforma tu [beneficio]. Link en bio 👆"',
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
      },
      {
        id: 'demo-2',
        category: 'Código',
        name: 'Revisor de Código',
        prompt: 'Analiza el siguiente código y proporciona: 1) Errores potenciales, 2) Mejoras de rendimiento, 3) Mejores prácticas no seguidas, 4) Sugerencias de refactorización. Código:\n[PEGAR CÓDIGO AQUÍ]',
        examples: '',
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
      },
      {
        id: 'demo-3',
        category: 'Creatividad',
        name: 'Brainstorming de Ideas',
        prompt: 'Genera 10 ideas creativas e innovadoras para [PROYECTO/PROBLEMA]. Para cada idea incluye: nombre corto, descripción de 2 líneas, y nivel de factibilidad (alto/medio/bajo).',
        examples: 'Entrada: Proyecto=mejorar la experiencia del cliente en una cafetería\nSalida:\n1. "Café Personalizado" - App que recuerda tu pedido favorito y lo tiene listo cuando llegas. Factibilidad: Media.',
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
      },
      {
        id: 'demo-4',
        category: 'Marketing',
        name: 'Análisis de Competencia',
        prompt: 'Realiza un análisis competitivo de [EMPRESA] en el mercado de [INDUSTRIA]. Incluye: fortalezas, debilidades, oportunidades, amenazas (FODA), y 3 recomendaciones estratégicas.',
        examples: '',
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
      },
      {
        id: 'demo-5',
        category: 'Educación',
        name: 'Explicador de Conceptos',
        prompt: 'Explica [CONCEPTO] como si le estuvieras enseñando a un estudiante de [NIVEL]. Usa analogías cotidianas, incluye 2 ejemplos prácticos, y termina con 3 preguntas de comprensión.',
        examples: 'Entrada: Concepto=Machine Learning, Nivel=secundaria\nSalida: "Imagina que le enseñas a tu perro un truco nuevo. Cada vez que hace algo bien, le das un premio..."',
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
      },
      {
        id: 'demo-6',
        category: 'Código',
        name: 'Generador de Documentación',
        prompt: 'Genera documentación completa para la siguiente función/clase. Incluye: descripción, parámetros, valor de retorno, excepciones, ejemplo de uso, y notas importantes.\n\n[PEGAR CÓDIGO]',
        examples: '',
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
      },
    ];

    Sidebar.renderCategories();
    UI.filterAndRender();
    Toast.show('info', 'Modo Demo', 'Configura la URL del Web App en app.js para conectar con Google Sheets');
  },
};

// ==========================================
// UTILITY FUNCTIONS
// ==========================================
function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatRelativeDate(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Ahora';
  if (diffMins < 60) return `Hace ${diffMins}m`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays < 7) return `Hace ${diffDays}d`;
  return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

// ==========================================
// INITIALIZE APP
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
