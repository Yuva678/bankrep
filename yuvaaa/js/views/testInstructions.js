import { getTestConfigById } from '../data/testConfig.js';
import { cbtService } from '../data/cbtService.js';
import { createCard } from '../components.js';

export function renderTestInstructions(container, testId) {
    const config = getTestConfigById(testId);
    
    if (!config) {
        container.innerHTML = `<div class="error">Test configuration not found.</div>`;
        return;
    }

    const totalQ = config.sections.reduce((acc, sec) => acc + sec.questionCount, 0);
    let maxMarks = 0;
    config.sections.forEach(sec => maxMarks += sec.questionCount * sec.marksPerQuestion);
    const mins = Math.floor(config.durationSeconds / 60);

    const html = `
        <div class="view-header with-back">
            <button class="icon-btn back-btn" onclick="window.location.hash='tests'">
                <i data-lucide="arrow-left"></i>
            </button>
            <h2 class="view-title">Instructions</h2>
        </div>
        
        <div class="dashboard-section mt-4 max-w-3xl mx-auto">
            ${createCard(`
                <h2 class="font-bold text-2xl text-center mb-6">${config.name.toUpperCase()}</h2>
                
                <div class="grid grid-cols-3 gap-4 text-center mb-8 bg-tertiary p-4 rounded">
                    <div>
                        <div class="text-xl font-bold">${totalQ}</div>
                        <div class="text-sm text-muted">Questions</div>
                    </div>
                    <div>
                        <div class="text-xl font-bold">${maxMarks}</div>
                        <div class="text-sm text-muted">Marks</div>
                    </div>
                    <div>
                        <div class="text-xl font-bold">${mins}</div>
                        <div class="text-sm text-muted">Minutes</div>
                    </div>
                </div>

                <h4 class="font-bold text-lg mb-2">Sections</h4>
                <ul class="mb-6 ml-6 list-disc">
                    ${config.sections.map(s => `
                        <li>${s.name} — ${s.questionCount} Questions</li>
                    `).join('')}
                </ul>

                <h4 class="font-bold text-lg mb-2">Marking Scheme</h4>
                <ul class="mb-8 ml-6 list-disc">
                    <li>Correct Answer: <span class="text-green">+${config.sections[0].marksPerQuestion}</span></li>
                    <li>Incorrect Answer: <span class="text-red">-${config.sections[0].negativeMarks}</span></li>
                    <li>Unanswered: <span>0</span></li>
                </ul>

                <div class="flex flex-col items-center border-t pt-6">
                    <label class="flex items-center gap-2 mb-6 cursor-pointer">
                        <input type="checkbox" id="read-instructions" class="w-5 h-5">
                        <span class="font-bold">I HAVE READ THE INSTRUCTIONS</span>
                    </label>
                    <button id="start-exam-btn" class="btn btn-primary w-full" disabled>START TEST</button>
                </div>
            `)}
        </div>
    `;

    container.innerHTML = html;

    const checkbox = container.querySelector('#read-instructions');
    const startBtn = container.querySelector('#start-exam-btn');

    checkbox.addEventListener('change', (e) => {
        startBtn.disabled = !e.target.checked;
    });

    startBtn.addEventListener('click', () => {
        cbtService.startCBTSession(testId);
        window.location.hash = 'tests/session';
    });

    if (window.lucide) window.lucide.createIcons();
}
