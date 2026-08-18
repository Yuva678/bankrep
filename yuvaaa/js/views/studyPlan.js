import { store } from '../data/store.js';
import { createProgressBar, createSubjectCard, createCard } from '../components.js';

export function renderStudyPlan(container) {
    const overallProgress = store.getOverallProgress();
    const subjects = store.getSubjects();

    let subjectsHtml = '';
    subjects.forEach(subject => {
        subjectsHtml += createSubjectCard(subject);
    });

    const html = `
        <div class="view-header">
            <h2 class="view-title">Study Plan</h2>
        </div>
        
        <div class="dashboard-section">
            <h3 class="section-title">Overall Preparation</h3>
            ${createCard(`
                <div class="overall-progress-card">
                    ${createProgressBar(`${overallProgress.completedCount} / ${overallProgress.totalTopics} topics completed`, overallProgress.percentage, 'bg-green')}
                </div>
            `)}
        </div>

        <div class="dashboard-section mt-4">
            <h3 class="section-title">Subjects</h3>
            <div class="subjects-grid">
                ${subjectsHtml}
            </div>
        </div>
    `;

    container.innerHTML = html;

    // Attach click handlers
    container.querySelectorAll('.subject-card').forEach(card => {
        card.addEventListener('click', () => {
            const route = card.getAttribute('data-route');
            window.location.hash = route;
        });
    });

    if (window.lucide) window.lucide.createIcons();
}
