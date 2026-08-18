import { INITIAL_DATA, STATUSES } from './schema.js';
import { storageService } from './storageService.js';

const STORAGE_KEY = 'bankprep_v2_data';

class DataStore {
    constructor() {
        this.data = this.loadData();
    }

    loadData() {
        const stored = storageService.getItem(STORAGE_KEY, null);
        if (stored) return stored;
        return this.initializeData();
    }

    initializeData() {
        const topicState = {};
        
        INITIAL_DATA.subjects.forEach(subject => {
            subject.topics.forEach(topic => {
                topicState[topic.id] = {
                    status: 'not_started',
                    confidence: 0,
                    notes: '',
                    dateStarted: null,
                    dateCompleted: null
                };
            });
        });

        topicState['q-percentage'] = { status: 'strong', confidence: 4, notes: 'Need to remember 1/8 = 12.5%' };
        topicState['q-ratio'] = { status: 'practicing', confidence: 3, notes: '' };
        topicState['q-profit-loss'] = { status: 'learning', confidence: 2, notes: '' };
        topicState['q-si'] = { status: 'needs_revision', confidence: 1, notes: 'Formula mixed up.' };
        topicState['r-syllogism'] = { status: 'needs_revision', confidence: 2, notes: 'Only a few concept is tricky.' };

        const defaultData = {
            schema: INITIAL_DATA,
            topicState: topicState,
            progress: INITIAL_DATA.progress
        };

        storageService.setItem(STORAGE_KEY, defaultData);
        return defaultData;
    }

    saveData() {
        storageService.setItem(STORAGE_KEY, this.data);
    }

    // --- Selectors ---

    getSubjects() {
        return this.data.schema.subjects.map(subject => {
            const total = subject.topics.length;
            const statusCounts = { 'not_started': 0, 'learning': 0, 'practicing': 0, 'strong': 0, 'needs_revision': 0 };
            
            subject.topics.forEach(topic => {
                const state = this.data.topicState[topic.id];
                statusCounts[state.status]++;
            });

            const completedWeight = statusCounts['strong'] * 1 + statusCounts['practicing'] * 0.5 + statusCounts['learning'] * 0.2;
            const progress = total === 0 ? 0 : Math.round((completedWeight / total) * 100);

            return {
                ...subject,
                totalTopics: total,
                statusCounts,
                progress
            };
        });
    }

    getSubject(subjectId) {
        return this.data.schema.subjects.find(s => s.id === subjectId);
    }

    getTopicsForSubject(subjectId) {
        const subject = this.getSubject(subjectId);
        if (!subject) return [];
        
        return subject.topics.map(t => ({
            ...t,
            state: this.data.topicState[t.id]
        }));
    }

    getTopicDetails(topicId) {
        for (const subject of this.data.schema.subjects) {
            const topic = subject.topics.find(t => t.id === topicId);
            if (topic) {
                return {
                    subjectId: subject.id,
                    subjectName: subject.name,
                    ...topic,
                    state: this.data.topicState[topicId]
                };
            }
        }
        return null;
    }

    getOverallProgress() {
        const subjects = this.getSubjects();
        let totalTopics = 0;
        let completedScore = 0;

        subjects.forEach(s => {
            totalTopics += s.totalTopics;
            completedScore += s.statusCounts['strong'] * 1 + s.statusCounts['practicing'] * 0.5 + s.statusCounts['learning'] * 0.2;
        });

        const completedCount = subjects.reduce((acc, s) => acc + s.statusCounts['strong'], 0);
        
        return {
            percentage: totalTopics === 0 ? 0 : Math.round((completedScore / totalTopics) * 100),
            completedCount,
            totalTopics
        };
    }

    getWeakTopics() {
        const weak = [];
        for (const [topicId, state] of Object.entries(this.data.topicState)) {
            if (state.status === 'needs_revision' || state.confidence <= 2 && state.status !== 'not_started') {
                const details = this.getTopicDetails(topicId);
                if (details) weak.push(details);
            }
        }
        return weak;
    }

    getRoadmap() {
        return {
            phases: this.data.schema.phases,
            currentPhaseId: this.data.progress.currentPhaseId
        };
    }

    // --- Mutations ---

    updateTopicState(topicId, updates) {
        if (this.data.topicState[topicId]) {
            this.data.topicState[topicId] = {
                ...this.data.topicState[topicId],
                ...updates
            };
            this.saveData();
        }
    }

    setCurrentPhase(phaseId) {
        this.data.progress.currentPhaseId = phaseId;
        this.saveData();
    }
}

export const store = new DataStore();
