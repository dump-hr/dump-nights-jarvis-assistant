export const AppRoutes = {
  home: '/',
  chat: '/chat',
  career: '/career',
  quizzes: '/quizzes',
  quiz: '/quizzes/:id',
  progress: '/progress',
  settings: '/settings',
  notFound: '*',
} as const;

export const quizPath = (id: string) => `${AppRoutes.quizzes}/${id}`;
