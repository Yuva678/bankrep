import { STATUSES } from './data/schema.js';

export function createCard(content, className = '') {
    return `<div class="card ${className}">${content}</div>`;
}

export function createStatWidget(title, value, icon, trend = null, trendUp = true) {
    const trendHtml = trend ? `
        <div class="stat-trend ${trendUp ? 'trend-up' : 'trend-down'}">
            <i data-lucide="${trendUp ? 'trending-up' : 'trending-down'}"></i>
            <span>${trend}</span>
        </div>
    ` : '';
    
    return createCard(`
        <div class="stat-widget">
            <div class="stat-header">
                <h3 class="stat-title">${title}</h3>
                <div class="stat-icon-wrapper">
                    <i data-lucide="${icon}"></i>
                </div>
            </div>
            <div class="stat-body">
                <div class="stat-value">${value}</div>
                ${trendHtml}
            </div>
        </div>
    `);
}

export function createProgressBar(label, percentage, colorClass = 'bg-blue') {
    return `
        <div class="progress-container">
            <div class="progress-header">
                <span class="progress-label">${label}</span>
                <span class="progress-value">${percentage}%</span>
            </div>
            <div class="progress-track">
                <div class="progress-fill ${colorClass}" style="width: ${percentage}%"></div>
            </div>
        </div>
    `;
}

export function createBadge(text, variant = 'default') {
    return `<span class="badge badge-${variant}">${text}</span>`;
}

export function createStatusBadge(statusKey) {
    const status = STATUSES[statusKey] || STATUSES['not_started'];
    return `
        <span class="badge ${status.colorClass} status-badge">
            <i data-lucide="${status.icon}"></i>
            ${status.label}
        </span>
    `;
}

export function createSubjectCard(subject) {
    const statusHtml = `
        <div class="subject-status-counts">
            <div class="count-item"><span class="dot bg-success"></span> ${subject.statusCounts.strong} Strong</div>
            <div class="count-item"><span class="dot bg-info"></span> ${subject.statusCounts.practicing} Practicing</div>
            <div class="count-item"><span class="dot bg-warning"></span> ${subject.statusCounts.learning} Learning</div>
            <div class="count-item"><span class="dot bg-default"></span> ${subject.statusCounts.not_started} Not Started</div>
        </div>
    `;

    return createCard(`
        <div class="subject-card" data-route="subject/${subject.id}">
            <h3 class="subject-title">${subject.name}</h3>
            ${createProgressBar(`${subject.totalTopics} topics`, subject.progress, subject.progress > 70 ? 'bg-green' : 'bg-blue')}
            ${statusHtml}
        </div>
    `, 'subject-card-container clickable');
}

export function createTimelineNode(phase, isActive) {
    return `
        <div class="timeline-node ${isActive ? 'active' : ''}">
            <div class="timeline-marker"></div>
            <div class="timeline-content card">
                <h3 class="timeline-title">${phase.title}</h3>
                <p class="timeline-desc">${phase.description}</p>
                ${isActive ? createBadge('Current Phase', 'success') : ''}
            </div>
        </div>
    `;
}
