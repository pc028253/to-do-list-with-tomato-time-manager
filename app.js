const STORAGE_KEY = "focus-list-state";

const timerDurations = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

function createFallbackState() {
  return {
    tasks: [],
    filter: "all",
    mode: "focus",
    selectedTaskId: null,
  };
}

function getFilteredTasks(tasks, filter) {
  if (filter === "active") {
    return tasks.filter((task) => !task.done);
  }

  if (filter === "done") {
    return tasks.filter((task) => task.done);
  }

  return tasks;
}

function formatTimer(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function createExportContent(tasks, createdAt) {
  const rows = tasks
    .map((task, index) => `${index + 1}. [${task.done ? "已完成" : "未完成"}] ${task.title}`)
    .join("\n");

  return [
    "Focus List 待辦清單",
    `匯出時間：${createdAt}`,
    "",
    rows,
  ].join("\n");
}

if (typeof module !== "undefined") {
  module.exports = {
    createFallbackState,
    createExportContent,
    formatTimer,
    getFilteredTasks,
  };
}

if (typeof document !== "undefined") {
const state = loadState();
let timerId = null;
let remainingSeconds = timerDurations[state.mode];
let isRunning = false;

const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskList = document.querySelector("#taskList");
const progressText = document.querySelector("#progressText");
const filterButtons = document.querySelectorAll(".filter-button");
const modeButtons = document.querySelectorAll(".mode-button");
const timerDisplay = document.querySelector("#timerDisplay");
const startPauseButton = document.querySelector("#startPauseButton");
const resetButton = document.querySelector("#resetButton");
const currentTaskText = document.querySelector("#currentTaskText");
const exportButton = document.querySelector("#exportButton");

render();
updateTimerDisplay();

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();

  if (!title) return;

  const task = {
    id: crypto.randomUUID(),
    title,
    done: false,
    createdAt: Date.now(),
  };

  state.tasks.unshift(task);
  state.selectedTaskId = task.id;
  taskInput.value = "";
  saveState();
  render();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    saveState();
    render();
  });
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.mode = button.dataset.mode;
    stopTimer();
    remainingSeconds = timerDurations[state.mode];
    saveState();
    render();
    updateTimerDisplay();
  });
});

startPauseButton.addEventListener("click", () => {
  if (isRunning) {
    stopTimer();
    return;
  }

  isRunning = true;
  startPauseButton.textContent = "暫停";
  timerId = window.setInterval(tickTimer, 1000);
});

resetButton.addEventListener("click", () => {
  stopTimer();
  remainingSeconds = timerDurations[state.mode];
  updateTimerDisplay();
});

exportButton.addEventListener("click", exportTasksToDocument);

function render() {
  renderTasks();
  renderFilters();
  renderTimerMode();
  renderProgress();
  renderCurrentTask();
}

function renderTasks() {
  taskList.innerHTML = "";
  const tasks = filteredTasks();

  if (tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = state.tasks.length === 0 ? "先新增一件小事。" : "這個分類目前沒有待辦。";
    taskList.append(empty);
    return;
  }

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = [
      "task-item",
      task.done ? "done" : "",
      task.id === state.selectedTaskId ? "selected" : "",
    ]
      .filter(Boolean)
      .join(" ");

    const checkButton = document.createElement("button");
    checkButton.className = "check-button";
    checkButton.type = "button";
    checkButton.setAttribute("aria-label", task.done ? "標記為未完成" : "標記為已完成");
    checkButton.textContent = "✓";
    checkButton.addEventListener("click", () => toggleTask(task.id));

    const titleButton = document.createElement("button");
    titleButton.className = "task-title";
    titleButton.type = "button";
    titleButton.textContent = task.title;
    titleButton.addEventListener("click", () => selectTask(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", "刪除待辦");
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    item.append(checkButton, titleButton, deleteButton);
    taskList.append(item);
  });
}

function renderFilters() {
  filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === state.filter);
  });
}

function renderTimerMode() {
  modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.mode);
  });
}

function renderProgress() {
  const doneCount = state.tasks.filter((task) => task.done).length;
  progressText.textContent = `${doneCount} / ${state.tasks.length} done`;
}

function renderCurrentTask() {
  const current = state.tasks.find((task) => task.id === state.selectedTaskId);
  currentTaskText.textContent = current ? current.title : "選一個待辦開始";
}

function filteredTasks() {
  return getFilteredTasks(state.tasks, state.filter);
}


function exportTasksToDocument() {
  if (state.tasks.length === 0) {
    window.alert("目前沒有待辦可以匯出。");
    return;
  }

  const now = new Date();
  const createdAt = now.toLocaleString("zh-TW", { hour12: false });
  const content = createExportContent(state.tasks, createdAt);

  const blob = new Blob([content], { type: "application/msword;charset=utf-8" });
  const link = document.createElement("a");
  const stamp = now.toISOString().slice(0, 10);

  link.href = URL.createObjectURL(blob);
  link.download = `focus-list-${stamp}.doc`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

function toggleTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;

  task.done = !task.done;
  if (state.selectedTaskId === id && task.done) {
    state.selectedTaskId = state.tasks.find((item) => !item.done)?.id || null;
  }

  saveState();
  render();
}

function selectTask(id) {
  state.selectedTaskId = id;
  saveState();
  render();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((task) => task.id !== id);
  if (state.selectedTaskId === id) {
    state.selectedTaskId = state.tasks[0]?.id || null;
  }

  saveState();
  render();
}

function tickTimer() {
  remainingSeconds -= 1;
  updateTimerDisplay();

  if (remainingSeconds <= 0) {
    stopTimer();
    remainingSeconds = timerDurations[state.mode];
    updateTimerDisplay();
    playChime();
  }
}

function stopTimer() {
  window.clearInterval(timerId);
  timerId = null;
  isRunning = false;
  startPauseButton.textContent = "開始";
}

function updateTimerDisplay() {
  const displayText = formatTimer(remainingSeconds);
  timerDisplay.textContent = displayText;
  document.title = `${displayText} Focus List`;
}

function playChime() {
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = 740;
  gain.gain.setValueAtTime(0.001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.18, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.55);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.6);
}

function loadState() {
  const fallback = createFallbackState();

  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
}
