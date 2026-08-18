import { mistakeService } from '../data/mistakeService.js';
import { getQuestionById } from '../data/questions/index.js';

export function renderRevisionSession(container) {
    const due = mistakeService.getDueRevisions();
    
    if (due.length === 0) {
        container.innerHTML = `
            <div class="view-header with-back">
                <button class="icon-btn back-btn" onclick="window.location.hash='mistakes'">
                    <i data-lucide="arrow-left"></i>
                </button>
                <h2 class="view-title">Revision Session</h2>
            </div>
            <div class="text-center mt-8 text-muted">No questions due for revision right now!</div>
        `;
        if (window.lucide) window.lucide.createIcons();
        return;
    }

    let currentIndex = 0;
    const results = []; // { mistakeId, questionId, isCorrect, userAnswer }

    function renderQuestion() {
        if (currentIndex >= due.length) {
            finishSession();
            return;
        }

        const m = due[currentIndex];
        const q = getQuestionById(m.questionId);
        
        let optionsHtml = '';
        q.options.forEach((opt, idx) => {
            optionsHtml += `
                <div class="option-row" data-idx="${idx}">
                    <div class="option-circle">○</div>
                    <div class="option-text">${opt}</div>
                </div>
            `;
        });

        const html = `
            <div class="view-header flex justify-between items-center">
                <h2 class="view-title">Revision Session</h2>
                <div class="font-bold text-muted">${currentIndex + 1} / ${due.length}</div>
            </div>
            
            <div class="card mt-4 max-w-3xl mx-auto">
                <div class="text-sm font-bold text-muted mb-4 uppercase">${q.subject} • ${q.topic}</div>
                <div class="text-lg font-bold mb-6">${q.question}</div>
                
                <div id="options-container">
                    ${optionsHtml}
                </div>
                
                <div id="post-answer-area" class="hidden mt-6 pt-6 border-t">
                    <div class="explanation bg-tertiary p-4 rounded mb-4">
                        <span class="font-bold">Explanation:</span><br/>
                        ${q.explanation}
                    </div>
                    
                    <div class="flex justify-between items-center bg-secondary p-4 rounded border">
                        <div>
                            <div class="text-sm font-bold text-muted mb-1">Previous Mistake Reason:</div>
                            <div class="font-bold">${m.reason}</div>
                        </div>
                        <button id="next-btn" class="btn btn-primary">Next Question</button>
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = html;

        const optionsContainer = container.querySelector('#options-container');
        const postAnswerArea = container.querySelector('#post-answer-area');
        const nextBtn = container.querySelector('#next-btn');

        optionsContainer.querySelectorAll('.option-row').forEach(row => {
            row.addEventListener('click', () => {
                if (!postAnswerArea.classList.contains('hidden')) return; // Already answered

                const selectedIdx = parseInt(row.getAttribute('data-idx'));
                const isCorrect = selectedIdx === q.correctAnswer;
                
                // Visual feedback
                row.classList.add('selected');
                row.querySelector('.option-circle').textContent = '●';
                
                optionsContainer.querySelectorAll('.option-row').forEach(r => {
                    const idx = parseInt(r.getAttribute('data-idx'));
                    if (idx === q.correctAnswer) {
                        r.classList.add('correct-opt');
                    } else if (idx === selectedIdx && !isCorrect) {
                        r.classList.add('wrong-opt');
                    }
                });

                results.push({
                    mistakeId: m.id,
                    questionId: q.id,
                    isCorrect: isCorrect,
                    userAnswer: selectedIdx
                });

                postAnswerArea.classList.remove('hidden');
            });
        });

        nextBtn.addEventListener('click', () => {
            currentIndex++;
            renderQuestion();
        });
    }

    function finishSession() {
        mistakeService.processRevisionSession(results);
        
        let correctCount = results.filter(r => r.isCorrect).length;
        let accuracy = Math.round((correctCount / results.length) * 100);

        const html = `
            <div class="view-header">
                <h2 class="view-title">Revision Complete</h2>
            </div>
            <div class="card mt-4 max-w-xl mx-auto text-center p-8">
                <div class="text-5xl mb-4 font-bold ${accuracy >= 70 ? 'text-green' : 'text-orange'}">${accuracy}%</div>
                <div class="text-xl font-bold mb-2">${correctCount} / ${results.length} Correct</div>
                <div class="text-muted mb-8">Your revision schedule has been updated automatically.</div>
                
                <button class="btn btn-primary" onclick="window.location.hash='mistakes'">Return to Mistake Book</button>
            </div>
        `;
        container.innerHTML = html;
    }

    renderQuestion();
}
