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

    const lofiTracks = [
      { title: "Rainy Window", bpm: 68, root: 48, wave: "sine", chords: [[0, 3, 7, 10], [-2, 2, 5, 9], [-5, -1, 2, 7], [-3, 0, 4, 7]] },
      { title: "Soft Morning", bpm: 76, root: 50, wave: "triangle", chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [-5, -1, 2, 5], [-2, 2, 5, 9]] },
      { title: "Cloud Garden", bpm: 62, root: 45, wave: "sine", chords: [[0, 3, 7, 10], [-4, -1, 3, 7], [-2, 2, 5, 9], [-5, -1, 2, 7]] },
      { title: "Late Night Tea", bpm: 72, root: 53, wave: "triangle", chords: [[0, 4, 7, 10], [-2, 2, 5, 9], [-5, -1, 2, 5], [-3, 0, 3, 7]] },
      { title: "Paper Lanterns", bpm: 66, root: 47, wave: "sine", chords: [[0, 3, 7, 10], [-5, -1, 2, 7], [-2, 2, 5, 9], [-3, 0, 4, 7]] }
    ];

    let trackIndex = 0;
    let isPlaying = false;
    let audioContext = null;
    let masterGain = null;
    let scheduler = null;
    let nextNoteTime = 0;
    let step = 0;
    let noiseSource = null;

    const musicCard = document.querySelector(".music-card");
    const trackTitle = document.getElementById("trackTitle");
    const playMusic = document.getElementById("playMusic");
    const volumeControl = document.getElementById("musicVolume");

    function midiToFrequency(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    function createNoiseBuffer(context) {
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.55;
      return buffer;
    }

    function ensureAudio() {
      if (audioContext) return;
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioContext.createGain();
      masterGain.gain.value = Number(volumeControl.value) / 100 * 0.38;
      masterGain.connect(audioContext.destination);

      noiseSource = audioContext.createBufferSource();
      noiseSource.buffer = createNoiseBuffer(audioContext);
      noiseSource.loop = true;
      const noiseFilter = audioContext.createBiquadFilter();
      noiseFilter.type = "lowpass";
      noiseFilter.frequency.value = 900;
      const noiseGain = audioContext.createGain();
      noiseGain.gain.value = 0.018;
      noiseSource.connect(noiseFilter).connect(noiseGain).connect(masterGain);
      noiseSource.start();
    }

    function scheduleTone(frequency, time, duration, volume, type, detune = 0) {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const filter = audioContext.createBiquadFilter();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.detune.value = detune;
      filter.type = "lowpass";
      filter.frequency.value = 950 + (trackIndex * 90);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(filter).connect(gain).connect(masterGain);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.05);
    }

    function scheduleStep(time) {
      const track = lofiTracks[trackIndex];
      const beatLength = 60 / track.bpm;

      if (step % 16 === 0) {
        const chord = track.chords[(step / 16) % track.chords.length];
        chord.forEach((offset, index) => {
          scheduleTone(midiToFrequency(track.root + offset), time, beatLength * 7, 0.018, track.wave, index % 2 ? 3 : -3);
        });
      }

      if (step % 4 === 0) scheduleKick(time);
      if (step % 8 === 6) scheduleHat(time);

      if (step % 2 === 0) {
        const chord = track.chords[Math.floor(step / 16) % track.chords.length];
        const melody = [0, 2, 1, 3, 2, 0, 3, 1];
        const offset = chord[melody[Math.floor(step / 2) % melody.length]];
        scheduleTone(midiToFrequency(track.root + 12 + offset), time, beatLength * 0.7, 0.012, "triangle");
      }
    }

    function scheduleKick(time) {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(110, time);
      oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.12);
      gain.gain.setValueAtTime(0.12, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
      oscillator.connect(gain).connect(masterGain);
      oscillator.start(time);
      oscillator.stop(time + 0.2);
    }

    function scheduleHat(time) {
      const bufferSource = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      const gain = audioContext.createGain();
      bufferSource.buffer = createNoiseBuffer(audioContext);
      bufferSource.loop = false;
      filter.type = "highpass";
      filter.frequency.value = 4500;
      gain.gain.setValueAtTime(0.018, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);
      bufferSource.connect(filter).connect(gain).connect(masterGain);
      bufferSource.start(time);
      bufferSource.stop(time + 0.04);
    }

    function schedulerTick() {
      if (!audioContext || !isPlaying) return;
      const track = lofiTracks[trackIndex];
      const sixteenthLength = 60 / track.bpm / 4;
      while (nextNoteTime < audioContext.currentTime + 0.15) {
        scheduleStep(nextNoteTime);
        nextNoteTime += sixteenthLength;
        step = (step + 1) % 64;
      }
    }

    function startMusic() {
      ensureAudio();
      audioContext.resume();
      isPlaying = true;
      nextNoteTime = audioContext.currentTime + 0.05;
      step = 0;
      scheduler = window.setInterval(schedulerTick, 25);
      musicCard.classList.add("playing");
      playMusic.setAttribute("aria-label", "Pause music");
    }

    function pauseMusic() {
      isPlaying = false;
      window.clearInterval(scheduler);
      scheduler = null;
      if (audioContext) audioContext.suspend();
      musicCard.classList.remove("playing");
      playMusic.setAttribute("aria-label", "Play music");
    }

    function changeTrack(direction) {
      trackIndex = (trackIndex + direction + lofiTracks.length) % lofiTracks.length;
      trackTitle.textContent = lofiTracks[trackIndex].title;
      step = 0;
      if (isPlaying) nextNoteTime = audioContext.currentTime + 0.05;
    }

    playMusic.addEventListener("click", () => isPlaying ? pauseMusic() : startMusic());
    document.getElementById("previousTrack").addEventListener("click", () => changeTrack(-1));
    document.getElementById("nextTrack").addEventListener("click", () => changeTrack(1));
    volumeControl.addEventListener("input", () => {
      if (masterGain) masterGain.gain.setTargetAtTime(Number(volumeControl.value) / 100 * 0.38, audioContext.currentTime, 0.02);
    });
    trackTitle.textContent = lofiTracks[trackIndex].title;
    render();