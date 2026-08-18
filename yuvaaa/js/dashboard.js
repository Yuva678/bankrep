import { store } from './data/store.js';
import { practiceService } from './data/practiceService.js';
import { cbtService } from './data/cbtService.js';
import { mistakeService } from './data/mistakeService.js';
import { analyticsService } from './data/analyticsService.js';
import { plannerService } from './data/plannerService.js';
import { createStatWidget, createCard, createProgressBar, createBadge } from './components.js';

export function renderDashboard(container) {
    const overallStats = analyticsService.getOverallStats();
    const streakStats = analyticsService.getStreakStats();
    const mistakeStats = mistakeService.getDashboardStats();
    const cbtStats = cbtService.getDashboardStats();
    
    const todayStr = plannerService._getDateString();
    const tasks = plannerService.getTasksForDate(todayStr);
    const completedTasks = tasks.filter(t => t.completed).length;
    const progressPercent = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
    
    let nextTaskHtml = '<div class="text-sm text-muted">All caught up!</div>';
    const nextTask = tasks.find(t => !t.completed);
    if (nextTask) {
        nextTaskHtml = `
            <div class="font-bold text-sm">${nextTask.title}</div>
            <div class="text-xs text-muted">${nextTask.target.questions ? nextTask.target.questions + ' questions' : (nextTask.target.minutes ? nextTask.target.minutes + ' mins' : '')}</div>
        `;
    }

    const weeklyGoals = plannerService.getWeeklyGoals(new Date().toISOString());
    const qGoal = weeklyGoals.find(g => g.type === 'questions');
    let weeklyQHtml = '<div class="text-sm text-muted">No question goal set.</div>';
    if (qGoal) {
        weeklyQHtml = `<div class="font-bold">${qGoal.current} / ${qGoal.target} questions</div>`;
    }

    const roadmapProgress = store.getSubjects().reduce((acc, s) => acc + s.progress, 0) / store.getSubjects().length;

    const html = `
        <div class="view-header">
            <h2 class="view-title">Good morning 👋</h2>
            <p class="view-subtitle mt-1 flex items-center gap-2">
                Your preparation
                <span class="badge badge-warning flex items-center gap-1"><i data-lucide="zap" class="w-3 h-3"></i> ${streakStats.current} day streak</span>
            </p>
        </div>

        <div class="grid grid-cols-3 gap-4 mt-6">
            ${createStatWidget('Questions Attempted', overallStats.totalAttempts.toString(), 'check-square')}
            ${createStatWidget('Overall Accuracy', overallStats.overallAccuracy !== null ? overallStats.overallAccuracy + '%' : '-', 'target')}
            ${createStatWidget('CBT Average', overallStats.cAccuracy !== null ? overallStats.cAccuracy + '%' : '-', 'award')}
        </div>

        <div class="split-layout mt-6">
            <div class="split-col main-col">
                <div class="grid grid-cols-2 gap-4 mb-6">
                    ${createCard(`
                        <h3 class="text-sm font-bold text-muted mb-2">TODAY</h3>
                        <div class="flex justify-between items-end mb-2">
                            <span class="font-bold">${completedTasks} / ${tasks.length} tasks</span>
                            <span class="text-sm text-muted">${progressPercent}%</span>
                        </div>
                        ${createProgressBar('', progressPercent, 'bg-green')}
                        
                        <div class="mt-4 pt-4 border-t border-dashed">
                            <div class="text-xs text-muted mb-1 uppercase">Next up:</div>
                            ${nextTaskHtml}
                        </div>
                        <button class="btn btn-outline btn-sm w-full mt-4" onclick="window.location.hash='planner'">Open Planner</button>
                    `)}
                    
                    ${createCard(`
                        <h3 class="text-sm font-bold text-muted mb-2">THIS WEEK</h3>
                        <div class="mb-4">
                            ${weeklyQHtml}
                        </div>
                        <button class="btn btn-outline btn-sm w-full mt-auto" onclick="window.location.hash='planner/week'">View Weekly Plan</button>
                    `, 'flex flex-col')}
                </div>

                <h3 class="section-title">Recent Tests</h3>
                ${createCard(`
                    <div class="task-list">
                        ${cbtStats.recentTests.map(s => {
                            const d = new Date(s.completedAt).toLocaleDateString();
                            return `
                                <div class="task-item">
                                    <div class="flex-1">
                                        <div class="font-bold">${s.testName}</div>
                                        <div class="text-xs text-muted">${d}</div>
                                    </div>
                                    <div class="text-right">
                                        <div class="font-bold ${s.result.accuracy > 70 ? 'text-green' : 'text-orange'}">${s.result.accuracy}%</div>
                                        <div class="text-xs text-muted">${s.result.marks} marks</div>
                                    </div>
                                </div>
                            `;
                        }).join('') || '<div class="text-sm text-muted">No recent tests taken.</div>'}
                    </div>
                    ${cbtStats.recentTests.length > 0 ? `<button class="btn btn-outline btn-sm w-full mt-4" onclick="window.location.hash='tests/history'">View Test History</button>` : ''}
                `)}
            </div>

            <div class="split-col side-col">
                <h3 class="section-title">Revision</h3>
                ${createCard(`
                    <div class="flex justify-between items-center mb-4">
                        <div>
                            <div class="text-xl font-bold ${mistakeStats.dueCount > 0 ? 'text-orange' : 'text-green'}">${mistakeStats.dueCount}</div>
                            <div class="text-muted text-sm">Questions Due</div>
                        </div>
                        <div>
                            <div class="text-xl font-bold text-blue">${mistakeStats.totalMistakes}</div>
                            <div class="text-muted text-sm">Mistakes Saved</div>
                        </div>
                    </div>
                    <button class="btn btn-outline btn-sm w-full" ${mistakeStats.dueCount === 0 ? 'disabled' : ''} onclick="window.location.hash='mistakes/revision'">Start Revision Session</button>
                `)}

                <h3 class="section-title mt-6">2-Year Roadmap</h3>
                ${createCard(`
                    <div class="mb-2 flex justify-between items-center">
                        <span class="text-sm font-bold">Overall Completion</span>
                        <span class="text-sm text-muted">${Math.round(roadmapProgress)}%</span>
                    </div>
                    ${createProgressBar('', roadmapProgress, 'bg-blue')}
                    <button class="btn btn-primary w-full mt-4" onclick="window.location.hash='study-plan'">View Study Plan</button>
                `)}
            </div>
        </div>
    `;

    container.innerHTML = html;
    if (window.lucide) window.lucide.createIcons();
}
