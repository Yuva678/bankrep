import { storageService } from './storageService.js';
import { PLANNER_CONFIG } from './plannerConfig.js';
import { practiceService } from './practiceService.js';
import { cbtService } from './cbtService.js';
import { mistakeService } from './mistakeService.js';
import { analyticsService } from './analyticsService.js';
import { recommendationService } from './recommendationService.js';
import { store } from './store.js';

const TASKS_KEY = 'bankprep_planner_tasks';
const GOALS_KEY = 'bankprep_planner_goals';
const SESSIONS_KEY = 'bankprep_study_sessions';
const SETTINGS_KEY = 'bankprep_planner_settings';

class PlannerService {
    constructor() {
        this.tasks = storageService.getItem(TASKS_KEY, []);
        this.goals = storageService.getItem(GOALS_KEY, []);
        this.sessions = storageService.getItem(SESSIONS_KEY, []);
        this.settings = storageService.getItem(SETTINGS_KEY, {
            dailyQuestions: PLANNER_CONFIG.defaultDailyQuestions,
            dailyMinutes: PLANNER_CONFIG.defaultDailyMinutes,
            dailyRevision: PLANNER_CONFIG.defaultDailyRevision,
            weeklyQuestions: PLANNER_CONFIG.defaultWeeklyQuestions,
            weeklyMinutes: PLANNER_CONFIG.defaultWeeklyMinutes,
            weeklyRevision: PLANNER_CONFIG.defaultWeeklyRevision,
            weeklyCBTs: PLANNER_CONFIG.defaultWeeklyCBTs
        });
        
        // Ensure defaults if missing
        this._initDefaultGoals();
    }

    saveTasks() { storageService.setItem(TASKS_KEY, this.tasks); }
    saveGoals() { storageService.setItem(GOALS_KEY, this.goals); }
    saveSessions() { storageService.setItem(SESSIONS_KEY, this.sessions); }
    saveSettings() { storageService.setItem(SETTINGS_KEY, this.settings); }

    // --- UTILS ---
    _getStartOfWeek(dateObj = new Date()) {
        const d = new Date(dateObj);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is sunday
        const start = new Date(d.setDate(diff));
        start.setHours(0,0,0,0);
        return start;
    }
    
    _getStartOfMonth(dateObj = new Date()) {
        const d = new Date(dateObj);
        d.setDate(1);
        d.setHours(0,0,0,0);
        return d;
    }
    
    _getDateString(dateObj = new Date()) {
        return `${dateObj.getFullYear()}-${String(dateObj.getMonth()+1).padStart(2,'0')}-${String(dateObj.getDate()).padStart(2,'0')}`;
    }

