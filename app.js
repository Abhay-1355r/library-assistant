(() => {
    const STORAGE_KEY = "studywithme_pomodoro_settings_v2";
    const TASKS_STORAGE_KEY = "studywithme_pomodoro_tasks_v1";
    const PINNED_TASK_KEY = "studywithme_pomodoro_pinned_task_v1";
    const FOCUS_LOG_STORAGE_KEY = "studywithme_pomodoro_daily_log_v1";
    const HISTORY_STORAGE_KEY = "studywithme_pomodoro_history_v1";
    const LEAVE_BY_STORAGE_KEY = "studywithme_pomodoro_leave_by_v1";
    const CUSTOM_BG_STORAGE_KEY = "studywithme_pomodoro_custom_bg_v1";
    const TIMER_RECOVERY_KEY = "studywithme_timer_recovery_v1";
    const AMBIENT_VOLUME_KEY = "studywithme_ambient_volume_v1";

    const BREAK_NUDGES = [
        "look 20 ft away for 20s · rest your eyes",
        "roll your shoulders · sip some water",
        "stand up and stretch for a minute",
        "take a few slow breaths away from the screen"
    ];

    const PRESETS = {
        pomodoro: { label: "pomodoro", pom: 25, short: 5, long: 15 },
        library: { label: "library", pom: 50, short: 10, long: 20 },
        deep: { label: "deep study", pom: 90, short: 15, long: 30 },
        sprint: { label: "quick sprint", pom: 15, short: 3, long: 10 }
    };

    const DEFAULT_SETTINGS = {
        theme: "sunlitForest",
        preset: "pomodoro",
        pomodoroMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        continuousTimer: true,
        playTimerSound: true,
        visualAlert: true,
        alertSound: "chime",
        timerSoundVolume: 0.8,
        showNotifications: false,
        showSpotify: false,
        dashShowSubject: true,
        dashShowGoal: true,
        dashShowStreak: true,
        dashShowExam: true,
        dashShowHints: true
    };

    let settings = loadSettings();
    let currentMode = "pomodoro";
    let remainingSeconds = settings.pomodoroMinutes * 60;
    let isRunning = false;
    let isCompleting = false;
    let timerInterval = null;
    let endTimestamp = null;
    let completedPomodoros = 0;
    let unloggedFocusSeconds = 0;
    let audioCtx = null;

    // DOM Elements
    const timerDisplay = document.getElementById("pomodoro-timer");
    const endsAtEl = document.getElementById("ends-at");
    const recoveryNoticeEl = document.getElementById("recovery-notice");
    const addFiveBtn = document.getElementById("add-five-btn");
    const skipBreakBtn = document.getElementById("skip-break-btn");
    const breakNudgeEl = document.getElementById("break-nudge");
    const pinnedTaskEl = document.getElementById("pinned-task");
    const pinnedTaskTextEl = document.getElementById("pinned-task-text");
    const unpinTaskBtn = document.getElementById("unpin-task-btn");
    const visualPulseEl = document.getElementById("visual-pulse");
    const sessionStatusBtn = document.getElementById("session-status");
    const presetLabelEl = document.getElementById("preset-label");
    const presetMenu = document.getElementById("preset-menu");
    const presetOptionBtns = document.querySelectorAll(".preset-option");
    const startBtn = document.getElementById("pomodoro-start");
    const playIcon = document.getElementById("play-icon");
    const pauseIcon = document.getElementById("pause-icon");
    const stopBtn = document.getElementById("pomodoro-stop");
    const settingsBtn = document.getElementById("pomodoro-settings");
    const pomoCounterEl = document.getElementById("pomo-counter");
    const modeRadios = document.querySelectorAll('input[name="timerType"]');
    const fullscreenBtn = document.getElementById("fullscreen-btn");
    const spotifyContainer = document.getElementById("spotify-container");
    const spotifyIframe = document.getElementById("spotify");

    // Modal Elements
    const settingsModal = document.getElementById("settingsModal");
    const modalBackdrop = document.getElementById("modalBackdrop");
    const closeSettingsBtn = document.getElementById("closeSettingsBtn");
    const cancelSettingsBtn = document.getElementById("cancelSettingsBtn");
    const saveUserSettingsBtn = document.getElementById("saveUserSettings");
    const resetUserSettingsBtn = document.getElementById("resetUserSettings");
    const tabBtns = document.querySelectorAll(".tab-btn");
    const tabPanels = document.querySelectorAll(".tab-panel");

    // Form Inputs
    const themeSelect = document.getElementById("themeSelect");
    const customThemeOption = document.getElementById("customThemeOption");
    const customBgInput = document.getElementById("customBgInput");
    const removeCustomBgBtn = document.getElementById("removeCustomBgBtn");
    const showNotificationsInput = document.getElementById("showNotifications");
    const showSpotifyInput = document.getElementById("showSpotify");
    const dashShowSubjectInput = document.getElementById("dashShowSubject");
    const dashShowGoalInput = document.getElementById("dashShowGoal");
    const dashShowStreakInput = document.getElementById("dashShowStreak");
    const dashShowExamInput = document.getElementById("dashShowExam");
    const dashShowHintsInput = document.getElementById("dashShowHints");
    const exportDataBtn = document.getElementById("exportDataBtn");
    const importDataInput = document.getElementById("importDataInput");
    const backupStatusMsgEl = document.getElementById("backupStatusMsg");
    const activeSubjectWrap = document.getElementById("active-subject-wrap");
    const hudStreakEl = document.getElementById("hud-streak");
    const hudExamEl = document.getElementById("hud-exam");
    const shortcutHintEl = document.getElementById("shortcut-hint");
    const pomLengthInput = document.getElementById("pomBreakLength");
    const shortLengthInput = document.getElementById("shortBreakLength");
    const longLengthInput = document.getElementById("longBreakLength");
    const continuousTimerInput = document.getElementById("continuousTimer");
    const alertSoundSelect = document.getElementById("alertSound");
    const playTimerSoundInput = document.getElementById("playTimerSound");
    const visualAlertInput = document.getElementById("visualAlert");
    const volumeInput = document.getElementById("timerSoundVolume");
    const volumeValueEl = document.getElementById("volumeValue");
    const testSoundBtn = document.getElementById("testSoundBtn");

    // Task List Elements
    const tasksToggleBtn = document.getElementById("tasks-toggle");
    const tasksToggleLabel = document.getElementById("tasks-toggle-label");
    const tasksPanel = document.getElementById("tasks-panel");
    const taskForm = document.getElementById("task-form");
    const taskInput = document.getElementById("task-input");
    const taskPriorityInput = document.getElementById("task-priority-input");
    const taskDeadlineInput = document.getElementById("task-deadline-input");
    const taskListEl = document.getElementById("task-list");
    const taskEmptyEl = document.getElementById("task-empty");
    const taskFooterEl = document.getElementById("task-footer");
    const clearDoneBtn = document.getElementById("clear-done-tasks");

    // Ambient & Daily Log Elements
    const ambientToggleBtn = document.getElementById("ambient-toggle");
    const ambientLabelEl = document.getElementById("ambient-label");
    const ambientPanel = document.getElementById("ambient-panel");
    const ambientOptionBtns = document.querySelectorAll(".ambient-option");
    const ambientVolumeInput = document.getElementById("ambient-volume");
    const dailyFocusLogEl = document.getElementById("daily-focus-log");
    const historyToggleBtn = document.getElementById("history-toggle");
    const historyPanel = document.getElementById("history-panel");
    const historyCurrentDateTimeEl = document.getElementById("history-current-datetime");
    const historyRecordsEl = document.getElementById("history-records");
    const historyAllTimeEl = document.getElementById("history-all-time");
    const leaveByInput = document.getElementById("leave-by-input");
    const clearLeaveByBtn = document.getElementById("clear-leave-by");
    const plannerSummaryEl = document.getElementById("planner-summary");

    const TAB_ID = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    let tasks = loadTasks();
    let pinnedTaskId = loadPinnedTaskId();
    let activeAmbient = "off";
    let ambientNodes = null;
    let ambientAudio = null;
    let alertAudio = null;
    let dimTimeout = null;
    let wakeLockSentinel = null;

    function loadSettings() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return { ...DEFAULT_SETTINGS };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                return { ...DEFAULT_SETTINGS };
            }
            return { ...DEFAULT_SETTINGS, ...parsed };
        } catch {
            return { ...DEFAULT_SETTINGS };
        }
    }

    function saveSettingsToStorage() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch {
            // Ignore storage errors in restricted environments
        }
    }

    function getDurationForMode(mode) {
        if (mode === "short") return settings.shortBreakMinutes * 60;
        if (mode === "long") return settings.longBreakMinutes * 60;
        return settings.pomodoroMinutes * 60;
    }

    function formatTime(totalSeconds) {
        const clamped = Math.max(0, totalSeconds);
        const mins = Math.floor(clamped / 60);
        const secs = clamped % 60;
        return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    function renderDisplay() {
        const formatted = formatTime(remainingSeconds);
        timerDisplay.textContent = formatted;
        document.title = `${formatted} | Pomodoro Timer`;
        renderEndsAt();
    }

    function renderEndsAt() {
        addFiveBtn.classList.toggle("hidden", !isRunning);
        skipBreakBtn.classList.toggle("hidden", currentMode === "pomodoro");

        if (!isRunning || !endTimestamp) {
            endsAtEl.classList.remove("visible");
            endsAtEl.textContent = "";
            return;
        }
        const endDate = new Date(endTimestamp);
        const formattedEnd = endDate.toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        });
        endsAtEl.textContent = `ends at ${formattedEnd}`;
        endsAtEl.classList.add("visible");
    }

    function renderBreakNudge() {
        if (currentMode === "pomodoro") {
            breakNudgeEl.classList.add("hidden");
            breakNudgeEl.textContent = "";
            return;
        }
        const nudge = BREAK_NUDGES[Math.floor(Math.random() * BREAK_NUDGES.length)];
        breakNudgeEl.textContent = nudge;
        breakNudgeEl.classList.remove("hidden");
    }

    function renderPomoDots() {
        pomoCounterEl.innerHTML = "";
        if (!settings.continuousTimer) return;

        for (let i = 0; i < 4; i++) {
            const dot = document.createElement("span");
            dot.className = i < completedPomodoros ? "pomo-dot completed" : "pomo-dot";
            pomoCounterEl.appendChild(dot);
        }
    }

    function applyTheme(themeName) {
        if (themeName === "custom") {
            const customUrl = loadCustomBg();
            if (customUrl) {
                document.body.setAttribute("data-theme", "custom");
                document.documentElement.style.setProperty("--bg-image", `url("${customUrl}")`);
                document.documentElement.style.setProperty("--bg-scrim", "rgba(8, 12, 10, 0.38)");
                return;
            }
            themeName = "sunlitForest";
        }
        document.documentElement.style.removeProperty("--bg-image");
        document.documentElement.style.removeProperty("--bg-scrim");
        document.body.setAttribute("data-theme", themeName);
    }

    function applySpotifyVisibility(visible) {
        if (visible) {
            if (!spotifyIframe.src && spotifyIframe.dataset.src) {
                spotifyIframe.src = spotifyIframe.dataset.src;
            }
            spotifyContainer.classList.remove("hidden");
        } else {
            spotifyContainer.classList.add("hidden");
        }
    }

    function updateStartPauseUI() {
        if (isRunning) {
            playIcon.classList.add("hidden");
            pauseIcon.classList.remove("hidden");
            startBtn.setAttribute("aria-label", "Pause timer");
        } else {
            playIcon.classList.remove("hidden");
            pauseIcon.classList.add("hidden");
            startBtn.setAttribute("aria-label", "Start timer");
        }
    }

    function switchMode(newMode, autoStart = false) {
        pauseTimer();
        unloggedFocusSeconds = 0;
        currentMode = newMode;
        remainingSeconds = getDurationForMode(newMode);

        modeRadios.forEach((radio) => {
            radio.checked = radio.value === newMode;
        });

        renderDisplay();
        renderBreakNudge();
        persistTimerState();
        if (autoStart) {
            startTimer();
        }
    }

    function renderPresetUI() {
        const matchedKey = Object.keys(PRESETS).find((key) => {
            const p = PRESETS[key];
            return p.pom === settings.pomodoroMinutes &&
                p.short === settings.shortBreakMinutes &&
                p.long === settings.longBreakMinutes;
        });

        const activeKey = matchedKey || "custom";
        const ratio = `${settings.pomodoroMinutes}/${settings.shortBreakMinutes}`;
        presetLabelEl.textContent = matchedKey
            ? `${PRESETS[matchedKey].label} · ${ratio}`
            : `custom · ${ratio}`;

        presetOptionBtns.forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.preset === activeKey);
        });
    }

    function togglePresetMenu(forceState) {
        const shouldOpen = typeof forceState === "boolean" ? forceState : presetMenu.hidden;
        if (shouldOpen && !tasksPanel.hidden) {
            toggleTasksPanel(false);
        }
        presetMenu.hidden = !shouldOpen;
        sessionStatusBtn.setAttribute("aria-expanded", String(shouldOpen));
    }

    function applyPreset(presetKey) {
        const preset = PRESETS[presetKey];
        if (!preset) return;

        pauseTimer();
        settings.preset = presetKey;
        settings.pomodoroMinutes = preset.pom;
        settings.shortBreakMinutes = preset.short;
        settings.longBreakMinutes = preset.long;
        saveSettingsToStorage();

        remainingSeconds = getDurationForMode(currentMode);
        renderDisplay();
        renderBreakNudge();
        renderPresetUI();
        persistTimerState();
        togglePresetMenu(false);
    }

    function persistTimerState() {
        try {
            localStorage.setItem(TIMER_RECOVERY_KEY, JSON.stringify({
                mode: currentMode,
                remainingSeconds,
                isRunning,
                endTimestamp,
                completedPomodoros,
                unloggedFocusSeconds,
                ownerTabId: isRunning ? TAB_ID : null,
                savedAt: Date.now()
            }));
        } catch {
            // Ignore storage errors
        }
    }

    function showRecoveryNotice(message) {
        if (!recoveryNoticeEl) return;
        if (!message) {
            recoveryNoticeEl.classList.add("hidden");
            recoveryNoticeEl.textContent = "";
            return;
        }
        recoveryNoticeEl.textContent = message;
        recoveryNoticeEl.classList.remove("hidden");
        setTimeout(() => {
            recoveryNoticeEl.classList.add("hidden");
        }, 6000);
    }

    function restoreTimerState() {
        try {
            const raw = localStorage.getItem(TIMER_RECOVERY_KEY);
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (!saved || typeof saved !== "object" || !["pomodoro", "short", "long"].includes(saved.mode)) return;

            if (typeof saved.completedPomodoros === "number" && saved.completedPomodoros >= 0 && saved.completedPomodoros < 4) {
                completedPomodoros = Math.floor(saved.completedPomodoros);
            }
            if (typeof saved.unloggedFocusSeconds === "number" && saved.unloggedFocusSeconds >= 0 && saved.unloggedFocusSeconds < 3600) {
                unloggedFocusSeconds = Math.floor(saved.unloggedFocusSeconds);
            }

            currentMode = saved.mode;
            modeRadios.forEach((radio) => {
                radio.checked = radio.value === currentMode;
            });
            renderBreakNudge();

            if (saved.isRunning && saved.endTimestamp) {
                const diff = Math.ceil((saved.endTimestamp - Date.now()) / 1000);
                if (diff > 0) {
                    remainingSeconds = diff;
                    renderDisplay();
                    startTimer();
                    return;
                }
                // Explicitly handle expired sessions without blindly awarding unverified study time
                remainingSeconds = getDurationForMode(currentMode);
                persistTimerState();
                showRecoveryNotice("Previous timer expired while closed. Reset and ready.");
                return;
            } else if (typeof saved.remainingSeconds === "number" && saved.remainingSeconds > 0) {
                remainingSeconds = Math.min(getDurationForMode(currentMode) + 3600, saved.remainingSeconds);
            }
        } catch {
            // Ignore parse errors
        }
    }

    function logElapsedFocusSeconds(deltaSeconds) {
        if (currentMode !== "pomodoro" || deltaSeconds <= 0) return;
        unloggedFocusSeconds += deltaSeconds;
        if (unloggedFocusSeconds >= 60) {
            const minsToLog = Math.floor(unloggedFocusSeconds / 60);
            unloggedFocusSeconds -= minsToLog * 60;
            addDailyFocusMinutes(minsToLog);
            window.StudyHub?.recordSessionMinutes(minsToLog);
            persistTimerState();
        }
    }

    function startTimer() {
        if (isRunning) return;
        showRecoveryNotice("");
        isRunning = true;
        isCompleting = false;
        endTimestamp = Date.now() + remainingSeconds * 1000;
        updateStartPauseUI();
        renderEndsAt();
        scheduleAutoDim();
        requestWakeLock();
        persistTimerState();

        timerInterval = setInterval(() => {
            const diff = Math.ceil((endTimestamp - Date.now()) / 1000);
            if (diff <= 0) {
                const elapsed = Math.max(0, remainingSeconds);
                remainingSeconds = 0;
                logElapsedFocusSeconds(elapsed);
                renderDisplay();
                handleTimerComplete();
            } else if (diff !== remainingSeconds) {
                const elapsed = Math.max(0, remainingSeconds - diff);
                remainingSeconds = diff;
                logElapsedFocusSeconds(elapsed);
                renderDisplay();
            }
        }, 250);
    }

    function pauseTimer(skipPersist = false) {
        if (!isRunning) return;
        isRunning = false;
        clearInterval(timerInterval);
        timerInterval = null;
        endTimestamp = null;
        updateStartPauseUI();
        renderEndsAt();
        clearAutoDim();
        releaseWakeLock();
        if (!skipPersist) {
            persistTimerState();
        }
    }

    function resetTimer() {
        pauseTimer();
        unloggedFocusSeconds = 0;
        remainingSeconds = getDurationForMode(currentMode);
        renderDisplay();
        persistTimerState();

        stopBtn.classList.remove("rotator");
        void stopBtn.offsetWidth;
        stopBtn.classList.add("rotator");
    }

    function triggerVisualPulse() {
        if (!settings.visualAlert) return;
        visualPulseEl.classList.remove("pulsing");
        void visualPulseEl.offsetWidth;
        visualPulseEl.classList.add("pulsing");
    }

    function handleTimerComplete() {
        if (isCompleting) return;
        isCompleting = true;
        const finishedMode = currentMode;
        pauseTimer();

        if (finishedMode === "pomodoro") {
            if (unloggedFocusSeconds >= 30) {
                const extraMins = Math.round(unloggedFocusSeconds / 60);
                if (extraMins > 0) {
                    addDailyFocusMinutes(extraMins);
                    window.StudyHub?.recordSessionMinutes(extraMins);
                }
            }
            unloggedFocusSeconds = 0;
        }

        triggerVisualPulse();

        if (settings.playTimerSound) {
            playAlertSound(settings.alertSound, settings.timerSoundVolume);
        }

        if (settings.showNotifications && "Notification" in window && Notification.permission === "granted") {
            const message = finishedMode === "pomodoro"
                ? "Pomodoro complete! Time for a break."
                : "Break is over! Ready to focus?";
            new Notification("Pomodoro Timer", { body: message });
        }

        if (settings.continuousTimer) {
            if (finishedMode === "pomodoro") {
                completedPomodoros += 1;
                if (completedPomodoros >= 4) {
                    completedPomodoros = 0;
                    renderPomoDots();
                    isCompleting = false;
                    switchMode("long", true);
                } else {
                    renderPomoDots();
                    isCompleting = false;
                    switchMode("short", true);
                }
            } else {
                isCompleting = false;
                switchMode("pomodoro", true);
            }
        } else {
            remainingSeconds = getDurationForMode(currentMode);
            renderDisplay();
            persistTimerState();
            isCompleting = false;
        }
    }

    const ALERT_SOUND_FILES = {
        chime: "assets/sounds/chime.mp3",
        bell: "assets/sounds/bell.mp3",
        windChime: "assets/sounds/wind-chime.mp3",
        triangle: "assets/sounds/triangle.mp3"
    };

    // Real recorded alert sounds with Web Audio fallback
    async function ensureAudioContext() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                audioCtx = new AudioContextClass();
            }
        }
        if (audioCtx && audioCtx.state === "suspended") {
            try {
                await audioCtx.resume();
            } catch {
                // Ignore autoplay policy errors until next user gesture
            }
        }
        return audioCtx;
    }

    function playTone(ctx, freq, startTime, duration, volume, type = "sine") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), startTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.02);
    }

    async function playAlertSound(soundType, volume) {
        const clampedVol = Math.min(1, Math.max(0, volume));
        if (clampedVol <= 0) return;

        const fileUrl = ALERT_SOUND_FILES[soundType] || ALERT_SOUND_FILES.chime;
        if (fileUrl) {
            try {
                if (alertAudio) {
                    alertAudio.pause();
                    alertAudio.currentTime = 0;
                }
                alertAudio = new Audio(fileUrl);
                alertAudio.volume = clampedVol;
                await alertAudio.play();
                return;
            } catch {
                // Fall back to synthesized tone if Audio playback is blocked
            }
        }

        const ctx = await ensureAudioContext();
        if (!ctx || ctx.state !== "running") return;

        const now = ctx.currentTime;
        const level = clampedVol * 0.35;
        playTone(ctx, 523.25, now, 0.45, level, "triangle");
        playTone(ctx, 659.25, now + 0.14, 0.5, level, "triangle");
        playTone(ctx, 783.99, now + 0.28, 0.7, level, "triangle");
    }

    // Form sync & Custom Background
    function loadCustomBg() {
        try {
            return localStorage.getItem(CUSTOM_BG_STORAGE_KEY) || "";
        } catch {
            return "";
        }
    }

    function syncCustomBgUI() {
        const hasCustom = Boolean(loadCustomBg());
        customThemeOption.hidden = !hasCustom;
        removeCustomBgBtn.classList.toggle("hidden", !hasCustom);
    }

    function syncFormFromSettings() {
        syncCustomBgUI();
        themeSelect.value = settings.theme;
        showNotificationsInput.checked = settings.showNotifications;
        showSpotifyInput.checked = settings.showSpotify;
        dashShowSubjectInput.checked = settings.dashShowSubject !== false;
        dashShowGoalInput.checked = settings.dashShowGoal !== false;
        dashShowStreakInput.checked = settings.dashShowStreak !== false;
        dashShowExamInput.checked = settings.dashShowExam !== false;
        dashShowHintsInput.checked = settings.dashShowHints !== false;
        pomLengthInput.value = settings.pomodoroMinutes;
        shortLengthInput.value = settings.shortBreakMinutes;
        longLengthInput.value = settings.longBreakMinutes;
        continuousTimerInput.checked = settings.continuousTimer;
        alertSoundSelect.value = settings.alertSound;
        playTimerSoundInput.checked = settings.playTimerSound;
        visualAlertInput.checked = settings.visualAlert;
        volumeInput.value = settings.timerSoundVolume;
        volumeValueEl.textContent = `${Math.round(settings.timerSoundVolume * 100)}%`;
    }

    function openSettingsModal() {
        syncFormFromSettings();
        settingsModal.hidden = false;
    }

    function closeSettingsModal() {
        applyTheme(settings.theme);
        settingsModal.hidden = true;
    }

    function clampMinutes(value, fallback) {
        const parsed = parseInt(value, 10);
        if (Number.isNaN(parsed)) return fallback;
        return Math.min(90, Math.max(1, parsed));
    }

    function handleSaveSettings() {
        const newPom = clampMinutes(pomLengthInput.value, DEFAULT_SETTINGS.pomodoroMinutes);
        const newShort = clampMinutes(shortLengthInput.value, DEFAULT_SETTINGS.shortBreakMinutes);
        const newLong = clampMinutes(longLengthInput.value, DEFAULT_SETTINGS.longBreakMinutes);

        const durationChanged =
            (currentMode === "pomodoro" && newPom !== settings.pomodoroMinutes) ||
            (currentMode === "short" && newShort !== settings.shortBreakMinutes) ||
            (currentMode === "long" && newLong !== settings.longBreakMinutes);

        settings = {
            theme: themeSelect.value,
            pomodoroMinutes: newPom,
            shortBreakMinutes: newShort,
            longBreakMinutes: newLong,
            continuousTimer: continuousTimerInput.checked,
            playTimerSound: playTimerSoundInput.checked,
            visualAlert: visualAlertInput.checked,
            alertSound: alertSoundSelect.value,
            timerSoundVolume: parseFloat(volumeInput.value),
            showNotifications: showNotificationsInput.checked,
            showSpotify: showSpotifyInput.checked,
            dashShowSubject: dashShowSubjectInput.checked,
            dashShowGoal: dashShowGoalInput.checked,
            dashShowStreak: dashShowStreakInput.checked,
            dashShowExam: dashShowExamInput.checked,
            dashShowHints: dashShowHintsInput.checked
        };

        if (settings.showNotifications && "Notification" in window && Notification.permission === "default") {
            Notification.requestPermission().then((perm) => {
                if (perm !== "granted") {
                    settings.showNotifications = false;
                    saveSettingsToStorage();
                }
            });
        }

        saveSettingsToStorage();
        applyTheme(settings.theme);
        applySpotifyVisibility(settings.showSpotify);
        applyHudVisibility();
        renderDailyFocusLog();
        renderPomoDots();
        renderPresetUI();

        if (durationChanged && !isRunning) {
            remainingSeconds = getDurationForMode(currentMode);
            renderDisplay();
            persistTimerState();
        }

        settingsModal.hidden = true;
    }

    function handleResetSettings() {
        settings = { ...DEFAULT_SETTINGS };
        completedPomodoros = 0;
        saveSettingsToStorage();
        syncFormFromSettings();
        applyTheme(settings.theme);
        applySpotifyVisibility(settings.showSpotify);
        applyHudVisibility();
        renderDailyFocusLog();
        renderPomoDots();
        renderPresetUI();
        if (!isRunning) {
            remainingSeconds = getDurationForMode(currentMode);
            renderDisplay();
        }
        persistTimerState();
    }

    // Event Listeners
    startBtn.addEventListener("click", () => {
        ensureAudioContext();
        if (isRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    });

    stopBtn.addEventListener("click", resetTimer);
    settingsBtn.addEventListener("click", openSettingsModal);
    closeSettingsBtn.addEventListener("click", closeSettingsModal);
    cancelSettingsBtn.addEventListener("click", closeSettingsModal);
    modalBackdrop.addEventListener("click", closeSettingsModal);
    saveUserSettingsBtn.addEventListener("click", handleSaveSettings);
    resetUserSettingsBtn.addEventListener("click", handleResetSettings);

    modeRadios.forEach((radio) => {
        radio.addEventListener("change", (e) => {
            if (e.target.checked) {
                switchMode(e.target.value, false);
            }
        });
    });

    // Live theme preview inside modal
    themeSelect.addEventListener("change", (e) => {
        applyTheme(e.target.value);
    });

    volumeInput.addEventListener("input", (e) => {
        volumeValueEl.textContent = `${Math.round(parseFloat(e.target.value) * 100)}%`;
    });

    testSoundBtn.addEventListener("click", () => {
        playAlertSound(alertSoundSelect.value, parseFloat(volumeInput.value));
    });

    tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.tab;
            tabBtns.forEach((b) => {
                const active = b.dataset.tab === target;
                b.classList.toggle("active", active);
                b.setAttribute("aria-selected", String(active));
            });
            tabPanels.forEach((panel) => {
                const active = panel.id === `panel-${target}`;
                panel.classList.toggle("active", active);
                panel.hidden = !active;
            });
        });
    });

    fullscreenBtn.addEventListener("click", () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (!settingsModal.hidden) {
            if (e.key === "Escape") closeSettingsModal();
            return;
        }
        if (window.StudyHub?.isOpen()) {
            if (e.key === "Escape") window.StudyHub.close();
            return;
        }
        if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") {
            if (e.key === "Escape" && !tasksPanel.hidden) {
                toggleTasksPanel(false);
            }
            return;
        }

        if (e.code === "Space") {
            e.preventDefault();
            ensureAudioContext();
            isRunning ? pauseTimer() : startTimer();
        } else if (e.key === "r" || e.key === "R") {
            resetTimer();
        } else if (e.key === "t" || e.key === "T") {
            e.preventDefault();
            toggleTasksPanel();
        } else if (e.key === "h" || e.key === "H") {
            e.preventDefault();
            window.StudyHub?.open();
        } else if (e.key === "f" || e.key === "F") {
            e.preventDefault();
            fullscreenBtn.click();
        } else if (e.key === "Escape") {
            if (!tasksPanel.hidden) toggleTasksPanel(false);
            if (!presetMenu.hidden) togglePresetMenu(false);
            if (!ambientPanel.hidden) toggleAmbientPanel(false);
        }
    });

    // Task List Logic
    function loadTasks() {
        try {
            const raw = localStorage.getItem(TASKS_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveTasks() {
        try {
            localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
        } catch {
            // Ignore storage errors
        }
    }

    function toggleTasksPanel(forceState) {
        const shouldOpen = typeof forceState === "boolean" ? forceState : tasksPanel.hidden;
        if (shouldOpen && !presetMenu.hidden) {
            togglePresetMenu(false);
        }
        tasksPanel.hidden = !shouldOpen;
        tasksToggleBtn.setAttribute("aria-expanded", String(shouldOpen));
        if (shouldOpen) {
            taskInput.focus();
        }
    }

    function renderTasks() {
        taskListEl.innerHTML = "";
        const pendingCount = tasks.filter((t) => !t.done).length;
        const doneCount = tasks.length - pendingCount;

        tasksToggleLabel.textContent = pendingCount > 0 ? `tasks · ${pendingCount}` : "tasks";
        taskEmptyEl.classList.toggle("hidden", tasks.length > 0);
        taskFooterEl.classList.toggle("hidden", doneCount === 0);

        const prioWeight = { high: 0, medium: 1, low: 2 };
        const sortedTasks = [...tasks].sort((a, b) => {
            if (a.done !== b.done) return a.done ? 1 : -1;
            const pa = prioWeight[a.priority || "medium"] ?? 1;
            const pb = prioWeight[b.priority || "medium"] ?? 1;
            if (pa !== pb) return pa - pb;
            if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
            if (a.deadline) return -1;
            if (b.deadline) return 1;
            return 0;
        });

        const todayKey = getDateKey();
        sortedTasks.forEach((task) => {
            const li = document.createElement("li");
            li.className = task.done ? "task-item done" : "task-item";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "task-checkbox";
            checkbox.checked = task.done;
            checkbox.setAttribute("aria-label", `Mark "${task.text}" as ${task.done ? "incomplete" : "complete"}`);

            const textWrap = document.createElement("div");
            textWrap.className = "task-text-wrap";

            const span = document.createElement("span");
            span.className = "task-text";
            span.textContent = task.text;
            textWrap.appendChild(span);

            const prio = task.priority || "medium";
            if (prio !== "medium" || task.deadline) {
                const badges = document.createElement("div");
                badges.className = "task-badges";
                if (prio !== "medium") {
                    const pBadge = document.createElement("span");
                    pBadge.className = `prio-badge prio-${prio}`;
                    pBadge.textContent = prio;
                    badges.appendChild(pBadge);
                }
                if (task.deadline) {
                    const dBadge = document.createElement("span");
                    const isOverdue = !task.done && task.deadline < todayKey;
                    dBadge.className = isOverdue ? "deadline-badge overdue" : "deadline-badge";
                    dBadge.textContent = `due ${task.deadline.slice(5)}`;
                    badges.appendChild(dBadge);
                }
                textWrap.appendChild(badges);
            }

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "task-delete";
            delBtn.setAttribute("aria-label", `Delete "${task.text}"`);
            delBtn.textContent = "×";

            const pinBtn = document.createElement("button");
            pinBtn.type = "button";
            pinBtn.className = task.id === pinnedTaskId ? "task-pin pinned" : "task-pin";
            pinBtn.setAttribute("aria-label", task.id === pinnedTaskId ? "Unpin task" : `Pin "${task.text}" as active focus`);
            pinBtn.title = task.id === pinnedTaskId ? "Unpin" : "Pin to timer";
            pinBtn.textContent = "⌖";

            const toggleDone = () => {
                task.done = !task.done;
                saveTasks();
                renderTasks();
            };

            checkbox.addEventListener("change", toggleDone);
            span.addEventListener("click", toggleDone);
            pinBtn.addEventListener("click", () => {
                pinnedTaskId = pinnedTaskId === task.id ? null : task.id;
                savePinnedTaskId(pinnedTaskId);
                renderTasks();
                renderPinnedTask();
            });
            delBtn.addEventListener("click", () => {
                if (pinnedTaskId === task.id) {
                    pinnedTaskId = null;
                    savePinnedTaskId(null);
                    renderPinnedTask();
                }
                tasks = tasks.filter((t) => t.id !== task.id);
                saveTasks();
                renderTasks();
            });

            li.appendChild(checkbox);
            li.appendChild(textWrap);
            li.appendChild(pinBtn);
            li.appendChild(delBtn);
            taskListEl.appendChild(li);
        });
    }

    function loadPinnedTaskId() {
        try {
            return localStorage.getItem(PINNED_TASK_KEY) || null;
        } catch {
            return null;
        }
    }

    function savePinnedTaskId(id) {
        try {
            if (id) localStorage.setItem(PINNED_TASK_KEY, id);
            else localStorage.removeItem(PINNED_TASK_KEY);
        } catch {
            // Ignore storage errors
        }
    }

    function renderPinnedTask() {
        const pinned = tasks.find((t) => t.id === pinnedTaskId && !t.done);
        if (!pinned) {
            pinnedTaskEl.classList.add("hidden");
            pinnedTaskTextEl.textContent = "";
            return;
        }
        pinnedTaskTextEl.textContent = pinned.text;
        pinnedTaskEl.classList.remove("hidden");
    }

    unpinTaskBtn.addEventListener("click", () => {
        pinnedTaskId = null;
        savePinnedTaskId(null);
        renderTasks();
        renderPinnedTask();
    });

    sessionStatusBtn.addEventListener("click", () => togglePresetMenu());

    presetOptionBtns.forEach((btn) => {
        btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
    });

    document.addEventListener("click", (e) => {
        if (!presetMenu.hidden && !e.target.closest(".preset-menu-wrap")) {
            togglePresetMenu(false);
        }
        if (!tasksPanel.hidden && !e.target.closest(".task-drawer-wrap")) {
            toggleTasksPanel(false);
        }
        if (!ambientPanel.hidden && !e.target.closest(".ambient-menu-wrap")) {
            toggleAmbientPanel(false);
        }
        if (!historyPanel.hidden && !e.target.closest(".history-menu-wrap")) {
            toggleHistoryPanel(false);
        }
    });

    // Screen Wake Lock
    async function requestWakeLock() {
        if (!("wakeLock" in navigator) || wakeLockSentinel) return;
        try {
            wakeLockSentinel = await navigator.wakeLock.request("screen");
            wakeLockSentinel.addEventListener("release", () => {
                wakeLockSentinel = null;
            });
        } catch {
            // Ignore wake lock permission/battery errors
        }
    }

    function releaseWakeLock() {
        if (wakeLockSentinel) {
            wakeLockSentinel.release().catch(() => {});
            wakeLockSentinel = null;
        }
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && isRunning) {
            requestWakeLock();
        }
    });

    // +5m and Skip Break quick actions
    addFiveBtn.addEventListener("click", () => {
        if (!isRunning) return;
        remainingSeconds += 5 * 60;
        endTimestamp += 5 * 60 * 1000;
        renderDisplay();
        persistTimerState();
    });

    skipBreakBtn.addEventListener("click", () => {
        if (currentMode === "pomodoro") return;
        switchMode("pomodoro", false);
    });

    // Custom Background Upload
    customBgInput.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const maxW = 1920;
                const scale = img.width > maxW ? maxW / img.width : 1;
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
                const compressed = canvas.toDataURL("image/jpeg", 0.82);
                try {
                    localStorage.setItem(CUSTOM_BG_STORAGE_KEY, compressed);
                    syncCustomBgUI();
                    themeSelect.value = "custom";
                    applyTheme("custom");
                } catch {
                    // Ignore quota exceeded
                }
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });

    removeCustomBgBtn.addEventListener("click", () => {
        try {
            localStorage.removeItem(CUSTOM_BG_STORAGE_KEY);
        } catch {
            // Ignore
        }
        customBgInput.value = "";
        syncCustomBgUI();
        if (themeSelect.value === "custom" || settings.theme === "custom") {
            themeSelect.value = "sunlitForest";
            settings.theme = "sunlitForest";
            saveSettingsToStorage();
            applyTheme("sunlitForest");
        }
    });

    // Auto-dim controls while timer runs
    function clearAutoDim() {
        clearTimeout(dimTimeout);
        dimTimeout = null;
        document.body.classList.remove("controls-dimmed");
    }

    function scheduleAutoDim() {
        clearTimeout(dimTimeout);
        document.body.classList.remove("controls-dimmed");
        if (!isRunning) return;
        if (!settingsModal.hidden || !tasksPanel.hidden || !presetMenu.hidden || !ambientPanel.hidden) return;

        dimTimeout = setTimeout(() => {
            if (isRunning && settingsModal.hidden && tasksPanel.hidden && presetMenu.hidden && ambientPanel.hidden) {
                document.body.classList.add("controls-dimmed");
            }
        }, 4000);
    }

    ["mousemove", "pointerdown", "keydown"].forEach((evt) => {
        document.addEventListener(evt, () => {
            if (isRunning) {
                scheduleAutoDim();
            } else {
                clearAutoDim();
            }
        }, { passive: true });
    });

    // Daily Focus Log & 7-Day History + Leave-By Planner
    function getDateKey(dateObj = new Date()) {
        const yyyy = dateObj.getFullYear();
        const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
        const dd = String(dateObj.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
    }

    function loadHistoryMap() {
        try {
            const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
            const map = raw ? JSON.parse(raw) : {};
            // Migrate legacy today log if present
            const legacyRaw = localStorage.getItem(FOCUS_LOG_STORAGE_KEY);
            if (legacyRaw) {
                const legacy = JSON.parse(legacyRaw);
                if (legacy.date && legacy.minutes && !map[legacy.date]) {
                    map[legacy.date] = legacy.minutes;
                }
            }
            return map;
        } catch {
            return {};
        }
    }

    function loadDailyFocusMinutes() {
        const map = loadHistoryMap();
        return map[getDateKey()] || 0;
    }

    function addDailyFocusMinutes(minutes) {
        const map = loadHistoryMap();
        const todayKey = getDateKey();
        map[todayKey] = (map[todayKey] || 0) + minutes;
        try {
            localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(map));
        } catch {
            // Ignore storage errors
        }
        renderDailyFocusLog();
        renderHistoryBars();
    }

    function formatDurationSummary(total) {
        if (total < 60) return `${total}m`;
        const hrs = Math.floor(total / 60);
        const mins = total % 60;
        return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
    }

    function renderDailyFocusLog() {
        const total = loadDailyFocusMinutes();
        const goal = window.StudyHub?.getDailyGoalMinutes() || 240;
        if (settings.dashShowGoal !== false) {
            dailyFocusLogEl.textContent = `today · ${formatDurationSummary(total)} / ${formatDurationSummary(goal)}`;
        } else {
            dailyFocusLogEl.textContent = `today · ${formatDurationSummary(total)}`;
        }
    }

    function applyHudVisibility() {
        activeSubjectWrap.classList.toggle("hidden", settings.dashShowSubject === false);
        shortcutHintEl.classList.toggle("hidden", settings.dashShowHints === false);
        hudStreakEl.classList.toggle("hidden", settings.dashShowStreak === false || hudStreakEl.dataset.hasStreak !== "1");
        hudExamEl.classList.toggle("hidden", settings.dashShowExam === false || hudExamEl.dataset.hasExam !== "1");
    }

    window.StudyHubApplyHudVisibility = applyHudVisibility;
    window.StudyHubOnGoalChange = renderDailyFocusLog;

    function renderHistoryDateTime() {
        const now = new Date();
        const datePart = now.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
        const timePart = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
        historyCurrentDateTimeEl.textContent = `${datePart} · ${timePart}`;
    }

    function renderHistoryBars() {
        renderHistoryDateTime();
        const map = loadHistoryMap();
        const allTimeTotal = Object.values(map).reduce((sum, val) => sum + (Number(val) || 0), 0);
        historyAllTimeEl.textContent = `all-time · ${formatDurationSummary(allTimeTotal)}`;
        const days = [];
        let maxMins = 60;

        for (let i = 0; i < 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = getDateKey(d);
            const mins = map[key] || 0;
            if (mins > maxMins) maxMins = mins;
            days.push({
                key,
                mins,
                isToday: i === 0,
                label: i === 0
                    ? "Today"
                    : d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
            });
        }

        historyRecordsEl.innerHTML = "";
        days.forEach((day) => {
            const row = document.createElement("div");
            row.className = day.isToday ? "history-record-row today" : "history-record-row";

            const dateEl = document.createElement("span");
            dateEl.className = "history-record-date";
            dateEl.textContent = day.label;

            const track = document.createElement("div");
            track.className = "history-record-bar-track";

            const fill = document.createElement("div");
            fill.className = "history-record-bar-fill";
            const pct = day.mins > 0 ? Math.max(4, Math.round((day.mins / maxMins) * 100)) : 0;
            fill.style.width = `${pct}%`;

            const valEl = document.createElement("span");
            valEl.className = "history-record-val";
            valEl.textContent = formatDurationSummary(day.mins);

            track.appendChild(fill);
            row.appendChild(dateEl);
            row.appendChild(track);
            row.appendChild(valEl);
            historyRecordsEl.appendChild(row);
        });
    }

    function updateLeaveByPlanner() {
        const val = leaveByInput.value;
        if (!val) {
            plannerSummaryEl.textContent = "set a time to see how many blocks fit";
            return;
        }
        const [hh, mm] = val.split(":").map(Number);
        const now = new Date();
        const target = new Date(now);
        target.setHours(hh, mm, 0, 0);
        if (target <= now) {
            target.setDate(target.getDate() + 1);
        }
        const minsLeft = Math.floor((target - now) / 60000);
        const cycleLen = settings.pomodoroMinutes + settings.shortBreakMinutes;
        const blocks = Math.floor(minsLeft / cycleLen);
        const ratio = `${settings.pomodoroMinutes}/${settings.shortBreakMinutes}`;
        if (blocks <= 0) {
            plannerSummaryEl.textContent = `${minsLeft}m left · enough for a quick sprint`;
        } else {
            plannerSummaryEl.textContent = `${blocks} full ${ratio} block${blocks === 1 ? "" : "s"} fit before ${val}`;
        }
    }

    let historyLiveInterval = null;

    function toggleHistoryPanel(forceState) {
        const shouldOpen = typeof forceState === "boolean" ? forceState : historyPanel.hidden;
        if (shouldOpen && !ambientPanel.hidden) {
            toggleAmbientPanel(false);
        }
        historyPanel.hidden = !shouldOpen;
        historyToggleBtn.setAttribute("aria-expanded", String(shouldOpen));
        clearInterval(historyLiveInterval);
        historyLiveInterval = null;

        if (shouldOpen) {
            renderHistoryBars();
            updateLeaveByPlanner();
            historyLiveInterval = setInterval(() => {
                renderHistoryDateTime();
                updateLeaveByPlanner();
            }, 1000);
        }
    }

    historyToggleBtn.addEventListener("click", () => toggleHistoryPanel());
    leaveByInput.addEventListener("change", () => {
        try {
            localStorage.setItem(LEAVE_BY_STORAGE_KEY, leaveByInput.value);
        } catch {
            // Ignore
        }
        updateLeaveByPlanner();
    });
    clearLeaveByBtn.addEventListener("click", () => {
        leaveByInput.value = "";
        try {
            localStorage.removeItem(LEAVE_BY_STORAGE_KEY);
        } catch {
            // Ignore
        }
        updateLeaveByPlanner();
    });

    // Offline Ambient Sound (Real Rain MP3 + Web Audio Brown Noise)
    function stopAmbientSound() {
        if (ambientAudio) {
            try {
                ambientAudio.pause();
                ambientAudio.currentTime = 0;
            } catch {
                // Ignore audio stop errors
            }
            ambientAudio = null;
        }
        if (ambientNodes) {
            try {
                ambientNodes.source.stop();
                ambientNodes.lfo?.stop();
                ambientNodes.source.disconnect();
                ambientNodes.filter.disconnect();
                ambientNodes.modGain?.disconnect();
                ambientNodes.masterGain.disconnect();
            } catch {
                // Ignore disconnect errors
            }
            ambientNodes = null;
        }
    }

    function applySeamlessLoopFade(data, fadeSamples = 1024) {
        const len = data.length;
        const count = Math.min(fadeSamples, Math.floor(len / 4));
        for (let i = 0; i < count; i++) {
            const t = i / count;
            const head = data[i];
            const tail = data[len - count + i];
            data[i] = head * t + tail * (1 - t);
        }
    }

    async function startAmbientSound(mode) {
        stopAmbientSound();
        if (mode === "off") return;

        if (mode === "rain") {
            try {
                ambientAudio = new Audio("assets/sounds/rain.mp3");
                ambientAudio.loop = true;
                ambientAudio.volume = parseFloat(ambientVolumeInput.value) * 0.75;
                await ambientAudio.play();
            } catch {
                // Ignore autoplay errors
            }
            return;
        }

        const ctx = await ensureAudioContext();
        if (!ctx || ctx.state !== "running" || activeAmbient !== mode) return;

        const bufferSize = ctx.sampleRate * 6;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        if (mode === "brown") {
            let lastOut = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                lastOut = (lastOut + 0.02 * white) / 1.02;
                data[i] = Math.max(-1, Math.min(1, lastOut * 3.2));
            }
        } else {
            // Pink noise base for soft rain
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
                b6 = white * 0.115926;
            }
        }

        applySeamlessLoopFade(data);

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = mode === "brown" ? 360 : 1200;

        const masterGain = ctx.createGain();
        masterGain.gain.value = parseFloat(ambientVolumeInput.value) * (mode === "brown" ? 0.45 : 0.32);

        let lfo = null;
        let modGain = null;
        if (mode === "rain") {
            modGain = ctx.createGain();
            modGain.gain.value = 1;
            lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.frequency.value = 0.14;
            lfoGain.gain.value = 0.16;
            lfo.connect(lfoGain);
            lfoGain.connect(modGain.gain);
            lfo.start();

            source.connect(filter);
            filter.connect(modGain);
            modGain.connect(masterGain);
        } else {
            source.connect(filter);
            filter.connect(masterGain);
        }

        masterGain.connect(ctx.destination);
        source.start();

        ambientNodes = { source, filter, modGain, masterGain, lfo, mode };
    }

    function toggleAmbientPanel(forceState) {
        const shouldOpen = typeof forceState === "boolean" ? forceState : ambientPanel.hidden;
        ambientPanel.hidden = !shouldOpen;
        ambientToggleBtn.setAttribute("aria-expanded", String(shouldOpen));
    }

    function setAmbientMode(mode) {
        activeAmbient = mode;
        const labelMap = { off: "sound · off", brown: "brown noise", rain: "soft rain" };
        ambientLabelEl.textContent = labelMap[mode] || "sound · off";
        ambientToggleBtn.classList.toggle("active", mode !== "off");

        ambientOptionBtns.forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.ambient === mode);
        });

        startAmbientSound(mode);
    }

    ambientToggleBtn.addEventListener("click", () => toggleAmbientPanel());

    ambientOptionBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            setAmbientMode(btn.dataset.ambient);
        });
    });

    ambientVolumeInput.addEventListener("input", () => {
        const vol = parseFloat(ambientVolumeInput.value);
        try {
            localStorage.setItem(AMBIENT_VOLUME_KEY, String(vol));
        } catch {
            // Ignore storage errors
        }
        if (ambientAudio) {
            ambientAudio.volume = vol * 0.75;
        }
        if (ambientNodes) {
            const mult = ambientNodes.mode === "brown" ? 0.45 : 0.32;
            ambientNodes.masterGain.gain.value = vol * mult;
        }
    });

    tasksToggleBtn.addEventListener("click", () => toggleTasksPanel());

    taskForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        if (!text) return;
        tasks.unshift({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            text,
            priority: taskPriorityInput.value || "medium",
            deadline: taskDeadlineInput.value || "",
            done: false
        });
        taskInput.value = "";
        taskDeadlineInput.value = "";
        taskPriorityInput.value = "medium";
        saveTasks();
        renderTasks();
    });

    clearDoneBtn.addEventListener("click", () => {
        tasks = tasks.filter((t) => !t.done);
        saveTasks();
        renderTasks();
    });

    // Safe JSON Export / Import Backup
    const BACKUP_KEYS = [
        STORAGE_KEY,
        TASKS_STORAGE_KEY,
        PINNED_TASK_KEY,
        HISTORY_STORAGE_KEY,
        LEAVE_BY_STORAGE_KEY,
        CUSTOM_BG_STORAGE_KEY,
        "studywithme_hub_data_v1"
    ];

    if (exportDataBtn) {
        exportDataBtn.addEventListener("click", () => {
            const payload = {
                app: "studywithme-pomodoro",
                version: 1,
                exportedAt: new Date().toISOString(),
                data: {}
            };
            BACKUP_KEYS.forEach((key) => {
                try {
                    const val = localStorage.getItem(key);
                    if (val !== null) payload.data[key] = val;
                } catch {
                    // Ignore inaccessible keys
                }
            });
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `studywithme-backup-${getDateKey()}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            if (backupStatusMsgEl) {
                backupStatusMsgEl.textContent = `Backup exported (${getDateKey()}).`;
            }
        });
    }

    if (importDataInput) {
        importDataInput.addEventListener("change", (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const parsed = JSON.parse(String(reader.result));
                    if (!parsed || typeof parsed !== "object" || parsed.app !== "studywithme-pomodoro" || !parsed.data || typeof parsed.data !== "object") {
                        if (backupStatusMsgEl) backupStatusMsgEl.textContent = "Invalid backup file format.";
                        return;
                    }
                    const validKeys = Object.keys(parsed.data).filter((k) => BACKUP_KEYS.includes(k));
                    if (validKeys.length === 0) {
                        if (backupStatusMsgEl) backupStatusMsgEl.textContent = "No recognized app data found in backup.";
                        return;
                    }
                    const confirmed = window.confirm(
                        `Import ${validKeys.length} data section(s) from backup dated ${parsed.exportedAt || "unknown"}?\nThis will overwrite matching local data.`
                    );
                    if (!confirmed) {
                        if (backupStatusMsgEl) backupStatusMsgEl.textContent = "Import cancelled.";
                        return;
                    }
                    validKeys.forEach((k) => {
                        localStorage.setItem(k, String(parsed.data[k]));
                    });

                    // Reload in-memory state cleanly
                    settings = loadSettings();
                    tasks = loadTasks();
                    pinnedTaskId = loadPinnedTaskId();
                    try {
                        leaveByInput.value = localStorage.getItem(LEAVE_BY_STORAGE_KEY) || "";
                    } catch {
                        // Ignore
                    }
                    applyTheme(settings.theme);
                    applySpotifyVisibility(settings.showSpotify);
                    applyHudVisibility();
                    syncFormFromSettings();
                    renderPomoDots();
                    renderPresetUI();
                    renderDailyFocusLog();
                    renderHistoryBars();
                    updateLeaveByPlanner();
                    renderTasks();
                    renderPinnedTask();
                    window.StudyHub?.reload();
                    if (backupStatusMsgEl) {
                        backupStatusMsgEl.textContent = `Imported ${validKeys.length} section(s) successfully.`;
                    }
                } catch {
                    if (backupStatusMsgEl) backupStatusMsgEl.textContent = "Could not read backup file (invalid JSON).";
                } finally {
                    importDataInput.value = "";
                }
            };
            reader.readAsText(file);
        });
    }

    // Initial render
    try {
        leaveByInput.value = localStorage.getItem(LEAVE_BY_STORAGE_KEY) || "";
        const savedAmbVol = localStorage.getItem(AMBIENT_VOLUME_KEY);
        if (savedAmbVol !== null && !Number.isNaN(parseFloat(savedAmbVol))) {
            ambientVolumeInput.value = String(Math.min(1, Math.max(0, parseFloat(savedAmbVol))));
        }
    } catch {
        // Ignore
    }
    applyTheme(settings.theme);
    applySpotifyVisibility(settings.showSpotify);
    applyHudVisibility();
    restoreTimerState();
    renderPomoDots();
    renderDisplay();
    renderPresetUI();
    renderDailyFocusLog();
    renderTasks();
    renderPinnedTask();

    window.addEventListener("storage", (e) => {
        if (e.key === TIMER_RECOVERY_KEY && e.newValue) {
            try {
                const remote = JSON.parse(e.newValue);
                if (remote && remote.isRunning && remote.ownerTabId && remote.ownerTabId !== TAB_ID && isRunning) {
                    pauseTimer(true);
                    showRecoveryNotice("Timer started in another tab. Paused here to prevent double-counting.");
                }
            } catch {
                // Ignore malformed storage payload
            }
        } else if (e.key === HISTORY_STORAGE_KEY) {
            renderDailyFocusLog();
            renderHistoryBars();
        } else if (e.key === "studywithme_hub_data_v1") {
            window.StudyHub?.reload();
            renderDailyFocusLog();
        }
    });

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
})();
