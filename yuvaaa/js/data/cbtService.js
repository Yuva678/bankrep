import { storageService } from './storageService.js';
import { getTestConfigById } from './testConfig.js';
import { QUESTIONS, getQuestionById } from './questions/index.js';
import { mistakeService } from './mistakeService.js';

const CBT_ACTIVE_SESSION_KEY = 'bankprep_cbt_active';
const CBT_HISTORY_KEY = 'bankprep_cbt_history';

class CBTService {
    constructor() {
        this.history = storageService.getItem(CBT_HISTORY_KEY, []);
        this.activeSession = storageService.getItem(CBT_ACTIVE_SESSION_KEY, null);
    }

    saveData() {
        storageService.setItem(CBT_HISTORY_KEY, this.history);
        storageService.setItem(CBT_ACTIVE_SESSION_KEY, this.activeSession);
    }

    generateSessionId() {
        const dateStr = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
        const randomNum = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `cbt-session-${dateStr}-${randomNum}`;
    }

    // Select questions based on test config without repeating in same exam
    _selectQuestionsForSection(sectionConfig) {
        let pool = QUESTIONS.filter(q => q.subject === sectionConfig.id);
        pool = pool.sort(() => 0.5 - Math.random());
        return pool.slice(0, sectionConfig.questionCount);
    }

    startCBTSession(testId) {
        const config = getTestConfigById(testId);
        if (!config) throw new Error("Invalid test configuration.");

        const startedAt = Date.now();
        const expiresAt = startedAt + (config.durationSeconds * 1000);

        let questionsData = [];
        config.sections.forEach(sec => {
            const selected = this._selectQuestionsForSection(sec);
            if (selected.length < sec.questionCount) {
                console.warn(`Not enough questions for section ${sec.name}. Needed ${sec.questionCount}, found ${selected.length}.`);
            }
            questionsData = questionsData.concat(selected.map(q => ({
                id: q.id,
                sectionId: sec.id,
                userAnswer: null,
                status: 'not_visited',
                marksPerQuestion: sec.marksPerQuestion,
                negativeMarks: sec.negativeMarks
            })));
        });

        if (questionsData.length > 0) {
            questionsData[0].status = 'visited';
        }

        this.activeSession = {
            sessionId: this.generateSessionId(),
            testId: testId,
            startedAt: startedAt,
            expiresAt: expiresAt,
            questions: questionsData,
            currentQuestionIndex: 0,
            submitted: false
        };

        this.saveData();
        return this.activeSession;
    }

    getActiveCBTSession() {
        if (!this.activeSession) return null;
        
        // Check if expired
        if (Date.now() >= this.activeSession.expiresAt) {
            return this.submitCBT(true); // Auto submit
        }

        return this.activeSession;
    }
    
    getRemainingTimeSeconds() {
        if (!this.activeSession) return 0;
        const remaining = Math.floor((this.activeSession.expiresAt - Date.now()) / 1000);
        return Math.max(0, remaining);
    }

    // Returns full question data combined with user session state
    getQuestionData(index) {
        if (!this.activeSession || !this.activeSession.questions[index]) return null;
        const sessionQ = this.activeSession.questions[index];
        const qData = getQuestionById(sessionQ.id);
        
        return {
            ...qData,
            sectionId: sessionQ.sectionId,
            userAnswer: sessionQ.userAnswer,
            status: sessionQ.status,
            sessionIndex: index
        };
    }

    updateQuestionState(index, updates) {
        if (this.activeSession && this.activeSession.questions[index]) {
            this.activeSession.questions[index] = {
                ...this.activeSession.questions[index],
                ...updates
            };
            this.saveData(); // persist immediately in case of refresh
        }
    }

    updateCurrentIndex(index) {
        if (this.activeSession) {
            this.activeSession.currentQuestionIndex = index;
            // auto mark visited
            if (this.activeSession.questions[index].status === 'not_visited') {
                this.activeSession.questions[index].status = 'visited';
            }
            this.saveData();
        }
    }

