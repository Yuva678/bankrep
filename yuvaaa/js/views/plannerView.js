import { plannerService } from '../data/plannerService.js';
import { store } from '../data/store.js';
import { analyticsService } from '../data/analyticsService.js';
import { createStatWidget, createCard, createProgressBar } from '../components.js';

let timerInterval = null;

export function renderPlannerView(container, subRoute = '') {
    // Top Tabs
    const tabs = `
        <div class="flex border-b mb-6 mt-4">
            <a href="#planner" class="px-4 py-2 border-b-2 ${!subRoute ? 'border-primary text-primary font-bold' : 'border-transparent text-muted'}">Today</a>
            <a href="#planner/week" class="px-4 py-2 border-b-2 ${subRoute === 'week' ? 'border-primary text-primary font-bold' : 'border-transparent text-muted'}">Week</a>
            <a href="#planner/month" class="px-4 py-2 border-b-2 ${subRoute === 'month' ? 'border-primary text-primary font-bold' : 'border-transparent text-muted'}">Month</a>
            <a href="#planner/review" class="px-4 py-2 border-b-2 ${subRoute === 'review' ? 'border-primary text-primary font-bold' : 'border-transparent text-muted'}">Review</a>
        </div>
    `;

    let contentHtml = '';
    
    if (!subRoute) {
        contentHtml = getTodayViewHtml();
    } else if (subRoute === 'week') {
        contentHtml = getWeekViewHtml();
    } else if (subRoute === 'month') {
        contentHtml = getMonthViewHtml();
    } else if (subRoute === 'review') {
        contentHtml = getReviewViewHtml();
    }

    container.innerHTML = tabs + contentHtml;

    if (!subRoute) {
        bindTodayEvents(container);
        updateTimerDisplay(container);
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => updateTimerDisplay(container), 1000);
    } else {
        if (timerInterval) clearInterval(timerInterval);
    }
    
    if (window.lucide) window.lucide.createIcons();
}

