const storageKey = "daily-tasks-v2";
const legacyStorageKey = "daily-tasks-v1";

const state = {
  tasks: loadTasks(),
  filter: "all",
  query: "",
  editingId: null
};

const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const priorityInput = document.querySelector("#priorityInput");
const dueInput = document.querySelector("#dueInput");
const searchInput = document.querySelector("#searchInput");
const pendingList = document.querySelector("#pendingList");
const completedList = document.querySelector("#completedList");
const pendingEmpty = document.querySelector("#pendingEmpty");
const completedEmpty = document.querySelector("#completedEmpty");
const totalCount = document.querySelector("#totalCount");
const pendingCount = document.querySelector("#pendingCount");
const completedCount = document.querySelector("#completedCount");
const pendingBadge = document.querySelector("#pendingBadge");
const completedBadge = document.querySelector("#completedBadge");
const clearCompleted = document.querySelector("#clearCompleted");
const editDialog = document.querySelector("#editDialog");
const editForm = document.querySelector("#editForm");
const editInput = document.querySelector("#editInput");
const editPriorityInput = document.querySelector("#editPriorityInput");
const editDueInput = document.querySelector("#editDueInput");
const cancelEdit = document.querySelector("#cancelEdit");
const taskTemplate = document.querySelector("#taskTemplate");
const segments = document.querySelectorAll(".segment");
const columns = document.querySelectorAll(".task-column");
const dateLine = document.querySelector("#dateLine");
const progressRing = document.querySelector("#progressRing");
const progressValue = document.querySelector("#progressValue");
const progressLabel = document.querySelector("#progressLabel");
const progressHint = document.querySelector("#progressHint");

dateLine.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
}).format(new Date());

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();

  if (!title) {
    taskInput.focus();
    return;
  }

  state.tasks.unshift({
    id: createId(),
    title,
    priority: priorityInput.value,
    dueDate: dueInput.value || null,
    completed: false,
    addedAt: new Date().toISOString(),
    completedAt: null
  });

  taskInput.value = "";
  priorityInput.value = "medium";
  dueInput.value = "";
  persist();
  render();
  taskInput.focus();
});

clearCompleted.addEventListener("click", () => {
  state.tasks = state.tasks.filter((task) => !task.completed);
  persist();
  render();
});

searchInput.addEventListener("input", () => {
  state.query = searchInput.value.trim().toLowerCase();
  render();
});

segments.forEach((segment) => {
  segment.addEventListener("click", () => {
    state.filter = segment.dataset.filter;
    segments.forEach((item) => item.classList.toggle("is-active", item === segment));
    render();
  });
});

editForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = editInput.value.trim();
  const task = state.tasks.find((item) => item.id === state.editingId);

  if (!title || !task) {
    return;
  }

  task.title = title;
  task.priority = editPriorityInput.value;
  task.dueDate = editDueInput.value || null;
  state.editingId = null;
  persist();
  editDialog.close();
  render();
});

cancelEdit.addEventListener("click", () => {
  state.editingId = null;
  editDialog.close();
});

editDialog.addEventListener("close", () => {
  state.editingId = null;
});

function render() {
  const visibleTasks = getVisibleTasks();
  const pendingTasks = visibleTasks.filter((task) => !task.completed);
  const completedTasks = visibleTasks.filter((task) => task.completed);
  const allPending = state.tasks.filter((task) => !task.completed);
  const allCompleted = state.tasks.filter((task) => task.completed);

  pendingList.replaceChildren(...pendingTasks.map(createTaskElement));
  completedList.replaceChildren(...completedTasks.map(createTaskElement));

  columns.forEach((column) => {
    column.classList.toggle("is-hidden", !columnMatchesFilter(column.dataset.column));
  });

  const pendingVisible = state.filter === "all" || state.filter === "pending";
  const completedVisible = state.filter === "all" || state.filter === "completed";

  pendingEmpty.classList.toggle("is-visible", pendingVisible && pendingTasks.length === 0);
  completedEmpty.classList.toggle("is-visible", completedVisible && completedTasks.length === 0);

  totalCount.textContent = String(state.tasks.length);
  pendingCount.textContent = String(allPending.length);
  completedCount.textContent = String(allCompleted.length);
  pendingBadge.textContent = String(pendingTasks.length);
  completedBadge.textContent = String(completedTasks.length);
  clearCompleted.disabled = allCompleted.length === 0;

  renderProgress(allPending.length, allCompleted.length);
}