    calculateCBTScore(session, config) {
        let correct = 0;
        let wrong = 0;
        let skipped = 0;
        let marks = 0;

        const sectionPerformance = {};
        const topicPerformance = {};

        config.sections.forEach(sec => {
            sectionPerformance[sec.id] = { name: sec.name, total: 0, correct: 0, marks: 0 };
        });

        session.questions.forEach(ans => {
            const q = getQuestionById(ans.id);
            if (!q) return;

            const isCorrect = ans.userAnswer === q.correctAnswer;
            const secPerf = sectionPerformance[ans.sectionId];

            if (ans.userAnswer === null) {
                skipped++;
            } else if (isCorrect) {
                correct++;
                marks += ans.marksPerQuestion;
                if (secPerf) {
                    secPerf.correct++;
                    secPerf.marks += ans.marksPerQuestion;
                }
            } else {
                wrong++;
                marks -= ans.negativeMarks;
                if (secPerf) {
                    secPerf.marks -= ans.negativeMarks;
                }
            }
            
            if (secPerf) secPerf.total++;

            const topicKey = `${q.subject}_${q.topic}`;
            if (!topicPerformance[topicKey]) {
                topicPerformance[topicKey] = { subject: q.subject, topic: q.topic, total: 0, correct: 0 };
            }
            topicPerformance[topicKey].total++;
            if (isCorrect) topicPerformance[topicKey].correct++;
        });

        const totalQuestions = session.questions.length;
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
            sections: Object.values(sectionPerformance),
            topics: Object.values(topicPerformance).map(p => ({
                ...p,
                accuracy: Math.round((p.correct / p.total) * 100)
            }))
        };
    }

    submitCBT(autoSubmitted = false) {
        if (!this.activeSession) return null;
        
        const session = this.activeSession;
        const config = getTestConfigById(session.testId);
        
        const completedAt = Date.now();
        const timeSpent = autoSubmitted 
            ? config.durationSeconds * 1000 
            : completedAt - session.startedAt;

        const result = this.calculateCBTScore(session, config);

        const historyRecord = {
            id: session.sessionId,
            testId: session.testId,
            testName: config.name,
            startedAt: session.startedAt,
            completedAt: completedAt,
            timeSpent: timeSpent,
            autoSubmitted,
            result: result,
            answers: session.questions.map(q => ({
                questionId: q.id,
                sectionId: q.sectionId,
                selectedAnswer: q.userAnswer,
                correct: q.userAnswer !== null ? getQuestionById(q.id).correctAnswer === q.userAnswer : false,
                marksPerQuestion: q.marksPerQuestion,
                negativeMarks: q.negativeMarks
            }))
        };

        // Log attempts
        historyRecord.answers.forEach(a => {
            if (a.selectedAnswer !== null) {
                mistakeService.logAttempt(a.questionId, 'cbt', session.sessionId, a.selectedAnswer, a.correct);
            }
        });

        this.history.unshift(historyRecord);
        this.activeSession = null;
        this.saveData();
        
        return historyRecord;
    }

    getCBTResult(sessionId) {
        return this.history.find(s => s.id === sessionId);
    }
    
    getDashboardStats() {
        if (this.history.length === 0) {
            return {
                testsCompleted: 0,
                avgScorePercent: 0,
                bestScorePercent: 0,
                recentTests: []
            };
        }

        let totalPercent = 0;
        let bestPercent = 0;

        this.history.forEach(h => {
            // max possible marks roughly = totalQuestions * average marks...
            // or we just calculate accuracy or raw score/totalQuestions if uniform.
            // Let's use accuracy or total marks / total possible marks.
            // For simplicity, total possible marks = sum of marksPerQuestion.
            let maxMarks = 0;
            h.answers.forEach(a => maxMarks += a.marksPerQuestion);
            
            const percent = maxMarks > 0 ? (h.result.marks / maxMarks) * 100 : 0;
            totalPercent += percent;
            if (percent > bestPercent) bestPercent = percent;
        });

        return {
            testsCompleted: this.history.length,
            avgScorePercent: Math.round(totalPercent / this.history.length),
            bestScorePercent: Math.round(bestPercent),
            recentTests: this.history.slice(0, 3)
        };
    }
}

export const cbtService = new CBTService();
