import { practiceService } from '../data/practiceService.js';
import { getQuestionById } from '../data/questions/index.js';
import { createCard } from '../components.js';
import { mistakeService } from '../data/mistakeService.js';

export function renderPracticeResult(container, sessionId) {
    const session = practiceService.getSessionById(sessionId);
    if (!session) {
        container.innerHTML = `<div class="error">Session not found.</div>`;
        return;
    }

    const res = session.result;
    
    const minutes = Math.floor(session.timeSpent / 60000);
    const seconds = Math.floor((session.timeSpent % 60000) / 1000);
    const timeStr = `${minutes}m ${seconds}s`;

    let topicsHtml = '';
    res.performance.forEach(p => {
        topicsHtml += `
            <div class="flex justify-between items-center mb-2">
                <span>${p.topic}</span>
                <span class="font-bold ${p.accuracy > 70 ? 'text-green' : 'text-orange'}">${p.accuracy}%</span>
            </div>
        `;
    });

    let reviewHtml = '';
    session.answers.forEach((ans, idx) => {
        const q = getQuestionById(ans.questionId);
        if (!q) return;

        const isCorrect = ans.correct;
        const isSkipped = ans.selectedAnswer === null;
        
        let statusBadge = '';
        if (isSkipped) statusBadge = '<span class="badge badge-default">Skipped</span>';
        else if (isCorrect) statusBadge = '<span class="badge badge-success">Correct</span>';
        else statusBadge = '<span class="badge badge-danger">Wrong</span>';

        let optionsHtml = '';
        q.options.forEach((opt, optIdx) => {
            let className = 'option-review ';
            if (optIdx === q.correctAnswer) className += 'correct-opt ';
            else if (optIdx === ans.selectedAnswer && !isCorrect) className += 'wrong-opt ';
            
            optionsHtml += `
                <div class="${className}">
                    ${opt}
                </div>
            `;
        });

        let saveMistakeHtml = '';
        if (!isCorrect && !isSkipped) {
            const isSaved = mistakeService.isQuestionSaved(q.id);
            if (isSaved) {
                saveMistakeHtml = `
                    <div class="mt-4 border-t pt-4">
                        <span class="badge badge-success"><i data-lucide="check"></i> Saved to Mistakes</span>
                    </div>
                `;
            } else {
                saveMistakeHtml = `
                    <div class="mt-4 border-t pt-4">
                        <button class="btn btn-outline btn-sm save-mistake-btn" data-qid="${q.id}">Save to Mistakes</button>
                    </div>
                `;
            }
        }

        reviewHtml += `
            <div class="card mt-4 review-card">
                <div class="flex justify-between mb-2">
                    <span class="font-bold">Question ${idx + 1}</span>
                    ${statusBadge}
                </div>
                <div class="mb-4">${q.question}</div>
                <div class="mb-4">${optionsHtml}</div>
                <div class="explanation bg-tertiary p-4 rounded">
                    <span class="font-bold">Explanation:</span><br/>
                    ${q.explanation}
                </div>
                ${saveMistakeHtml}
            </div>
        `;
    });

    const html = `
        <div class="view-header with-back">
            <button class="icon-btn back-btn" onclick="window.location.hash='practice/history'">
                <i data-lucide="arrow-left"></i>
            </button>
            <div>
                <h2 class="view-title">Practice Result</h2>
                <div class="text-sm text-muted mt-1">Session ID: ${session.id}</div>
            </div>
        </div>
        
        <div class="split-layout mt-4">
            <div class="split-col main-col">
                ${createCard(`
                    <div class="text-center">
                        <div class="text-4xl font-bold text-blue mb-2">${res.accuracy}%</div>
                        <div class="text-muted">Accuracy</div>
                    </div>
                    <div class="grid grid-cols-2 gap-4 mt-6 text-center">
                        <div>
                            <div class="text-xl font-bold">${res.correct} / ${res.totalQuestions}</div>
                            <div class="text-sm text-muted">Correct</div>
                        </div>
                        <div>
                            <div class="text-xl font-bold">${res.marks}</div>
                            <div class="text-sm text-muted">Marks</div>
                        </div>
                        <div>
                            <div class="text-xl font-bold">${res.wrong}</div>
                            <div class="text-sm text-muted">Wrong</div>
                        </div>
                        <div>
                            <div class="text-xl font-bold">${timeStr}</div>
                            <div class="text-sm text-muted">Time Spent</div>
                        </div>
                    </div>
                `)}

                <h3 class="section-title mt-6">Review Questions</h3>
                ${reviewHtml}
            </div>
            
            <div class="split-col side-col">
                ${createCard(`
                    <h3 class="font-bold mb-4">Topic Performance</h3>
                    ${topicsHtml}
                `)}
            </div>
        </div>
    `;

    container.innerHTML = html;

    container.querySelectorAll('.save-mistake-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const qid = btn.getAttribute('data-qid');
            
            const reason = prompt("Enter mistake reason (e.g. concept, calculation, misread):", "concept");
            if (reason) {
                mistakeService.saveMistake(qid, 'practice', sessionId, reason, "");
                btn.parentElement.innerHTML = `<span class="badge badge-success"><i data-lucide="check"></i> Saved to Mistakes</span>`;
                if (window.lucide) window.lucide.createIcons();
            }
        });
    });

    if (window.lucide) window.lucide.createIcons();
}
