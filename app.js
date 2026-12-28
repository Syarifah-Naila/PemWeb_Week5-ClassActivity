const state = {
  tasks: [],
  courses: [],
  currentFilter: 'semua',
  searchQuery: '',
  status: 'loading',
  errorMessage: '',
  isSubmitting: false,
  pendingIds: new Set()
};

const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskCourseSelect = document.getElementById('task-course');
const taskDeadlineInput = document.getElementById('task-deadline');
const submitBtn = document.getElementById('submit-btn');
const errorMessageDiv = document.getElementById('error-message');
const actionErrorDiv = document.getElementById('action-error');
const taskListUl = document.getElementById('task-list');
const taskCounterSpan = document.getElementById('task-counter');
const filterButtons = document.querySelectorAll('.btn-filter');
const searchInput = document.getElementById('search-input');
const networkModeSelect = document.getElementById('network-mode');
const refreshBtn = document.getElementById('refresh-btn');

async function api(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let res;
  try {
    res = await fetch(url, { ...options, headers });
  } catch (networkErr) {
    throw new Error(networkErr.message || 'Gagal terhubung ke server.');
  }

  if (res.status === 204) {
    return null;
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson
    ? await res.json().catch(() => null)
    : await res.text().catch(() => '');

  if (!res.ok) {
    const serverMessage =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      (typeof data === 'string' && data.trim()) ||
      `Terjadi kesalahan server (HTTP ${res.status}).`;
    const err = new Error(serverMessage);
    err.status = res.status;
    throw err;
  }

  return data;
}

function showFormError(message) {
  errorMessageDiv.textContent = message;
  errorMessageDiv.classList.remove('hidden');
}

function clearFormError() {
  errorMessageDiv.textContent = '';
  errorMessageDiv.classList.add('hidden');
}

function showActionError(message) {
  actionErrorDiv.textContent = message;
  actionErrorDiv.classList.remove('hidden');
}

function clearActionError() {
  actionErrorDiv.textContent = '';
  actionErrorDiv.classList.add('hidden');
}

function debounce(fn, wait = 300) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), wait);
  };
}

function renderCourseOptions() {
  const prevValue = taskCourseSelect.value;
  taskCourseSelect.innerHTML = '';

  if (state.courses.length === 0) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'Tidak ada mata kuliah';
    taskCourseSelect.appendChild(opt);
    return;
  }

  state.courses.forEach(course => {
    const opt = document.createElement('option');
    opt.value = course;
    opt.textContent = course;
    taskCourseSelect.appendChild(opt);
  });

  if (state.courses.includes(prevValue)) {
    taskCourseSelect.value = prevValue;
  }
}

function renderLoadingState() {
  const label = document.createElement('li');
  label.className = 'loading-label';
  label.textContent = 'Memuat tugas dari server...';
  taskListUl.appendChild(label);

  for (let i = 0; i < 3; i++) {
    const skeleton = document.createElement('li');
    skeleton.className = 'skeleton-item';
    skeleton.setAttribute('aria-hidden', 'true');
    taskListUl.appendChild(skeleton);
  }
}

function renderErrorState() {
  const li = document.createElement('li');
  li.className = 'state-box error';

  const text = document.createElement('p');
  text.textContent = state.errorMessage || 'Gagal memuat tugas dari server.';

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'btn-retry';
  retryBtn.textContent = 'Coba lagi';

  li.appendChild(text);
  li.appendChild(retryBtn);
  taskListUl.appendChild(li);
}

function render() {
  taskListUl.innerHTML = '';

  if (state.status === 'loading') {
    taskCounterSpan.textContent = 'Memuat...';
    renderLoadingState();
    return;
  }

  if (state.status === 'error') {
    taskCounterSpan.textContent = '-';
    renderErrorState();
    return;
  }

  const activeCount = state.tasks.filter(t => !t.selesai).length;
  taskCounterSpan.textContent = `${activeCount} tugas aktif`;

  const sortedTasks = [...state.tasks].sort((a, b) => {
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline) - new Date(b.deadline);
  });

  const keyword = state.searchQuery.trim().toLowerCase();
  const filteredTasks = sortedTasks.filter(task => {
    const matchFilter =
      state.currentFilter === 'aktif'
        ? !task.selesai
        : state.currentFilter === 'selesai'
          ? task.selesai
          : true;

    const matchSearch =
      !keyword ||
      task.judul.toLowerCase().includes(keyword) ||
      task.matkul.toLowerCase().includes(keyword);

    return matchFilter && matchSearch;
  });

  if (filteredTasks.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.className = 'state-box';

    if (keyword) {
      emptyLi.textContent = `Tidak ada tugas yang cocok dengan "${state.searchQuery.trim()}".`;
    } else if (state.currentFilter === 'aktif') {
      emptyLi.textContent = 'Tidak ada tugas aktif.';
    } else if (state.currentFilter === 'selesai') {
      emptyLi.textContent = 'Belum ada tugas yang selesai.';
    } else {
      emptyLi.textContent = 'Daftar tugas kosong. Silakan tambah tugas baru!';
    }

    taskListUl.appendChild(emptyLi);
    return;
  }

  filteredTasks.forEach(task => {
    const li = document.createElement('li');
    const isPending = state.pendingIds.has(String(task.id));
    li.className = `task-item ${task.selesai ? 'completed' : ''} ${isPending ? 'pending' : ''}`;
    li.setAttribute('data-id', task.id);

    const taskLeft = document.createElement('div');
    taskLeft.className = 'task-left';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = Boolean(task.selesai);

    const taskInfo = document.createElement('div');
    taskInfo.className = 'task-info';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'task-title';
    titleSpan.textContent = task.judul;

    const metaDiv = document.createElement('div');
    metaDiv.className = 'task-meta';

    const courseSpan = document.createElement('span');
    courseSpan.className = 'course-tag';
    courseSpan.textContent = task.matkul;

    const deadlineSpan = document.createElement('span');
    deadlineSpan.className = 'deadline-tag';
    deadlineSpan.textContent = `• deadline ${task.deadline}`;

    metaDiv.appendChild(courseSpan);
    metaDiv.appendChild(deadlineSpan);

    taskInfo.appendChild(titleSpan);
    taskInfo.appendChild(metaDiv);

    taskLeft.appendChild(checkbox);
    taskLeft.appendChild(taskInfo);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.setAttribute('aria-label', 'Hapus tugas');
    deleteBtn.textContent = '✕';

    li.appendChild(taskLeft);
    li.appendChild(deleteBtn);

    taskListUl.appendChild(li);
  });
}

