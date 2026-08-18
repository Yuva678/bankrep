import { cbtService } from '../data/cbtService.js';

export function renderTestHistory(container) {
    const history = cbtService.history;

    let listHtml = '';
    
    if (history.length === 0) {
        listHtml = `<p class="text-muted text-center mt-8">No tests taken yet.</p>`;
    } else {
        history.forEach(session => {
            const date = new Date(session.completedAt).toLocaleDateString();
            
            listHtml += `
                <div class="card mt-4 clickable" onclick="window.location.hash='tests/result/${session.id}'">
                    <div class="flex justify-between items-center">
                        <div>
                            <h4 class="font-bold text-lg">${session.testName}</h4>
                            <div class="text-muted text-sm mt-1">
                                Score: ${session.result.marks} / ${session.result.totalQuestions} • ${date}
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="font-bold text-xl ${session.result.accuracy >= 70 ? 'text-green' : 'text-orange'}">${session.result.accuracy}%</div>
                            <div class="text-xs text-muted">Accuracy</div>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    const html = `
        <div class="view-header with-back">
            <button class="icon-btn back-btn" onclick="window.location.hash='dashboard'">
                <i data-lucide="arrow-left"></i>
            </button>
            <h2 class="view-title">Test History</h2>
        </div>
        
        <div class="dashboard-section mt-4 max-w-3xl mx-auto">
            ${listHtml}
        </div>
    `;

    container.innerHTML = html;
    if (window.lucide) window.lucide.createIcons();
}
