import { cbtService } from '../data/cbtService.js';
import { getTestConfigById } from '../data/testConfig.js';

export function renderTestSession(container) {
    const session = cbtService.getActiveCBTSession();
    
    // If auto-submitted during getActiveCBTSession (due to time expiry)
    if (!session || session.status === 'completed') {
        const h = cbtService.history[0]; // grab the auto-submitted one
        window.location.hash = h ? 'tests/result/' + h.id : 'tests';
        return;
    }

    const config = getTestConfigById(session.testId);
    let timerInterval = null;

    // Build Section Mappings
    const sectionIds = config.sections.map(s => s.id);
    let currentSectionId = session.questions[session.currentQuestionIndex].sectionId;

    function render() {
        const currentIndex = session.currentQuestionIndex;
        const questionData = cbtService.getQuestionData(currentIndex);
        
        if (!questionData) return;

        // Build Sections Bar
        let sectionsHtml = '<div class="cbt-sections-bar">';
        config.sections.forEach(sec => {
            const isActive = sec.id === currentSectionId;
            let answeredCount = 0;
            session.questions.forEach(q => {
                if (q.sectionId === sec.id && q.userAnswer !== null) answeredCount++;
            });
            
            sectionsHtml += `
                <button class="cbt-section-tab ${isActive ? 'active' : ''}" data-secid="${sec.id}">
                    <span class="font-bold">${sec.name}</span>
                    <span class="text-sm ml-2 badge ${answeredCount === sec.questionCount ? 'badge-success' : 'badge-default'}">${answeredCount}/${sec.questionCount}</span>
                </button>
            `;
        });
        sectionsHtml += '</div>';

        // Build Palette for Current Section
        let paletteHtml = '<div class="palette-grid">';
        let sectionQIndexStart = session.questions.findIndex(q => q.sectionId === currentSectionId);
        
        session.questions.forEach((q, idx) => {
            if (q.sectionId === currentSectionId) {
                let stateClass = q.status; // 'not_visited', 'visited', 'answered', 'marked'
                if (q.userAnswer !== null && q.status === 'marked') stateClass = 'answered_marked';
                if (idx === currentIndex) stateClass += ' current';
                
                // Display relative index for the section
                const displayNum = idx - sectionQIndexStart + 1;
                paletteHtml += `<button class="palette-btn cbt-palette-btn ${stateClass}" data-idx="${idx}">${displayNum}</button>`;
            }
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
        
        // Relative question number
        const displayQNum = currentIndex - sectionQIndexStart + 1;

        const html = `
            <div class="cbt-fullscreen-layout">
                <div class="cbt-header">
                    <h2 class="cbt-title">${config.name.toUpperCase()}</h2>
                    <div class="cbt-timer" id="cbt-timer-display">--:--</div>
                </div>
                
                ${sectionsHtml}
                
                <div class="cbt-body split-layout">
                    <div class="split-col main-col flex flex-col">
                        <div class="card question-card flex-1">
                            <div class="question-meta text-muted mb-4 text-sm font-bold">
                                Question ${displayQNum}
                            </div>
                            <div class="question-text text-lg font-bold mb-4">
                                ${questionData.question}
                            </div>
                            <div class="options-container">
                                ${optionsHtml}
                            </div>
                        </div>
                        
                        <div class="cbt-actions mt-4 bg-secondary p-4 border-t flex items-center justify-between">
                            <div class="flex gap-2">
                                <button id="mark-review-btn" class="btn btn-outline">Mark for Review & Next</button>
                                <button id="clear-btn" class="btn btn-outline">Clear Response</button>
                            </div>
                            <div class="flex gap-2">
                                <button id="prev-btn" class="btn btn-outline" ${currentIndex === 0 ? 'disabled' : ''}>Previous</button>
                                <button id="save-next-btn" class="btn btn-primary">Save & Next</button>
                                <button id="submit-btn" class="btn btn-outline border-green text-green ml-4 font-bold">Submit</button>
                            </div>
                        </div>
                    </div>

                    <div class="split-col side-col">
                        <div class="card palette-card h-full">
                            <div class="palette-legend mb-4 text-xs font-bold grid grid-cols-2 gap-2">
                                <div class="flex items-center gap-1"><span class="cbt-legend-box answered"></span> Answered</div>
                                <div class="flex items-center gap-1"><span class="cbt-legend-box not_visited"></span> Not Visited</div>
                                <div class="flex items-center gap-1"><span class="cbt-legend-box visited"></span> Not Answered</div>
                                <div class="flex items-center gap-1"><span class="cbt-legend-box marked"></span> Marked</div>
                                <div class="flex items-center gap-1 col-span-2"><span class="cbt-legend-box answered_marked"></span> Answered & Marked</div>
                            </div>
                            
                            ${paletteHtml}
                        </div>
                    </div>
                </div>
                
                <!-- Submit Modal -->
                <div id="cbt-submit-modal" class="modal hidden">
                    <div class="modal-content card">
                        <h3 class="font-bold text-lg mb-2">Submit Test?</h3>
                        <div id="cbt-submit-stats" class="mb-4"></div>
                        <div class="flex gap-2 justify-end">
                            <button id="cancel-submit-btn" class="btn btn-outline">Continue Test</button>
                            <button id="confirm-submit-btn" class="btn btn-primary">Submit Test</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = html;
        updateTimerDisplay(); // Initial update

        // Handlers
        container.querySelectorAll('.option-row').forEach(row => {
            row.addEventListener('click', () => {
                const idx = parseInt(row.getAttribute('data-idx'));
                cbtService.updateQuestionState(currentIndex, { userAnswer: idx });
                render();
            });
        });

        container.querySelectorAll('.cbt-section-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const secId = tab.getAttribute('data-secid');
                if (secId !== currentSectionId) {
                    currentSectionId = secId;
                    const firstIndex = session.questions.findIndex(q => q.sectionId === secId);
                    cbtService.updateCurrentIndex(firstIndex);
                    render();
                }
            });
        });

        container.querySelector('#mark-review-btn').addEventListener('click', () => {
            cbtService.updateQuestionState(currentIndex, { status: 'marked' });
            goToNext();
        });

        container.querySelector('#save-next-btn').addEventListener('click', () => {
            const hasAnswer = cbtService.getQuestionData(currentIndex).userAnswer !== null;
            cbtService.updateQuestionState(currentIndex, { status: hasAnswer ? 'answered' : 'visited' });
            goToNext();
        });

        container.querySelector('#prev-btn').addEventListener('click', () => {
            if (currentIndex > 0) {
                cbtService.updateCurrentIndex(currentIndex - 1);
                currentSectionId = session.questions[currentIndex - 1].sectionId;
                render();
            }
        });

        container.querySelector('#clear-btn').addEventListener('click', () => {
            cbtService.updateQuestionState(currentIndex, { userAnswer: null, status: 'visited' });
            render();
        });

        container.querySelectorAll('.cbt-palette-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-idx'));
                cbtService.updateCurrentIndex(idx);
                render();
            });
        });

        container.querySelector('#submit-btn').addEventListener('click', showSubmitModal);
        container.querySelector('#cancel-submit-btn').addEventListener('click', () => {
            container.querySelector('#cbt-submit-modal').classList.add('hidden');
        });
        
        container.querySelector('#confirm-submit-btn').addEventListener('click', () => {
            clearInterval(timerInterval);
            const result = cbtService.submitCBT();
            window.location.hash = 'tests/result/' + result.id;
        });
    }

    function goToNext() {
        const nextIdx = session.currentQuestionIndex + 1;
        if (nextIdx < session.questions.length) {
            cbtService.updateCurrentIndex(nextIdx);
            currentSectionId = session.questions[nextIdx].sectionId;
            render();
        } else {
            showSubmitModal();
        }
    }

    function showSubmitModal() {
        let answered = 0;
        let marked = 0;
        session.questions.forEach(q => { 
            if (q.userAnswer !== null) answered++;
            if (q.status === 'marked') marked++;
        });
        
        const modal = container.querySelector('#cbt-submit-modal');
        const stats = modal.querySelector('#cbt-submit-stats');
        
        const unanswered = session.questions.length - answered;
        let warning = '';
        if (unanswered > 0) warning = `<p class="text-red font-bold mt-2">You still have ${unanswered} unanswered questions.</p>`;
        
        stats.innerHTML = `
            <div>Answered: <span class="font-bold text-green">${answered}</span></div>
            <div>Marked for Review: <span class="font-bold text-orange">${marked}</span></div>
            <div>Unanswered: <span class="font-bold">${unanswered}</span></div>
            ${warning}
        `;
        modal.classList.remove('hidden');
    }

    function updateTimerDisplay() {
        const display = container.querySelector('#cbt-timer-display');
        if (!display) return;
        
        const remaining = cbtService.getRemainingTimeSeconds();
        if (remaining <= 0) {
            clearInterval(timerInterval);
            const result = cbtService.submitCBT(true); // auto submit
            window.location.hash = 'tests/result/' + result.id;
            return;
        }
        
        if (remaining <= 300) display.classList.add('time-low'); // red warning under 5 mins
        
        const m = Math.floor(remaining / 60).toString().padStart(2, '0');
        const s = (remaining % 60).toString().padStart(2, '0');
        display.textContent = `${m}:${s}`;
    }

    // Initialize Timer
    timerInterval = setInterval(updateTimerDisplay, 1000);
    
    // Initial Render
    render();

    // Cleanup on unmount
    return () => clearInterval(timerInterval);
}
