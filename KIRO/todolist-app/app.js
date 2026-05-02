'use strict';

// ===========================
// Konstanta
// ===========================
const STORAGE_KEY = 'todolist-app-todos';
const TODO_MIN_LENGTH = 3;
const TODO_MAX_LENGTH = 50;

// ===========================
// State
// ===========================
let state = {
  todos: [],
  filter: 'all', // 'all' | 'active' | 'completed'
  /** @type {string|null} ID todo yang baru saja ditambahkan (untuk animasi slideIn) */
  newTodoId: null,
};

// ===========================
// Storage
// ===========================

/**
 * Cek apakah localStorage tersedia di browser.
 * @returns {boolean}
 */
function isStorageAvailable() {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Muat todos dari localStorage.
 * @returns {Array}
 */
function loadTodos() {
  if (!isStorageAvailable()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

/**
 * Simpan todos ke localStorage.
 * @param {Array} todos
 */
function saveTodos(todos) {
  if (!isStorageAvailable()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      showNotification('Penyimpanan penuh. Beberapa data mungkin tidak tersimpan.', 'error');
    }
  }
}

// ===========================
// Manajemen Todo
// ===========================

/**
 * Buat objek Todo baru.
 * @param {string} title
 * @returns {Object}
 */
function createTodo(title) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    title: title.trim(),
    completed: false,
    createdAt: Date.now(),
  };
}

/**
 * Tambah todo baru ke state dan simpan.
 * @param {string} title
 */
function addTodo(title) {
  const todo = createTodo(title);
  state.todos = [todo, ...state.todos];
  state.newTodoId = todo.id; // tandai untuk animasi slideIn
  saveTodos(state.todos);
}

/**
 * Toggle status completed sebuah todo.
 * @param {string} id
 */
function toggleTodo(id) {
  state.todos = state.todos.map((t) =>
    t.id === id ? { ...t, completed: !t.completed } : t
  );
  saveTodos(state.todos);
}

/**
 * Update judul todo. Return false jika validasi gagal.
 * @param {string} id
 * @param {string} newTitle
 * @returns {boolean}
 */
function updateTodo(id, newTitle) {
  const trimmed = newTitle.trim();
  if (!trimmed) return false;
  if (trimmed.length < TODO_MIN_LENGTH) return false;
  if (trimmed.length > TODO_MAX_LENGTH) return false;
  state.todos = state.todos.map((t) =>
    t.id === id ? { ...t, title: trimmed } : t
  );
  saveTodos(state.todos);
  return true;
}

/**
 * Hapus satu todo.
 * @param {string} id
 */
function deleteTodo(id) {
  state.todos = state.todos.filter((t) => t.id !== id);
  saveTodos(state.todos);
}

/**
 * Hapus semua todo yang completed.
 */
function clearCompleted() {
  state.todos = state.todos.filter((t) => !t.completed);
  saveTodos(state.todos);
}

// ===========================
// Filter & Derived State
// ===========================

/**
 * Kembalikan todos yang sesuai filter aktif.
 * @returns {Array}
 */
function getFilteredTodos() {
  switch (state.filter) {
    case 'active':
      return state.todos.filter((t) => !t.completed);
    case 'completed':
      return state.todos.filter((t) => t.completed);
    default:
      return state.todos;
  }
}

/**
 * Hitung jumlah todo aktif.
 * @returns {number}
 */
function getActiveCount() {
  return state.todos.filter((t) => !t.completed).length;
}

/**
 * Hitung jumlah todo selesai.
 * @returns {number}
 */
function getCompletedCount() {
  return state.todos.filter((t) => t.completed).length;
}

// ===========================
// Rendering
// ===========================

/**
 * Render satu item todo dan kembalikan elemen <li>.
 * @param {Object} todo
 * @returns {HTMLElement}
 */