    // --- SETTINGS ---
    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        this.saveSettings();
        this._initDefaultGoals(true); // Re-init goals with new settings if needed
    }

    // --- GOALS ---
    _initDefaultGoals(force = false) {
        const currentWeekStr = this._getDateString(this._getStartOfWeek());
        const currentMonthStr = this._getDateString(this._getStartOfMonth());
        
        const hasWeekly = this.goals.some(g => g.period === currentWeekStr && g.periodType === 'week');
        const hasMonthly = this.goals.some(g => g.period === currentMonthStr && g.periodType === 'month');
        
        if (!hasWeekly || force) {
            // Remove existing auto weekly goals for this week to avoid duplicates if force=true
            if (force) {
                this.goals = this.goals.filter(g => !(g.period === currentWeekStr && g.periodType === 'week' && g.tracking === 'automatic'));
            }
            this.createGoal('questions', 'automatic', `Solve ${this.settings.weeklyQuestions} questions`, this.settings.weeklyQuestions, 'week', currentWeekStr);
            this.createGoal('study', 'automatic', `Study ${Math.round(this.settings.weeklyMinutes/60)} hours`, this.settings.weeklyMinutes, 'week', currentWeekStr);
            this.createGoal('cbt', 'automatic', `Complete ${this.settings.weeklyCBTs} CBTs`, this.settings.weeklyCBTs, 'week', currentWeekStr);
            this.createGoal('revision', 'automatic', `Revise ${this.settings.weeklyRevision} questions`, this.settings.weeklyRevision, 'week', currentWeekStr);
        }
        
        if (!hasMonthly || force) {
            if (force) {
                this.goals = this.goals.filter(g => !(g.period === currentMonthStr && g.periodType === 'month' && g.tracking === 'automatic'));
            }
            this.createGoal('questions', 'automatic', `Solve ${this.settings.weeklyQuestions * 4} questions`, this.settings.weeklyQuestions * 4, 'month', currentMonthStr);
            this.createGoal('study', 'automatic', `Study ${Math.round((this.settings.weeklyMinutes * 4)/60)} hours`, this.settings.weeklyMinutes * 4, 'month', currentMonthStr);
            this.createGoal('cbt', 'automatic', `Complete ${this.settings.weeklyCBTs * 4} CBTs`, this.settings.weeklyCBTs * 4, 'month', currentMonthStr);
            this.createGoal('revision', 'automatic', `Revise ${this.settings.weeklyRevision * 4} questions`, this.settings.weeklyRevision * 4, 'month', currentMonthStr);
        }
    }

    createGoal(type, tracking, title, target, periodType, periodStr) {
        const goal = {
            id: `goal-${Date.now()}-${Math.floor(Math.random()*1000)}`,
            type, // questions, study, cbt, revision, custom
            tracking, // automatic, manual
            title,
            target,
            periodType, // week, month
            period: periodStr, // e.g. "2026-08-17"
            completed: false, // only for manual
        };
        this.goals.push(goal);
        this.saveGoals();
        return goal;
    }
    
    toggleManualGoal(id) {
        const goal = this.goals.find(g => g.id === id);
        if (goal && goal.tracking === 'manual') {
            goal.completed = !goal.completed;
            this.saveGoals();
        }
    }
    
    getWeeklyGoals(dateStr) {
        const d = new Date(dateStr);
        const weekStart = this._getDateString(this._getStartOfWeek(d));
        const weekGoals = this.goals.filter(g => g.periodType === 'week' && g.period === weekStart);
        
        return weekGoals.map(g => this._enrichGoalProgress(g, this._getStartOfWeek(d).getTime(), this._getStartOfWeek(d).getTime() + 7*24*60*60*1000 - 1));
    }
    
    getMonthlyGoals(dateStr) {
        const d = new Date(dateStr);
        const monthStart = this._getDateString(this._getStartOfMonth(d));
        const monthGoals = this.goals.filter(g => g.periodType === 'month' && g.period === monthStart);
        
        const nextMonth = new Date(this._getStartOfMonth(d));
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        
        return monthGoals.map(g => this._enrichGoalProgress(g, this._getStartOfMonth(d).getTime(), nextMonth.getTime() - 1));
    }
    
    _enrichGoalProgress(goal, startTime, endTime) {
        if (goal.tracking === 'manual') return { ...goal, current: goal.completed ? goal.target : 0 };
        
        let current = 0;
        
        if (goal.type === 'questions') {
            const attempts = mistakeService.attempts.filter(a => a.attemptedAt >= startTime && a.attemptedAt <= endTime && (a.source === 'practice' || a.source === 'cbt'));
            current = attempts.length;
        } else if (goal.type === 'revision') {
            const attempts = mistakeService.attempts.filter(a => a.attemptedAt >= startTime && a.attemptedAt <= endTime && a.source === 'revision');
            current = attempts.length;
        } else if (goal.type === 'cbt') {
            const cbts = cbtService.history.filter(h => h.completedAt >= startTime && h.completedAt <= endTime);
            current = cbts.length;
        } else if (goal.type === 'study') {
            const sess = this.sessions.filter(s => s.endedAt && s.endedAt >= startTime && s.endedAt <= endTime);
            const totalMs = sess.reduce((acc, s) => acc + (s.endedAt - s.startedAt - s.totalPausedMs), 0);
            current = Math.round(totalMs / 60000);
        }
        
        return {
            ...goal,
            current
        };
    }

    // --- TASKS ---
    createTask(taskData) {
        const task = {
            id: `task-${Date.now()}-${Math.floor(Math.random()*1000)}`,
            date: taskData.date || this._getDateString(),
            type: taskData.type, // practice, revision, cbt, study, custom
            title: taskData.title,
            target: taskData.target || {}, // e.g. { questions: 20 }
            priority: taskData.priority || 'Normal',
            completed: false, // For manual or simple tracking, but usually we calculate dynamic completion
            completedAt: null,
            source: taskData.source || 'manual', // manual, generated
            linkedAction: taskData.linkedAction || null, // { type: 'practice-topic', subjectId, topicId }
            linkedId: taskData.linkedId || null // e.g., session ID when it was executed to prevent double counting if needed
        };
        this.tasks.push(task);
        this.saveTasks();
        return task;
    }
    
    updateTask(id, updates) {
        const idx = this.tasks.findIndex(t => t.id === id);
        if (idx !== -1) {
            this.tasks[idx] = { ...this.tasks[idx], ...updates };
            this.saveTasks();
        }
    }
    
    deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasks();
    }
    
    rescheduleTask(id, newDateStr) {
        this.updateTask(id, { date: newDateStr });
    }
    
    toggleManualTaskCompletion(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task && !task.linkedAction) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? Date.now() : null;
            this.saveTasks();
        }
    }

    getTasksForDate(dateStr) {
        const tasks = this.tasks.filter(t => t.date === dateStr);
        return tasks.map(t => this._enrichTaskProgress(t));
    }
    
    getTasksForWeek(dateStr) {
        const d = new Date(dateStr);
        const weekStart = this._getStartOfWeek(d);
        const weekEnd = new Date(weekStart.getTime() + 7*24*60*60*1000 - 1);
        
        const tasks = this.tasks.filter(t => {
            const taskDate = new Date(t.date);
            return taskDate >= weekStart && taskDate <= weekEnd;
        });
        return tasks.map(t => this._enrichTaskProgress(t));
    }

    _enrichTaskProgress(task) {
        // If it's not a linked task, just return its manual state
        if (!task.linkedAction) {
            return { ...task, progress: task.completed ? task.target?.questions || task.target?.minutes || 1 : 0 };
        }

        // To link accurately without complex cross-referencing, we check activity ON THE DAY of the task.
        // It's a heuristic: "Did you do Practice Percentage today?"
        const taskDate = new Date(task.date);
        taskDate.setHours(0,0,0,0);
        const startMs = taskDate.getTime();
        const endMs = startMs + 86400000;
        
        let progress = 0;
        let isComplete = task.completed;
        let completedAt = task.completedAt;

        if (task.linkedAction.type === 'practice-topic') {
            const attempts = mistakeService.attempts.filter(a => 
                a.source === 'practice' && 
                a.attemptedAt >= startMs && 
                a.attemptedAt <= endMs
            );
            // Count attempts matching the specific topic
            // We need to fetch question data to know topic. This is synchronously a bit heavy if there are thousands, but ok for now.
            // A better way is practiceService logs subject/topic in attempt directly, but for now we look up.
            let topicAttempts = 0;
            // Hacky workaround if we can't reliably lookup synchronously in this loop
            // For now just count all practice attempts, or we rely on practice session history.
            const pSessions = practiceService.history.filter(s => 
                s.completedAt >= startMs && s.completedAt <= endMs &&
                s.config.subject === task.linkedAction.subjectId &&
                s.config.topic === task.linkedAction.topicId
            );
            pSessions.forEach(s => topicAttempts += s.result.totalQuestions);
            progress = topicAttempts;
            if (task.target.questions && progress >= task.target.questions && !isComplete) {
                isComplete = true;
                completedAt = pSessions[pSessions.length-1]?.completedAt || Date.now();
                this.updateTask(task.id, { completed: true, completedAt }); // Persist completion
            }
        } 
        else if (task.linkedAction.type === 'revision') {
            const attempts = mistakeService.attempts.filter(a => 
                a.source === 'revision' && 
                a.attemptedAt >= startMs && 
                a.attemptedAt <= endMs
            );
            progress = attempts.length;
            if (task.target.questions && progress >= task.target.questions && !isComplete) {
                isComplete = true;
                completedAt = Date.now();
                this.updateTask(task.id, { completed: true, completedAt });
            }
        }
        else if (task.linkedAction.type === 'cbt') {
            const cbts = cbtService.history.filter(h => 
                h.completedAt >= startMs && 
                h.completedAt <= endMs && 
                h.testId === task.linkedAction.testId
            );
            progress = cbts.length;
            if (progress >= 1 && !isComplete) {
                isComplete = true;
                completedAt = cbts[0].completedAt;
                this.updateTask(task.id, { completed: true, completedAt });
            }
        }
        else if (task.linkedAction.type === 'study') {
            const sess = this.sessions.filter(s => 
                s.endedAt && 
                s.startedAt >= startMs && s.startedAt <= endMs &&
                s.subjectId === task.linkedAction.subjectId
            );
            const totalMs = sess.reduce((acc, s) => acc + (s.endedAt - s.startedAt - s.totalPausedMs), 0);
            progress = Math.round(totalMs / 60000);
            if (task.target.minutes && progress >= task.target.minutes && !isComplete) {
                isComplete = true;
                completedAt = Date.now();
                this.updateTask(task.id, { completed: true, completedAt });
            }
        }

        return {
            ...task,
            progress,
            completed: isComplete,
            completedAt
        };
    }

    // --- PLAN GENERATION ---
    generateDailyPlan(dateStr) {
        const existingTasks = this.getTasksForDate(dateStr);
        if (existingTasks.length > 0) return existingTasks; // Already planned
        
        const recommendations = recommendationService.getRecommendations();
        const suggestedTasks = [];
        let allocatedMinutes = 0;
        
        // Always suggest revision if due
        const due = mistakeService.getDueRevisions();
        if (due.length > 0 && allocatedMinutes < this.settings.dailyMinutes) {
            const revQ = Math.min(due.length, this.settings.dailyRevision);
            suggestedTasks.push({
                date: dateStr,
                type: 'revision',
                title: 'Revise Mistakes',
                target: { questions: revQ },
                priority: 'Urgent',
                source: 'generated',
                linkedAction: { type: 'revision' }
            });
            allocatedMinutes += Math.round(revQ * 1.5); // Assume 1.5 min per revision
        }
        
        // Loop recommendations
        for (const r of recommendations) {
            if (allocatedMinutes >= this.settings.dailyMinutes || suggestedTasks.length >= PLANNER_CONFIG.maxDailyTasks) break;
            
            if (r.type === 'revision') continue; // Handled above
            
            if (r.type === 'practice' || r.type === 'baseline') {
                const targetQ = 15;
                suggestedTasks.push({
                    date: dateStr,
                    type: 'practice',
                    title: `Practice ${r.title}`,
                    target: { questions: targetQ },
                    priority: 'High',
                    source: 'generated',
                    linkedAction: { type: 'practice-topic', subjectId: r.subjectId, topicId: r.topicId }
                });
                allocatedMinutes += Math.round(targetQ * 1.5);
            }
        }
        
        // If still room, suggest a general study session for roadmap
        if (allocatedMinutes < this.settings.dailyMinutes - 15) {
            const roadmap = store.getRoadmap();
            if (roadmap) {
                const phase = roadmap.phases.find(p => p.id === roadmap.currentPhaseId);
                if (phase && phase.milestones.length > 0) {
                    const activeMilestone = phase.milestones.find(m => m.status === 'in-progress') || phase.milestones[0];
                    if (activeMilestone) {
                        const mins = Math.max(15, this.settings.dailyMinutes - allocatedMinutes);
                        suggestedTasks.push({
                            date: dateStr,
                            type: 'study',
                            title: `Study ${activeMilestone.title}`,
                            target: { minutes: mins },
                            priority: 'Normal',
                            source: 'generated',
                            linkedAction: { type: 'study', subjectId: activeMilestone.subjectId }
                        });
                    }
                }
            }
        }

        return suggestedTasks;
    }
    
    acceptGeneratedPlan(tasks) {
        tasks.forEach(t => this.createTask(t));
    }

    // --- STUDY TIMER ---
    startStudySession(subjectId, topicId) {
        const active = this.getActiveStudySession();
        if (active) return active;
        
        const session = {
            id: `study-${Date.now()}-${Math.floor(Math.random()*1000)}`,
            date: this._getDateString(),
            subjectId,
            topicId,
            status: 'running',
            startedAt: Date.now(),
            pausedAt: null,
            totalPausedMs: 0,
            endedAt: null,
            source: 'manual'
        };
        this.sessions.push(session);
        this.saveSessions();
        return session;
    }

    getActiveStudySession() {
        return this.sessions.find(s => s.status === 'running' || s.status === 'paused');
    }

    pauseStudySession() {
        const s = this.getActiveStudySession();
        if (s && s.status === 'running') {
            s.status = 'paused';
            s.pausedAt = Date.now();
            this.saveSessions();
        }
        return s;
    }

    resumeStudySession() {
        const s = this.getActiveStudySession();
        if (s && s.status === 'paused') {
            s.status = 'running';
            s.totalPausedMs += (Date.now() - s.pausedAt);
            s.pausedAt = null;
            this.saveSessions();
        }
        return s;
    }

    finishStudySession() {
        const s = this.getActiveStudySession();
        if (s) {
            if (s.status === 'paused') {
                s.totalPausedMs += (Date.now() - s.pausedAt);
            }
            s.status = 'completed';
            s.endedAt = Date.now();
            s.durationMinutes = Math.round((s.endedAt - s.startedAt - s.totalPausedMs) / 60000);
            this.saveSessions();
        }
        return s;
    }
    
    getStudySessionActiveMs() {
        const s = this.getActiveStudySession();
        if (!s) return 0;
        if (s.status === 'paused') {
            return s.pausedAt - s.startedAt - s.totalPausedMs;
        }
        return Date.now() - s.startedAt - s.totalPausedMs;
    }

}

export const plannerService = new PlannerService();
