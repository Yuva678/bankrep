import { cbtService } from '../data/cbtService.js';
import { getQuestionById } from '../data/questions/index.js';
import { createCard } from '../components.js';
import { mistakeService } from '../data/mistakeService.js';

export function renderTestResult(container, sessionId) {
    const session = cbtService.getCBTResult(sessionId);
    if (!session) {
        container.innerHTML = `<div class="error">CBT Result not found.</div>`;
        return;
    }

    const res = session.result;
    
    const minutes = Math.floor(session.timeSpent / 60000);
    const seconds = Math.floor((session.timeSpent % 60000) / 1000);
    const timeStr = `${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;

    let sectionsHtml = '';
    res.sections.forEach(s => {
        sectionsHtml += `
            <div class="mb-4">
                <div class="flex justify-between items-center mb-1">
                    <span class="font-bold">${s.name}</span>
                    <span class="font-bold">${s.correct} / ${s.total}</span>
                </div>
                <div class="text-sm text-muted">Marks: ${s.marks}</div>
            </div>
        `;
    });

    let topicsHtml = '';
    res.topics.forEach(p => {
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
                <div class="${className}">${opt}</div>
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
                    <span class="font-bold text-muted text-sm">Question ${idx + 1} • ${q.subject}</span>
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
            <button class="icon-btn back-btn" onclick="window.location.hash='tests/history'">
                <i data-lucide="arrow-left"></i>
            </button>
            <div>
                <h2 class="view-title">Result: ${session.testName}</h2>
                ${session.autoSubmitted ? '<div class="text-sm text-orange font-bold mt-1">Submitted automatically (Time Expired)</div>' : ''}
            </div>
        </div>
        
        <div class="split-layout mt-4">
            <div class="split-col main-col">
                ${createCard(`
                    <div class="flex items-center justify-around mb-6">
                        <div class="text-center">
                            <div class="text-5xl font-bold text-blue mb-2">${res.marks}</div>
                            <div class="text-muted">SCORE</div>
                        </div>
                        <div class="text-center border-l pl-8">
                            <div class="text-3xl font-bold mb-2">${res.accuracy}%</div>
                            <div class="text-muted">Accuracy</div>
                        </div>
                    </div>
                    
                    <div class="grid grid-cols-4 gap-4 mt-6 text-center border-t pt-6">
                        <div>
                            <div class="text-xl font-bold text-green">${res.correct}</div>
                            <div class="text-sm text-muted">Correct</div>
                        </div>
                        <div>
                            <div class="text-xl font-bold text-red">${res.wrong}</div>
                            <div class="text-sm text-muted">Wrong</div>
                        </div>
                        <div>
                            <div class="text-xl font-bold">${res.skipped}</div>
                            <div class="text-sm text-muted">Skipped</div>
                        </div>
                        <div>
                            <div class="text-xl font-bold">${timeStr}</div>
                            <div class="text-sm text-muted">Time</div>
                        </div>
                    </div>
                `)}

                <h3 class="section-title mt-6">Question Review</h3>
                ${reviewHtml}
            </div>
            
            <div class="split-col side-col">
                ${createCard(`
                    <h3 class="font-bold mb-4 border-b pb-2">Section Performance</h3>
                    ${sectionsHtml}
                `)}
                
                ${createCard(`
                    <h3 class="font-bold mb-4 border-b pb-2">Topic Analysis</h3>
                    ${topicsHtml}
                    <div class="text-xs text-muted mt-4">Topics with < 70% accuracy need attention.</div>
                `, 'mt-4')}
            </div>
        </div>
    `;

    container.innerHTML = html;
    
    container.querySelectorAll('.save-mistake-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const qid = btn.getAttribute('data-qid');
            
            const reason = prompt("Enter mistake reason (e.g. concept, calculation, misread):", "concept");
            if (reason) {
                mistakeService.saveMistake(qid, 'cbt', sessionId, reason, "");
                btn.parentElement.innerHTML = `<span class="badge badge-success"><i data-lucide="check"></i> Saved to Mistakes</span>`;
                if (window.lucide) window.lucide.createIcons();
            }
        });
    });

    if (window.lucide) window.lucide.createIcons();
}
