(() => {
    const HUB_STORAGE_KEY = "studywithme_hub_data_v1";
    const HISTORY_STORAGE_KEY = "studywithme_pomodoro_history_v1";

    const DEFAULT_HUB = {
        dailyGoalMinutes: 240,
        activeSubjectId: "general",
        subjects: [
            { id: "general", name: "General", color: "#6fcf97", minutes: 0, syllabus: [] }
        ],
        exams: [],
        revisions: [],
        timetable: [],
        calendarPlans: {}
    };

    function getDateKey(dateObj = new Date()) {
        const yyyy = dateObj.getFullYear();
        const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
        const dd = String(dateObj.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
    }

    function addDaysKey(baseDate, days) {
        const d = new Date(baseDate);
        d.setDate(d.getDate() + days);
        return getDateKey(d);
    }

    function formatMins(total) {
        if (total < 60) return `${total}m`;
        const h = Math.floor(total / 60);
        const m = total % 60;
        return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }

    function loadHubData() {
        try {
            const raw = localStorage.getItem(HUB_STORAGE_KEY);
            if (!raw) return structuredClone(DEFAULT_HUB);
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                return structuredClone(DEFAULT_HUB);
            }
            const subjects = Array.isArray(parsed.subjects) && parsed.subjects.length > 0
                ? parsed.subjects
                    .filter((s) => s && typeof s === "object" && s.id && s.name)
                    .map((s) => ({
                        id: String(s.id),
                        name: String(s.name),
                        color: typeof s.color === "string" ? s.color : "#6fcf97",
                        minutes: Number.isFinite(Number(s.minutes)) ? Math.max(0, Number(s.minutes)) : 0,
                        syllabus: Array.isArray(s.syllabus) ? s.syllabus.filter((t) => t && typeof t === "object" && t.title) : []
                    }))
                : structuredClone(DEFAULT_HUB.subjects);

            return {
                dailyGoalMinutes: Math.min(720, Math.max(15, parseInt(parsed.dailyGoalMinutes, 10) || 240)),
                activeSubjectId: typeof parsed.activeSubjectId === "string" ? parsed.activeSubjectId : "general",
                subjects: subjects.length > 0 ? subjects : structuredClone(DEFAULT_HUB.subjects),
                exams: Array.isArray(parsed.exams) ? parsed.exams.filter((e) => e && e.title && e.date) : [],
                revisions: Array.isArray(parsed.revisions) ? parsed.revisions.filter((r) => r && r.topic && r.dueDate) : [],
                timetable: Array.isArray(parsed.timetable) ? parsed.timetable.filter((t) => t && t.title && t.start && t.end) : [],
                calendarPlans: parsed.calendarPlans && typeof parsed.calendarPlans === "object" && !Array.isArray(parsed.calendarPlans)
                    ? parsed.calendarPlans
                    : {}
            };
        } catch {
            return structuredClone(DEFAULT_HUB);
        }
    }

    function loadHistoryMap() {
        try {
            const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
        } catch {
            return {};
        }
    }

    function loadTasksArray() {
        try {
            const raw = localStorage.getItem("studywithme_pomodoro_tasks_v1");
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    let hubData = loadHubData();
    let analyticsRange = "week";
    let calViewDate = new Date();
    let calSelectedKey = getDateKey();

    function saveHubData() {
        try {
            localStorage.setItem(HUB_STORAGE_KEY, JSON.stringify(hubData));
        } catch {
            // Ignore storage quota errors
        }
    }

    // DOM Elements
    const hubModal = document.getElementById("hubModal");
    const hubToggleBtn = document.getElementById("hub-toggle");
    const closeHubBtn = document.getElementById("closeHubBtn");
    const hubBackdrop = document.getElementById("hubBackdrop");
    const hubTabBtns = document.querySelectorAll(".hub-tab-btn");
    const hubPanels = document.querySelectorAll(".hub-panel");

    const subjectPillBtn = document.getElementById("subject-pill");
    const subjectDotEl = document.getElementById("subject-dot");
    const subjectPillLabel = document.getElementById("subject-pill-label");
    const subjectMenu = document.getElementById("subject-menu");
    const hudStreakEl = document.getElementById("hud-streak");
    const hudExamEl = document.getElementById("hud-exam");

    // Analytics & Goal elements
    const dailyGoalInput = document.getElementById("dailyGoalInput");
    const hubGoalStat = document.getElementById("hub-goal-stat");
    const hubGoalBar = document.getElementById("hub-goal-bar");
    const hubStreakStat = document.getElementById("hub-streak-stat");
    const hubBestStreak = document.getElementById("hub-best-streak");
    const hubPeriodLabel = document.getElementById("hub-period-label");
    const hubPeriodTotal = document.getElementById("hub-period-total");
    const hubPeriodAvg = document.getElementById("hub-period-avg");
    const heatmapEl = document.getElementById("activity-heatmap");
    const analyticsBarsEl = document.getElementById("analytics-bars");
    const analyticsSubjectsEl = document.getElementById("analytics-subjects");
    const hubInsightsGrid = document.getElementById("hub-insights-grid");
    const hubDueRevisionsBadge = document.getElementById("hub-due-revisions-badge");
    const segBtns = document.querySelectorAll(".seg-btn");

    // Subjects & Syllabus elements
    const subjectForm = document.getElementById("subject-form");
    const newSubjectName = document.getElementById("new-subject-name");
    const newSubjectColor = document.getElementById("new-subject-color");
    const subjectsGrid = document.getElementById("subjects-grid");

    // Exams & Revision elements
    const examForm = document.getElementById("exam-form");
    const examTitleInput = document.getElementById("exam-title-input");
    const examSubjectSelect = document.getElementById("exam-subject-select");
    const examDateInput = document.getElementById("exam-date-input");
    const examsList = document.getElementById("exams-list");

    const revisionForm = document.getElementById("revision-form");
    const revisionTopicInput = document.getElementById("revision-topic-input");
    const revisionSubjectSelect = document.getElementById("revision-subject-select");
    const revisionIntervalSelect = document.getElementById("revision-interval-select");
    const revisionList = document.getElementById("revision-list");

    // Timetable & Calendar elements
    const timetableForm = document.getElementById("timetable-form");
    const ttStartInput = document.getElementById("tt-start-input");
    const ttEndInput = document.getElementById("tt-end-input");
    const ttTitleInput = document.getElementById("tt-title-input");
    const ttSubjectSelect = document.getElementById("tt-subject-select");
    const ttErrorEl = document.getElementById("tt-error");
    const timetableList = document.getElementById("timetable-list");

    const calPrevBtn = document.getElementById("cal-prev-btn");
    const calNextBtn = document.getElementById("cal-next-btn");
    const calMonthLabel = document.getElementById("cal-month-label");
    const calendarGrid = document.getElementById("calendar-grid");
    const calSelectedLabel = document.getElementById("cal-selected-label");
    const calPlanForm = document.getElementById("cal-plan-form");
    const calPlanInput = document.getElementById("cal-plan-input");
    const calPlanList = document.getElementById("cal-plan-list");

    function getActiveSubject() {
        return hubData.subjects.find((s) => s.id === hubData.activeSubjectId) || hubData.subjects[0];
    }

    function computeStreaks(historyMap) {
        let current = 0;
        let checkDate = new Date();
        if ((historyMap[getDateKey(checkDate)] || 0) === 0) {
            checkDate.setDate(checkDate.getDate() - 1);
        }
        while ((historyMap[getDateKey(checkDate)] || 0) > 0) {
            current += 1;
            checkDate.setDate(checkDate.getDate() - 1);
        }

        const keys = Object.keys(historyMap).filter((k) => (historyMap[k] || 0) > 0).sort();
        let best = current;
        let run = 0;
        let prevKey = null;
        keys.forEach((k) => {
            if (prevKey && addDaysKey(new Date(`${prevKey}T12:00:00`), 1) === k) {
                run += 1;
            } else {
                run = 1;
            }
            if (run > best) best = run;
            prevKey = k;
        });

        return { current, best };
    }

    function renderActiveSubjectUI() {
        const active = getActiveSubject();
        subjectDotEl.style.backgroundColor = active.color;
        subjectPillLabel.textContent = active.name.toLowerCase();

        subjectMenu.innerHTML = "";
        hubData.subjects.forEach((subj) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = subj.id === active.id ? "preset-option active" : "preset-option";
            btn.innerHTML = `<span class="preset-name"><span class="subject-dot" style="display:inline-block;margin-right:6px;background:${subj.color}"></span>${escapeHtml(subj.name)}</span><span class="preset-meta">${formatMins(subj.minutes || 0)}</span>`;
            btn.addEventListener("click", () => {
                hubData.activeSubjectId = subj.id;
                saveHubData();
                renderActiveSubjectUI();
                subjectMenu.hidden = true;
                subjectPillBtn.setAttribute("aria-expanded", "false");
            });
            subjectMenu.appendChild(btn);
        });

        // Populate subject dropdowns in forms
        [examSubjectSelect, revisionSubjectSelect, ttSubjectSelect].forEach((sel) => {
            if (!sel) return;
            const prev = sel.value;
            sel.innerHTML = "";
            hubData.subjects.forEach((s) => {
                const opt = document.createElement("option");
                opt.value = s.id;
                opt.textContent = s.name;
                sel.appendChild(opt);
            });
            if (prev && hubData.subjects.some((s) => s.id === prev)) {
                sel.value = prev;
            }
        });
    }

    function renderHudBadges() {
        const historyMap = loadHistoryMap();
        const { current } = computeStreaks(historyMap);
        hudStreakEl.textContent = `streak · ${current}d`;
        hudStreakEl.dataset.hasStreak = current > 0 ? "1" : "0";

        const todayKey = getDateKey();
        const upcoming = hubData.exams
            .map((ex) => {
                const diffDays = Math.ceil((new Date(`${ex.date}T00:00:00`) - new Date(`${todayKey}T00:00:00`)) / 86400000);
                return { ...ex, diffDays };
            })
            .filter((ex) => ex.diffDays >= 0)
            .sort((a, b) => a.diffDays - b.diffDays);

        if (upcoming.length > 0) {
            const next = upcoming[0];
            hudExamEl.textContent = next.diffDays === 0 ? `${next.title} · today` : `${next.title} · ${next.diffDays}d`;
            hudExamEl.dataset.hasExam = "1";
        } else {
            hudExamEl.textContent = "";
            hudExamEl.dataset.hasExam = "0";
        }
        window.StudyHubApplyHudVisibility?.();
    }

    function renderAnalytics() {
        const historyMap = loadHistoryMap();
        const todayMins = historyMap[getDateKey()] || 0;
        const goal = hubData.dailyGoalMinutes || 240;
        dailyGoalInput.value = goal;
        hubGoalStat.textContent = `${formatMins(todayMins)} / ${formatMins(goal)}`;
        hubGoalBar.style.width = `${Math.min(100, Math.round((todayMins / goal) * 100))}%`;

        const { current, best } = computeStreaks(historyMap);
        hubStreakStat.textContent = `${current} day${current === 1 ? "" : "s"}`;
        hubBestStreak.textContent = `Best: ${best} day${best === 1 ? "" : "s"}`;

        // 16-week GitHub-style heatmap (112 days)
        heatmapEl.innerHTML = "";
        const totalDays = 112;
        for (let i = totalDays - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = getDateKey(d);
            const mins = historyMap[key] || 0;
            let lvl = 0;
            if (mins > 0) lvl = 1;
            if (mins >= 60) lvl = 2;
            if (mins >= 120) lvl = 3;
            if (mins >= goal) lvl = 4;

            const cell = document.createElement("span");
            cell.className = `hm-cell hm-${lvl}`;
            cell.title = `${key}: ${formatMins(mins)}`;
            heatmapEl.appendChild(cell);
        }

        // Weekly / Monthly bars
        const daysCount = analyticsRange === "week" ? 7 : 30;
        hubPeriodLabel.textContent = analyticsRange === "week" ? "This Week (7d)" : "This Month (30d)";
        let sum = 0;
        let maxDay = 60;
        const series = [];
        for (let i = daysCount - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = getDateKey(d);
            const mins = historyMap[key] || 0;
            sum += mins;
            if (mins > maxDay) maxDay = mins;
            series.push({
                key,
                mins,
                label: analyticsRange === "week"
                    ? d.toLocaleDateString(undefined, { weekday: "short" })
                    : (i % 5 === 0 ? String(d.getDate()) : "")
            });
        }
        hubPeriodTotal.textContent = formatMins(sum);
        hubPeriodAvg.textContent = `Avg: ${formatMins(Math.round(sum / daysCount))} / day`;

        analyticsBarsEl.innerHTML = "";
        series.forEach((pt) => {
            const col = document.createElement("div");
            col.className = "an-bar-col";
            col.title = `${pt.key}: ${formatMins(pt.mins)}`;
            const track = document.createElement("div");
            track.className = "an-bar-track";
            const fill = document.createElement("div");
            fill.className = "an-bar-fill";
            fill.style.height = pt.mins > 0 ? `${Math.max(8, Math.round((pt.mins / maxDay) * 100))}%` : "4%";
            const lbl = document.createElement("span");
            lbl.className = "an-bar-lbl";
            lbl.textContent = pt.label;
            track.appendChild(fill);
            col.appendChild(track);
            col.appendChild(lbl);
            analyticsBarsEl.appendChild(col);
        });

        // Subject breakdown
        const totalSubjMins = Math.max(1, hubData.subjects.reduce((acc, s) => acc + (s.minutes || 0), 0));
        analyticsSubjectsEl.innerHTML = "";
        hubData.subjects.forEach((s) => {
            const pct = Math.round(((s.minutes || 0) / totalSubjMins) * 100);
            const row = document.createElement("div");
            row.className = "subj-stat-row";
            row.innerHTML = `
                <div class="subj-stat-top"><span>${escapeHtml(s.name)}</span><span>${formatMins(s.minutes || 0)} (${pct}%)</span></div>
                <div class="subj-stat-track"><div class="subj-stat-fill" style="width:${pct}%;background:${s.color}"></div></div>
            `;
            analyticsSubjectsEl.appendChild(row);
        });

        renderDailySummaryAndInsights(historyMap, todayMins, goal);
    }

    function renderDailySummaryAndInsights(historyMap, todayMins, goal) {
        if (!hubInsightsGrid) return;
        const todayKey = getDateKey();

        // Due revisions count
        const dueCount = hubData.revisions.filter((r) => r.dueDate <= todayKey).length;
        if (hubDueRevisionsBadge) {
            hubDueRevisionsBadge.textContent = dueCount > 0 ? `${dueCount} revision${dueCount === 1 ? "" : "s"} due` : "no revisions due";
        }

        // Goal %
        const goalPct = Math.round((todayMins / goal) * 100);

        // Task completion
        const tasks = loadTasksArray();
        const doneTasks = tasks.filter((t) => t && t.done).length;
        const remainingTasks = tasks.length - doneTasks;
        const taskPct = tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : null;

        // Most studied subject (only if minutes > 0)
        const topSubj = [...hubData.subjects].sort((a, b) => (b.minutes || 0) - (a.minutes || 0))[0];
        const hasSubjData = topSubj && (topSubj.minutes || 0) > 0;

        // Best study day (only if any day > 0)
        let bestDayKey = null;
        let bestDayMins = 0;
        Object.entries(historyMap).forEach(([k, v]) => {
            const m = Number(v) || 0;
            if (m > bestDayMins) {
                bestDayMins = m;
                bestDayKey = k;
            }
        });

        // Weekly trend: last 7d vs previous 7d
        let last7 = 0;
        let prev7 = 0;
        for (let i = 0; i < 7; i++) {
            last7 += Number(historyMap[addDaysKey(new Date(), -i)]) || 0;
            prev7 += Number(historyMap[addDaysKey(new Date(), -(i + 7))]) || 0;
        }
        let trendVal = "No prior week";
        let trendSub = `${formatMins(last7)} this week`;
        if (prev7 > 0) {
            const deltaPct = Math.round(((last7 - prev7) / prev7) * 100);
            trendVal = `${deltaPct >= 0 ? "+" : ""}${deltaPct}%`;
            trendSub = `${formatMins(last7)} vs ${formatMins(prev7)} prev 7d`;
        } else if (last7 > 0) {
            trendVal = formatMins(last7);
            trendSub = "First active week logged";
        }

        // Consistency (active days in last 30d)
        let activeDays30 = 0;
        for (let i = 0; i < 30; i++) {
            if ((Number(historyMap[addDaysKey(new Date(), -i)]) || 0) > 0) activeDays30 += 1;
        }

        const tiles = [
            {
                label: "Daily Goal Progress",
                value: `${goalPct}%`,
                sub: `${formatMins(todayMins)} of ${formatMins(goal)}`
            },
            {
                label: "Tasks Progress",
                value: taskPct !== null ? `${taskPct}%` : "No tasks",
                sub: tasks.length > 0 ? `${doneTasks} done · ${remainingTasks} left` : "Add tasks in the drawer"
            },
            {
                label: "Top Subject",
                value: hasSubjData ? topSubj.name : "No data yet",
                sub: hasSubjData ? `${formatMins(topSubj.minutes)} logged` : "Complete a session to track"
            },
            {
                label: "Best Study Day",
                value: bestDayKey ? formatMins(bestDayMins) : "No data yet",
                sub: bestDayKey || "Start a focus session"
            },
            {
                label: "Weekly Trend",
                value: trendVal,
                sub: trendSub
            },
            {
                label: "30-Day Consistency",
                value: `${activeDays30} / 30 days`,
                sub: `${Math.round((activeDays30 / 30) * 100)}% active days`
            }
        ];

        hubInsightsGrid.innerHTML = "";
        tiles.forEach((tile) => {
            const el = document.createElement("div");
            el.className = "insight-tile";
            el.innerHTML = `
                <span class="insight-label">${escapeHtml(tile.label)}</span>
                <span class="insight-value">${escapeHtml(tile.value)}</span>
                <span class="insight-sub">${escapeHtml(tile.sub)}</span>
            `;
            hubInsightsGrid.appendChild(el);
        });
    }

    function renderSubjectsAndSyllabus() {
        subjectsGrid.innerHTML = "";
        hubData.subjects.forEach((subj) => {
            const card = document.createElement("div");
            card.className = "subject-card";

            const doneCount = (subj.syllabus || []).filter((t) => t.done).length;
            const totalTopics = (subj.syllabus || []).length;
            const pct = totalTopics > 0 ? Math.round((doneCount / totalTopics) * 100) : 0;

            const head = document.createElement("div");
            head.className = "subject-card-head";
            head.innerHTML = `
                <div class="subject-title-wrap">
                    <span class="subject-dot" style="background:${subj.color}"></span>
                    <span>${escapeHtml(subj.name)}</span>
                </div>
                <span class="hub-item-sub">${formatMins(subj.minutes || 0)} · ${pct}%</span>
            `;
            if (subj.id !== "general") {
                const delSubjBtn = document.createElement("button");
                delSubjBtn.type = "button";
                delSubjBtn.className = "btn-outline-xs";
                delSubjBtn.textContent = "×";
                delSubjBtn.title = "Delete subject";
                delSubjBtn.addEventListener("click", () => {
                    hubData.subjects = hubData.subjects.filter((s) => s.id !== subj.id);
                    if (hubData.activeSubjectId === subj.id) hubData.activeSubjectId = "general";
                    saveHubData();
                    renderActiveSubjectUI();
                    renderSubjectsAndSyllabus();
                    renderAnalytics();
                });
                head.appendChild(delSubjBtn);
            }

            const progTrack = document.createElement("div");
            progTrack.className = "hub-progress-track";
            progTrack.innerHTML = `<div class="hub-progress-fill" style="width:${pct}%;background:${subj.color}"></div>`;

            const list = document.createElement("ul");
            list.className = "syllabus-list";
            (subj.syllabus || []).forEach((topic) => {
                const li = document.createElement("li");
                li.className = topic.done ? "syllabus-item done" : "syllabus-item";
                const cb = document.createElement("input");
                cb.type = "checkbox";
                cb.checked = topic.done;
                cb.addEventListener("change", () => {
                    topic.done = cb.checked;
                    saveHubData();
                    renderSubjectsAndSyllabus();
                });
                const span = document.createElement("span");
                span.textContent = topic.title;
                li.appendChild(cb);
                li.appendChild(span);
                list.appendChild(li);
            });

            const addTopicForm = document.createElement("form");
            addTopicForm.className = "hub-inline-form";
            addTopicForm.style.marginBottom = "0";
            addTopicForm.innerHTML = `<input type="text" class="form-control" placeholder="Add syllabus topic..." maxlength="60" required><button type="submit" class="btn-outline-xs">+</button>`;
            addTopicForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const input = addTopicForm.querySelector("input");
                const title = input.value.trim();
                if (!title) return;
                subj.syllabus = subj.syllabus || [];
                subj.syllabus.push({ id: `${Date.now()}`, title, done: false });
                saveHubData();
                renderSubjectsAndSyllabus();
            });

            card.appendChild(head);
            card.appendChild(progTrack);
            card.appendChild(list);
            card.appendChild(addTopicForm);
            subjectsGrid.appendChild(card);
        });
    }

    function renderExamsAndRevisions() {
        const todayKey = getDateKey();
        examsList.innerHTML = "";
        const sortedExams = [...hubData.exams].sort((a, b) => a.date.localeCompare(b.date));
        sortedExams.forEach((ex) => {
            const subj = hubData.subjects.find((s) => s.id === ex.subjectId)?.name || "General";
            const diffDays = Math.ceil((new Date(`${ex.date}T00:00:00`) - new Date(`${todayKey}T00:00:00`)) / 86400000);
            const badgeText = diffDays === 0 ? "Today" : diffDays > 0 ? `${diffDays}d left` : "Past";

            const item = document.createElement("div");
            item.className = "hub-list-item";
            item.innerHTML = `
                <div class="hub-item-main">
                    <span class="hub-item-title">${escapeHtml(ex.title)}</span>
                    <span class="hub-item-sub">${escapeHtml(subj)} · ${ex.date}</span>
                </div>
            `;
            const actions = document.createElement("div");
            actions.className = "hub-item-actions";
            actions.innerHTML = `<span class="countdown-pill">${badgeText}</span>`;
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn-outline-xs";
            delBtn.textContent = "×";
            delBtn.addEventListener("click", () => {
                hubData.exams = hubData.exams.filter((x) => x.id !== ex.id);
                saveHubData();
                renderExamsAndRevisions();
                renderHudBadges();
            });
            actions.appendChild(delBtn);
            item.appendChild(actions);
            examsList.appendChild(item);
        });

        revisionList.innerHTML = "";
        const sortedRev = [...hubData.revisions].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
        sortedRev.forEach((rev) => {
            const subj = hubData.subjects.find((s) => s.id === rev.subjectId)?.name || "General";
            const isDue = rev.dueDate <= todayKey;
            const item = document.createElement("div");
            item.className = "hub-list-item";
            item.innerHTML = `
                <div class="hub-item-main">
                    <span class="hub-item-title">${escapeHtml(rev.topic)}</span>
                    <span class="hub-item-sub">${escapeHtml(subj)} · ${isDue ? "Due now" : `Due ${rev.dueDate}`} (interval ${rev.interval}d)</span>
                </div>
            `;
            const actions = document.createElement("div");
            actions.className = "hub-item-actions";
            const doneBtn = document.createElement("button");
            doneBtn.type = "button";
            doneBtn.className = "btn-outline-xs";
            doneBtn.textContent = "Revised";
            doneBtn.addEventListener("click", () => {
                const nextInterval = rev.interval === 1 ? 3 : rev.interval === 3 ? 7 : rev.interval === 7 ? 14 : 30;
                rev.interval = nextInterval;
                rev.dueDate = addDaysKey(new Date(), nextInterval);
                saveHubData();
                renderExamsAndRevisions();
            });
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn-outline-xs";
            delBtn.textContent = "×";
            delBtn.addEventListener("click", () => {
                hubData.revisions = hubData.revisions.filter((r) => r.id !== rev.id);
                saveHubData();
                renderExamsAndRevisions();
            });
            actions.appendChild(doneBtn);
            actions.appendChild(delBtn);
            item.appendChild(actions);
            revisionList.appendChild(item);
        });
    }

    function renderTimetableAndCalendar() {
        timetableList.innerHTML = "";
        const sortedTt = [...hubData.timetable].sort((a, b) => a.start.localeCompare(b.start));
        sortedTt.forEach((blk) => {
            const subj = hubData.subjects.find((s) => s.id === blk.subjectId)?.name || "General";
            const item = document.createElement("div");
            item.className = blk.done ? "hub-list-item done" : "hub-list-item";
            item.innerHTML = `
                <div class="hub-item-main">
                    <span class="hub-item-title">${escapeHtml(blk.title)}</span>
                    <span class="hub-item-sub">${blk.start} – ${blk.end} · ${escapeHtml(subj)}</span>
                </div>
            `;
            const actions = document.createElement("div");
            actions.className = "hub-item-actions";
            const toggleBtn = document.createElement("button");
            toggleBtn.type = "button";
            toggleBtn.className = "btn-outline-xs";
            toggleBtn.textContent = blk.done ? "Undo" : "Done";
            toggleBtn.addEventListener("click", () => {
                blk.done = !blk.done;
                saveHubData();
                renderTimetableAndCalendar();
            });
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn-outline-xs";
            delBtn.textContent = "×";
            delBtn.addEventListener("click", () => {
                hubData.timetable = hubData.timetable.filter((t) => t.id !== blk.id);
                saveHubData();
                renderTimetableAndCalendar();
            });
            actions.appendChild(toggleBtn);
            actions.appendChild(delBtn);
            item.appendChild(actions);
            timetableList.appendChild(item);
        });

        // Calendar grid
        const year = calViewDate.getFullYear();
        const month = calViewDate.getMonth();
        calMonthLabel.textContent = calViewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        calendarGrid.innerHTML = "";
        for (let i = 0; i < firstDay; i++) {
            const spacer = document.createElement("span");
            calendarGrid.appendChild(spacer);
        }
        for (let day = 1; day <= daysInMonth; day++) {
            const d = new Date(year, month, day);
            const key = getDateKey(d);
            const hasPlans = Array.isArray(hubData.calendarPlans[key]) && hubData.calendarPlans[key].length > 0;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "cal-day-btn";
            if (key === calSelectedKey) btn.classList.add("selected");
            if (hasPlans) btn.classList.add("has-plan");
            btn.textContent = String(day);
            btn.addEventListener("click", () => {
                calSelectedKey = key;
                renderTimetableAndCalendar();
            });
            calendarGrid.appendChild(btn);
        }

        calSelectedLabel.textContent = `Plans for ${calSelectedKey}`;
        calPlanList.innerHTML = "";
        const plans = hubData.calendarPlans[calSelectedKey] || [];
        plans.forEach((pl) => {
            const item = document.createElement("div");
            item.className = pl.done ? "hub-list-item done" : "hub-list-item";
            item.innerHTML = `<span class="hub-item-title">${escapeHtml(pl.text)}</span>`;
            const actions = document.createElement("div");
            actions.className = "hub-item-actions";
            const doneBtn = document.createElement("button");
            doneBtn.type = "button";
            doneBtn.className = "btn-outline-xs";
            doneBtn.textContent = pl.done ? "Undo" : "Done";
            doneBtn.addEventListener("click", () => {
                pl.done = !pl.done;
                saveHubData();
                renderTimetableAndCalendar();
            });
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn-outline-xs";
            delBtn.textContent = "×";
            delBtn.addEventListener("click", () => {
                hubData.calendarPlans[calSelectedKey] = plans.filter((p) => p.id !== pl.id);
                saveHubData();
                renderTimetableAndCalendar();
            });
            actions.appendChild(doneBtn);
            actions.appendChild(delBtn);
            item.appendChild(actions);
            calPlanList.appendChild(item);
        });
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, (ch) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
        }[ch]));
    }

    function openHub(tabName) {
        renderActiveSubjectUI();
        renderAnalytics();
        renderSubjectsAndSyllabus();
        renderExamsAndRevisions();
        renderTimetableAndCalendar();
        if (tabName) {
            hubTabBtns.forEach((b) => {
                const active = b.dataset.hubTab === tabName;
                b.classList.toggle("active", active);
                b.setAttribute("aria-selected", String(active));
            });
            hubPanels.forEach((p) => {
                const active = p.id === `hub-panel-${tabName}`;
                p.classList.toggle("active", active);
                p.hidden = !active;
            });
        }
        hubModal.hidden = false;
    }

    function closeHub() {
        hubModal.hidden = true;
    }

    // Event bindings
    hubToggleBtn.addEventListener("click", () => openHub());
    closeHubBtn.addEventListener("click", closeHub);
    hubBackdrop.addEventListener("click", closeHub);

    hubTabBtns.forEach((btn) => {
        btn.addEventListener("click", () => openHub(btn.dataset.hubTab));
    });

    subjectPillBtn.addEventListener("click", () => {
        const willOpen = subjectMenu.hidden;
        subjectMenu.hidden = !willOpen;
        subjectPillBtn.setAttribute("aria-expanded", String(willOpen));
    });

    document.addEventListener("click", (e) => {
        if (!subjectMenu.hidden && !e.target.closest(".subject-menu-wrap")) {
            subjectMenu.hidden = true;
            subjectPillBtn.setAttribute("aria-expanded", "false");
        }
    });

    dailyGoalInput.addEventListener("change", () => {
        const val = Math.min(720, Math.max(15, parseInt(dailyGoalInput.value, 10) || 240));
        hubData.dailyGoalMinutes = val;
        saveHubData();
        renderAnalytics();
        window.StudyHubOnGoalChange?.();
    });

    segBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            analyticsRange = btn.dataset.analyticsRange;
            segBtns.forEach((b) => b.classList.toggle("active", b === btn));
            renderAnalytics();
        });
    });

    subjectForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = newSubjectName.value.trim();
        if (!name) return;
        hubData.subjects.push({
            id: `subj-${Date.now()}`,
            name,
            color: newSubjectColor.value || "#6fcf97",
            minutes: 0,
            syllabus: []
        });
        newSubjectName.value = "";
        saveHubData();
        renderActiveSubjectUI();
        renderSubjectsAndSyllabus();
    });

    examForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = examTitleInput.value.trim();
        const date = examDateInput.value;
        if (!title || !date) return;
        hubData.exams.push({
            id: `ex-${Date.now()}`,
            title,
            subjectId: examSubjectSelect.value || "general",
            date
        });
        examTitleInput.value = "";
        saveHubData();
        renderExamsAndRevisions();
        renderHudBadges();
    });

    revisionForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const topic = revisionTopicInput.value.trim();
        const interval = parseInt(revisionIntervalSelect.value, 10) || 1;
        if (!topic) return;
        hubData.revisions.push({
            id: `rev-${Date.now()}`,
            topic,
            subjectId: revisionSubjectSelect.value || "general",
            interval,
            dueDate: addDaysKey(new Date(), interval)
        });
        revisionTopicInput.value = "";
        saveHubData();
        renderExamsAndRevisions();
    });

    timetableForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = ttTitleInput.value.trim();
        const start = ttStartInput.value;
        const end = ttEndInput.value;

        if (!title) {
            ttErrorEl.textContent = "Please enter a study block title.";
            ttErrorEl.classList.remove("hidden");
            return;
        }
        if (!start || !end) {
            ttErrorEl.textContent = "Please choose both start and end times.";
            ttErrorEl.classList.remove("hidden");
            return;
        }
        if (end <= start) {
            ttErrorEl.textContent = "End time must be later than start time.";
            ttErrorEl.classList.remove("hidden");
            return;
        }

        ttErrorEl.textContent = "";
        ttErrorEl.classList.add("hidden");

        hubData.timetable.push({
            id: `tt-${Date.now()}`,
            start,
            end,
            title,
            subjectId: ttSubjectSelect.value || "general",
            done: false
        });
        ttTitleInput.value = "";
        saveHubData();
        renderTimetableAndCalendar();
    });

    // Safe month navigation anchored to day 1 (prevents overflow on 29th/30th/31st)
    calPrevBtn.addEventListener("click", () => {
        calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() - 1, 1);
        renderTimetableAndCalendar();
    });

    calNextBtn.addEventListener("click", () => {
        calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + 1, 1);
        renderTimetableAndCalendar();
    });

    calPlanForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = calPlanInput.value.trim();
        if (!text) return;
        hubData.calendarPlans[calSelectedKey] = hubData.calendarPlans[calSelectedKey] || [];
        hubData.calendarPlans[calSelectedKey].push({ id: `cp-${Date.now()}`, text, done: false });
        calPlanInput.value = "";
        saveHubData();
        renderTimetableAndCalendar();
    });

    // Public bridge for app.js
    window.StudyHub = {
        open: openHub,
        close: closeHub,
        isOpen: () => !hubModal.hidden,
        getDailyGoalMinutes: () => hubData.dailyGoalMinutes || 240,
        getActiveSubjectId: () => hubData.activeSubjectId || "general",
        reload: () => {
            hubData = loadHubData();
            renderActiveSubjectUI();
            renderHudBadges();
            if (!hubModal.hidden) {
                renderAnalytics();
                renderSubjectsAndSyllabus();
                renderExamsAndRevisions();
                renderTimetableAndCalendar();
            }
        },
        recordSessionMinutes: (minutes) => {
            const subj = getActiveSubject();
            subj.minutes = (subj.minutes || 0) + minutes;
            saveHubData();
            renderActiveSubjectUI();
            renderHudBadges();
            if (!hubModal.hidden) {
                renderAnalytics();
                renderSubjectsAndSyllabus();
            }
        }
    };

    renderActiveSubjectUI();
    renderHudBadges();
})();
