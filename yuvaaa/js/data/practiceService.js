import { QUESTIONS, getQuestionById } from './questions/index.js';
import { storageService } from './storageService.js';
import { mistakeService } from './mistakeService.js';

const PRACTICE_HISTORY_KEY = 'bankprep_practice_history';
const MISTAKES_KEY = 'bankprep_mistakes';

export const SCORING_RULES = {
    default: {
        correct: 1,
        incorrect: -0.25,
        unanswered: 0
    }
};

class PracticeService {
    constructor() {
        this.history = storageService.getItem(PRACTICE_HISTORY_KEY, []);
        this.mistakes = storageService.getItem(MISTAKES_KEY, []);
        this.activeSession = null;
    }

    saveData() {
        storageService.setItem(PRACTICE_HISTORY_KEY, this.history);
        storageService.setItem(MISTAKES_KEY, this.mistakes);
    }

    filterQuestions(subjectId, topicId, difficulty, source, count) {
        let filtered = QUESTIONS;

        if (subjectId && subjectId !== 'all') {
            filtered = filtered.filter(q => q.subject === subjectId);
        }
        if (topicId && topicId !== 'all') {
            filtered = filtered.filter(q => q.topic === topicId);
        }
        if (difficulty && difficulty !== 'mixed') {
            filtered = filtered.filter(q => q.difficulty === difficulty);
        }
        if (source && source !== 'all') {
            if (source === 'previous_year') {
                filtered = filtered.filter(q => q.source === 'Previous Year');
            } else if (source === 'practice') {
                filtered = filtered.filter(q => q.source === 'Practice');
            }
        }

        filtered = filtered.sort(() => 0.5 - Math.random());
        
        const finalQuestions = filtered.slice(0, parseInt(count, 10));
        return {
            questions: finalQuestions,
            totalAvailable: filtered.length
        };
    }

    generateSessionId() {
        const dateStr = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
        const randomNum = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `practice-session-${dateStr}-${randomNum}`;
    }

    startSession(config, questions) {
        this.activeSession = {
            id: this.generateSessionId(),
            config,
            scoringRule: 'default',
            questions: questions.map(q => ({
                id: q.id,
                userAnswer: null,
                status: 'not_visited' // 'not_visited', 'visited', 'answered', 'marked'
            })),
            startedAt: Date.now(),
            status: 'active'
        };
        // Mark first question as visited
        if (this.activeSession.questions.length > 0) {
            this.activeSession.questions[0].status = 'visited';
        }
        return this.activeSession;
    }

    getActiveSession() {
        return this.activeSession;
    }

    // Helper to get full question data during an active session
    getActiveSessionQuestionData(index) {
        if (!this.activeSession || !this.activeSession.questions[index]) return null;
        const sessionQ = this.activeSession.questions[index];
        const qData = getQuestionById(sessionQ.id);
        return {
            ...qData,
            userAnswer: sessionQ.userAnswer,
            status: sessionQ.status
        };
    }

    updateQuestionState(index, updates) {
        if (this.activeSession && this.activeSession.questions[index]) {
            this.activeSession.questions[index] = {
                ...this.activeSession.questions[index],
                ...updates
            };
        }
    }

    calculateScore(answersList, scoringRule = 'default') {
        const rules = SCORING_RULES[scoringRule] || SCORING_RULES.default;
        let correct = 0;
        let wrong = 0;
        let skipped = 0;
        let marks = 0;

        const performance = {};

        answersList.forEach(ans => {
            const q = getQuestionById(ans.id);
            if (!q) return;

            const isCorrect = ans.userAnswer === q.correctAnswer;
            
            if (ans.userAnswer === null) {
                skipped++;
                marks += rules.unanswered;
            } else if (isCorrect) {
                correct++;
                marks += rules.correct;
            } else {
                wrong++;
                marks += rules.incorrect;
            }

            const key = `${q.subject}_${q.topic}`;
            if (!performance[key]) {
                performance[key] = { subject: q.subject, topic: q.topic, total: 0, correct: 0 };
            }
            performance[key].total++;
            if (isCorrect) performance[key].correct++;
        });

        const totalQuestions = answersList.length;
        const attempted = correct + wrong;
        const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

        return {
            totalQuestions,
            attempted,
            correct,
            wrong,
            skipped,
            marks: parseFloat(marks.toFixed(2)),
            accuracy,
            performance: Object.values(performance).map(p => ({
                ...p,
                accuracy: Math.round((p.correct / p.total) * 100)
            }))
        };
    }

    submitSession() {
        if (!this.activeSession) return null;
        
        const session = this.activeSession;
        session.completedAt = Date.now();
        session.timeSpent = session.completedAt - session.startedAt;
        session.status = 'completed';

        session.result = this.calculateScore(session.questions, session.scoringRule);

        // Store minimal data in history
        const historyRecord = {
            id: session.id,
            config: session.config,
            startedAt: session.startedAt,
            completedAt: session.completedAt,
            timeSpent: session.timeSpent,
            result: session.result,
            answers: session.questions.map(q => ({
                questionId: q.id,
                selectedAnswer: q.userAnswer,
                correct: q.userAnswer !== null ? getQuestionById(q.id).correctAnswer === q.userAnswer : false
            }))
        };

        // Log attempts
        historyRecord.answers.forEach(a => {
            if (a.selectedAnswer !== null) {
                mistakeService.logAttempt(a.questionId, 'practice', session.id, a.selectedAnswer, a.correct);
            }
        });

        this.history.unshift(historyRecord);
        this.saveData();
        this.activeSession = null;
        
        return historyRecord;
    }

    getSessionById(id) {
        return this.history.find(s => s.id === id);
    }

    saveMistake(questionId, userAnswer, reason, note) {
        const existing = this.mistakes.find(m => m.questionId === questionId);
        if (!existing) {
            this.mistakes.push({
                id: 'mistake_' + Date.now(),
                questionId,
                userAnswer,
                reason,
                note,
                dateSaved: Date.now()
            });
            this.saveData();
        }
    }

    getDashboardStats() {
        let totalQuestions = 0;
        let totalCorrect = 0;
        let totalAttempted = 0;

        this.history.forEach(session => {
            totalQuestions += session.result.totalQuestions;
            totalCorrect += session.result.correct;
            totalAttempted += session.result.attempted;
        });

        const avgAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

        return {
            totalQuestionsSolved: totalAttempted,
            avgAccuracy,
            recentSessions: this.history.slice(0, 3)
        };
    }
}

export const practiceService = new PracticeService();
