import { quantQuestions } from './quant.js';
import { reasoningQuestions } from './reasoning.js';
import { englishQuestions } from './english.js';
import { awarenessQuestions } from './awareness.js';
import { computerQuestions } from './computer.js';

// Procedurally generate enough placeholder questions to run a 100-question mock test safely.
function generatePlaceholders(subjectId, count, startIndex) {
    const list = [];
    for (let i = 0; i < count; i++) {
        list.push({
            id: `demo-${subjectId}-${startIndex + i}`,
            subject: subjectId,
            topic: `${subjectId}-demo`,
            subtopic: "Demo topic",
            question: `This is a generated demo question for ${subjectId} (Question ${startIndex + i}). What is the answer?`,
            options: ["Option A", "Option B", "Option C", "Option D"],
            correctAnswer: Math.floor(Math.random() * 4),
            explanation: "This is a procedurally generated explanation for the demo question.",
            difficulty: "medium",
            source: "Demo",
            tags: ["demo"]
        });
    }
    return list;
}

const quantExtended = [...quantQuestions, ...generatePlaceholders('quant', 50, quantQuestions.length + 1)];
const reasoningExtended = [...reasoningQuestions, ...generatePlaceholders('reasoning', 50, reasoningQuestions.length + 1)];
const englishExtended = [...englishQuestions, ...generatePlaceholders('english', 50, englishQuestions.length + 1)];

export const QUESTIONS = [
    ...quantExtended,
    ...reasoningExtended,
    ...englishExtended,
    ...awarenessQuestions,
    ...computerQuestions
];

export function getQuestionById(id) {
    return QUESTIONS.find(q => q.id === id);
}
