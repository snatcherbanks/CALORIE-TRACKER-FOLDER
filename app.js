// ===========================
// CalorieFlow - App Logic
// ===========================

(function () {
    'use strict';

    // ---- Constants ----
    const STORAGE_KEYS = {
        ENTRIES: 'calorieflow_entries',
        GOAL: 'calorieflow_goal',
        QUICK_ADDS: 'calorieflow_quickadds'
    };

    const DEFAULT_GOAL = 2000;

    const DEFAULT_QUICK_ADDS = [
        { name: 'Banana', calories: 105, meal: 'snacks' },
        { name: 'Grilled Chicken', calories: 335, meal: 'lunch' },
        { name: 'Oatmeal', calories: 150, meal: 'breakfast' },
        { name: 'Scrambled Eggs', calories: 220, meal: 'breakfast' },
        { name: 'Caesar Salad', calories: 360, meal: 'lunch' },
        { name: 'Salmon Fillet', calories: 412, meal: 'dinner' },
        { name: 'Greek Yogurt', calories: 130, meal: 'snacks' },
        { name: 'Brown Rice', calories: 215, meal: 'dinner' },
        { name: 'Protein Shake', calories: 180, meal: 'snacks' },
        { name: 'Avocado Toast', calories: 280, meal: 'breakfast' },
        { name: 'Pasta Bolognese', calories: 520, meal: 'dinner' },
        { name: 'Apple', calories: 95, meal: 'snacks' }
    ];

    // ---- DOM References ----
    const dom = {
        dateDisplay: document.getElementById('date-display'),
        progressFill: document.getElementById('progress-fill'),
        progressCalories: document.getElementById('progress-calories'),
        progressRemaining: document.getElementById('progress-remaining'),
        valBreakfast: document.getElementById('val-breakfast'),
        valLunch: document.getElementById('val-lunch'),
        valDinner: document.getElementById('val-dinner'),
        valSnacks: document.getElementById('val-snacks'),
        entryForm: document.getElementById('entry-form'),
        foodName: document.getElementById('food-name'),
        foodCalories: document.getElementById('food-calories'),
        mealType: document.getElementById('meal-type'),
        quickAddGrid: document.getElementById('quick-add-grid'),
        logEntries: document.getElementById('log-entries'),
        emptyState: document.getElementById('empty-state'),
        btnSettings: document.getElementById('btn-settings'),
        goalModal: document.getElementById('goal-modal'),
        modalClose: document.getElementById('modal-close'),
        customGoal: document.getElementById('custom-goal'),
        btnSaveGoal: document.getElementById('btn-save-goal'),
        btnClearToday: document.getElementById('btn-clear-today'),
        weeklyChart: document.getElementById('weekly-chart'),
        toast: document.getElementById('toast'),
        toastMessage: document.getElementById('toast-message'),
        appHeader: document.getElementById('app-header')
    };

    // ---- State ----
    let state = {
        entries: [],
        goal: DEFAULT_GOAL,
        selectedGoal: DEFAULT_GOAL
    };

    // ---- Utility Helpers ----
    function getTodayKey() {
        return new Date().toISOString().split('T')[0];
    }

    function getDateKey(date) {
        return date.toISOString().split('T')[0];
    }

    function formatDate(date) {
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
        });
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
    }

    function getTodayEntries() {
        const today = getTodayKey();
        return state.entries.filter(e => e.date === today);
    }

    function getEntriesForDate(dateKey) {
        return state.entries.filter(e => e.date === dateKey);
    }

    function getTotalCalories(entries) {
        return entries.reduce((sum, e) => sum + e.calories, 0);
    }

    function getMealCalories(entries, meal) {
        return entries.filter(e => e.meal === meal).reduce((sum, e) => sum + e.calories, 0);
    }

    // ---- Storage ----
    function loadState() {
        try {
            const entries = localStorage.getItem(STORAGE_KEYS.ENTRIES);
            const goal = localStorage.getItem(STORAGE_KEYS.GOAL);

            state.entries = entries ? JSON.parse(entries) : [];
            state.goal = goal ? parseInt(goal, 10) : DEFAULT_GOAL;
            state.selectedGoal = state.goal;
        } catch (e) {
            console.warn('Failed to load state from localStorage:', e);
            state.entries = [];
            state.goal = DEFAULT_GOAL;
        }
    }

    function saveEntries() {
        try {
            localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(state.entries));
        } catch (e) {
            console.warn('Failed to save entries:', e);
        }
    }

    function saveGoal() {
        try {
            localStorage.setItem(STORAGE_KEYS.GOAL, state.goal.toString());
        } catch (e) {
            console.warn('Failed to save goal:', e);
        }
    }

    // ---- Toast ----
    let toastTimeout = null;
    function showToast(message) {
        dom.toastMessage.textContent = message;
        dom.toast.classList.add('show');
        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            dom.toast.classList.remove('show');
        }, 2500);
    }

    // ---- Progress Ring ----
    function updateProgressRing() {
        const todayEntries = getTodayEntries();
        const total = getTotalCalories(todayEntries);
        const circumference = 2 * Math.PI * 88; // r=88
        const percentage = Math.min(total / state.goal, 1);
        const offset = circumference - (percentage * circumference);

        dom.progressFill.style.strokeDasharray = circumference;
        dom.progressFill.style.strokeDashoffset = offset;

        // Animate counter
        animateCounter(dom.progressCalories, total);

        // Remaining
        const remaining = state.goal - total;
        if (remaining >= 0) {
            dom.progressRemaining.textContent = `${remaining.toLocaleString()} remaining`;
            dom.progressRemaining.classList.remove('over');
        } else {
            dom.progressRemaining.textContent = `${Math.abs(remaining).toLocaleString()} over goal`;
            dom.progressRemaining.classList.add('over');
        }
    }

    function animateCounter(element, target) {
        const current = parseInt(element.textContent.replace(/,/g, ''), 10) || 0;
        if (current === target) return;

        const diff = target - current;
        const duration = 600;
        const startTime = performance.now();

        function step(timestamp) {
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.round(current + diff * eased);
            element.textContent = value.toLocaleString();
            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }
        requestAnimationFrame(step);
    }

    // ---- Macro Cards ----
    function updateMacroCards() {
        const todayEntries = getTodayEntries();
        dom.valBreakfast.textContent = getMealCalories(todayEntries, 'breakfast').toLocaleString();
        dom.valLunch.textContent = getMealCalories(todayEntries, 'lunch').toLocaleString();
        dom.valDinner.textContent = getMealCalories(todayEntries, 'dinner').toLocaleString();
        dom.valSnacks.textContent = getMealCalories(todayEntries, 'snacks').toLocaleString();
    }

    // ---- Log Entries ----
    function renderLogEntries() {
        const todayEntries = getTodayEntries().sort((a, b) => b.timestamp - a.timestamp);

        if (todayEntries.length === 0) {
            dom.logEntries.innerHTML = '';
            dom.logEntries.appendChild(createEmptyState());
            return;
        }

        dom.logEntries.innerHTML = '';
        todayEntries.forEach((entry, index) => {
            const el = createLogEntryElement(entry, index);
            dom.logEntries.appendChild(el);
        });
    }

    function createEmptyState() {
        const div = document.createElement('div');
        div.className = 'empty-state';
        div.id = 'empty-state';
        div.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon">
                <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>
            </svg>
            <p>No entries yet today.</p>
            <p class="empty-sub">Start logging your meals above!</p>
        `;
        return div;
    }

    function createLogEntryElement(entry, index) {
        const div = document.createElement('div');
        div.className = 'log-entry';
        div.style.animationDelay = `${index * 0.05}s`;

        const time = new Date(entry.timestamp);
        const timeStr = time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

        div.innerHTML = `
            <div class="log-entry-dot ${entry.meal}"></div>
            <div class="log-entry-info">
                <div class="log-entry-name">${escapeHtml(entry.name)}</div>
                <div class="log-entry-meta">${entry.meal} · ${timeStr}</div>
            </div>
            <div class="log-entry-cals">${entry.calories} <span>kcal</span></div>
            <button class="log-entry-delete" data-id="${entry.id}" title="Delete entry" aria-label="Delete ${escapeHtml(entry.name)}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
            </button>
        `;

        const deleteBtn = div.querySelector('.log-entry-delete');
        deleteBtn.addEventListener('click', () => deleteEntry(entry.id));

        return div;
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ---- Add Entry ----
    function addEntry(name, calories, meal) {
        const entry = {
            id: generateId(),
            name: name.trim(),
            calories: parseInt(calories, 10),
            meal: meal,
            date: getTodayKey(),
            timestamp: Date.now()
        };

        state.entries.push(entry);
        saveEntries();
        refreshUI();
        showToast(`${entry.name} added — ${entry.calories} kcal`);
    }

    function deleteEntry(id) {
        const entry = state.entries.find(e => e.id === id);
        state.entries = state.entries.filter(e => e.id !== id);
        saveEntries();
        refreshUI();
        if (entry) {
            showToast(`${entry.name} removed`);
        }
    }

    function clearToday() {
        const today = getTodayKey();
        const count = state.entries.filter(e => e.date === today).length;
        if (count === 0) return;

        state.entries = state.entries.filter(e => e.date !== today);
        saveEntries();
        refreshUI();
        showToast(`Cleared ${count} entries`);
    }

    // ---- Quick Add ----
    function renderQuickAdds() {
        dom.quickAddGrid.innerHTML = '';
        DEFAULT_QUICK_ADDS.forEach(item => {
            const el = document.createElement('div');
            el.className = 'quick-item';
            el.innerHTML = `
                <div class="quick-item-info">
                    <span class="quick-item-name">${escapeHtml(item.name)}</span>
                    <span class="quick-item-cal">${item.calories} kcal · ${item.meal}</span>
                </div>
                <div class="quick-item-add">+</div>
            `;
            el.addEventListener('click', () => {
                addEntry(item.name, item.calories, item.meal);
            });
            dom.quickAddGrid.appendChild(el);
        });
    }

    // ---- Weekly Chart ----
    function renderWeeklyChart() {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const today = new Date();
        const todayDay = today.getDay();

        // Get last 7 days
        const weekData = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = getDateKey(d);
            const entries = getEntriesForDate(key);
            const total = getTotalCalories(entries);
            weekData.push({
                label: days[d.getDay()],
                calories: total,
                isToday: i === 0
            });
        }

        const maxCal = Math.max(...weekData.map(d => d.calories), state.goal);

        dom.weeklyChart.innerHTML = '';
        weekData.forEach(day => {
            const col = document.createElement('div');
            col.className = 'week-day';

            const barHeight = maxCal > 0 ? Math.max((day.calories / maxCal) * 100, 3) : 3;
            const isEmpty = day.calories === 0;

            col.innerHTML = `
                <div class="week-bar-container">
                    <div class="week-bar ${day.isToday ? 'today' : ''} ${isEmpty ? 'empty' : ''}" style="height: ${barHeight}%"></div>
                </div>
                <span class="week-day-cals">${day.calories > 0 ? day.calories.toLocaleString() : '—'}</span>
                <span class="week-day-label ${day.isToday ? 'today' : ''}">${day.label}</span>
            `;

            dom.weeklyChart.appendChild(col);
        });
    }

    // ---- Goal Modal ----
    function openGoalModal() {
        dom.goalModal.classList.add('active');
        state.selectedGoal = state.goal;
        updateGoalPresets();
        dom.customGoal.value = '';
    }

    function closeGoalModal() {
        dom.goalModal.classList.remove('active');
    }

    function updateGoalPresets() {
        const presets = document.querySelectorAll('.goal-preset');
        presets.forEach(p => {
            const val = parseInt(p.dataset.goal, 10);
            p.classList.toggle('active', val === state.selectedGoal);
        });
    }

    function saveGoalFromModal() {
        const customVal = dom.customGoal.value.trim();
        if (customVal) {
            const parsed = parseInt(customVal, 10);
            if (parsed >= 500 && parsed <= 10000) {
                state.goal = parsed;
            } else {
                showToast('Goal must be between 500 and 10,000');
                return;
            }
        } else {
            state.goal = state.selectedGoal;
        }

        saveGoal();
        closeGoalModal();
        refreshUI();
        showToast(`Goal set to ${state.goal.toLocaleString()} kcal`);
    }

    // ---- Refresh UI ----
    function refreshUI() {
        updateProgressRing();
        updateMacroCards();
        renderLogEntries();
        renderWeeklyChart();
    }

    // ---- Scroll Header ----
    function handleScroll() {
        dom.appHeader.classList.toggle('scrolled', window.scrollY > 10);
    }

    // ---- Event Listeners ----
    function bindEvents() {
        // Form submit
        dom.entryForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = dom.foodName.value.trim();
            const calories = dom.foodCalories.value;
            const meal = dom.mealType.value;

            if (!name || !calories) return;

            addEntry(name, parseInt(calories, 10), meal);
            dom.entryForm.reset();
            dom.foodName.focus();
        });

        // Clear today
        dom.btnClearToday.addEventListener('click', () => {
            if (getTodayEntries().length === 0) {
                showToast('Nothing to clear');
                return;
            }
            clearToday();
        });

        // Settings / Goal
        dom.btnSettings.addEventListener('click', openGoalModal);
        dom.modalClose.addEventListener('click', closeGoalModal);
        dom.goalModal.addEventListener('click', (e) => {
            if (e.target === dom.goalModal) closeGoalModal();
        });

        // Goal presets
        document.querySelectorAll('.goal-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                state.selectedGoal = parseInt(btn.dataset.goal, 10);
                updateGoalPresets();
                dom.customGoal.value = '';
            });
        });

        // Custom goal input clears presets
        dom.customGoal.addEventListener('input', () => {
            if (dom.customGoal.value) {
                document.querySelectorAll('.goal-preset').forEach(p => p.classList.remove('active'));
            } else {
                updateGoalPresets();
            }
        });

        // Save goal
        dom.btnSaveGoal.addEventListener('click', saveGoalFromModal);

        // Keyboard: Enter to save goal
        dom.customGoal.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveGoalFromModal();
            }
        });

        // Escape to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && dom.goalModal.classList.contains('active')) {
                closeGoalModal();
            }
        });

        // Scroll
        window.addEventListener('scroll', handleScroll, { passive: true });
    }

    // ---- Initialize ----
    function init() {
        // Set date display
        dom.dateDisplay.textContent = formatDate(new Date());

        // Load persisted state
        loadState();

        // Bind events
        bindEvents();

        // Render quick adds
        renderQuickAdds();

        // Initial render
        refreshUI();

        // Clean up old entries (keep last 90 days)
        cleanupOldEntries();
    }

    function cleanupOldEntries() {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 90);
        const cutoffKey = getDateKey(cutoff);

        const before = state.entries.length;
        state.entries = state.entries.filter(e => e.date >= cutoffKey);
        if (state.entries.length < before) {
            saveEntries();
        }
    }

    // Start the app
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
