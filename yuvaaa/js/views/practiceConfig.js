import { store } from '../data/store.js';
import { practiceService } from '../data/practiceService.js';
import { createCard } from '../components.js';

export function renderPracticeConfig(container) {
    const subjects = store.getSubjects();

    const subjectOptions = subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('');

    const html = `
        <div class="view-header">
            <h2 class="view-title">Practice</h2>
            <p class="text-muted mt-2">Configure your practice session.</p>
        </div>
        
        <div class="dashboard-section mt-4">
            <div class="split-layout">
                <div class="split-col main-col">
                    ${createCard(`
                        <h3 class="section-title">Session Configuration</h3>
                        
                        <div class="form-group mb-4">
                            <label class="form-label font-bold mb-2 block">Subject</label>
                            <select id="config-subject" class="form-control">
                                <option value="all">Mixed Subjects</option>
                                ${subjectOptions}
                            </select>
                        </div>

                        <div class="form-group mb-4">
                            <label class="form-label font-bold mb-2 block">Topic</label>
                            <select id="config-topic" class="form-control">
                                <option value="all">All Topics</option>
                            </select>
                        </div>

                        <div class="form-group mb-4">
                            <label class="form-label font-bold mb-2 block">Difficulty</label>
                            <select id="config-difficulty" class="form-control">
                                <option value="mixed">Mixed</option>
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </select>
                        </div>

                        <div class="form-group mb-4">
                            <label class="form-label font-bold mb-2 block">Question Source</label>
                            <select id="config-source" class="form-control">
                                <option value="all">All Questions</option>
                                <option value="previous_year">Previous Year</option>
                                <option value="practice">Practice</option>
                            </select>
                        </div>

                        <div class="form-group mb-4">
                            <label class="form-label font-bold mb-2 block">Number of Questions</label>
                            <select id="config-count" class="form-control">
                                <option value="5">5 Questions</option>
                                <option value="10">10 Questions</option>
                                <option value="20" selected>20 Questions</option>
                                <option value="30">30 Questions</option>
                            </select>
                        </div>

                        <button id="start-practice-btn" class="btn btn-primary w-full">Start Practice</button>
                        
                        <div id="practice-error" class="text-danger mt-4 font-bold hidden"></div>
                    `)}
                </div>
            </div>
        </div>
    `;

    container.innerHTML = html;

    const subjectSelect = container.querySelector('#config-subject');
    const topicSelect = container.querySelector('#config-topic');
    const btn = container.querySelector('#start-practice-btn');
    const errorDiv = container.querySelector('#practice-error');

    subjectSelect.addEventListener('change', () => {
        const val = subjectSelect.value;
        if (val === 'all') {
            topicSelect.innerHTML = '<option value="all">All Topics</option>';
        } else {
            const subject = store.getSubject(val);
            if (subject) {
                topicSelect.innerHTML = '<option value="all">All Topics in ' + subject.name + '</option>' + 
                    subject.topics.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
            }
        }
    });

    btn.addEventListener('click', () => {
        const filters = {
            subject: subjectSelect.value,
            topic: topicSelect.value,
            difficulty: container.querySelector('#config-difficulty').value,
            source: container.querySelector('#config-source').value,
            count: container.querySelector('#config-count').value
        };

        const result = practiceService.filterQuestions(
            filters.subject,
            filters.topic,
            filters.difficulty,
            filters.source,
            filters.count
        );

        if (result.questions.length === 0) {
            errorDiv.innerHTML = `No questions found matching these filters. Try reducing filters.`;
            errorDiv.classList.remove('hidden');
        } else if (result.questions.length < parseInt(filters.count, 10)) {
            errorDiv.innerHTML = `Only ${result.questions.length} questions available. <button id="force-start-btn" class="btn btn-primary btn-sm ml-2">Practice ${result.questions.length} Questions</button>`;
            errorDiv.classList.remove('hidden');
            container.querySelector('#force-start-btn').addEventListener('click', () => {
                practiceService.startSession(filters, result.questions);
                window.location.hash = 'practice/session';
            });
        } else {
            practiceService.startSession(filters, result.questions);
            window.location.hash = 'practice/session';
        }
    });

    if (window.lucide) window.lucide.createIcons();
}
