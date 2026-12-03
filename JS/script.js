const STORAGE_KEYS = {
  tasks: 'daylight.tasks',
  notes: 'daylight.notes',
  priority: 'daylight.priority'
};

const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskPriority = document.getElementById('taskPriority');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const taskCount = document.getElementById('taskCount');
const clearCompletedButton = document.getElementById('clearCompleted');
const prioritySelect = document.getElementById('prioritySelect');
const notesInput = document.getElementById('notesInput');
const noteCount = document.getElementById('noteCount');

let tasks = loadTasks();

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.tasks) || '[]');
    return Array.isArray(saved) ? saved.filter(task => task && typeof task.text === 'string') : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
}

function renderTasks() {
  taskList.replaceChildren();
  tasks.forEach(task => {
    const item = document.createElement('li');
    item.className = `task-item${task.completed ? ' completed' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-check';
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute('aria-label', `Mark ${task.text} ${task.completed ? 'incomplete' : 'complete'}`);
    checkbox.addEventListener('change', () => {
      task.completed = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;

    const tag = document.createElement('span');
    const priority = ['low', 'medium', 'high'].includes(task.priority) ? task.priority : 'medium';
    tag.className = `task-tag ${priority}`;
    tag.textContent = priority;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete-task';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Delete ${task.text}`);
    remove.addEventListener('click', () => {
      tasks = tasks.filter(candidate => candidate.id !== task.id);
      saveTasks();
      renderTasks();
    });

    item.append(checkbox, text, tag, remove);
    taskList.append(item);
  });

  const completed = tasks.filter(task => task.completed).length;
  const percent = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  taskCount.textContent = String(tasks.length);
  document.getElementById('progressLabel').textContent = `${percent}%`;
  document.getElementById('progressFill').style.width = `${percent}%`;
  document.getElementById('progressDetail').textContent = tasks.length
    ? `${completed} of ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} completed.`
    : 'No tasks yet — add one to get started.';
  emptyState.hidden = tasks.length > 0;
  clearCompletedButton.hidden = completed === 0;
  renderPriorityOptions();
}

function renderPriorityOptions() {
  const currentPriority = localStorage.getItem(STORAGE_KEYS.priority) || '';
  prioritySelect.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = tasks.length ? 'Choose a task from your list' : 'Add a task to choose your priority';
  prioritySelect.append(placeholder);

  tasks.filter(task => !task.completed).forEach(task => {
    const option = document.createElement('option');
    option.value = String(task.id);
    option.textContent = task.text;
    prioritySelect.append(option);
  });

  const hasSavedPriority = [...prioritySelect.options].some(option => option.value === currentPriority);
  prioritySelect.value = hasSavedPriority ? currentPriority : '';
  if (currentPriority && !hasSavedPriority) localStorage.removeItem(STORAGE_KEYS.priority);
}

taskForm.addEventListener('submit', event => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) {
    taskInput.focus();
    return;
  }
  tasks.unshift({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, text, priority: taskPriority.value, completed: false });
  taskInput.value = '';
  saveTasks();
  renderTasks();
  taskInput.focus();
});

clearCompletedButton.addEventListener('click', () => {
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
});

prioritySelect.addEventListener('change', () => {
  if (prioritySelect.value) localStorage.setItem(STORAGE_KEYS.priority, prioritySelect.value);
  else localStorage.removeItem(STORAGE_KEYS.priority);
});

notesInput.value = localStorage.getItem(STORAGE_KEYS.notes) || '';
function updateNoteCount() {
  noteCount.textContent = `${notesInput.value.length} / 2000`;
}
notesInput.addEventListener('input', () => {
  localStorage.setItem(STORAGE_KEYS.notes, notesInput.value);
  updateNoteCount();
});
updateNoteCount();

const dateLabel = document.getElementById('todayDate');
dateLabel.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: 'long', month: 'long', day: 'numeric'
}).format(new Date()).toUpperCase();

