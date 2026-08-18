export const TEST_CONFIGS = [
    {
        id: "prelims-mock-01",
        name: "Prelims Mock Test 1",
        type: "prelims",
        durationSeconds: 3600, // 60 mins
        sections: [
            {
                id: "english",
                name: "English Language",
                questionCount: 30,
                marksPerQuestion: 1,
                negativeMarks: 0.25
            },
            {
                id: "quant",
                name: "Quantitative Aptitude",
                questionCount: 35,
                marksPerQuestion: 1,
                negativeMarks: 0.25
            },
            {
                id: "reasoning",
                name: "Reasoning Ability",
                questionCount: 35,
                marksPerQuestion: 1,
                negativeMarks: 0.25
            }
        ]
    },
    {
        id: "quant-sec-01",
        name: "Quant Sectional",
        type: "sectional",
        durationSeconds: 900, // 15 mins
        sections: [
            {
                id: "quant",
                name: "Quantitative Aptitude",
                questionCount: 20,
                marksPerQuestion: 1,
                negativeMarks: 0.25
            }
        ]
    },
    {
        id: "reasoning-sec-01",
        name: "Reasoning Sectional",
        type: "sectional",
        durationSeconds: 900, // 15 mins
        sections: [
            {
                id: "reasoning",
                name: "Reasoning Ability",
                questionCount: 20,
                marksPerQuestion: 1,
                negativeMarks: 0.25
            }
        ]
    },
    {
        id: "english-sec-01",
        name: "English Sectional",
        type: "sectional",
        durationSeconds: 900, // 15 mins
        sections: [
            {
                id: "english",
                name: "English Language",
                questionCount: 20,
                marksPerQuestion: 1,
                negativeMarks: 0.25
            }
        ]
    }
];

export function getTestConfigById(id) {
    return TEST_CONFIGS.find(t => t.id === id);
}
