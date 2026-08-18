import { practiceService } from '../data/practiceService.js';
import { store } from '../data/store.js';

export function renderPracticeSession(container) {
    const session = practiceService.getActiveSession();
    if (!session) {
        window.location.hash = 'practice';
        return;
    }

    let currentIndex = 0;
    
    function render() {
        const questionData = practiceService.getActiveSessionQuestionData(currentIndex);
        if (!questionData) return;
        
        // Build Palette
        let paletteHtml = '<div class="palette-grid">';
        session.questions.forEach((q, idx) => {
            let stateClass = q.status; // 'not_visited', 'visited', 'answered', 'marked'
            if (idx === currentIndex) stateClass += ' current';
            
            paletteHtml += `<button class="palette-btn ${stateClass}" data-idx="${idx}">${idx + 1}</button>`;
        });
        paletteHtml += '</div>';

        // Build Options
        let optionsHtml = '';
        questionData.options.forEach((opt, idx) => {
            const isSelected = questionData.userAnswer === idx;
            optionsHtml += `
                <div class="option-row ${isSelected ? 'selected' : ''}" data-idx="${idx}">
                    <div class="option-circle">${isSelected ? '●' : '○'}</div>
                    <div class="option-text">${opt}</div>
                </div>
            `;
        });

        const subjectName = store.getSubject(questionData.subject)?.name || 'Mixed Subject';
        
        const html = `
            <div class="practice-header">
                <div class="practice-title">
                    <span class="font-bold">Question ${currentIndex + 1}</span> / ${session.questions.length}
                </div>
                <button id="submit-practice-btn" class="btn btn-primary">Submit Practice</button>
            </div>
            
            <div class="split-layout mt-4">
                <div class="split-col main-col">
                    <div class="card question-card">
                        <div class="question-meta text-muted mb-4 text-sm flex justify-between">
                            <span>${subjectName} • ${questionData.subtopic}</span>
                            <button id="mark-review-btn" class="btn btn-outline btn-sm">
                                ${questionData.status === 'marked' ? 'Unmark Review' : 'Mark for Review'}
                            </button>
                        </div>
                        <div class="question-text text-lg font-bold mb-4">
                            ${questionData.question}
                        </div>
                        <div class="options-container">
                            ${optionsHtml}
                        </div>
                        
                        <div class="question-actions mt-4 flex">
                            <button id="prev-btn" class="btn btn-outline" ${currentIndex === 0 ? 'disabled' : ''}>Previous</button>
                            <button id="clear-btn" class="btn btn-outline ml-2">Clear</button>
                            <button id="next-btn" class="btn btn-primary ml-auto">${currentIndex === session.questions.length - 1 ? 'Finish' : 'Next'}</button>
                        </div>
                    </div>
                </div>

                <div class="split-col side-col">
                    <div class="card palette-card">
                        <h3 class="section-title">Questions</h3>
                        ${paletteHtml}
                        
                        <div class="palette-legend mt-4 text-sm text-muted">
                            <div class="mb-2"><span class="dot bg-success"></span> Answered</div>
                            <div class="mb-2"><span class="dot" style="background-color: var(--accent-blue);"></span> Visited</div>
                            <div class="mb-2"><span class="dot bg-warning"></span> Marked for Review</div>
                            <div class="mb-2"><span class="dot bg-default"></span> Not Visited</div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Submit Modal -->
            <div id="submit-modal" class="modal hidden">
                <div class="modal-content card">
                    <h3 class="font-bold text-lg mb-2">Submit Practice?</h3>
                    <p class="mb-4 text-muted">You are about to submit your practice session.</p>
                    <div id="submit-stats" class="mb-4"></div>
                    <div class="flex gap-2 justify-end">
                        <button id="cancel-submit-btn" class="btn btn-outline">Continue Practice</button>
                        <button id="confirm-submit-btn" class="btn btn-primary">Submit</button>
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = html;

        // Attach Handlers
        container.querySelectorAll('.option-row').forEach(row => {
            row.addEventListener('click', () => {
                const idx = parseInt(row.getAttribute('data-idx'));
                practiceService.updateQuestionState(currentIndex, { userAnswer: idx, status: 'answered' });
                render();
            });
        });

        container.querySelector('#mark-review-btn').addEventListener('click', () => {
            const currentStatus = practiceService.getActiveSessionQuestionData(currentIndex).status;
            const newStatus = currentStatus === 'marked' ? (practiceService.getActiveSessionQuestionData(currentIndex).userAnswer !== null ? 'answered' : 'visited') : 'marked';
            practiceService.updateQuestionState(currentIndex, { status: newStatus });
            render();
        });

        container.querySelector('#prev-btn').addEventListener('click', () => {
            if (currentIndex > 0) { 
                currentIndex--; 
                markVisited(currentIndex);
                render(); 
            }
        });

        container.querySelector('#next-btn').addEventListener('click', () => {
            if (currentIndex < session.questions.length - 1) { 
                currentIndex++; 
                markVisited(currentIndex);
                render(); 
            }
            else { showSubmitModal(); }
        });

        container.querySelector('#clear-btn').addEventListener('click', () => {
            practiceService.updateQuestionState(currentIndex, { userAnswer: null, status: 'visited' });
            render();
        });

        container.querySelectorAll('.palette-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                currentIndex = parseInt(btn.getAttribute('data-idx'));
                markVisited(currentIndex);
                render();
            });
        });

        container.querySelector('#submit-practice-btn').addEventListener('click', showSubmitModal);
        container.querySelector('#cancel-submit-btn').addEventListener('click', hideSubmitModal);
        
        container.querySelector('#confirm-submit-btn').addEventListener('click', () => {
            const result = practiceService.submitSession();
            window.location.hash = 'practice/result/' + result.id;
        });
        
        if (window.lucide) window.lucide.createIcons();
    }
    
    function markVisited(idx) {
        const q = practiceService.getActiveSessionQuestionData(idx);
        if (q.status === 'not_visited') {
            practiceService.updateQuestionState(idx, { status: 'visited' });
        }
    }

    function showSubmitModal() {
        let answered = 0;
        session.questions.forEach(q => { if (q.userAnswer !== null) answered++; });
        
        container.querySelector('#submit-stats').innerHTML = `
            <div>Total: ${session.questions.length}</div>
            <div class="text-green">Answered: ${answered}</div>
            <div class="text-orange">Skipped: ${session.questions.length - answered}</div>
        `;
        container.querySelector('#submit-modal').classList.remove('hidden');
    }

    function hideSubmitModal() {
        container.querySelector('#submit-modal').classList.add('hidden');
    }

    render();
}
