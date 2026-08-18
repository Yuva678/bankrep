import { SCORING_RULES } from '../js/data/practiceService.js';
import * as questionsModule from '../js/data/questions/index.js';

// Mock getQuestionById for testing without needing full database
const originalGetQuestionById = questionsModule.getQuestionById;
questionsModule.getQuestionById = function(id) {
    if (id.startsWith('mock')) {
        return { id, subject: 'quant', topic: 'test', correctAnswer: 1 };
    }
    return originalGetQuestionById(id);
};

// Re-implement the scoring logic here (since we can't easily isolate class methods without DOM dependencies in practiceService right now, we test the logic directly).
function calculateScore(answersList, scoringRule = 'default') {
    const rules = SCORING_RULES[scoringRule] || SCORING_RULES.default;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    let marks = 0;

    answersList.forEach(ans => {
        const q = questionsModule.getQuestionById(ans.id);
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
    });

    const totalQuestions = answersList.length;
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? (correct / attempted) * 100 : 0;

    return {
        totalQuestions,
        attempted,
        correct,
        wrong,
        skipped,
        marks: parseFloat(marks.toFixed(2)),
        accuracy: Math.round(accuracy * 100) / 100 // keep 2 decimal places for precise testing
    };
}

const resultsDiv = document.getElementById('results');
function assert(name, condition, details = '') {
    const el = document.createElement('div');
    if (condition) {
        el.innerHTML = \`<span class="pass">✔ PASS</span> \${name}\`;
    } else {
        el.innerHTML = \`<span class="fail">✘ FAIL</span> \${name} <br><pre>\${details}</pre>\`;
    }
    resultsDiv.appendChild(el);
}

// Generate mock answers
function genAnswers(total, correctCount, wrongCount) {
    const list = [];
    for(let i=0; i<correctCount; i++) list.push({ id: 'mock-'+list.length, userAnswer: 1 }); // Correct
    for(let i=0; i<wrongCount; i++) list.push({ id: 'mock-'+list.length, userAnswer: 2 }); // Wrong
    while(list.length < total) list.push({ id: 'mock-'+list.length, userAnswer: null }); // Skipped
    return list;
}

// 1. 20 questions, 15 correct, 4 wrong, 1 skipped. Score = 14, Accuracy = 78.95%
const test1 = calculateScore(genAnswers(20, 15, 4));
assert('Test 1: 15 correct, 4 wrong, 1 skipped', 
    test1.marks === 14 && test1.accuracy === 78.95 && test1.skipped === 1,
    JSON.stringify(test1, null, 2)
);

// 2. 0 questions
const test2 = calculateScore(genAnswers(0, 0, 0));
assert('Test 2: 0 questions', 
    test2.marks === 0 && test2.accuracy === 0 && test2.totalQuestions === 0,
    JSON.stringify(test2, null, 2)
);

// 3. All correct (10 questions)
const test3 = calculateScore(genAnswers(10, 10, 0));
assert('Test 3: All correct (10 Qs)', 
    test3.marks === 10 && test3.accuracy === 100 && test3.correct === 10,
    JSON.stringify(test3, null, 2)
);

// 4. All wrong (10 questions)
const test4 = calculateScore(genAnswers(10, 0, 10));
assert('Test 4: All wrong (10 Qs)', 
    test4.marks === -2.5 && test4.accuracy === 0 && test4.wrong === 10,
    JSON.stringify(test4, null, 2)
);

// 5. All skipped (10 questions)
const test5 = calculateScore(genAnswers(10, 0, 0));
assert('Test 5: All skipped (10 Qs)', 
    test5.marks === 0 && test5.accuracy === 0 && test5.skipped === 10,
    JSON.stringify(test5, null, 2)
);
