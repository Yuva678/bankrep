import { analyticsService } from './analyticsService.js';
import { ANALYTICS_CONFIG } from './analyticsConfig.js';
import { mistakeService } from './mistakeService.js';

class RecommendationService {
    
    getRecommendations() {
        const topicStats = analyticsService.getTopicStats();
        const dueMistakes = mistakeService.getDueRevisions();
        const repeatedMistakes = analyticsService.getRepeatedMistakes();
        
        const scoredTopics = topicStats.map(t => {
            let score = 0;
            let reasons = [];
            
            // Baseline establishment
            if (t.total < ANALYTICS_CONFIG.minimumTopicAttempts) {
                return {
                    ...t,
                    isBaselineNeeded: true,
                    score: 999, // High priority to establish baseline, or handled differently
                    reasonText: `Practice more ${t.name} questions to establish a baseline.`
                };
            }
            
            const w = ANALYTICS_CONFIG.recommendationWeights;
            
            // 1. Weakness Score
            if (t.accuracy < 70) {
                const weaknessFactor = (70 - t.accuracy) / 70; // 0 to 1
                score += weaknessFactor * w.weakness;
                reasons.push(`Overall accuracy is low (${t.accuracy}%)`);
            }
            
            // 2. Recent Decline
            if (t.recentAccuracy !== null && t.recentAccuracy < t.accuracy - 5) {
                score += w.recentDecline;
                reasons.push(`Recent performance has dropped to ${t.recentAccuracy}%`);
            }
            
            // 3. Mistakes
            const topicRepeated = repeatedMistakes.filter(r => r.topic === t.id);
            if (topicRepeated.length > 0) {
                score += w.mistakes * (Math.min(topicRepeated.length, 5) / 5);
                reasons.push(`${topicRepeated.length} repeated mistakes`);
            }
            
            // 4. Revision Due
            const topicDue = dueMistakes.filter(m => {
                const q = mistakeService.attempts.find(a => a.questionId === m.questionId); // naive lookup, ideally getQuestionById
                // Actually, dueMistakes have questionId. 
                return true; 
            });
            let actualDue = 0;
            import('./questions/index.js').then(mod => {
                // Can't do async easily here, let's just use what we can or rely on pre-loaded QUESTIONS.
            });
            // We'll skip exact revision count per topic for the synchronous score and just rely on general weakness/mistakes for topic recommendations.
            
            return {
                ...t,
                isBaselineNeeded: false,
                score,
                reasonText: reasons.join(' · ') || 'Needs general review'
            };
        });
        
        // Filter out baseline needed, sort by score descending
        const recommendations = scoredTopics
            .filter(t => !t.isBaselineNeeded && t.score > 0)
            .sort((a, b) => b.score - a.score);
            
        const baselines = scoredTopics
            .filter(t => t.isBaselineNeeded)
            .sort((a, b) => a.total - b.total); // fewer attempts = higher priority to baseline
            
        // Combine: top 3 recommendations, and if we lack data, show baselines
        const finalRecs = [];
        
        recommendations.slice(0, 3).forEach(r => {
            finalRecs.push({
                type: 'practice',
                subjectId: r.subjectId,
                topicId: r.id,
                title: r.name,
                reason: r.reasonText,
                actionText: 'Practice Topic'
            });
        });
        
        if (finalRecs.length < 3) {
            baselines.slice(0, 3 - finalRecs.length).forEach(b => {
                finalRecs.push({
                    type: 'baseline',
                    subjectId: b.subjectId,
                    topicId: b.id,
                    title: b.name,
                    reason: b.reasonText,
                    actionText: 'Establish Baseline'
                });
            });
        }
        
        // Add revision if many due
        if (dueMistakes.length > 5) {
            finalRecs.unshift({
                type: 'revision',
                title: 'Mistake Revision',
                reason: `${dueMistakes.length} questions are due for revision`,
                actionText: 'Start Revision'
            });
        }
        
        return finalRecs.slice(0, 4);
    }
}

export const recommendationService = new RecommendationService();
