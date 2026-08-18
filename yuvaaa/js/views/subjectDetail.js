import { store } from '../data/store.js';
import { createProgressBar, createBadge, createCard } from '../components.js';
import { mistakeService } from '../data/mistakeService.js';
import { getQuestionById } from '../data/questions/index.js';

export function renderSubjectDetail(container, subjectId) {
    const subject = store.getSubject(subjectId);
    if (!subject) {
        container.innerHTML = `<div class="error">Subject not found.</div>`;
        return;
    }

    const topics = store.getTopicsForSubject(subjectId);
    const subjectWithProgress = store.getSubjects().find(s => s.id === subjectId);

    let topicsHtml = '';
    topics.forEach(topic => {
        topicsHtml += `
            <div class="topic-row clickable" data-route="topic/${topic.id}">
                <div class="topic-info">
                    <h4 class="topic-name">${topic.name}</h4>
                </div>
                <div class="topic-status">
                    ${createBadge(topic.state.status)}
                </div>
            </div>
        `;
    });

    let subjectMistakes = 0;
    let dueForRevision = 0;
    mistakeService.getMistakes().forEach(m => {
        const mq = getQuestionById(m.questionId);
        if (mq && mq.subject === subjectId) {
            subjectMistakes++;
            if (m.nextReviewAt <= Date.now()) dueForRevision++;
        }
    });

    const html = `
        <div class="view-header with-back">
            <button class="icon-btn back-btn" onclick="window.location.hash='study-plan'">
                <i data-lucide="arrow-left"></i>
            </button>
            <h2 class="view-title">${subject.name}</h2>
        </div>
        
        <div class="dashboard-section">
            <div class="subject-progress-header">
                <span class="progress-label">Progress: ${subjectWithProgress.progress}%</span>
            </div>
            ${createProgressBar('', subjectWithProgress.progress, subjectWithProgress.progress > 70 ? 'bg-green' : 'bg-blue')}
        </div>

        <div class="dashboard-section mt-4">
            <div class="grid grid-cols-2 gap-4 mb-6">
                ${createCard(`
                    <div class="text-3xl font-bold mb-2">${subjectMistakes}</div>
                    <div class="text-sm text-muted">Mistakes Saved</div>
                `)}
                ${createCard(`
                    <div class="text-3xl font-bold mb-2 text-orange">${dueForRevision}</div>
                    <div class="text-sm text-muted">Due for Revision</div>
                `)}
            </div>
            
            <h3 class="section-title">Topics</h3>
            <div class="card topics-list">
                ${topicsHtml}
            </div>
        </div>
    `;

    container.innerHTML = html;

    // Attach click handlers
    container.querySelectorAll('.topic-row').forEach(row => {
        row.addEventListener('click', () => {
            window.location.hash = row.getAttribute('data-route');
        });
    });

    if (window.lucide) window.lucide.createIcons();
}