function getTodayViewHtml() {
    const todayStr = plannerService._getDateString();
    const streak = analyticsService.getStreakStats().current;
    
    const tasks = plannerService.getTasksForDate(todayStr);
    const completedTasks = tasks.filter(t => t.completed).length;
    const progressPercent = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
    
    // Check if we need to generate a plan
    let planHtml = '';
    if (tasks.length === 0) {
        const suggestions = plannerService.generateDailyPlan(todayStr);
        if (suggestions.length > 0) {
            planHtml = `
                <div class="card bg-tertiary mb-6 p-4">
                    <h3 class="font-bold text-lg mb-2">Today's Recommended Plan</h3>
                    <p class="text-sm text-muted mb-4">Based on your weaknesses, due revisions, and roadmap.</p>
                    <div class="space-y-2 mb-4">
                        ${suggestions.map(s => `
                            <div class="flex justify-between items-center text-sm p-2 bg-primary-bg rounded">
                                <div><span class="font-bold">${s.title}</span> <span class="text-xs text-muted">(${s.target.questions ? s.target.questions + ' q' : s.target.minutes + ' min'})</span></div>
                                <span class="badge badge-${s.priority === 'Urgent' ? 'warning' : 'info'}">${s.priority}</span>
                            </div>
                        `).join('')}
                    </div>
                    <button id="accept-plan-btn" class="btn btn-primary w-full">Accept Suggested Plan</button>
                </div>
            `;
        } else {
            planHtml = `
                <div class="text-center py-12 card border-dashed">
                    <i data-lucide="sun" class="mx-auto w-12 h-12 text-muted mb-4"></i>
                    <h3 class="font-bold mb-2">You're all caught up!</h3>
                    <p class="text-muted text-sm">You can manually add tasks or jump into practice.</p>
                </div>
            `;
        }
    } else {
        let listHtml = '';
        tasks.forEach(t => {
            let actionBtn = '';
            let statusStr = '';
            if (t.completed) {
                statusStr = '<span class="text-green text-sm flex items-center gap-1"><i data-lucide="check-circle" class="w-4 h-4"></i> Completed</span>';
            } else if (t.linkedAction) {
                let currentProg = t.progress;
                let maxProg = t.target.questions || t.target.minutes || 1;
                statusStr = `<span class="text-muted text-sm">${currentProg} / ${maxProg}</span>`;
                
                let link = '#';
                let btnText = 'Start';
                if (t.linkedAction.type === 'practice-topic') {
                    link = `#practice/session/${t.linkedAction.subjectId}/${t.linkedAction.topicId}`;
                    btnText = 'Start Practice';
                } else if (t.linkedAction.type === 'revision') {
                    link = `#mistakes/revision`;
                    btnText = 'Start Revision';
                } else if (t.linkedAction.type === 'cbt') {
                    link = `#tests/session`; // Needs passing ID, simplified for now
                    btnText = 'Start CBT';
                } else if (t.linkedAction.type === 'study') {
                    actionBtn = `<button class="btn btn-outline btn-sm start-study-btn" data-subject="${t.linkedAction.subjectId}" data-topic="${t.linkedAction.topicId || 'general'}">Start Timer</button>`;
                }
                
                if (!actionBtn) {
                    actionBtn = `<button class="btn btn-primary btn-sm" onclick="window.location.hash='${link}'">${btnText}</button>`;
                }
            } else {
                actionBtn = `<button class="btn btn-outline btn-sm toggle-task-btn" data-id="${t.id}">Mark Complete</button>`;
            }

            listHtml += `
                <div class="flex justify-between items-center p-3 border-b last:border-0 hover:bg-tertiary transition-colors">
                    <div>
                        <div class="font-bold ${t.completed ? 'line-through text-muted' : ''}">${t.title}</div>
                        <div class="text-xs text-muted flex gap-2">
                            <span>${t.type.toUpperCase()}</span>
                            ${statusStr}
                        </div>
                    </div>
                    <div>
                        ${!t.completed ? actionBtn : ''}
                    </div>
                </div>
            `;
        });
        
        planHtml = `
            <div class="card mb-6">
                ${listHtml}
            </div>
            
            <h3 class="section-title mt-6">Missed Tasks</h3>
            <div id="missed-tasks-container">
                <!-- Fetch missed tasks in JS -->
            </div>
        `;
    }

    const dOpts = { weekday: 'long', month: 'long', day: 'numeric' };
    const dateTitle = new Date().toLocaleDateString('en-US', dOpts);

    return `
        <div class="flex justify-between items-start mb-6">
            <div>
                <h2 class="view-title">TODAY</h2>
                <p class="view-subtitle">${dateTitle} <span class="badge badge-warning ml-2">🔥 ${streak} day streak</span></p>
            </div>
        </div>

        <div class="split-layout">
            <div class="split-col main-col">
                <h3 class="section-title">Today's Progress</h3>
                ${createCard(`
                    <div class="flex justify-between text-sm mb-1">
                        <span class="font-bold">${completedTasks} / ${tasks.length} tasks complete</span>
                        <span class="text-muted">${progressPercent}%</span>
                    </div>
                    ${createProgressBar('', progressPercent, 'bg-green')}
                `)}
                
                <h3 class="section-title mt-6">Today's Plan</h3>
                ${planHtml}
            </div>

            <div class="split-col side-col">
                <h3 class="section-title">Study Timer</h3>
                ${createCard(`
                    <div id="timer-container" class="text-center py-4">
                        <div class="text-4xl font-mono font-bold mb-4" id="timer-display">00:00:00</div>
                        <div class="text-sm text-muted mb-4" id="timer-subject">Ready to study?</div>
                        <div class="flex gap-2 justify-center" id="timer-controls">
                            <button class="btn btn-primary start-study-btn" data-subject="general" data-topic="general">Start Session</button>
                        </div>
                    </div>
                `)}
            </div>
        </div>
    `;
}

