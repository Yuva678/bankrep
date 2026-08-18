import { store } from '../data/store.js';
import { createTimelineNode } from '../components.js';

export function renderRoadmap(container) {
    const roadmap = store.getRoadmap();

    let timelineHtml = '<div class="timeline">';
    roadmap.phases.forEach(phase => {
        const isActive = phase.id === roadmap.currentPhaseId;
        timelineHtml += createTimelineNode(phase, isActive);
    });
    timelineHtml += '</div>';

    const html = `
        <div class="view-header">
            <h2 class="view-title">2-Year Preparation Roadmap</h2>
            <p class="text-muted mt-2">A structured path from foundation to exam selection.</p>
        </div>
        
        <div class="dashboard-section mt-4">
            ${timelineHtml}
        </div>
    `;

    container.innerHTML = html;
    
    // Add logic to change current phase
    container.querySelectorAll('.timeline-node').forEach((node, idx) => {
        node.addEventListener('dblclick', () => {
             store.setCurrentPhase(roadmap.phases[idx].id);
             renderRoadmap(container);
        });
    });

    if (window.lucide) window.lucide.createIcons();
}
