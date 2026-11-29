const STORAGE_KEY = "dayflow.tasks";
    const THEME_KEY = "dayflow.theme";
    const today = () => {
      const date = new Date();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };
    const createId = () => (
      globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`
    );

    const starterTasks = [
      { id: createId(), title: "Plan the week ahead", category: "Personal", date: today(), completed: false },
      { id: createId(), title: "Review project priorities", category: "Work", date: today(), completed: true },
      { id: createId(), title: "Take a 30-minute walk", category: "Health", date: today(), completed: false }
    ];

    let tasks = loadTasks();
    let activeView = "today";

    const elements = {
      taskList: document.getElementById("taskList"),
      dialog: document.getElementById("taskDialog"),
      form: document.getElementById("taskForm"),
      taskId: document.getElementById("taskId"),
      taskTitle: document.getElementById("taskTitle"),
      taskCategory: document.getElementById("taskCategory"),
      taskDate: document.getElementById("taskDate"),
      dialogTitle: document.getElementById("dialogTitle"),
      searchInput: document.getElementById("searchInput"),
      categoryFilter: document.getElementById("categoryFilter"),
      viewTitle: document.getElementById("viewTitle")
    };

    function loadTasks() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(saved) ? saved : starterTasks;
      } catch {
        return starterTasks;
      }
    }

    function saveTasks() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      } catch {
        // The app remains usable when browser storage is unavailable.
      }
    }

    function escapeHtml(value) {
      const span = document.createElement("span");
      span.textContent = value;
      return span.innerHTML;
    }

    function formatDate(date) {
      if (date === today()) return "Today";
      const parsed = new Date(date + "T12:00:00");
      return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    }

    function getVisibleTasks() {
      const query = elements.searchInput.value.trim().toLowerCase();
      const category = elements.categoryFilter.value;
      return tasks.filter(task => {
        const viewMatch = activeView === "all"
          || (activeView === "today" && task.date === today())
          || (activeView === "completed" && task.completed);
        const categoryMatch = category === "all" || task.category === category;
        const searchMatch = !query || task.title.toLowerCase().includes(query);
        return viewMatch && categoryMatch && searchMatch;
      }).sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return a.date.localeCompare(b.date);
      });
    }

    function render() {
      const visible = getVisibleTasks();
      elements.taskList.innerHTML = "";

      if (!visible.length) {
        elements.taskList.innerHTML = `
          <div class="empty">
            <div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
              <p>No tasks found</p>
            </div>
          </div>`;
      } else {
        visible.forEach(task => {
          const article = document.createElement("article");
          article.className = "task" + (task.completed ? " completed" : "");
          article.dataset.id = task.id;
          article.innerHTML = `
            <button class="check" aria-label="${task.completed ? "Mark incomplete" : "Mark complete"}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg>
            </button>
            <div class="task-main">
              <div class="task-title">${escapeHtml(task.title)}</div>
              <div class="task-meta">
                <span class="tag">${escapeHtml(task.category)}</span>
                <span>${formatDate(task.date)}</span>
              </div>
            </div>
            <div class="task-actions">
              <button class="task-action edit" aria-label="Edit task" title="Edit">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
              <button class="task-action delete" aria-label="Delete task" title="Delete">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 10v7M14 10v7"/></svg>
              </button>
            </div>`;
          elements.taskList.appendChild(article);
        });
      }

      updateCounts();
    }

    function updateCounts() {
      const todayTasks = tasks.filter(task => task.date === today());
      document.getElementById("todayCount").textContent = todayTasks.filter(task => !task.completed).length;
      document.getElementById("allCount").textContent = tasks.filter(task => !task.completed).length;
      document.getElementById("completedCount").textContent = tasks.filter(task => task.completed).length;

      const completed = todayTasks.filter(task => task.completed).length;
      const percent = todayTasks.length ? Math.round(completed / todayTasks.length * 100) : 0;
      document.getElementById("progressPercent").textContent = percent + "%";
      document.getElementById("progressBar").style.width = percent + "%";
    }

    function openDialog(task = null) {
      elements.form.reset();
      elements.taskId.value = task?.id || "";
      elements.taskTitle.value = task?.title || "";
      elements.taskCategory.value = task?.category || "Personal";
      elements.taskDate.value = task?.date || today();
      elements.dialogTitle.textContent = task ? "Edit task" : "Add task";
      elements.dialog.showModal();
      setTimeout(() => elements.taskTitle.focus(), 50);
    }

    function closeDialog() {
      if (elements.dialog.open) elements.dialog.close();
    }

    document.getElementById("addButton").addEventListener("click", () => openDialog());
    document.getElementById("dialogClose").addEventListener("click", closeDialog);
    document.getElementById("cancelButton").addEventListener("click", closeDialog);

    elements.form.addEventListener("submit", event => {
      event.preventDefault();
      const id = elements.taskId.value;
      const data = {
        title: elements.taskTitle.value.trim(),
        category: elements.taskCategory.value,
        date: elements.taskDate.value
      };
      if (!data.title) return;

      if (id) {
        const task = tasks.find(item => item.id === id);
        if (task) Object.assign(task, data);
      } else {
        tasks.push({ id: createId(), ...data, completed: false });
      }
      saveTasks();
      closeDialog();
      render();
    });

    elements.taskList.addEventListener("click", event => {
      const article = event.target.closest(".task");
      if (!article) return;
      const task = tasks.find(item => item.id === article.dataset.id);
      if (!task) return;

      if (event.target.closest(".check")) {
        task.completed = !task.completed;
        saveTasks();
        render();
      } else if (event.target.closest(".edit")) {
        openDialog(task);
      } else if (event.target.closest(".delete")) {
        tasks = tasks.filter(item => item.id !== task.id);
        saveTasks();
        render();
      }
    });

    document.querySelectorAll(".nav-button").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll(".nav-button").forEach(item => item.classList.remove("active"));
        button.classList.add("active");
        activeView = button.dataset.filter;
        elements.viewTitle.textContent = activeView === "today"
          ? "Today"
          : activeView === "all" ? "All tasks" : "Completed";
        render();
      });
    });

    elements.searchInput.addEventListener("input", render);
    elements.categoryFilter.addEventListener("change", render);

    const themeButton = document.getElementById("themeButton");
    function setTheme(theme) {
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        // Theme can still change for the current session.
      }
    }
    themeButton.addEventListener("click", () => {
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });

    let savedTheme = "light";
    try {
      savedTheme = localStorage.getItem(THEME_KEY) || "light";
    } catch {
      savedTheme = "light";
    }
    setTheme(savedTheme);
    document.getElementById("dateLabel").textContent = new Date().toLocaleDateString(undefined, {
      weekday: "long", month: "long", day: "numeric"
    });
    render();