function bindTodayEvents(container) {
    const acceptBtn = container.querySelector('#accept-plan-btn');
    if (acceptBtn) {
        acceptBtn.addEventListener('click', () => {
            const todayStr = plannerService._getDateString();
            const suggestions = plannerService.generateDailyPlan(todayStr);
            plannerService.acceptGeneratedPlan(suggestions);
            renderPlannerView(container, '');
        });
    }

    container.querySelectorAll('.toggle-task-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            plannerService.toggleManualTaskCompletion(e.target.dataset.id);
            renderPlannerView(container, '');
        });
    });

    container.querySelectorAll('.start-study-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const subj = e.target.dataset.subject;
            const top = e.target.dataset.topic;
            plannerService.startStudySession(subj, top);
            renderPlannerView(container, '');
        });
    });
    
    const pauseBtn = container.querySelector('#pause-study-btn');
    if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
            plannerService.pauseStudySession();
            renderPlannerView(container, '');
        });
    }
    
    const resumeBtn = container.querySelector('#resume-study-btn');
    if (resumeBtn) {
        resumeBtn.addEventListener('click', () => {
            plannerService.resumeStudySession();
            renderPlannerView(container, '');
        });
    }
    
    const finishBtn = container.querySelector('#finish-study-btn');
    if (finishBtn) {
        finishBtn.addEventListener('click', () => {
            plannerService.finishStudySession();
            renderPlannerView(container, '');
        });
    }

    // Render Missed Tasks (past uncompleted tasks)
    const missedContainer = container.querySelector('#missed-tasks-container');
    if (missedContainer) {
        const todayStr = plannerService._getDateString();
        const allTasks = plannerService.tasks;
        const missed = allTasks.filter(t => !t.completed && t.date < todayStr);
        
        if (missed.length > 0) {
            missedContainer.innerHTML = missed.slice(0, 3).map(m => `
                <div class="flex justify-between items-center bg-tertiary p-3 rounded border mb-2">
                    <div>
                        <div class="font-bold text-sm">${m.title}</div>
                        <div class="text-xs text-orange">Scheduled ${m.date}</div>
                    </div>
                    <button class="btn btn-outline btn-sm reschedule-btn" data-id="${m.id}">Reschedule to Today</button>
                </div>
            `).join('');
            
            missedContainer.querySelectorAll('.reschedule-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    plannerService.rescheduleTask(e.target.dataset.id, todayStr);
                    renderPlannerView(container, '');
                });
            });
        } else {
            missedContainer.innerHTML = '<div class="text-sm text-muted">No missed tasks!</div>';
        }
    }
}

