import type { QuestionSetInput } from '../../src/domain/questionSetSchema.js';

/** A parallel set at the same difficulty, so retakes and neighbours see different questions. */
export const setB: QuestionSetInput = {
  code: 'SET_B',
  title: 'Career Matrix - Set B',
  sections: {
    MATH: [
      { text: 'If 5 pencils cost ₹35, how much do 8 pencils cost?', options: ['₹48', '₹56', '₹63', '₹40'], correct: 1 },
      { text: 'What comes next in the sequence: 3, 9, 27, 81, ?', options: ['162', '243', '324', '108'], correct: 1 },
      { text: 'What is the average of 12, 15, 18, 21 and 24?', options: ['16', '18', '19', '20'], correct: 1 },
      { text: 'Solve: 2x − 7 = 11. Find x.', options: ['7', '8', '9', '10'], correct: 2 },
      { text: 'A rectangle is 12 cm long and 5 cm wide. How long is its diagonal?', options: ['13 cm', '15 cm', '17 cm', '11 cm'], correct: 0 },
    ],
    SCIENCE: [
      { text: 'What is the chemical formula of common salt?', options: ['KCl', 'NaCl', 'Na₂CO₃', 'CaCl₂'], correct: 1 },
      { text: 'Which organ filters waste from the blood to form urine?', options: ['Liver', 'Heart', 'Kidney', 'Lungs'], correct: 2 },
      { text: 'Roughly how fast does light travel in a vacuum?', options: ['3 × 10⁸ m/s', '3 × 10⁶ m/s', '3 × 10⁵ m/s', '3 × 10¹⁰ m/s'], correct: 0 },
      { text: 'What is the pH of pure water at 25 °C?', options: ['0', '7', '10', '14'], correct: 1 },
      { text: 'Which blood cells help the body fight infection?', options: ['Red blood cells', 'Platelets', 'White blood cells', 'Plasma'], correct: 2 },
    ],
    LANGUAGE: [
      { text: 'Choose the correctly spelled word.', options: ['Accomodate', 'Acommodate', 'Accommodate', 'Acomodate'], correct: 2 },
      { text: "Identify the synonym of 'Brief'.", options: ['Lengthy', 'Short', 'Detailed', 'Slow'], correct: 1 },
      { text: 'Choose the grammatically correct sentence.', options: ['Neither of them were present.', 'Neither of them was present.', 'Neither of them are present.', 'Neither of them be present.'], correct: 1 },
      { text: "What is the antonym of 'Ancient'?", options: ['Old', 'Modern', 'Historic', 'Aged'], correct: 1 },
      { text: "Fill in the blank: 'She has been living here ___ 2015.'", options: ['for', 'since', 'from', 'by'], correct: 1 },
    ],
    COMMERCE: [
      { text: "What does 'GST' stand for in India?", options: ['Goods and Services Tax', 'General Sales Tax', 'Government Service Tax', 'Gross Sales Turnover'], correct: 0 },
      { text: 'What is the simple interest on ₹1,000 at 10% per year for 2 years?', options: ['₹100', '₹150', '₹200', '₹210'], correct: 2 },
      { text: 'A person who buys goods for their own use is called a:', options: ['Producer', 'Consumer', 'Wholesaler', 'Retailer'], correct: 1 },
      { text: "Which institution is India's central bank?", options: ['State Bank of India', 'Reserve Bank of India', 'NABARD', 'SEBI'], correct: 1 },
      { text: 'When demand for a product rises and supply stays the same, its price usually:', options: ['Falls', 'Rises', 'Stays the same', 'Drops to zero'], correct: 1 },
    ],
    CREATIVITY: [
      { text: 'I often doodle, sketch or design things in my free time.' },
      { text: 'I like finding unusual uses for everyday objects.' },
      { text: 'I enjoy writing poems, stories or song lyrics.' },
      { text: 'I like arranging or decorating spaces so they look good.' },
      { text: 'I come up with lots of ideas when brainstorming with friends.' },
    ],
    PERSONALITY: [
      { text: 'I enjoy meeting new people at events.' },
      { text: 'I feel comfortable speaking up in class discussions.' },
      { text: 'I prefer a quiet evening at home over a party.', reverse: true },
      { text: 'I make friends easily when I join a new group.' },
      { text: 'Long conversations with many people leave me tired.', reverse: true },
      { text: 'I like taking part in stage performances or debates.' },
    ],
    LEADERSHIP: [
      { text: "I often take charge when a group can't decide what to do." },
      { text: 'I like setting goals and making plans for a team.' },
      { text: 'I can motivate others when they lose interest.' },
      { text: 'I stick to a decision I believe in, even when some people disagree.' },
      { text: 'I volunteer to organise events or activities.' },
    ],
    EQ: [
      { text: "I notice when a friend is upset even if they don't say it." },
      { text: 'I can calm myself down when I feel angry.' },
      { text: 'I accept feedback without getting defensive.' },
      { text: 'I try to understand the other side in an argument.' },
      { text: 'I can stay focused even when I am worried about something.' },
    ],
    TECHNICAL: [
      { text: 'I like taking apart toys or devices to see what is inside.' },
      { text: 'I enjoy using apps or software to build or automate things.' },
      { text: 'I am interested in robotics or electronics kits.' },
      { text: 'I like reading about new gadgets and technology.' },
      { text: 'I enjoy setting up or fixing things like Wi-Fi, phones or computers.' },
    ],
    INTEREST: [
      {
        text: 'Which of these would you happily spend a free afternoon on?',
        options: [
          { text: 'Working out puzzles and brain teasers', tags: ['math', 'logical'] },
          { text: 'Volunteering or caring for others', tags: ['emotionalIntelligence', 'social'] },
          { text: 'Painting, crafting or making videos', tags: ['creativity'] },
          { text: 'Debating or public speaking', tags: ['communication', 'leadership'] },
          { text: 'Running a small stall or online shop', tags: ['business', 'communication'] },
          { text: 'Coding or tinkering with electronics', tags: ['technical', 'logical'] },
          { text: 'Reading and writing blogs or poems', tags: ['communication', 'creativity'] },
          { text: 'Exploring nature, animals or the human body', tags: ['science', 'logical'] },
        ],
      },
    ],
  },
};
