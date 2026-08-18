import { renderDashboard } from './dashboard.js';
import { renderStudyPlan } from './views/studyPlan.js';
import { renderSubjectDetail } from './views/subjectDetail.js';
import { renderTopicDetail } from './views/topicDetail.js';
import { renderRoadmap } from './views/roadmap.js';
import { renderPracticeConfig } from './views/practiceConfig.js';
import { renderPracticeSession } from './views/practiceSession.js';
import { renderPracticeResult } from './views/practiceResult.js';
import { renderPracticeHistory } from './views/practiceHistory.js';
import { renderTestList } from './views/testList.js';
import { renderTestInstructions } from './views/testInstructions.js';
import { renderTestSession } from './views/testSession.js';
import { renderTestResult } from './views/testResult.js';
import { renderTestHistory } from './views/testHistory.js';
import { renderMistakesList } from './views/mistakesList.js';
import { renderRevisionSession } from './views/revisionSession.js';
import { renderProgressView } from './views/progressView.js';
import { renderPlannerView } from './views/plannerView.js';

import { cbtService } from './data/cbtService.js';

const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
    { id: 'roadmap', label: '2-Year Roadmap', icon: 'map' },
    { id: 'study-plan', label: 'Study Plan', icon: 'calendar' },
    { id: 'practice', label: 'Practice', icon: 'pen-tool' },
    { id: 'tests', label: 'CBT Tests', icon: 'file-text' },
    { id: 'subjects', label: 'Subjects', icon: 'book-open' },
    { id: 'mistakes', label: 'Mistakes', icon: 'alert-triangle' },
    { id: 'progress', label: 'Progress', icon: 'bar-chart-2' },
    { id: 'planner', label: 'Study Planner', icon: 'calendar-check' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
];

function initNavigation() {
    const navContainer = document.getElementById('nav-links');
    navContainer.innerHTML = ''; // clear initial
    navItems.forEach(item => {
        const li = document.createElement('li');
        li.className = `nav-item`;
        li.dataset.routeId = item.id.split('/')[0];
        li.innerHTML = `
            <a href="#${item.id}" style="text-decoration:none; color:inherit; display:flex; align-items:center; gap:0.75rem; width:100%;">
                <i data-lucide="${item.icon}"></i>
                <span>${item.label}</span>
            </a>
        `;
        navContainer.appendChild(li);
    });
}

function handleRoute() {
    const hash = window.location.hash.slice(1) || 'dashboard';
    const parts = hash.split('/');
    const baseRoute = parts[0];
    const subRoute = parts[1];
    const param = parts[2];

    const container = document.getElementById('view-container');
    
    // Check Active CBT Guard
    // If there is an active CBT session but we are navigating away, we should warn or just let them go (session is saved).
    // The prompt says "Avoid annoying confirmation on every internal question navigation". We save state automatically.
    // So if they navigate back to #tests, we can redirect them to the active session.
    if (baseRoute === 'tests' && !subRoute) {
        const activeCBT = cbtService.getActiveCBTSession();
        if (activeCBT && activeCBT.status !== 'completed') {
            window.location.hash = 'tests/session';
            return;
        }
    }

    // Update active nav state
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const activeNav = document.querySelector(`.nav-item[data-route-id="${baseRoute}"]`);
    if (activeNav) activeNav.classList.add('active');

    // Close mobile menu
    document.getElementById('sidebar').classList.remove('open');

    // Route logic
    if (baseRoute === 'dashboard') {
        document.getElementById('header-title').textContent = 'Dashboard';
        renderDashboard(container);
    } else if (baseRoute === 'study-plan') {
        document.getElementById('header-title').textContent = 'Study Plan';
        renderStudyPlan(container);
    } else if (baseRoute === 'roadmap') {
        document.getElementById('header-title').textContent = '2-Year Roadmap';
        renderRoadmap(container);
    } else if (baseRoute === 'subject' && subRoute) {
        document.getElementById('header-title').textContent = 'Subject Details';
        renderSubjectDetail(container, subRoute);
    } else if (baseRoute === 'topic' && subRoute) {
        document.getElementById('header-title').textContent = 'Topic Details';
        renderTopicDetail(container, subRoute);
    } else if (baseRoute === 'practice') {
        if (!subRoute) {
            document.getElementById('header-title').textContent = 'Practice';
            renderPracticeConfig(container);
        } else if (subRoute === 'session') {
            document.getElementById('header-title').textContent = 'Active Session';
            renderPracticeSession(container);
        } else if (subRoute === 'result' && param) {
            document.getElementById('header-title').textContent = 'Result';
            renderPracticeResult(container, param);
        } else if (subRoute === 'history') {
            document.getElementById('header-title').textContent = 'Practice History';
            renderPracticeHistory(container);
        }
    } else if (baseRoute === 'tests') {
        if (!subRoute) {
            document.getElementById('header-title').textContent = 'CBT Tests';
            renderTestList(container);
        } else if (subRoute === 'instructions' && param) {
            document.getElementById('header-title').textContent = 'Instructions';
            renderTestInstructions(container, param);
        } else if (subRoute === 'session') {
            document.getElementById('header-title').textContent = 'Active Exam';
            // Hide header/sidebar for full immersion if desired, but for now we render in container
            renderTestSession(container);
        } else if (subRoute === 'result' && param) {
            document.getElementById('header-title').textContent = 'Exam Result';
            renderTestResult(container, param);
        } else if (subRoute === 'history') {
            document.getElementById('header-title').textContent = 'Test History';
            renderTestHistory(container);
        }
    } else if (baseRoute === 'mistakes') {
        if (!subRoute) {
            document.getElementById('header-title').textContent = 'Mistake Book';
            renderMistakesList(container);
        } else if (subRoute === 'revision') {
            document.getElementById('header-title').textContent = 'Revision Session';
            renderRevisionSession(container);
        }
    } else if (baseRoute === 'progress') {
        document.getElementById('header-title').textContent = 'Progress Analytics';
        renderProgressView(container);
    } else if (baseRoute === 'planner') {
        document.getElementById('header-title').textContent = 'Study Planner';
        renderPlannerView(container, subRoute);
    } else {
        const title = navItems.find(i => i.id === baseRoute)?.label || 'Module';
        document.getElementById('header-title').textContent = title;
        renderComingSoon(container, title);
    }
}

function renderComingSoon(container, title) {
    container.innerHTML = `
        <div class="coming-soon">
            <i data-lucide="hammer" class="coming-soon-icon"></i>
            <h2>${title}</h2>
            <p>This module is planned for a future phase.</p>
        </div>
    `;
    if (window.lucide) window.lucide.createIcons();
}

function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (prefersDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
    }
    
    toggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        if (currentTheme === 'dark') {
            document.documentElement.removeAttribute('data-theme');
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
        }
    });
}

function initMobileMenu() {
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');
    
    mobileBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initThemeToggle();
    initMobileMenu();
    
    window.addEventListener('hashchange', handleRoute);
    handleRoute(); // initial load
});
