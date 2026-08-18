import { practiceService } from './practiceService.js';
import { cbtService } from './cbtService.js';
import { mistakeService } from './mistakeService.js';
import { getQuestionById, QUESTIONS } from './questions/index.js';
import { store } from './store.js';
import { ANALYTICS_CONFIG } from './analyticsConfig.js';

class AnalyticsService {
    
    getOverallStats() {
        const pHistory = practiceService.history;
        const cHistory = cbtService.history;
        const attempts = mistakeService.attempts;

        let totalAttempts = attempts.length;
        let uniqueQuestions = new Set(attempts.map(a => a.questionId)).size;
        
        let correctAttempts = attempts.filter(a => a.isCorrect).length;
        
        let pAttempts = 0, pCorrect = 0;
        let cAttempts = 0, cCorrect = 0;
        let rAttempts = 0, rCorrect = 0;

        attempts.forEach(a => {
            if (a.source === 'practice') { pAttempts++; if (a.isCorrect) pCorrect++; }
            if (a.source === 'cbt') { cAttempts++; if (a.isCorrect) cCorrect++; }
            if (a.source === 'revision') { rAttempts++; if (a.isCorrect) rCorrect++; }
        });

        const pAccuracy = pAttempts > 0 ? Math.round((pCorrect / pAttempts) * 100) : null;
        const cAccuracy = cAttempts > 0 ? Math.round((cCorrect / cAttempts) * 100) : null;
        const rAccuracy = rAttempts > 0 ? Math.round((rCorrect / rAttempts) * 100) : null;
        
        const overallAccuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : null;

        return {
            totalAttempts,
            uniqueQuestions,
            correctAttempts,
            pAttempts, cAttempts, rAttempts,
            pAccuracy, cAccuracy, rAccuracy, overallAccuracy
        };
    }

    getSubjectStats() {
        const attempts = mistakeService.attempts;
        const subjectStats = {};
        
        store.getSubjects().forEach(s => {
            subjectStats[s.id] = { id: s.id, name: s.name, total: 0, correct: 0, attemptsList: [] };
        });

        // Sort attempts chronologically
        const sortedAttempts = [...attempts].sort((a, b) => a.attemptedAt - b.attemptedAt);

        sortedAttempts.forEach(a => {
            const q = getQuestionById(a.questionId);
            if (q && subjectStats[q.subject]) {
                subjectStats[q.subject].total++;
                if (a.isCorrect) subjectStats[q.subject].correct++;
                subjectStats[q.subject].attemptsList.push(a.isCorrect);
            }
        });

        return Object.values(subjectStats).map(s => {
            const accuracy = s.total > 0 ? Math.round((s.correct / s.total) * 100) : null;
            
            let status = 'Insufficient Data';
            if (s.total >= ANALYTICS_CONFIG.minimumTopicAttempts) {
                const accRatio = s.correct / s.total;
                if (accRatio >= ANALYTICS_CONFIG.performance.strong) status = 'Strong';
                else if (accRatio >= ANALYTICS_CONFIG.performance.needsAttention) status = 'Good';
                else status = 'Needs Attention';
            }
            
            return {
                id: s.id,
                name: s.name,
                accuracy,
                attempts: s.total,
                status
            };
        });
    }

    getTopicStats() {
        const attempts = mistakeService.attempts;
        const topicStats = {};

        store.getSubjects().forEach(subject => {
            store.getTopicsForSubject(subject.id).forEach(topic => {
                topicStats[topic.id] = { 
                    id: topic.id, 
                    name: topic.name, 
                    subjectId: subject.id,
                    total: 0, 
                    correct: 0, 
                    attemptsList: [] 
                };
            });
        });

        const sortedAttempts = [...attempts].sort((a, b) => a.attemptedAt - b.attemptedAt);

        sortedAttempts.forEach(a => {
            const q = getQuestionById(a.questionId);
            if (q && topicStats[q.topic]) {
                topicStats[q.topic].total++;
                if (a.isCorrect) topicStats[q.topic].correct++;
                topicStats[q.topic].attemptsList.push(a.isCorrect);
            }
        });

        return Object.values(topicStats).map(t => {
            const accuracy = t.total > 0 ? Math.round((t.correct / t.total) * 100) : null;
            
            let recentAccuracy = null;
            let status = 'Insufficient Data';
            let trend = 'neutral';
            
            if (t.total >= ANALYTICS_CONFIG.minimumTopicAttempts) {
                const accRatio = t.correct / t.total;
                if (accRatio >= ANALYTICS_CONFIG.performance.strong) status = 'Strong';
                else if (accRatio >= ANALYTICS_CONFIG.performance.needsAttention) status = 'Good';
                else status = 'Needs Attention';

                if (t.attemptsList.length >= ANALYTICS_CONFIG.recentAttemptsCount) {
                    const recent = t.attemptsList.slice(-ANALYTICS_CONFIG.recentAttemptsCount);
                    const recentCorrect = recent.filter(x => x).length;
                    recentAccuracy = Math.round((recentCorrect / recent.length) * 100);
                    
                    if (recentAccuracy > accuracy + 5) trend = 'improving';
                    else if (recentAccuracy < accuracy - 5) trend = 'declining';
                }
            }

            return {
                ...t,
                accuracy,
                recentAccuracy,
                status,
                trend
            };
        });
    }

