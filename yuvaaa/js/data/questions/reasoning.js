export const reasoningQuestions = [
    {
        id: "reasoning-syl-001",
        subject: "reasoning",
        topic: "r-syllogism",
        subtopic: "Basic",
        question: "Statements:\nSome cats are dogs.\nNo dog is a cow.\n\nConclusions:\nI. Some cats are not cows.\nII. Some cows are cats.",
        options: ["Only conclusion I follows", "Only conclusion II follows", "Either I or II follows", "Neither I nor II follows", "Both I and II follow"],
        correctAnswer: 0,
        explanation: "Cats that are dogs can never be cows. So, 'Some cats are not cows' is definitely true. The relation between remaining cats and cows is unknown, so II does not follow.",
        difficulty: "medium",
        exam: "SBI PO",
        year: 2021,
        source: "Previous Year",
        tags: ["logic"]
    }
];
