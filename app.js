const state = {
  tasks: [],
  courses: [],
  currentFilter: 'semua'
};

const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskCourseSelect = document.getElementById('task-course');
const taskDeadlineInput = document.getElementById('task-deadline');
const errorMessageDiv = document.getElementById('error-message');
const taskListUl = document.getElementById('task-list');
const taskCounterSpan = document.getElementById('task-counter');
const filterButtons = document.querySelectorAll('.btn-filter');

function renderCourseOptions() {
  taskCourseSelect.innerHTML = '';
  state.courses.forEach(course => {
    const opt = document.createElement('option');
    opt.value = course;
    opt.textContent = course;
    taskCourseSelect.appendChild(opt);
  });
}

function render() {
  taskListUl.innerHTML = '';

  const activeCount = state.tasks.filter(t => !t.selesai).length;
  taskCounterSpan.textContent = `${activeCount} tugas aktif`;

  const sortedTasks = [...state.tasks].sort((a, b) => {
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline) - new Date(b.deadline);
  });

  const filteredTasks = sortedTasks.filter(task => {
    if (state.currentFilter === 'aktif') return !task.selesai;
    if (state.currentFilter === 'selesai') return task.selesai;
    return true;
  });

  if (filteredTasks.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.className = 'empty-state';
    emptyLi.textContent = 'Belum ada tugas untuk ditampilkan.';
    taskListUl.appendChild(emptyLi);
    return;
  }

  filteredTasks.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item ${task.selesai ? 'completed' : ''}`;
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
  try {
    const [tugasRes, matkulRes] = await Promise.all([
      fetch('/api/tugas'),
      fetch('/api/matkul')
    ]);

    const [tugasData, matkulData] = await Promise.all([
      tugasRes.json(),
      matkulRes.json()
    ]);

    state.tasks = Array.isArray(tugasData) ? tugasData : [];
    state.courses = Array.isArray(matkulData) ? matkulData : [];

    renderCourseOptions();
    render();
  } catch (err) {
    console.warn('Gagal memuat data awal:', err);
  }
}

taskForm.addEventListener('submit', function (event) {
  event.preventDefault();
});

filterButtons.forEach(button => {
  button.addEventListener('click', function () {
    filterButtons.forEach(btn => btn.classList.remove('on'));
    this.classList.add('on');
    state.currentFilter = this.getAttribute('data-filter');
    render();
  });
});

loadInitialData();