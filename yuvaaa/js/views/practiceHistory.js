import { practiceService } from '../data/practiceService.js';
import { createCard } from '../components.js';
import { store } from '../data/store.js';

export function renderPracticeHistory(container) {
    const history = practiceService.history;

    let listHtml = '';
    
    if (history.length === 0) {
        listHtml = `<p class="text-muted text-center mt-8">No practice sessions yet.</p>`;
    } else {
        history.forEach(session => {
            const date = new Date(session.completedAt).toLocaleDateString();
            const subjectName = session.config.subject === 'all' ? 'Mixed Subjects' : (store.getSubject(session.config.subject)?.name || 'Mixed');
            const topicName = session.config.topic === 'all' ? 'Mixed Topics' : (store.getTopicDetails(session.config.topic)?.name || 'Mixed');
            
            listHtml += `
                <div class="card mt-4 clickable" onclick="window.location.hash='practice/result/${session.id}'">
                    <div class="flex justify-between items-center">
                        <div>
                            <h4 class="font-bold text-lg">${subjectName} — ${topicName}</h4>
                            <div class="text-muted text-sm mt-1">${session.result.totalQuestions} Questions • ${date}</div>
                        </div>
                        <div class="text-right">
                            <div class="font-bold text-lg ${session.result.accuracy > 70 ? 'text-green' : 'text-blue'}">${session.result.accuracy}% Accuracy</div>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    const html = `
        <div class="view-header">
            <h2 class="view-title">Practice History</h2>
        </div>
        
        <div class="dashboard-section mt-4 max-w-3xl mx-auto">
            ${listHtml}
        </div>
    `;

    container.innerHTML = html;
}
