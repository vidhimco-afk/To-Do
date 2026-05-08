// ── STATE ──
let tasks       = JSON.parse(localStorage.getItem('bloom-tasks') || '[]');
let currentFilter = 'all';
let searchQuery   = '';

// ── CATEGORY CONFIG ──
const catConfig = {
  personal: { icon: '🌷', label: 'Personal' },
  work:     { icon: '💼', label: 'Work'     },
  study:    { icon: '📚', label: 'Study'    },
  health:   { icon: '🧘', label: 'Health'   },
  creative: { icon: '🎨', label: 'Creative' },
};

// ── INIT ──
window.onload = () => {
  setDate();
  render();
};

function setDate() {
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('page-date').textContent = now.toLocaleDateString('en-US', opts);
}

// ── SAVE ──
function save() {
  localStorage.setItem('bloom-tasks', JSON.stringify(tasks));
}

// ── ADD TASK ──
function addTask() {
  const input    = document.getElementById('task-input');
  const category = document.getElementById('task-category').value;
  const isToday  = document.getElementById('task-today').checked;
  const text     = input.value.trim();

  if (!text) {
    input.focus();
    input.style.borderColor = '#f4a7b9';
    setTimeout(() => input.style.borderColor = '', 1000);
    return;
  }

  const task = {
    id:       Date.now(),
    text,
    category,
    today:    isToday,
    done:     false,
    created:  new Date().toISOString()
  };

  tasks.unshift(task);
  save();
  render();

  input.value = '';
  document.getElementById('task-today').checked = false;
  input.focus();
}

// ── TOGGLE DONE ──
function toggleDone(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  save();
  render();

  // Pop animation
  const el = document.querySelector(`[data-id="${id}"] .task-check`);
  if (el) { el.style.animation = 'pop .3s ease'; setTimeout(() => el.style.animation = '', 300); }
}

// ── DELETE ──
function deleteTask(id) {
  const el = document.querySelector(`[data-id="${id}"]`);
  if (el) {
    el.style.transform = 'translateX(20px)';
    el.style.opacity   = '0';
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      save(); render();
    }, 280);
  }
}

// ── EDIT ──
function editTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  const newText = prompt('Edit task:', task.text);
  if (newText && newText.trim()) {
    task.text = newText.trim();
    save(); render();
  }
}

// ── FILTER ──
function setFilter(filter, el) {
  currentFilter = filter;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  el.classList.add('active');

  const titles = {
    all: 'All Tasks', today: 'Today', done: 'Completed',
    personal: '🌷 Personal', work: '💼 Work',
    study: '📚 Study', health: '🧘 Health', creative: '🎨 Creative'
  };
  document.getElementById('page-title').textContent = titles[filter] || filter;
  render();
}

// ── SEARCH ──
function searchTasks(val) {
  searchQuery = val.toLowerCase();
  render();
}

// ── GET FILTERED TASKS ──
function getFiltered() {
  let result = [...tasks];

  if (currentFilter === 'today')  result = result.filter(t => t.today);
  else if (currentFilter === 'done') result = result.filter(t => t.done);
  else if (currentFilter !== 'all') result = result.filter(t => t.category === currentFilter);

  if (searchQuery) result = result.filter(t => t.text.toLowerCase().includes(searchQuery));

  return result;
}

// ── RENDER ──
function render() {
  const list    = document.getElementById('task-list');
  const empty   = document.getElementById('empty-state');
  const filtered = getFiltered();

  // Update counts
  document.getElementById('count-all').textContent      = tasks.length;
  document.getElementById('count-today').textContent    = tasks.filter(t => t.today).length;
  document.getElementById('count-done').textContent     = tasks.filter(t => t.done).length;
  document.getElementById('count-personal').textContent = tasks.filter(t => t.category === 'personal').length;
  document.getElementById('count-work').textContent     = tasks.filter(t => t.category === 'work').length;
  document.getElementById('count-study').textContent    = tasks.filter(t => t.category === 'study').length;
  document.getElementById('count-health').textContent   = tasks.filter(t => t.category === 'health').length;
  document.getElementById('count-creative').textContent = tasks.filter(t => t.category === 'creative').length;

  // Progress
  const todayTasks = tasks.filter(t => t.today);
  const doneTodayCount = todayTasks.filter(t => t.done).length;
  const pct = todayTasks.length ? Math.round((doneTodayCount / todayTasks.length) * 100) : 0;
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('progress-text').textContent = pct + '%';
  document.getElementById('motivation-text').textContent = getMotivation(pct);

  // Empty state
  if (filtered.length === 0) {
    list.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  // Render tasks — done ones go to bottom
  const sorted = [
    ...filtered.filter(t => !t.done),
    ...filtered.filter(t => t.done)
  ];

  list.innerHTML = sorted.map(task => `
    <div class="task-item cat-${task.category} ${task.done ? 'done' : ''}" data-id="${task.id}">
      <div class="task-check" onclick="toggleDone(${task.id})">
        ${task.done ? '✓' : ''}
      </div>
      <div class="task-body">
        <p class="task-text">${escapeHtml(task.text)}</p>
        <div class="task-tags">
          <span class="tag tag-${task.category}">
            ${catConfig[task.category].icon} ${catConfig[task.category].label}
          </span>
          ${task.today ? '<span class="tag tag-today">📅 Today</span>' : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="action-btn" onclick="editTask(${task.id})" title="Edit">✏️</button>
        <button class="action-btn delete" onclick="deleteTask(${task.id})" title="Delete">🗑️</button>
      </div>
    </div>
  `).join('');
}

// ── MOTIVATION ──
function getMotivation(pct) {
  if (pct === 100) return 'All done! You crushed it! 🌟';
  if (pct >= 75)   return 'Almost there, keep going! 💪';
  if (pct >= 50)   return 'Halfway through, great work! 🌸';
  if (pct >= 25)   return 'Good start! Keep blooming 🌱';
  return "You've got this! 🌸";
}

// ── ESCAPE HTML ──
function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}