async function loadInitialData() {
  state.status = 'loading';
  state.errorMessage = '';
  clearActionError();
  render();

  try {
    const [tugasData, matkulData] = await Promise.all([
      api('/api/tugas'),
      api('/api/matkul')
    ]);

    state.tasks = Array.isArray(tugasData) ? tugasData : [];
    state.courses = Array.isArray(matkulData) ? matkulData : [];
    state.status = 'ready';

    renderCourseOptions();
    render();
  } catch (err) {
    state.status = 'error';
    state.errorMessage = err.message || 'Gagal memuat data dari server.';
    render();
  }
}

taskForm.addEventListener('submit', async function (event) {
  event.preventDefault();
  if (state.isSubmitting) return;

  clearFormError();
  clearActionError();

  const payload = {
    judul: taskTitleInput.value.trim(),
    matkul: taskCourseSelect.value,
    deadline: taskDeadlineInput.value
  };

  state.isSubmitting = true;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Mengirim...';

  try {
    const createdTask = await api('/api/tugas', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    state.tasks.push(createdTask);
    if (state.status !== 'ready') {
      state.status = 'ready';
    }
    taskForm.reset();
    render();
  } catch (err) {
    showFormError(err.message || 'Gagal menambah tugas ke server.');
  } finally {
    state.isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.textContent = 'Tambah';
  }
});

taskListUl.addEventListener('click', async function (event) {
  const target = event.target;

  if (target.closest('.btn-retry')) {
    loadInitialData();
    return;
  }

  const taskItem = target.closest('.task-item');
  if (!taskItem) return;

  const taskId = String(taskItem.getAttribute('data-id'));
  if (state.pendingIds.has(taskId)) {
    render();
    return;
  }

  const taskIndex = state.tasks.findIndex(t => String(t.id) === taskId);
  if (taskIndex === -1) return;

  if (target.classList.contains('task-checkbox')) {
    const prevTask = { ...state.tasks[taskIndex] };
    const newStatus = target.checked;

    state.tasks[taskIndex] = { ...prevTask, selesai: newStatus };
    state.pendingIds.add(taskId);
    clearActionError();
    render();

    try {
      const updatedFromServer = await api(`/api/tugas/${encodeURIComponent(taskId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ selesai: newStatus })
      });

      const currentIndex = state.tasks.findIndex(t => String(t.id) === taskId);
      if (currentIndex !== -1 && updatedFromServer) {
        state.tasks[currentIndex] = updatedFromServer;
      }
    } catch (err) {
      const currentIndex = state.tasks.findIndex(t => String(t.id) === taskId);
      if (currentIndex !== -1) {
        state.tasks[currentIndex] = prevTask;
      }
      showActionError(`Gagal memperbarui tugas: ${err.message}`);
    } finally {
      state.pendingIds.delete(taskId);
      render();
    }
  }

  if (target.classList.contains('delete-btn')) {
    const deletedTask = { ...state.tasks[taskIndex] };

    state.tasks.splice(taskIndex, 1);
    state.pendingIds.add(taskId);
    clearActionError();
    render();

    try {
      await api(`/api/tugas/${encodeURIComponent(taskId)}`, {
        method: 'DELETE'
      });
    } catch (err) {
      if (!state.tasks.some(t => String(t.id) === taskId)) {
        state.tasks.push(deletedTask);
      }
      showActionError(`Gagal menghapus tugas: ${err.message}`);
    } finally {
      state.pendingIds.delete(taskId);
      render();
    }
  }
});

filterButtons.forEach(button => {
  button.addEventListener('click', function () {
    filterButtons.forEach(btn => btn.classList.remove('on'));
    this.classList.add('on');
    state.currentFilter = this.getAttribute('data-filter');
    render();
  });
});

const handleSearchDebounced = debounce(function (value) {
  state.searchQuery = value;
  render();
}, 300);

searchInput.addEventListener('input', function (event) {
  handleSearchDebounced(event.target.value);
});

networkModeSelect.addEventListener('change', function () {
  if (window.__API && typeof window.__API.setMode === 'function') {
    window.__API.setMode(this.value);
  }
});

refreshBtn.addEventListener('click', function () {
  loadInitialData();
});

loadInitialData();