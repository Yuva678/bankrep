export const ANALYTICS_CONFIG = {
    minimumTopicAttempts: 10,
    recentAttemptsCount: 10,

    performance: {
        needsAttention: 0.70,
        strong: 0.85
    },

    streakQualifyingActivities: [
        "practice",
        "cbt",
        "revision"
    ],

    recommendationWeights: {
        weakness: 0.35,
        recentDecline: 0.20,
        mistakes: 0.20,
        revisionDue: 0.15,
        coverageGap: 0.10
    }
};
