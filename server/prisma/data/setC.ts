import type { QuestionSetInput } from '../../src/domain/questionSetSchema.js';

/** Third batch for the question bank, same difficulty as sets A and B. */
export const setC: QuestionSetInput = {
  code: 'SET_C',
  title: 'Career Matrix - Set C',
  sections: {
    MATH: [
      { text: 'What is 15% of 240?', options: ['30', '36', '40', '24'], correct: 1 },
      { text: 'A car covers 150 km in 2.5 hours. What is its average speed?', options: ['50 km/h', '60 km/h', '65 km/h', '75 km/h'], correct: 1 },
      { text: 'What comes next in the sequence: 1, 4, 9, 16, 25, ?', options: ['30', '35', '36', '49'], correct: 2 },
      { text: 'Solve: 5x + 3 = 28. Find x.', options: ['4', '5', '6', '7'], correct: 1 },
      { text: 'The ratio of boys to girls in a class of 40 is 3 : 2. How many girls are there?', options: ['16', '20', '24', '12'], correct: 0 },
    ],
    SCIENCE: [
      { text: 'Which planet is known as the Red Planet?', options: ['Venus', 'Jupiter', 'Mars', 'Saturn'], correct: 2 },
      { text: 'What is the chemical symbol for iron?', options: ['Ir', 'Fe', 'In', 'I'], correct: 1 },
      { text: 'Which tissue carries water from the roots to the leaves of a plant?', options: ['Phloem', 'Xylem', 'Stomata', 'Cambium'], correct: 1 },
      { text: 'An object at rest stays at rest unless a force acts on it. This is Newton’s:', options: ['First law', 'Second law', 'Third law', 'Law of gravitation'], correct: 0 },
      { text: 'Which vitamin does the body make when skin is exposed to sunlight?', options: ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin D'], correct: 3 },
    ],
    LANGUAGE: [
      { text: 'Choose the correctly spelled word.', options: ['Seperate', 'Separate', 'Separete', 'Saperate'], correct: 1 },
      { text: "Identify the synonym of 'Diligent'.", options: ['Lazy', 'Hard-working', 'Careless', 'Slow'], correct: 1 },
      { text: 'Choose the grammatically correct sentence.', options: ['Each of the students have a book.', 'Each of the students has a book.', 'Each of the students having a book.', 'Each of the student have a book.'], correct: 1 },
      { text: "What is the antonym of 'Generous'?", options: ['Kind', 'Selfish', 'Giving', 'Helpful'], correct: 1 },
      { text: "Fill in the blank: 'She is interested ___ learning French.'", options: ['on', 'at', 'in', 'for'], correct: 2 },
    ],
    COMMERCE: [
      { text: "What does 'MRP' printed on a product stand for?", options: ['Maximum Retail Price', 'Minimum Retail Price', 'Market Rate Price', 'Manufacturer Recommended Product'], correct: 0 },
      { text: 'A shirt marked ₹800 is sold at a 25% discount. What is the selling price?', options: ['₹550', '₹600', '₹625', '₹650'], correct: 1 },
      { text: 'Which of these is a direct tax?', options: ['GST', 'Customs duty', 'Income tax', 'Excise duty'], correct: 2 },
      { text: 'A business owned and run by a single person is called a:', options: ['Partnership', 'Sole proprietorship', 'Company', 'Cooperative'], correct: 1 },
      { text: 'What is the main purpose of a savings account?', options: ['To borrow money', 'To keep money safely and earn interest', 'To pay taxes', 'To buy shares'], correct: 1 },
    ],
    CREATIVITY: [
      { text: 'I enjoy designing posters, cards or presentations.' },
      { text: 'I like inventing games or new rules for old ones.' },
      { text: 'I often imagine stories or scenes in my head.' },
      { text: 'I enjoy cooking or crafting something without following a guide.' },
      { text: 'I like trying out different styles in my drawing, writing or music.' },
    ],
    PERSONALITY: [
      { text: 'I enjoy group activities more than solo ones.' },
      { text: 'I like introducing myself to new classmates.' },
      { text: 'I would rather read a book alone than go to a crowded event.', reverse: true },
      { text: 'I feel comfortable being the one who speaks for my group.' },
      { text: 'I prefer to stay in the background at social events.', reverse: true },
      { text: 'I get energised by lively discussions with friends.' },
    ],
    LEADERSHIP: [
      { text: "I like being responsible for organising a team's work." },
      { text: 'I speak up when I think a group is going in the wrong direction.' },
      { text: 'I help settle disagreements between friends or teammates.' },
      { text: 'I am comfortable making the final call when a group is stuck.' },
      { text: 'I enjoy guiding younger students or classmates.' },
    ],
    EQ: [
      { text: 'I can tell when someone needs some space.' },
      { text: 'I apologise when I realise I have hurt someone.' },
      { text: 'I stay patient when others make mistakes.' },
      { text: 'I bounce back quickly after a disappointment.' },
      { text: 'I think about how my words will affect others before I speak.' },
    ],
    TECHNICAL: [
      { text: 'I enjoy watching videos about how things are made.' },
      { text: 'I like customising the settings on my phone or computer.' },
      { text: 'I would enjoy building a simple robot or circuit.' },
      { text: 'I like figuring out shortcuts or tricks in apps and games.' },
      { text: 'I am curious about how electricity reaches my home.' },
    ],
    INTEREST: [
      {
        text: 'Which of these school activities do you enjoy most?',
        options: [
          { text: 'Maths olympiads or quizzes', tags: ['math', 'logical'] },
          { text: 'Organising events or running a club', tags: ['leadership', 'business'] },
          { text: 'Art, music or drama', tags: ['creativity'] },
          { text: 'Debates and elocution', tags: ['communication'] },
          { text: 'Tutoring or helping classmates', tags: ['emotionalIntelligence', 'social'] },
          { text: 'Science fairs and lab work', tags: ['science', 'logical'] },
          { text: 'Robotics or computer club', tags: ['technical', 'logical'] },
          { text: 'Writing for the school magazine', tags: ['communication', 'creativity'] },
        ],
      },
    ],
  },
};