const durations = { focus: 25 * 60, short: 5 * 60 };
let timerMode = 'focus';
let remainingSeconds = durations[timerMode];
let timerInterval = null;
const timerDisplay = document.getElementById('timerDisplay');
const timerCaption = document.getElementById('timerCaption');
const timerStart = document.getElementById('timerStart');
const timerProgress = document.getElementById('timerProgress');
const timerFace = document.getElementById('timerFace');
const ringCircumference = 2 * Math.PI * 88;
timerProgress.style.strokeDasharray = String(ringCircumference);

function updateTimerDisplay() {
  const minutes = Math.floor(remainingSeconds / 60).toString().padStart(2, '0');
  const seconds = (remainingSeconds % 60).toString().padStart(2, '0');
  timerDisplay.textContent = `${minutes}:${seconds}`;
  timerCaption.textContent = timerMode === 'focus' ? 'TIME TO FOCUS' : 'TAKE A BREATHER';
  timerFace.classList.toggle('break', timerMode === 'short');
  const progress = 1 - remainingSeconds / durations[timerMode];
  timerProgress.style.strokeDashoffset = String(ringCircumference * progress);
  document.title = timerInterval ? `${minutes}:${seconds} — Daylight` : 'Daylight — Daily Focus';
}

function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  timerStart.innerHTML = 'Start focusing <span aria-hidden="true">→</span>';
  updateTimerDisplay();
}

timerStart.addEventListener('click', () => {
  if (timerInterval) {
    stopTimer();
    return;
  }
  timerStart.innerHTML = 'Pause timer <span aria-hidden="true">Ⅱ</span>';
  timerInterval = setInterval(() => {
    remainingSeconds -= 1;
    if (remainingSeconds <= 0) {
      remainingSeconds = 0;
      stopTimer();
      timerStart.innerHTML = 'Start again <span aria-hidden="true">→</span>';
      return;
    }
    updateTimerDisplay();
  }, 1000);
  updateTimerDisplay();
});

document.getElementById('timerReset').addEventListener('click', () => {
  stopTimer();
  remainingSeconds = durations[timerMode];
  updateTimerDisplay();
});

document.querySelectorAll('.timer-tab').forEach(button => {
  button.addEventListener('click', () => {
    if (button.dataset.mode === timerMode) return;
    stopTimer();
    timerMode = button.dataset.mode;
    remainingSeconds = durations[timerMode];
    document.querySelectorAll('.timer-tab').forEach(tab => {
      const active = tab === button;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-pressed', String(active));
    });
    timerStart.innerHTML = timerMode === 'focus'
      ? 'Start focusing <span aria-hidden="true">→</span>'
      : 'Start break <span aria-hidden="true">→</span>';
    updateTimerDisplay();
  });
});

// DARK MODE FUNCTIONALITY
const themeToggle = document.getElementById('themeToggle');

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);

    localStorage.setItem('theme', theme);

    if (theme === 'dark') {
        themeToggle.innerHTML = '☀ Light mode';
        themeToggle.setAttribute('aria-pressed', 'true');
    } else {
        themeToggle.innerHTML = '☾ Dark mode';
        themeToggle.setAttribute('aria-pressed', 'false');
    }
}

// Load saved theme
const savedTheme = localStorage.getItem('theme') || 'light';
setTheme(savedTheme);

// Switch theme when button is clicked
themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');

    if (currentTheme === 'dark') {
        setTheme('light');
    } else {
        setTheme('dark');
    }
});



// WEEKLY PRODUCTIVITY CHART
function renderWeeklyChart(completedTasks) {
    const chart = document.getElementById('weeklyChart');

    if (!chart) return;

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const today = new Date();
    const counts = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);

        const count = completedTasks.filter(task => {
            if (!task.completedAt) return false;

            const completedDate = new Date(task.completedAt);

            return completedDate.toDateString() === date.toDateString();
        }).length;

        counts.push({
            day: days[date.getDay()],
            count: count
        });
    }

    const maximum = Math.max(...counts.map(item => item.count), 1);

    chart.innerHTML = counts.map(item => `
        <div class="chart-column">
            <span class="chart-value">${item.count}</span>
            <div class="chart-bar-track">
                <div class="chart-bar"
                     style="height: ${(item.count / maximum) * 100}%">
                </div>
            </div>
            <small>${item.day}</small>
        </div>
    `).join('');
}




renderTasks();
updateTimerDisplay();