function renderTodoItem(todo) {
  const li = document.createElement('li');
  const isNew = state.newTodoId === todo.id;
  li.className = `todo-item${todo.completed ? ' completed' : ''}${isNew ? ' todo-item--new' : ''}`;
  li.dataset.id = todo.id;

  // Hapus class animasi setelah selesai agar tidak berulang
  if (isNew) {
    li.addEventListener('animationend', () => {
      li.classList.remove('todo-item--new');
      state.newTodoId = null;
    }, { once: true });
  }

  // Escape judul untuk mencegah XSS
  const safeTitle = escapeHtml(todo.title);

  li.innerHTML = `
    <div class="todo-view">
      <input
        type="checkbox"
        class="todo-checkbox"
        aria-label="Tandai selesai: ${safeTitle}"
        ${todo.completed ? 'checked' : ''}
      />
      <span class="todo-title">${safeTitle}</span>
      <div class="todo-actions">
        <button class="btn btn--ghost edit-btn" aria-label="Edit tugas: ${safeTitle}">✏️ Edit</button>
        <button class="btn btn--ghost delete-btn" aria-label="Hapus tugas: ${safeTitle}">🗑️ Hapus</button>
      </div>
    </div>
    <div class="todo-edit hidden">
      <input
        type="text"
        class="edit-input"
        value="${safeTitle}"
        maxlength="${TODO_MAX_LENGTH}"
        aria-label="Edit judul tugas"
      />
      <div class="edit-actions">
        <button class="btn btn--save save-btn">✔ Simpan</button>
        <button class="btn btn--cancel cancel-btn">✖ Batal</button>
      </div>
      <p class="edit-error hidden"></p>
    </div>
  `;

  // Event: toggle checkbox
  li.querySelector('.todo-checkbox').addEventListener('change', () => {
    handleToggleTodo(todo.id);
  });

  // Event: tombol edit
  li.querySelector('.edit-btn').addEventListener('click', () => {
    handleEditTodo(li);
  });

  // Event: tombol hapus
  li.querySelector('.delete-btn').addEventListener('click', () => {
    handleDeleteTodo(todo.id);
  });

  // Event: tombol simpan
  li.querySelector('.save-btn').addEventListener('click', () => {
    handleSaveTodo(todo.id, li);
  });

  // Event: tombol batal
  li.querySelector('.cancel-btn').addEventListener('click', () => {
    handleCancelEdit(li);
  });

  // Event: Enter / Escape di edit input
  li.querySelector('.edit-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSaveTodo(todo.id, li);
    if (e.key === 'Escape') handleCancelEdit(li);
  });

  return li;
}

/**
 * Render ulang seluruh daftar todo.
 */
function renderTodos() {
  const list = document.getElementById('todo-list');
  const filtered = getFilteredTodos();

  list.innerHTML = '';
  filtered.forEach((todo) => {
    list.appendChild(renderTodoItem(todo));
  });

  updateSummary();
  updateEmptyMessage(filtered.length);
}

/**
 * Perbarui ringkasan (jumlah aktif, tombol hapus selesai).
 */
function updateSummary() {
  const activeCount = getActiveCount();
  const completedCount = getCompletedCount();

  const countEl = document.getElementById('active-count');
  countEl.textContent = `${activeCount} tugas aktif`;

  const clearBtn = document.getElementById('clear-completed-btn');
  clearBtn.disabled = completedCount === 0;
}

/**
 * Perbarui tampilan tombol filter aktif.
 */
function updateFilterButtons() {
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === state.filter);
  });
}

/**
 * Tampilkan/sembunyikan pesan kosong.
 * @param {number} visibleCount - jumlah item yang ditampilkan setelah filter
 */
function updateEmptyMessage(visibleCount) {
  const emptyMsg = document.getElementById('empty-msg');

  if (visibleCount === 0) {
    if (state.todos.length === 0) {
      emptyMsg.textContent = 'Belum ada tugas. Tambahkan tugas pertamamu!';
    } else {
      const labels = { active: 'aktif', completed: 'selesai' };
      emptyMsg.textContent = `Tidak ada tugas ${labels[state.filter] || ''} saat ini.`;
    }
    emptyMsg.classList.remove('hidden');
  } else {
    emptyMsg.classList.add('hidden');
  }
}

// ===========================
// Event Handlers
// ===========================

/**
 * Tambah tugas baru dari input.
 */
function handleAddTodo() {
  const input = document.getElementById('todo-input');
  const errorEl = document.getElementById('input-error');
  const value = input.value;

  const trimmed = value.trim();
  if (!trimmed) {
    showError(errorEl, 'Judul tugas tidak boleh kosong.');
    input.focus();
    return;
  }
  if (trimmed.length < TODO_MIN_LENGTH) {
    showError(errorEl, `Judul tugas minimal ${TODO_MIN_LENGTH} karakter.`);
    input.focus();
    return;
  }
  if (trimmed.length > TODO_MAX_LENGTH) {
    showError(errorEl, `Judul tugas maksimal ${TODO_MAX_LENGTH} karakter.`);
    input.focus();
    return;
  }

  hideError(errorEl);
  addTodo(trimmed);
  input.value = '';
  input.focus();
  renderTodos();
}