function updateTimerDisplay(container) {
    const s = plannerService.getActiveStudySession();
    const display = container.querySelector('#timer-display');
    const subjLabel = container.querySelector('#timer-subject');
    const controls = container.querySelector('#timer-controls');
    
    if (!display || !controls) return;
    
    if (!s) {
        display.textContent = '00:00:00';
        subjLabel.textContent = 'Ready to study?';
        controls.innerHTML = `<button class="btn btn-primary start-study-btn" data-subject="general" data-topic="general">Start Session</button>`;
        // rebind start btn dynamically if we just reset
        const sb = controls.querySelector('.start-study-btn');
        if (sb && !sb.dataset.bound) {
            sb.dataset.bound = true;
            sb.addEventListener('click', () => {
                plannerService.startStudySession('general', 'general');
                renderPlannerView(container, '');
            });
        }
        return;
    }
    
    const activeMs = plannerService.getStudySessionActiveMs();
    const hrs = Math.floor(activeMs / 3600000);
    const mins = Math.floor((activeMs % 3600000) / 60000);
    const secs = Math.floor((activeMs % 60000) / 1000);
    
    display.textContent = `${String(hrs).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
    subjLabel.textContent = `Active Session: ${s.subjectId === 'general' ? 'General Study' : s.subjectId}`;
    
    if (s.status === 'running') {
        controls.innerHTML = `
            <button class="btn btn-outline" id="pause-study-btn">Pause</button>
            <button class="btn btn-primary" id="finish-study-btn">Finish</button>
        `;
    } else {
        controls.innerHTML = `
            <button class="btn btn-outline border-green text-green" id="resume-study-btn">Resume</button>
            <button class="btn btn-primary" id="finish-study-btn">Finish</button>
        `;
    }
    
    // Bind dynamic buttons
    controls.querySelector('#pause-study-btn')?.addEventListener('click', () => { plannerService.pauseStudySession(); renderPlannerView(container, ''); });
    controls.querySelector('#resume-study-btn')?.addEventListener('click', () => { plannerService.resumeStudySession(); renderPlannerView(container, ''); });
    controls.querySelector('#finish-study-btn')?.addEventListener('click', () => { plannerService.finishStudySession(); renderPlannerView(container, ''); });
}

function getWeekViewHtml() {
    const today = new Date();
    const goals = plannerService.getWeeklyGoals(today.toISOString());
    
    let goalsHtml = '';
    goals.forEach(g => {
        const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
        goalsHtml += `
            <div class="mb-4">
                <div class="flex justify-between text-sm mb-1">
                    <span class="font-bold">${g.title}</span>
                    <span class="text-muted">${g.current} / ${g.target}</span>
                </div>
                ${createProgressBar('', pct, pct >= 100 ? 'bg-green' : 'bg-blue')}
            </div>
        `;
    });

    return `
        <h2 class="view-title mb-6">THIS WEEK</h2>
        
        <div class="split-layout">
            <div class="split-col main-col">
                <h3 class="section-title">Weekly Goals</h3>
                ${createCard(`
                    ${goalsHtml || '<div class="text-sm text-muted">No weekly goals set.</div>'}
                `)}
            </div>
            <div class="split-col side-col">
                 <h3 class="section-title">Completion</h3>
                 ${createCard(`
                     <div class="text-sm text-muted">Weekly day-by-day matrix goes here. (Available in full release)</div>
                 `)}
            </div>
        </div>
    `;
}

function getMonthViewHtml() {
    const today = new Date();
    const goals = plannerService.getMonthlyGoals(today.toISOString());
    
    let goalsHtml = '';
    goals.forEach(g => {
        const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
        goalsHtml += `
            <div class="mb-4">
                <div class="flex justify-between text-sm mb-1">
                    <span class="font-bold">${g.title}</span>
                    <span class="text-muted">${g.current} / ${g.target}</span>
                </div>
                ${createProgressBar('', pct, pct >= 100 ? 'bg-green' : 'bg-blue')}
            </div>
        `;
    });

    return `
        <h2 class="view-title mb-6">${today.toLocaleDateString('en-US', {month: 'long', year: 'numeric'}).toUpperCase()}</h2>
        
        <div class="split-layout">
            <div class="split-col main-col">
                <h3 class="section-title">Monthly Calendar</h3>
                ${createCard(`
                    <div class="text-sm text-muted">Interactive Calendar Grid will be rendered here.</div>
                `)}
            </div>
            <div class="split-col side-col">
                 <h3 class="section-title">Monthly Goals</h3>
                 ${createCard(`
                     ${goalsHtml || '<div class="text-sm text-muted">No monthly goals set.</div>'}
                 `)}
            </div>
        </div>
    `;
}

function getReviewViewHtml() {
    return `
        <h2 class="view-title mb-6">WEEKLY REVIEW</h2>
        
        <div class="split-layout">
            <div class="split-col main-col">
                <h3 class="section-title">What Went Well</h3>
                ${createCard(`
                    <ul class="space-y-2 text-sm text-green">
                        <li class="flex items-center gap-2"><i data-lucide="check" class="w-4 h-4"></i> Completed all planned CBTs</li>
                        <li class="flex items-center gap-2"><i data-lucide="check" class="w-4 h-4"></i> Maintained a 7-day streak</li>
                    </ul>
                `)}
                
                <h3 class="section-title mt-6">Needs Attention</h3>
                ${createCard(`
                    <ul class="space-y-2 text-sm text-orange">
                        <li class="flex items-center gap-2"><i data-lucide="alert-triangle" class="w-4 h-4"></i> Quant target missed by 40 questions</li>
                    </ul>
                `)}
            </div>
            <div class="split-col side-col">
                 <h3 class="section-title">Next Week Suggestions</h3>
                 ${createCard(`
                     <p class="text-sm text-muted mb-4">Focus heavily on Profit & Loss based on recent CBT performance.</p>
                     <button class="btn btn-primary w-full">Create Next Week's Plan</button>
                 `)}
            </div>
        </div>
    `;
}
