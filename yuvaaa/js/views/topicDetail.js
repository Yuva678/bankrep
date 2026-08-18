import { store } from '../data/store.js';
import { mistakeService } from '../data/mistakeService.js';
import { STATUSES } from '../data/schema.js';
import { createBadge } from '../components.js';

export function renderTopicDetail(container, topicId) {
    const topicDetails = store.getTopicDetails(topicId);
    if (!topicDetails) {
        container.innerHTML = `<div class="error">Topic not found.</div>`;
        return;
    }

    const subtopicsHtml = topicDetails.subtopics.length > 0 
        ? `<ul class="subtopics-list">
            ${topicDetails.subtopics.map(st => `<li>${st}</li>`).join('')}
           </ul>`
        : `<p class="text-muted">No specific subtopics defined.</p>`;

    const statusesOptions = Object.values(STATUSES).map(s => 
        `<option value="${s.id}" ${topicDetails.state.status === s.id ? 'selected' : ''}>${s.label}</option>`
    ).join('');

    const html = `
        <div class="view-header with-back">
            <button class="icon-btn back-btn" onclick="window.location.hash='subject/${topicDetails.subjectId}'">
                <i data-lucide="arrow-left"></i>
            </button>
            <div>
                <h2 class="view-title">${topicDetails.name}</h2>
                <div class="view-subtitle">${topicDetails.subjectName}</div>
            </div>
        </div>
        
        <div class="dashboard-section mt-4">
            <div class="grid grid-cols-2 gap-4 mb-6">
                <div class="card text-center">
                    <div class="text-3xl font-bold mb-2" id="topic-mistake-count">0</div>
                    <div class="text-sm text-muted">Mistakes Saved</div>
                </div>
                <div class="card text-center">
                    <div class="text-3xl font-bold mb-2 text-orange" id="topic-due-count">0</div>
                    <div class="text-sm text-muted">Due for Revision</div>
                </div>
            </div>
        </div>

        <div class="split-layout mt-4">
            <div class="split-col main-col">
                <div class="card">
                    <h3 class="section-title">Subtopics</h3>
                    ${subtopicsHtml}
                </div>

                <div class="card mt-4">
                    <h3 class="section-title">Personal Notes</h3>
                    <textarea id="topic-notes" class="form-control" rows="5" placeholder="Add your notes here...">${topicDetails.state.notes || ''}</textarea>
                    <button id="save-notes-btn" class="btn btn-primary mt-2">Save Notes</button>
                </div>
            </div>

            <div class="split-col side-col">
                <div class="card">
                    <h3 class="section-title">Status</h3>
                    <select id="topic-status" class="form-control mb-4">
                        ${statusesOptions}
                    </select>

                    <h3 class="section-title">Confidence Level</h3>
                    <div class="confidence-rater" id="confidence-rater">
                        ${[1, 2, 3, 4, 5].map(i => `
                            <button class="conf-btn ${i <= topicDetails.state.confidence ? 'active' : ''}" data-val="${i}">${i}</button>
                        `).join('')}
                    </div>
                    <div class="text-muted mt-2 text-sm">1 (Very weak) to 5 (Strong)</div>
                </div>
            </div>
        </div>
    `;

    container.innerHTML = html;

    // Fetch and update mistake stats dynamically
    import('../data/questions/index.js').then(module => {
        const { getQuestionById } = module;
        let tMistakes = 0;
        let tDue = 0;
        mistakeService.getMistakes().forEach(m => {
            const q = getQuestionById(m.questionId);
            if (q && q.topic === topicId) {
                tMistakes++;
                if (m.nextReviewAt <= Date.now()) tDue++;
            }
        });
        const mCountEl = container.querySelector('#topic-mistake-count');
        const dueCountEl = container.querySelector('#topic-due-count');
        if (mCountEl) mCountEl.textContent = tMistakes;
        if (dueCountEl) dueCountEl.textContent = tDue;
    });

    // Event Listeners
    const saveBtn = container.querySelector('#save-notes-btn');
    saveBtn.addEventListener('click', () => {
        const notes = container.querySelector('#topic-notes').value;
        store.updateTopicState(topicId, { notes });
        saveBtn.textContent = 'Saved!';
        setTimeout(() => saveBtn.textContent = 'Save Notes', 2000);
    });

    const statusSelect = container.querySelector('#topic-status');
    statusSelect.addEventListener('change', (e) => {
        store.updateTopicState(topicId, { status: e.target.value });
    });

    const confBtns = container.querySelectorAll('.conf-btn');
    confBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const val = parseInt(e.target.getAttribute('data-val'));
            store.updateTopicState(topicId, { confidence: val });
            // Update UI
            confBtns.forEach(b => {
                if (parseInt(b.getAttribute('data-val')) <= val) {
                    b.classList.add('active');
                } else {
                    b.classList.remove('active');
                }
            });
        });
    });

    if (window.lucide) window.lucide.createIcons();
}
