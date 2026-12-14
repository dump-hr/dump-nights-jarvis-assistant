import type { QuizQuestionInput, QuizStoreService } from '@jarvis/database';
import { QUIZ_CHOICES } from '@jarvis/dto';
import type { Tool } from './tool';

export interface QuizToolsDeps {
  quizStore: QuizStoreService;
}

export function createQuizTools({ quizStore }: QuizToolsDeps): Tool[] {
  const saveQuiz: Tool = {
    definition: {
      name: 'save_quiz',
      description:
        'Saves a multiple choice quiz about a note. Use when the user asks for a quiz. Write the questions yourself from the text of the note.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Path of the note the quiz is about.',
          },
          title: { type: 'string', description: 'Short title of the quiz.' },
          questions: {
            type: 'array',
            description: 'The quiz questions.',
            items: {
              type: 'object',
              description: 'One multiple choice question.',
              properties: {
                text: { type: 'string', description: 'The question text.' },
                options: {
                  type: 'array',
                  description: 'Exactly four answer options.',
                  items: { type: 'string', description: 'One answer option.' },
                },
                correctAnswer: {
                  type: 'string',
                  description:
                    'Letter of the correct option: A is the first, D the fourth.',
                  enum: [...QUIZ_CHOICES],
                },
                explanation: {
                  type: 'string',
                  description: 'Short explanation of the correct answer.',
                },
              },
              required: ['text', 'options', 'correctAnswer'],
            },
          },
        },
        required: ['path', 'title', 'questions'],
      },
    },
    async execute({
      path,
      title,
      questions,
    }: {
      path: string;
      title: string;
      questions: QuizQuestionInput[];
    }) {
      const quizId = await quizStore.save(path, title, questions);
      return { quizId, questionCount: questions.length };
    },
  };

  return [saveQuiz];
}
