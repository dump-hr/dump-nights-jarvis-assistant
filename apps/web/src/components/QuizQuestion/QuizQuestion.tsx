import {
  QUIZ_CHOICES,
  type AttemptQuestionResultDto,
  type QuizChoice,
  type QuizQuestionDto,
} from '@jarvis/dto';
import { Check, X } from 'lucide-react';
import styles from './QuizQuestion.module.scss';

interface QuizQuestionProps {
  number: number;
  total: number;
  question: QuizQuestionDto;
  selected?: QuizChoice;
  result?: AttemptQuestionResultDto;
  onSelect: (choice: QuizChoice) => void;
}

export const QuizQuestion = ({
  number,
  total,
  question,
  selected,
  result,
  onSelect,
}: QuizQuestionProps) => {
  const state = result ? (result.isCorrect ? styles.right : styles.wrong) : '';

  return (
    <fieldset className={`${styles.question} ${state}`} disabled={!!result}>
      <span className={styles.counter}>
        Question {number} of {total}
      </span>
      <legend className={styles.text}>{question.text}</legend>

      <div className={styles.options}>
        {question.options.slice(0, QUIZ_CHOICES.length).map((option, index) => {
          const choice = QUIZ_CHOICES[index];
          const isAnswer = result?.correctAnswer === choice;
          const isWrongPick =
            !!result && !result.isCorrect && result.answer === choice;

          return (
            <label
              key={choice}
              className={[
                styles.option,
                selected === choice && styles.selected,
                isAnswer && styles.answer,
                isWrongPick && styles.wrongPick,
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <input
                type="radio"
                name={question.id}
                value={choice}
                checked={selected === choice}
                onChange={() => onSelect(choice)}
                className={styles.radio}
              />
              <span className={styles.letter} aria-hidden>
                {choice}
              </span>
              <span className={styles.optionText}>{option}</span>
              {isAnswer && (
                <Check size={18} className={styles.mark} aria-label="Correct answer" />
              )}
              {isWrongPick && (
                <X size={18} className={styles.mark} aria-label="Your answer" />
              )}
            </label>
          );
        })}
      </div>

      {result && (
        <p className={styles.feedback}>
          <strong>
            {result.isCorrect
              ? 'Correct.'
              : `The correct answer is ${result.correctAnswer}.`}
          </strong>{' '}
          {result.explanation}
        </p>
      )}
    </fieldset>
  );
};
