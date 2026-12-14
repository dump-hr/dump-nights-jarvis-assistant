import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AssistantProvider, Layout, SettingsProvider } from '@/components';
import { AppRoutes } from '@/helpers';
import {
  CareerPage,
  ChatPage,
  HomePage,
  NotFoundPage,
  ProgressPage,
  QuizPage,
  QuizzesPage,
  SettingsPage,
} from '@/pages';

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <AssistantProvider>
          <Layout>
            <Routes>
              <Route path={AppRoutes.home} element={<HomePage />} />
              <Route path={AppRoutes.chat} element={<ChatPage />} />
              <Route path={AppRoutes.quizzes} element={<QuizzesPage />} />
              <Route path={AppRoutes.quiz} element={<QuizPage />} />
              <Route path={AppRoutes.progress} element={<ProgressPage />} />
              <Route path={AppRoutes.career} element={<CareerPage />} />
              <Route path={AppRoutes.settings} element={<SettingsPage />} />
              <Route path={AppRoutes.notFound} element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </AssistantProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
