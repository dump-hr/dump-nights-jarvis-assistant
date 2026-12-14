import { useQuiz, useSubmitAttempt } from '@/api';
import {
  Button,
  Loader,
  PageHeader,
  Panel,
  QuizQuestion,
  QuizResult,
} from '@/components';
import { AppRoutes, noteTitle } from '@/helpers';
import type { QuizChoice } from '@jarvis/dto';
import { ArrowLeft, Send } from 'lucide-react';
import { useMemo, useState, type SubmitEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import styles from './QuizPage.module.scss';

const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

const BackLink = () => (
  <Link to={AppRoutes.quizzes} className={styles.back}>
    <ArrowLeft size={16} aria-hidden /> All quizzes
  </Link>
);

const QuizRunner = ({ id }: { id: string }) => {
  const quiz = useQuiz(id);
  const submit = useSubmitAttempt(id);
  const [answers, setAnswers] = useState<Record<string, QuizChoice>>({});

  const result = submit.data;
  const resultsById = useMemo(
    () => new Map(result?.results.map((item) => [item.questionId, item])),
    [result],
  );

  if (quiz.isPending) {
    return <Loader label="Loading quiz..." />;
  }

  if (quiz.isError) {
    return (
      <>
        <PageHeader title="Quiz not found">
          <BackLink />
        </PageHeader>
        <Panel title="Unavailable">
          <p className={styles.muted}>
            This quiz does not exist anymore or the link is wrong.
          </p>
        </Panel>
      </>
    );
  }

  const { questions } = quiz.data;
  const answered = questions.filter((question) => answers[question.id]).length;
  const complete = answered === questions.length;

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!complete || submit.isPending) return;

    submit.mutate(
      {
        answers: questions.map((question) => ({
          questionId: question.id,
          answer: answers[question.id],
        })),
      },
      { onSuccess: scrollToTop },
    );
  };

  const retake = () => {
    setAnswers({});
    submit.reset();
    scrollToTop();
  };

  return (
    <>
      <PageHeader
        title={quiz.data.title}
        subtitle={`${noteTitle(quiz.data.notePath)} · ${questions.length} questions`}
      >
        <BackLink />
      </PageHeader>

      {result && <QuizResult result={result} onRetake={retake} />}

      <form className={styles.questions} onSubmit={onSubmit}>
        {questions.map((question, index) => (
          <QuizQuestion
            key={question.id}
            number={index + 1}
            total={questions.length}
            question={question}
            selected={answers[question.id]}
            result={resultsById.get(question.id)}
            onSelect={(choice) =>
              setAnswers((prev) => ({ ...prev, [question.id]: choice }))
            }
          />
        ))}

        {!result && (
          <div className={styles.submitBar}>
            <span className={styles.count} aria-live="polite">
              {answered} of {questions.length} answered
            </span>
            <Button
              type="submit"
              icon={<Send size={16} />}
              loading={submit.isPending}
              disabled={!complete}
            >
              {submit.isPending ? 'Checking...' : 'Submit answers'}
            </Button>
          </div>
        )}
      </form>
    </>
  );
};

export const QuizPage = () => {
  const { id = '' } = useParams();

  return (
    <div className={styles.page}>
      <QuizRunner key={id} id={id} />
    </div>
  );
};
