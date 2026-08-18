export const PLANNER_CONFIG = {
    defaultDailyQuestions: 30,
    defaultDailyMinutes: 60,
    defaultDailyRevision: 10,

    maxDailyTasks: 8,

    defaultWeeklyQuestions: 200,
    defaultWeeklyMinutes: 420,
    defaultWeeklyCBTs: 2,
    defaultWeeklyRevision: 50,

    planningWeights: {
        revisionDue: 0.30,
        weakness: 0.30,
        roadmap: 0.20,
        recentDecline: 0.10,
        coverageGap: 0.10
    }
};