    getMistakeAnalytics() {
        const mistakes = mistakeService.getMistakes();
        const reasons = {};
        let total = mistakes.length;

        mistakes.forEach(m => {
            reasons[m.reason] = (reasons[m.reason] || 0) + 1;
        });

        return Object.keys(reasons).map(r => ({
            reason: r,
            count: reasons[r],
            percentage: total > 0 ? Math.round((reasons[r] / total) * 100) : 0
        })).sort((a, b) => b.count - a.count);
    }
    
    getRepeatedMistakes() {
        const attempts = mistakeService.attempts;
        const qMistakes = {};
        
        attempts.forEach(a => {
            if (!a.isCorrect) {
                qMistakes[a.questionId] = (qMistakes[a.questionId] || 0) + 1;
            }
        });
        
        const repeated = [];
        for (let qid in qMistakes) {
            if (qMistakes[qid] >= 3) {
                const q = getQuestionById(qid);
                if (q) {
                    repeated.push({
                        questionId: qid,
                        subject: q.subject,
                        topic: q.topic,
                        count: qMistakes[qid]
                    });
                }
            }
        }
        return repeated.sort((a, b) => b.count - a.count);
    }

    getStreakStats() {
        const attempts = mistakeService.attempts;
        const activeDays = new Set();
        
        attempts.forEach(a => {
            if (ANALYTICS_CONFIG.streakQualifyingActivities.includes(a.source)) {
                // Get start of day timestamp
                const d = new Date(a.attemptedAt);
                d.setHours(0,0,0,0);
                activeDays.add(d.getTime());
            }
        });

        const sortedDays = Array.from(activeDays).sort((a, b) => b - a); // descending
        
        if (sortedDays.length === 0) return { current: 0, longest: 0 };

        // Normalize today
        const today = new Date();
        today.setHours(0,0,0,0);
        const todayTime = today.getTime();
        
        const yesterday = new Date(todayTime - 86400000).getTime();
        
        let currentStreak = 0;
        let longestStreak = 0;
        
        let tempStreak = 0;
        let lastDay = null;

        // Sort ascending for longest streak calculation
        const ascDays = [...sortedDays].reverse();
        ascDays.forEach(d => {
            if (lastDay === null) {
                tempStreak = 1;
            } else {
                if (d - lastDay === 86400000) {
                    tempStreak++;
                } else {
                    if (tempStreak > longestStreak) longestStreak = tempStreak;
                    tempStreak = 1;
                }
            }
            lastDay = d;
        });
        if (tempStreak > longestStreak) longestStreak = tempStreak;
        
        // Calculate current streak
        if (sortedDays[0] === todayTime || sortedDays[0] === yesterday) {
            currentStreak = 1;
            for (let i = 1; i < sortedDays.length; i++) {
                if (sortedDays[i-1] - sortedDays[i] === 86400000) {
                    currentStreak++;
                } else {
                    break;
                }
            }
        }

        return { current: currentStreak, longest: longestStreak };
    }

    getActivityCalendar() {
        const attempts = mistakeService.attempts;
        const activityMap = {};
        
        attempts.forEach(a => {
            const d = new Date(a.attemptedAt);
            const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
            activityMap[dateStr] = (activityMap[dateStr] || 0) + 1;
        });
        
        return activityMap; // e.g. { '2026-08-18': 42 }
    }
    
    getAccuracyTrend() {
        // Simple grouped trend by week (last 6 weeks)
        const attempts = mistakeService.attempts;
        const weeks = {};
        
        attempts.forEach(a => {
            const d = new Date(a.attemptedAt);
            // Get week string, e.g. 2026-W33
            const firstDayOfYear = new Date(d.getFullYear(), 0, 1);
            const pastDaysOfYear = (d - firstDayOfYear) / 86400000;
            const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
            const weekStr = `W${weekNum}`;
            
            if (!weeks[weekStr]) weeks[weekStr] = { total: 0, correct: 0 };
            weeks[weekStr].total++;
            if (a.isCorrect) weeks[weekStr].correct++;
        });
        
        return Object.keys(weeks).map(w => ({
            label: w,
            accuracy: Math.round((weeks[w].correct / weeks[w].total) * 100)
        }));
    }
    
    getCBTTrend() {
        const history = cbtService.history;
        return history.map(h => {
            const d = new Date(h.completedAt);
            return {
                label: `${d.getMonth()+1}/${d.getDate()}`,
                name: h.config.name,
                score: h.result.marks,
                accuracy: h.result.accuracy
            };
        }).reverse().slice(-10); // Last 10 CBTs chronologically
    }
}

export const analyticsService = new AnalyticsService();
