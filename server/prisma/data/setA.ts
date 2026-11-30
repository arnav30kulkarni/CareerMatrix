import type { QuestionSetInput } from '../../src/domain/questionSetSchema.js';

/** The original questionnaire from the single-page prototype. */
export const setA: QuestionSetInput = {
  code: 'SET_A',
  title: 'Career Matrix - Set A',
  sections: {
    MATH: [
      { text: 'A train travels 60 km in 45 minutes. What is its speed in km/h?', options: ['75 km/h', '80 km/h', '60 km/h', '90 km/h'], correct: 1 },
      { text: 'What comes next in the sequence: 2, 6, 12, 20, 30, ?', options: ['36', '40', '42', '44'], correct: 2 },
      { text: 'A shopkeeper buys an item for ₹400 and sells it for ₹500. What is the profit percentage?', options: ['15%', '20%', '25%', '30%'], correct: 2 },
      { text: 'Solve: 3(x + 4) = 27. Find x.', options: ['5', '7', '9', '11'], correct: 0 },
      { text: 'Which of these numbers is a prime number?', options: ['21', '29', '33', '51'], correct: 1 },
    ],
    SCIENCE: [
      { text: 'Which gas do plants absorb from the atmosphere for photosynthesis?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen'], correct: 1 },
      { text: 'What is the SI unit of force?', options: ['Joule', 'Newton', 'Watt', 'Pascal'], correct: 1 },
      { text: 'Which part of a cell controls its activities?', options: ['Mitochondria', 'Nucleus', 'Ribosome', 'Cytoplasm'], correct: 1 },
      { text: 'What type of mirror is typically used in vehicle side mirrors?', options: ['Concave', 'Convex', 'Plane', 'Cylindrical'], correct: 1 },
      { text: 'Which of these is NOT a renewable source of energy?', options: ['Solar', 'Wind', 'Coal', 'Tidal'], correct: 2 },
    ],
    LANGUAGE: [
      { text: 'Choose the correctly spelled word.', options: ['Recieve', 'Receive', 'Receeve', 'Receve'], correct: 1 },
      { text: "Identify the synonym of 'Abundant'.", options: ['Scarce', 'Plentiful', 'Empty', 'Rare'], correct: 1 },
      { text: 'Choose the grammatically correct sentence.', options: ["She don't like tea.", "She doesn't likes tea.", "She doesn't like tea.", 'She not like tea.'], correct: 2 },
      { text: "What is the antonym of 'Optimistic'?", options: ['Hopeful', 'Pessimistic', 'Cheerful', 'Bright'], correct: 1 },
      { text: "Fill in the blank: 'He is good ___ mathematics.'", options: ['in', 'at', 'on', 'of'], correct: 1 },
    ],
    COMMERCE: [
      { text: 'What does GDP stand for?', options: ['Gross Domestic Product', 'General Development Plan', 'Global Distribution Process', 'Gross Direct Profit'], correct: 0 },
      { text: 'If cost price is ₹200 and selling price is ₹250, the profit is:', options: ['₹30', '₹40', '₹50', '₹60'], correct: 2 },
      { text: 'What is the term for money kept in a bank that earns interest?', options: ['Loan', 'Deposit', 'Debt', 'Expense'], correct: 1 },
      { text: 'Which of these is typically a fixed cost for a business?', options: ['Raw materials', 'Rent', 'Usage-based electricity bill', 'Packaging'], correct: 1 },
      { text: 'Entrepreneurship primarily involves:', options: ['Working for a fixed salary', 'Starting and running a business', 'Investing in the stock market only', 'Government service'], correct: 1 },
    ],
    CREATIVITY: [
      { text: 'I enjoy coming up with original ideas or designs.' },
      { text: 'I like expressing myself through drawing, music, or writing.' },
      { text: 'I often think of new ways to solve everyday problems.' },
      { text: 'I enjoy photography, video editing, or storytelling.' },
      { text: 'I get excited imagining how things could look or be different.' },
    ],
    PERSONALITY: [
      { text: 'I enjoy speaking in front of large groups.' },
      { text: 'I feel energized after spending time with many people.' },
      { text: 'I prefer working alone rather than in a team.', reverse: true },
      { text: 'I find it easy to start conversations with strangers.' },
      { text: 'I need quiet time alone to recharge after socializing.', reverse: true },
      { text: 'I enjoy being the centre of attention at gatherings.' },
    ],
    LEADERSHIP: [
      { text: 'I enjoy leading a team or a group project.' },
      { text: 'I can make decisions quickly under pressure.' },
      { text: 'People often come to me for advice or guidance.' },
      { text: 'I like taking responsibility when something goes wrong.' },
      { text: 'I feel comfortable delegating tasks to others.' },
    ],
    EQ: [
      { text: "I stay calm when things don't go as planned." },
      { text: 'I can easily sense how others are feeling.' },
      { text: 'I listen patiently even when I disagree with someone.' },
      { text: 'I think before reacting in stressful situations.' },
      { text: 'I can manage my emotions even in difficult situations.' },
    ],
    TECHNICAL: [
      { text: 'I enjoy figuring out how gadgets and machines work.' },
      { text: 'I like solving computer or coding-related problems.' },
      { text: 'I enjoy repairing broken electronic items.' },
      { text: 'I am curious about how apps and websites are built.' },
      { text: 'I like experimenting with new technology and tools.' },
    ],
    INTEREST: [
      {
        text: 'Which activities do you enjoy the most?',
        options: [
          { text: 'Solving math problems', tags: ['math', 'logical'] },
          { text: 'Helping people', tags: ['emotionalIntelligence', 'social'] },
          { text: 'Drawing or designing', tags: ['creativity'] },
          { text: 'Talking to people', tags: ['communication', 'social'] },
          { text: 'Selling products or ideas', tags: ['business', 'communication'] },
          { text: 'Building or fixing machines', tags: ['technical', 'logical'] },
          { text: 'Writing stories or articles', tags: ['communication', 'creativity'] },
          { text: 'Conducting science experiments', tags: ['science', 'logical'] },
        ],
      },
    ],
  },
};
