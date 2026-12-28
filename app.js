const defaultTasks = [
  {
    id: "1728345600000",
    judul: "Lab 10 event delegation",
    matkul: "Pemrograman Web",
    deadline: "2026-10-08",
    selesai: false
  },
  {
    id: "1728691200000",
    judul: "ERD sistem perpustakaan",
    matkul: "Basis Data",
    deadline: "2026-10-12",
    selesai: true
  }
];

function saveToLocalStorage() {
  try {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  } catch (error) {
    console.warn('Gagal menyimpan ke localStorage:', error);
  }
}


try {
  const savedTasks = localStorage.getItem('tasks');
  if (savedTasks) {
    const parsed = JSON.parse(savedTasks);
    if (Array.isArray(parsed)) {
      tasks = parsed;
      loadedFromStorage = true;
    }
  }
} catch (error) {
  console.warn('Data localStorage tidak bisa dibaca:', error);
}

if (!loadedFromStorage) {
  tasks = [...defaultTasks];
  saveToLocalStorage();
}

let currentFilter = 'semua';
const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskCourseSelect = document.getElementById('task-course');
const taskDeadlineInput = document.getElementById('task-deadline');
const errorMessageDiv = document.getElementById('error-message');
const taskListUl = document.getElementById('task-list');
const taskCounterSpan = document.getElementById('task-counter');
const filterButtons = document.querySelectorAll('.btn-filter');

function render() {
  taskListUl.innerHTML = '';

  const sortedTasks = [...tasks].sort((a, b) => {
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline) - new Date(b.deadline);
  });

  const filteredTasks = sortedTasks.filter(task => {
    if (currentFilter === 'aktif') return !task.selesai;
    if (currentFilter === 'selesai') return task.selesai;
    return true; 
  });

  const activeCount = tasks.filter(task => !task.selesai).length;
  taskCounterSpan.textContent = `${activeCount} tugas aktif`;

  if (filteredTasks.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.className = 'empty-state';
    
    if (currentFilter === 'aktif') {
      emptyLi.textContent = 'Tidak ada tugas aktif.';
    } else if (currentFilter === 'selesai') {
      emptyLi.textContent = 'Belum ada tugas yang selesai.';
    } else {
      emptyLi.textContent = 'Daftar tugas kosong. Silakan tambah tugas baru!';
    }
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
    checkbox.checked = task.selesai;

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

taskForm.addEventListener('submit', function (event) {
  event.preventDefault(); 

  errorMessageDiv.textContent = '';
  errorMessageDiv.classList.add('hidden');

  const judul = taskTitleInput.value.trim();
  const matkul = taskCourseSelect.value;
  const deadline = taskDeadlineInput.value;

  const errors = [];
  if (judul.length < 3) {
    errors.push('Judul tugas minimal 3 karakter.');
  }
  if (!deadline) {
    errors.push('Tanggal deadline wajib diisi.');
  }

  if (errors.length > 0) {
    errorMessageDiv.textContent = errors.join(' dan ');
    errorMessageDiv.classList.remove('hidden');
    return;
  }

  const newTask = {
    id: Date.now().toString(),
    judul: judul,
    matkul: matkul,
    deadline: deadline,
    selesai: false
  };

  tasks.push(newTask);
  saveToLocalStorage();
  taskForm.reset();
  render();
});

taskListUl.addEventListener('click', function (event) {
  const target = event.target;
  const taskItem = target.closest('.task-item');
  if (!taskItem) return;

  const taskId = taskItem.getAttribute('data-id');
  const taskIndex = tasks.findIndex(t => t.id === taskId);
  if (taskIndex === -1) return;

  // Kasus 1: Checkbox selesai di-klik
  if (target.classList.contains('task-checkbox')) {
    tasks[taskIndex].selesai = target.checked;
    saveToLocalStorage();
    render();
  }

  if (target.classList.contains('delete-btn')) {
    tasks.splice(taskIndex, 1);
    saveToLocalStorage();
    render();
  }
});

filterButtons.forEach(button => {
  button.addEventListener('click', function () {
    filterButtons.forEach(btn => btn.classList.remove('on'));
    this.classList.add('on');

    currentFilter = this.getAttribute('data-filter');
    render();
  });
});

function saveToLocalStorage() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}
render();
