import { storageService } from './storageService.js';
import { REVISION_INTERVALS, REPEATED_MISTAKE_THRESHOLD } from './revisionConfig.js';
import { getQuestionById } from './questions/index.js';

const MISTAKES_KEY = 'bankprep_mistakes_v2';
const ATTEMPTS_KEY = 'bankprep_question_attempts';

class MistakeService {
    constructor() {
        this.mistakes = storageService.getItem(MISTAKES_KEY, []);
        this.attempts = storageService.getItem(ATTEMPTS_KEY, []);
    }

    saveData() {
        storageService.setItem(MISTAKES_KEY, this.mistakes);
        storageService.setItem(ATTEMPTS_KEY, this.attempts);
    }

    logAttempt(questionId, source, sessionId, userAnswer, isCorrect) {
        this.attempts.push({
            id: `attempt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            questionId,
            source,
            sessionId,
            attemptedAt: Date.now(),
            userAnswer,
            isCorrect
        });
        this.saveData();
    }

    getAttemptsByQuestion(questionId) {
        return this.attempts.filter(a => a.questionId === questionId);
    }
    
    getIncorrectAttemptsCount(questionId) {
        return this.attempts.filter(a => a.questionId === questionId && !a.isCorrect).length;
    }

    isQuestionSaved(questionId) {
        return this.mistakes.some(m => m.questionId === questionId);
    }

    saveMistake(questionId, source, sourceSessionId, reason = 'other', personalNote = '') {
        const existing = this.mistakes.find(m => m.questionId === questionId);
        
        if (existing) {
            // Already saved, we can optionally update the source if we want, but usually the first time it was saved is the "origin"
            // For now, don't overwrite the original saved details, just log the new attempt which we assume the caller will do separately.
            return existing;
        }

        const newMistake = {
            id: `mistake-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            questionId,
            source,
            sourceSessionId,
            savedAt: Date.now(),
            reason,
            personalNote,
            revisionStatus: 'new', // new, reviewing, needs_practice, improved
            revisionCount: 0,
            lastReviewedAt: null,
            nextReviewAt: Date.now() + (REVISION_INTERVALS[0] * 24 * 60 * 60 * 1000)
        };

        this.mistakes.unshift(newMistake);
        this.saveData();
        return newMistake;
    }

    getMistakes() {
        return this.mistakes;
    }

    getMistakeById(id) {
        return this.mistakes.find(m => m.id === id);
    }
    
    getMistakeByQuestionId(qId) {
        return this.mistakes.find(m => m.questionId === qId);
    }

    updateMistake(id, updates) {
        const idx = this.mistakes.findIndex(m => m.id === id);
        if (idx !== -1) {
            this.mistakes[idx] = { ...this.mistakes[idx], ...updates };
            this.saveData();
        }
    }

    removeMistake(id) {
        this.mistakes = this.mistakes.filter(m => m.id !== id);
        this.saveData();
    }

    getDueRevisions() {
        const now = Date.now();
        return this.mistakes.filter(m => m.nextReviewAt <= now);
    }

    processRevisionSession(results) {
        // results = array of { mistakeId, questionId, isCorrect, userAnswer }
        const now = Date.now();
        
        results.forEach(res => {
            const m = this.getMistakeById(res.mistakeId);
            if (!m) return;
            
            // Log the attempt
            this.logAttempt(res.questionId, 'revision', 'revision-session', res.userAnswer, res.isCorrect);
            
            m.revisionCount += 1;
            m.lastReviewedAt = now;

            if (res.isCorrect) {
                m.revisionStatus = 'improved';
                // Move to next interval
                const intervalIdx = Math.min(m.revisionCount, REVISION_INTERVALS.length - 1);
                m.nextReviewAt = now + (REVISION_INTERVALS[intervalIdx] * 24 * 60 * 60 * 1000);
            } else {
                m.revisionStatus = 'needs_practice';
                // Reset to first interval if wrong
                m.nextReviewAt = now + (REVISION_INTERVALS[0] * 24 * 60 * 60 * 1000);
            }
            
            this.updateMistake(m.id, m);
        });
    }

    getDashboardStats() {
        const due = this.getDueRevisions();
        
        const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        let reviewedThisWeek = 0;
        let totalRevisionAttempts = 0;
        let correctRevisionAttempts = 0;

        this.mistakes.forEach(m => {
            if (m.lastReviewedAt && m.lastReviewedAt > oneWeekAgo) {
                reviewedThisWeek++;
            }
        });
        
        this.attempts.forEach(a => {
            if (a.source === 'revision') {
                totalRevisionAttempts++;
                if (a.isCorrect) correctRevisionAttempts++;
            }
        });
        
        const accuracy = totalRevisionAttempts > 0 
            ? Math.round((correctRevisionAttempts / totalRevisionAttempts) * 100) 
            : 0;
            
        // Break down due by subject
        const dueBySubject = {};
        due.forEach(m => {
            const q = getQuestionById(m.questionId);
            if (q) {
                dueBySubject[q.subject] = (dueBySubject[q.subject] || 0) + 1;
            }
        });

        return {
            totalMistakes: this.mistakes.length,
            dueCount: due.length,
            reviewedThisWeek,
            revisionAccuracy: accuracy,
            dueBySubject
        };
    }
}

export const mistakeService = new MistakeService();
