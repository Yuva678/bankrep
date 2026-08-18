import { TEST_CONFIGS } from '../data/testConfig.js';
import { createCard } from '../components.js';

export function renderTestList(container) {
    let mockHtml = '';
    let sectionalHtml = '';

    TEST_CONFIGS.forEach(test => {
        const totalQ = test.sections.reduce((acc, sec) => acc + sec.questionCount, 0);
        let maxMarks = 0;
        test.sections.forEach(sec => maxMarks += sec.questionCount * sec.marksPerQuestion);
        
        const mins = Math.floor(test.durationSeconds / 60);

        const cardHtml = `
            <div class="card mt-4">
                <div class="flex justify-between items-start">
                    <div>
                        <h3 class="font-bold text-xl">${test.name}</h3>
                        <div class="text-muted mt-2 mb-4">
                            ${totalQ} Questions • ${maxMarks} Marks • ${mins} Minutes
                        </div>
                    </div>
                    <button class="btn btn-primary" onclick="window.location.hash='tests/instructions/${test.id}'">Start Test</button>
                </div>
                <div class="grid grid-cols-3 gap-2 mt-2 pt-4 border-t">
                    ${test.sections.map(s => `
                        <div class="text-sm">
                            <span class="font-bold">${s.name}</span><br>
                            <span class="text-muted">${s.questionCount} Qs</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        if (test.type === 'prelims') {
            mockHtml += cardHtml;
        } else {
            sectionalHtml += cardHtml;
        }
    });

    const html = `
        <div class="view-header">
            <h2 class="view-title">CBT Tests</h2>
            <p class="text-muted mt-2">Take timed mock exams to test your preparation.</p>
        </div>
        
        <div class="dashboard-section mt-4 max-w-3xl mx-auto">
            <h3 class="section-title">Full Mock Tests</h3>
            ${mockHtml}
            
            <h3 class="section-title mt-8">Sectional Tests</h3>
            ${sectionalHtml}
        </div>
    `;

    container.innerHTML = html;
}