function createTaskElement(task) {
  const node = taskTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = node.querySelector(".task-check");
  const title = node.querySelector(".task-title");
  const priority = node.querySelector(".priority-pill");
  const meta = node.querySelector(".task-meta");
  const editButton = node.querySelector(".edit-task");
  const deleteButton = node.querySelector(".delete-task");

  node.classList.toggle("is-completed", task.completed);
  node.classList.add(`priority-${task.priority || "medium"}`);
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", task.completed ? "Move task to pending" : "Mark task complete");
  title.textContent = task.title;
  priority.textContent = labelPriority(task.priority);
  meta.replaceChildren(...createMetaItems(task));

  checkbox.addEventListener("change", () => {
    task.completed = checkbox.checked;
    task.completedAt = checkbox.checked ? new Date().toISOString() : null;
    persist();
    render();
  });

  editButton.addEventListener("click", () => {
    state.editingId = task.id;
    editInput.value = task.title;
    editPriorityInput.value = task.priority || "medium";
    editDueInput.value = task.dueDate || "";
    editDialog.showModal();
    editInput.focus();
    editInput.select();
  });

  deleteButton.addEventListener("click", () => {
    state.tasks = state.tasks.filter((item) => item.id !== task.id);
    persist();
    render();
  });

  return node;
}

function createMetaItems(task) {
  const items = [];

  items.push(createMetaBadge(`Added ${formatDateTime(task.addedAt)}`));

  if (task.dueDate) {
    const due = createMetaBadge(`Due ${formatDueDate(task.dueDate)}`);
    if (!task.completed && isPastDue(task.dueDate)) {
      due.classList.add("is-overdue");
      due.textContent = `Overdue ${formatDueDate(task.dueDate)}`;
    }
    items.push(due);
  }

  if (task.completedAt) {
    items.push(createMetaBadge(`Completed ${formatDateTime(task.completedAt)}`));
  }

  return items;
}

function createMetaBadge(text) {
  const badge = document.createElement("span");
  badge.textContent = text;
  return badge;
}

function getVisibleTasks() {
  const query = state.query;

  return state.tasks.filter((task) => {
    const matchesStatus =
      state.filter === "all" ||
      (state.filter === "pending" && !task.completed) ||
      (state.filter === "completed" && task.completed);

    const searchable = [
      task.title,
      task.priority,
      task.dueDate ? formatDueDate(task.dueDate) : ""
    ].join(" ").toLowerCase();

    return matchesStatus && (!query || searchable.includes(query));
  });
}

function renderProgress(pending, completed) {
  const total = pending + completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  progressRing.style.setProperty("--progress", `${percent * 3.6}deg`);
  progressValue.textContent = `${percent}%`;

  if (total === 0) {
    progressLabel.textContent = "No tasks yet";
    progressHint.textContent = "Add your first task to start the day.";
    return;
  }

  if (pending === 0) {
    progressLabel.textContent = "All clear";
    progressHint.textContent = "Every visible task is complete.";
    return;
  }

  progressLabel.textContent = `${pending} task${pending === 1 ? "" : "s"} left`;
  progressHint.textContent = `${completed} done out of ${total}. Keep the list moving.`;
}

function columnMatchesFilter(column) {
  return state.filter === "all" || state.filter === column;
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(storageKey) || localStorage.getItem(legacyStorageKey) || "[]";
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.map(normalizeTask) : [];
  } catch {
    return [];
  }
}

function normalizeTask(task) {
  return {
    id: task.id || createId(),
    title: task.title || "Untitled task",
    priority: ["high", "medium", "low"].includes(task.priority) ? task.priority : "medium",
    dueDate: task.dueDate || null,
    completed: Boolean(task.completed),
    addedAt: task.addedAt || new Date().toISOString(),
    completedAt: task.completedAt || null
  };
}

function persist() {
  localStorage.setItem(storageKey, JSON.stringify(state.tasks));
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function labelPriority(priority = "medium") {
  return `${priority.charAt(0).toUpperCase()}${priority.slice(1)}`;
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

function formatDueDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric"
  }).format(parseLocalDate(value));
}

function isPastDue(value) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parseLocalDate(value) < today;
}

function parseLocalDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

render();
