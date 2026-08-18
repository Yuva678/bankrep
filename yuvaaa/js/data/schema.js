export const INITIAL_DATA = {
    progress: {
        currentPhaseId: 'phase-1'
    },
    phases: [
        { id: 'phase-1', title: 'Phase 1 - Foundation', description: 'Understand concepts, build fundamentals, complete basic questions, establish study routine.' },
        { id: 'phase-2', title: 'Phase 2 - Topic Practice', description: 'Topic-wise practice, previous-year questions, accuracy, identify weak areas.' },
        { id: 'phase-3', title: 'Phase 3 - Prelims Preparation', description: 'Speed, timed sectional practice, prelims-level questions, accuracy under time pressure.' },
        { id: 'phase-4', title: 'Phase 4 - Mains Preparation', description: 'Advanced Quant, Data Interpretation, Advanced Reasoning, General Awareness, Banking Awareness, etc.' },
        { id: 'phase-5', title: 'Phase 5 - Mock Test Preparation', description: 'Sectional tests, full-length tests, time management, exam strategy, analysis.' },
        { id: 'phase-6', title: 'Phase 6 - Exam Specific Preparation', description: 'Target exam syllabus, exam-specific practice, previous-year papers, full mocks, final revision.' }
    ],
    subjects: [
        {
            id: 'quant',
            name: 'Quantitative Aptitude',
            type: 'prelims_mains', // Tag for later
            topics: [
                { id: 'q-percentage', name: 'Percentage', subtopics: ['Basic percentage', 'Percentage increase/decrease', 'Successive percentage', 'Percentage comparison'] },
                { id: 'q-profit-loss', name: 'Profit & Loss', subtopics: ['Cost price', 'Selling price', 'Marked price', 'Discount', 'Successive discounts'] },
                { id: 'q-ratio', name: 'Ratio & Proportion', subtopics: [] },
                { id: 'q-si', name: 'Simple Interest', subtopics: [] },
                { id: 'q-ci', name: 'Compound Interest', subtopics: [] },
                { id: 'q-prob', name: 'Probability', subtopics: [] }
            ]
        },
        {
            id: 'reasoning',
            name: 'Reasoning Ability',
            type: 'prelims_mains',
            topics: [
                { id: 'r-inequality', name: 'Inequality', subtopics: [] },
                { id: 'r-syllogism', name: 'Syllogism', subtopics: [] },
                { id: 'r-puzzles', name: 'Puzzles', subtopics: ['Floor based', 'Box based', 'Scheduling'] },
                { id: 'r-seating', name: 'Seating Arrangement', subtopics: ['Linear', 'Circular', 'Square/Rectangular'] },
                { id: 'r-blood', name: 'Blood Relations', subtopics: [] }
            ]
        },
        {
            id: 'english',
            name: 'English Language',
            type: 'prelims_mains',
            topics: [
                { id: 'e-grammar', name: 'Grammar', subtopics: ['Parts of Speech', 'Subject-Verb Agreement', 'Tenses', 'Articles', 'Prepositions'] },
                { id: 'e-vocab', name: 'Vocabulary', subtopics: [] },
                { id: 'e-rc', name: 'Reading Comprehension', subtopics: [] },
                { id: 'e-cloze', name: 'Cloze Test', subtopics: [] },
                { id: 'e-error', name: 'Error Detection', subtopics: [] }
            ]
        },
        {
            id: 'ga',
            name: 'General Awareness',
            type: 'mains',
            topics: [
                { id: 'ga-national', name: 'National Affairs', subtopics: [] },
                { id: 'ga-economy', name: 'Economy', subtopics: [] },
                { id: 'ga-schemes', name: 'Government Schemes', subtopics: [] }
            ]
        },
        {
            id: 'banking',
            name: 'Banking Awareness',
            type: 'mains',
            topics: [
                { id: 'ba-basics', name: 'Banking Basics', subtopics: [] },
                { id: 'ba-rbi', name: 'RBI', subtopics: [] },
                { id: 'ba-npa', name: 'NPA', subtopics: [] }
            ]
        },
        {
            id: 'computer',
            name: 'Computer Awareness',
            type: 'mains',
            topics: [
                { id: 'c-fundamentals', name: 'Computer Fundamentals', subtopics: [] },
                { id: 'c-hardware', name: 'Hardware', subtopics: [] },
                { id: 'c-software', name: 'Software', subtopics: [] }
            ]
        },
        {
            id: 'descriptive',
            name: 'Descriptive English',
            type: 'po',
            topics: [
                { id: 'd-essay', name: 'Essay', subtopics: [] },
                { id: 'd-letter', name: 'Letter Writing', subtopics: [] },
                { id: 'd-precis', name: 'Precis Writing', subtopics: [] }
            ]
        },
        {
            id: 'interview',
            name: 'Interview Preparation',
            type: 'po',
            topics: [
                { id: 'i-banking', name: 'Banking Knowledge', subtopics: [] },
                { id: 'i-hr', name: 'HR Questions', subtopics: [] },
                { id: 'i-mock', name: 'Mock Interviews', subtopics: [] }
            ]
        }
    ]
};

// Define statuses configuration for UI consistency
export const STATUSES = {
    'not_started': { id: 'not_started', label: 'Not Started', icon: 'circle', colorClass: 'badge-default' },
    'learning': { id: 'learning', label: 'Learning', icon: 'book-open', colorClass: 'badge-warning' },
    'practicing': { id: 'practicing', label: 'Practicing', icon: 'pen-tool', colorClass: 'badge-info' },
    'strong': { id: 'strong', label: 'Strong', icon: 'check-circle', colorClass: 'badge-success' },
    'needs_revision': { id: 'needs_revision', label: 'Needs Revision', icon: 'alert-triangle', colorClass: 'badge-danger' }
};
