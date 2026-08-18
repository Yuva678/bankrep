import { mistakeService } from '../data/mistakeService.js';
import { getQuestionById } from '../data/questions/index.js';
import { createStatWidget, createCard } from '../components.js';

export function renderMistakesList(container) {
    const stats = mistakeService.getDashboardStats();
    const mistakes = mistakeService.getMistakes();

    let subjectBreakdownHtml = '';
    const subkeys = Object.keys(stats.dueBySubject);
    if (subkeys.length === 0) {
        subjectBreakdownHtml = `<div class="text-sm text-muted">No pending revisions.</div>`;
    } else {
        subkeys.forEach(k => {
            subjectBreakdownHtml += `
                <div class="flex justify-between text-sm mb-1">
                    <span>${k}</span>
                    <span class="font-bold">${stats.dueBySubject[k]}</span>
                </div>
            `;
        });
    }

    let listHtml = '';
    if (mistakes.length === 0) {
        listHtml = `<div class="text-center text-muted mt-8">No mistakes saved yet. Keep practicing!</div>`;
    } else {
        mistakes.forEach(m => {
            const q = getQuestionById(m.questionId);
            if (!q) return;

            const date = new Date(m.savedAt).toLocaleDateString();
            const dueStr = m.nextReviewAt <= Date.now() ? '<span class="text-red font-bold">Due Now</span>' : new Date(m.nextReviewAt).toLocaleDateString();
            const attemptsCount = mistakeService.getIncorrectAttemptsCount(q.id);
            const repeatedBadge = attemptsCount >= 3 ? `<span class="badge badge-warning ml-2">⚠️ Repeated (${attemptsCount})</span>` : '';

            let statusColor = 'bg-tertiary';
            if (m.revisionStatus === 'improved') statusColor = 'badge-success';
            if (m.revisionStatus === 'needs_practice') statusColor = 'badge-danger';
            if (m.revisionStatus === 'reviewing') statusColor = 'badge-info';
            
            listHtml += `
                <div class="card mt-4">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <span class="badge ${statusColor} text-xs uppercase">${m.revisionStatus}</span>
                            ${repeatedBadge}
                        </div>
                        <div class="text-xs text-muted">Saved: ${date}</div>
                    </div>
                    <h4 class="font-bold mb-1">${q.subject} - ${q.topic}</h4>
                    <p class="text-sm mb-4 line-clamp-2">${q.question}</p>
                    
                    <div class="flex justify-between items-center text-sm border-t pt-3">
                        <div>
                            <span class="font-bold text-muted">Reason:</span> ${m.reason}
                        </div>
                        <div>
                            <span class="font-bold text-muted">Next Review:</span> ${dueStr}
                        </div>
                    </div>
                </div>
            `;
        });
    }

    const html = `
        <div class="view-header">
            <h2 class="view-title">Mistake Book</h2>
            <p class="view-subtitle mt-1">Review and learn from your mistakes.</p>
        </div>
        
        <div class="split-layout mt-4">
            <div class="split-col main-col">
                <div class="stats-grid mb-6">
                    ${createStatWidget('Total Mistakes', stats.totalMistakes.toString(), 'alert-circle', 'Saved so far')}
                    ${createStatWidget('Due for Revision', stats.dueCount.toString(), 'clock', 'Questions to review', true)}
                    ${createStatWidget('Revision Accuracy', stats.revisionAccuracy + '%', 'target', 'Performance')}
                </div>
                
                <div class="flex justify-between items-center mb-4">
                    <h3 class="section-title mb-0">Saved Mistakes</h3>
                    <div class="flex gap-2">
                        <select class="form-control" style="width: auto; padding: 0.25rem;">
                            <option>All Subjects</option>
                        </select>
                        <select class="form-control" style="width: auto; padding: 0.25rem;">
                            <option>All Statuses</option>
                        </select>
                    </div>
                </div>
                
                ${listHtml}
            </div>
            
            <div class="split-col side-col">
                ${createCard(`
                    <h3 class="font-bold mb-4 border-b pb-2">Due by Subject</h3>
                    ${subjectBreakdownHtml}
                    ${stats.dueCount > 0 ? `
                        <button class="btn btn-primary w-full mt-4" onclick="window.location.hash='mistakes/revision'">Start Revision</button>
                    ` : `
                        <button class="btn btn-primary w-full mt-4" disabled>All Caught Up</button>
                    `}
                `)}
            </div>
        </div>
    `;

    container.innerHTML = html;
    if (window.lucide) window.lucide.createIcons();
}
