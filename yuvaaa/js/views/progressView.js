import { analyticsService } from '../data/analyticsService.js';
import { recommendationService } from '../data/recommendationService.js';
import { createStatWidget, createCard, createBadge } from '../components.js';
import { store } from '../data/store.js';

export function renderProgressView(container) {
    const overallStats = analyticsService.getOverallStats();
    
    if (overallStats.totalAttempts === 0) {
        container.innerHTML = `
            <div class="view-header">
                <h2 class="view-title">Progress Analytics</h2>
            </div>
            <div class="card mt-8 text-center py-12">
                <i data-lucide="bar-chart-2" class="mx-auto w-12 h-12 text-muted mb-4"></i>
                <h3 class="text-xl font-bold mb-2">Your progress is just getting started.</h3>
                <p class="text-muted mb-6 max-w-md mx-auto">Complete your first practice session to unlock accuracy trends, topic analysis, recommendations, and study streaks.</p>
                <button class="btn btn-primary" onclick="window.location.hash='practice'">Start Practicing</button>
            </div>
        `;
        if (window.lucide) window.lucide.createIcons();
        return;
    }

    const streakStats = analyticsService.getStreakStats();
    const subjectStats = analyticsService.getSubjectStats();
    const topicStats = analyticsService.getTopicStats();
    const recs = recommendationService.getRecommendations();

    // Recommendations
    let recsHtml = '';
    recs.forEach((r, idx) => {
        recsHtml += `
            <div class="flex justify-between items-center bg-tertiary p-3 rounded mb-2">
                <div>
                    <div class="font-bold">${idx + 1}. ${r.title}</div>
                    <div class="text-xs text-muted">${r.reason}</div>
                </div>
                <button class="btn btn-outline btn-sm" onclick="window.location.hash='${r.type === 'revision' ? 'mistakes/revision' : `topic/${r.topicId}`}'">${r.actionText}</button>
            </div>
        `;
    });

    // Accuracy Trend (CSS Bars)
    const trendData = analyticsService.getAccuracyTrend();
    let trendHtml = '';
    if (trendData.length > 0) {
        const maxAcc = 100;
        let barsHtml = '';
        trendData.forEach(d => {
            const h = (d.accuracy / maxAcc) * 100;
            barsHtml += `
                <div class="flex flex-col items-center">
                    <div class="w-8 bg-tertiary rounded-t relative" style="height: 120px;">
                        <div class="absolute bottom-0 w-full bg-blue rounded-t" style="height: ${h}%;"></div>
                    </div>
                    <div class="text-xs text-muted mt-2">${d.label}</div>
                    <div class="text-xs font-bold">${d.accuracy}%</div>
                </div>
            `;
        });
        trendHtml = `<div class="flex items-end gap-4 justify-around mt-4">${barsHtml}</div>`;
    } else {
        trendHtml = `<div class="text-muted text-sm text-center">Not enough data for trend analysis.</div>`;
    }

    // Subjects Table
    let subjectsHtml = '';
    subjectStats.forEach(s => {
        let statusBadge = '';
        if (s.status === 'Strong') statusBadge = '<span class="badge badge-success">Strong</span>';
        else if (s.status === 'Good') statusBadge = '<span class="badge badge-info">Good</span>';
        else if (s.status === 'Needs Attention') statusBadge = '<span class="badge badge-warning">Needs Attention</span>';
        else statusBadge = '<span class="badge badge-default">Insufficient Data</span>';

        subjectsHtml += `
            <div class="flex justify-between items-center border-b py-3 text-sm">
                <div class="w-1/3 font-bold">${s.name}</div>
                <div class="w-1/4 text-center">${s.accuracy !== null ? s.accuracy + '%' : '-'}</div>
                <div class="w-1/4 text-center">${s.attempts}</div>
                <div class="w-1/4 text-right">${statusBadge}</div>
            </div>
        `;
    });

    const html = `
        <div class="view-header flex justify-between items-center">
            <div>
                <h2 class="view-title">Progress Analytics</h2>
                <p class="view-subtitle mt-1">Track your performance and find areas to improve.</p>
            </div>
            <div class="flex gap-2">
                <button id="export-data-btn" class="btn btn-outline btn-sm"><i data-lucide="download" class="w-4 h-4"></i> Export</button>
                <button id="import-data-btn" class="btn btn-outline btn-sm"><i data-lucide="upload" class="w-4 h-4"></i> Import</button>
                <input type="file" id="import-file-input" style="display:none;" accept=".json" />
            </div>
        </div>
        
        <div class="grid grid-cols-4 gap-4 mt-6">
            ${createStatWidget('Questions Attempted', overallStats.totalAttempts.toString(), 'check-square', `${overallStats.uniqueQuestions} unique`)}
            ${createStatWidget('Practice Accuracy', overallStats.pAccuracy !== null ? overallStats.pAccuracy + '%' : '-', 'target')}
            ${createStatWidget('CBT Average', overallStats.cAccuracy !== null ? overallStats.cAccuracy + '%' : '-', 'award')}
            ${createStatWidget('Study Streak', streakStats.current + ' days', 'zap', `Longest: ${streakStats.longest}`)}
        </div>

        <div class="split-layout mt-6">
            <div class="split-col main-col">
                <h3 class="section-title">Accuracy Trend (Weekly)</h3>
                ${createCard(trendHtml)}

                <h3 class="section-title mt-6">Subject Performance</h3>
                ${createCard(`
                    <div class="flex justify-between items-center text-xs text-muted mb-2 uppercase font-bold px-2">
                        <div class="w-1/3">Subject</div>
                        <div class="w-1/4 text-center">Accuracy</div>
                        <div class="w-1/4 text-center">Attempts</div>
                        <div class="w-1/4 text-right">Status</div>
                    </div>
                    ${subjectsHtml}
                `)}
                
                <h3 class="section-title mt-6">Recommended Next</h3>
                ${createCard(recsHtml)}
            </div>
            
            <div class="split-col side-col">
                <h3 class="section-title">Activity Breakdown</h3>
                ${createCard(`
                    <div class="flex justify-between mb-2"><span>Practice</span> <span class="font-bold">${overallStats.pAttempts}</span></div>
                    <div class="flex justify-between mb-2"><span>CBT</span> <span class="font-bold">${overallStats.cAttempts}</span></div>
                    <div class="flex justify-between mb-2"><span>Revision</span> <span class="font-bold">${overallStats.rAttempts}</span></div>
                    <div class="flex justify-between border-t pt-2 mt-2"><span>Total Attempts</span> <span class="font-bold">${overallStats.totalAttempts}</span></div>
                `)}
                
                <h3 class="section-title mt-6">Mistake Analysis</h3>
                ${createCard(`
                    <div id="mistake-analysis-container"></div>
                `)}
            </div>
        </div>
        
        <!-- Import Confirmation Modal -->
        <div id="import-modal" class="modal-backdrop hidden">
            <div class="modal-content card max-w-md mx-auto mt-24">
                <h3 class="font-bold text-xl mb-4">Replace current BankPrep data?</h3>
                <p class="text-sm text-muted mb-4">This will replace your current local progress, practice history, CBT history, mistakes and revision data. This cannot be undone unless you have an export backup.</p>
                <p class="text-sm text-muted mb-6">An automatic temporary backup will be created before replacement.</p>
                <div class="flex justify-end gap-2">
                    <button class="btn btn-outline" id="import-cancel">Cancel</button>
                    <button class="btn btn-primary bg-red border-red" id="import-confirm">Replace Data</button>
                </div>
            </div>
        </div>
    `;

    container.innerHTML = html;

    // Render Mistakes Analysis
    const mistakeAnalysis = analyticsService.getMistakeAnalytics();
    let mHtml = '';
    if (mistakeAnalysis.length === 0) {
        mHtml = '<div class="text-sm text-muted">No mistakes analyzed yet.</div>';
    } else {
        mistakeAnalysis.forEach(m => {
            mHtml += `
                <div class="mb-3">
                    <div class="flex justify-between text-sm mb-1">
                        <span>${m.reason}</span>
                        <span class="font-bold">${m.count} (${m.percentage}%)</span>
                    </div>
                    <div class="w-full bg-tertiary rounded h-2">
                        <div class="bg-orange h-2 rounded" style="width: ${m.percentage}%"></div>
                    </div>
                </div>
            `;
        });
    }
    container.querySelector('#mistake-analysis-container').innerHTML = mHtml;

    // Export Logic
    container.querySelector('#export-data-btn').addEventListener('click', () => {
        const data = {
            practiceHistory: localStorage.getItem('bankprep_practice_history'),
            mistakes: localStorage.getItem('bankprep_mistakes_v2'),
            attempts: localStorage.getItem('bankprep_question_attempts'),
            cbtHistory: localStorage.getItem('bankprep_cbt_history'),
            plannerTasks: localStorage.getItem('bankprep_planner_tasks'),
            plannerGoals: localStorage.getItem('bankprep_planner_goals'),
            studySessions: localStorage.getItem('bankprep_study_sessions'),
            plannerSettings: localStorage.getItem('bankprep_planner_settings'),
            version: '2.0',
            exportedAt: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const dateStr = new Date().toISOString().split('T')[0];
        a.download = `bankprep-progress-${dateStr}.json`;
        a.click();
    });

    // Import Logic
    const fileInput = container.querySelector('#import-file-input');
    const importModal = container.querySelector('#import-modal');
    let pendingImportData = null;

    container.querySelector('#import-data-btn').addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target.result);
                if (data.version && data.exportedAt) {
                    pendingImportData = data;
                    importModal.classList.remove('hidden');
                } else {
                    alert("Invalid backup file structure.");
                }
            } catch (err) {
                alert("Failed to parse JSON file.");
            }
        };
        reader.readAsText(file);
    });

    container.querySelector('#import-cancel').addEventListener('click', () => {
        importModal.classList.add('hidden');
        pendingImportData = null;
        fileInput.value = '';
    });

    container.querySelector('#import-confirm').addEventListener('click', () => {
        if (!pendingImportData) return;
        
        // Auto-backup current
        const currentData = {
            practiceHistory: localStorage.getItem('bankprep_practice_history'),
            mistakes: localStorage.getItem('bankprep_mistakes_v2'),
            attempts: localStorage.getItem('bankprep_question_attempts'),
            cbtHistory: localStorage.getItem('bankprep_cbt_history'),
            plannerTasks: localStorage.getItem('bankprep_planner_tasks'),
            plannerGoals: localStorage.getItem('bankprep_planner_goals'),
            studySessions: localStorage.getItem('bankprep_study_sessions'),
            plannerSettings: localStorage.getItem('bankprep_planner_settings'),
            exportedAt: new Date().toISOString()
        };
        localStorage.setItem('bankprep_auto_backup', JSON.stringify(currentData));

        // Restore
        if (pendingImportData.practiceHistory) localStorage.setItem('bankprep_practice_history', pendingImportData.practiceHistory);
        if (pendingImportData.mistakes) localStorage.setItem('bankprep_mistakes_v2', pendingImportData.mistakes);
        if (pendingImportData.attempts) localStorage.setItem('bankprep_question_attempts', pendingImportData.attempts);
        if (pendingImportData.cbtHistory) localStorage.setItem('bankprep_cbt_history', pendingImportData.cbtHistory);
        if (pendingImportData.plannerTasks) localStorage.setItem('bankprep_planner_tasks', pendingImportData.plannerTasks);
        if (pendingImportData.plannerGoals) localStorage.setItem('bankprep_planner_goals', pendingImportData.plannerGoals);
        if (pendingImportData.studySessions) localStorage.setItem('bankprep_study_sessions', pendingImportData.studySessions);
        if (pendingImportData.plannerSettings) localStorage.setItem('bankprep_planner_settings', pendingImportData.plannerSettings);

        alert("Data restored successfully. Application will reload.");
        window.location.reload();
    });

    if (window.lucide) window.lucide.createIcons();
}