/**
 * Toggle status completed sebuah todo.
 * @param {string} id
 */
function handleToggleTodo(id) {
  toggleTodo(id);
  renderTodos();
}

/**
 * Aktifkan mode edit pada item todo.
 * @param {HTMLElement} li
 */
function handleEditTodo(li) {
  const viewEl = li.querySelector('.todo-view');
  const editEl = li.querySelector('.todo-edit');
  const editInput = li.querySelector('.edit-input');

  viewEl.classList.add('hidden');
  editEl.classList.remove('hidden');
  editInput.focus();
  // Posisikan kursor di akhir teks
  editInput.setSelectionRange(editInput.value.length, editInput.value.length);
}

/**
 * Simpan perubahan edit.
 * @param {string} id
 * @param {HTMLElement} li
 */
function handleSaveTodo(id, li) {
  const editInput = li.querySelector('.edit-input');
  const editError = li.querySelector('.edit-error');
  const newTitle = editInput.value;

  if (!newTitle.trim()) {
    showError(editError, 'Judul tugas tidak boleh kosong.');
    editInput.focus();
    return;
  }
  if (newTitle.trim().length < TODO_MIN_LENGTH) {
    showError(editError, `Judul tugas minimal ${TODO_MIN_LENGTH} karakter.`);
    editInput.focus();
    return;
  }
  if (newTitle.trim().length > TODO_MAX_LENGTH) {
    showError(editError, `Judul tugas maksimal ${TODO_MAX_LENGTH} karakter.`);
    editInput.focus();
    return;
  }

  hideError(editError);
  updateTodo(id, newTitle);
  renderTodos();
}

/**
 * Batalkan mode edit.
 * @param {HTMLElement} li
 */
function handleCancelEdit(li) {
  const viewEl = li.querySelector('.todo-view');
  const editEl = li.querySelector('.todo-edit');
  const editError = li.querySelector('.edit-error');

  hideError(editError);
  editEl.classList.add('hidden');
  viewEl.classList.remove('hidden');
}

/**
 * Hapus satu todo.
 * @param {string} id
 */
function handleDeleteTodo(id) {
  deleteTodo(id);
  renderTodos();
}

/**
 * Hapus semua todo yang selesai.
 */
function handleClearCompleted() {
  clearCompleted();
  renderTodos();
}

/**
 * Ubah filter aktif.
 * @param {string} filter
 */
function handleFilterChange(filter) {
  state.filter = filter;
  updateFilterButtons();
  renderTodos();
}

// ===========================
// Utilitas
// ===========================

/**
 * Escape karakter HTML untuk mencegah XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Tampilkan pesan error.
 * @param {HTMLElement} el
 * @param {string} msg
 */
function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove('hidden');
}

/**
 * Sembunyikan pesan error.
 * @param {HTMLElement} el
 */
function hideError(el) {
  el.textContent = '';
  el.classList.add('hidden');
}

/**
 * Tampilkan notifikasi sementara (untuk error storage, dll).
 * @param {string} msg
 * @param {'error'|'warning'} type
 */
function showNotification(msg, type = 'warning') {
  const existing = document.getElementById('notification');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.id = 'notification';
  el.className = `alert alert--${type}`;
  el.textContent = msg;
  el.style.cssText = 'position:fixed;top:16px;right:16px;z-index:999;max-width:320px;';

  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

// ===========================
// Inisialisasi
// ===========================

/**
 * Entry point — dipanggil saat DOM siap.
 */
function init() {
  // Cek localStorage
  if (!isStorageAvailable()) {
    document.getElementById('storage-warning').classList.remove('hidden');
  }

  // Muat data dari localStorage
  state.todos = loadTodos();

  // Render awal
  renderTodos();
  updateFilterButtons();

  // Event: tombol Tambah
  document.getElementById('add-btn').addEventListener('click', handleAddTodo);

  // Event: Enter di input utama
  document.getElementById('todo-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAddTodo();
  });

  // Event: sembunyikan error saat user mulai mengetik
  document.getElementById('todo-input').addEventListener('input', () => {
    hideError(document.getElementById('input-error'));
  });

  // Event: tombol Hapus Selesai
  document.getElementById('clear-completed-btn').addEventListener('click', handleClearCompleted);

  // Event: tombol Filter (event delegation)
  document.querySelector('.filter-section').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (btn) handleFilterChange(btn.dataset.filter);
  });
}

// Jalankan setelah DOM siap
document.addEventListener('DOMContentLoaded', init);
