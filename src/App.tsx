import { useCallback, useEffect, useState } from "react";
import { QuestionScreen } from "./components/QuestionScreen";
import { ResultScreen } from "./components/ResultScreen";
import type { AnswerMap } from "./types";
import { QUESTIONS, evaluateAnswers, isComplete } from "./utils/scoring";
import { clearProgress, loadProgress, saveProgress, saveResult } from "./utils/storage";

/** 앱을 다시 열었을 때 이어 볼 수 있는 시간. 지나면 1번 문항부터 시작해요. */
const RESUME_WINDOW_MS = 10 * 60 * 1000;
const LAST_INDEX = QUESTIONS.questions.length - 1;

interface AppState {
  index: number;
  answers: AnswerMap;
  done: boolean;
}

function freshState(): AppState {
  return { index: 0, answers: {}, done: false };
}

function readInitialState(): AppState {
  const saved = loadProgress();
  if (!saved) {
    return freshState();
  }
  // 끝까지 답한 기록은 결과 화면으로 되돌리지 않고, 새로 시작합니다.
  if (isComplete(saved.answers)) {
    return freshState();
  }
  // 새로고침이나 잠깐 닫았다가 다시 열었을 때만 이어서 봅니다.
  if (saved.index === 0 || Date.now() - saved.updatedAt > RESUME_WINDOW_MS) {
    return freshState();
  }
  return {
    index: Math.min(saved.index, LAST_INDEX),
    answers: { ...saved.answers },
    done: false,
  };
}

export default function App() {
  const [state, setState] = useState<AppState>(readInitialState);

  useEffect(() => {
    saveProgress({
      index: state.index,
      answers: state.answers,
      updatedAt: Date.now(),
    });

    if (state.done) {
      const finished = evaluateAnswers(state.answers);
      saveResult({
        typeId: finished.id,
        answers: state.answers,
        savedAt: Date.now(),
      });
    }
  }, [state]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [state.index, state.done]);

  const handleChoose = useCallback((optionId: string) => {
    setState((prev) => {
      if (prev.done) {
        return prev;
      }
      const question = QUESTIONS.questions[prev.index];
      const answers = { ...prev.answers, [question.id]: optionId };
      const done = isComplete(answers);
      return {
        index: done ? prev.index : Math.min(prev.index + 1, LAST_INDEX),
        answers,
        done,
      };
    });
  }, []);

  const handleBack = useCallback(() => {
    setState((prev) =>
      prev.index === 0 ? prev : { ...prev, index: prev.index - 1, done: false },
    );
  }, []);

  const handleRestart = useCallback(() => {
    clearProgress();
    setState(freshState());
  }, []);

  const result = state.done ? evaluateAnswers(state.answers) : null;
  const question = QUESTIONS.questions[state.index];

  return (
    <div className="app">
      <main className="app__content">
        {result ? (
          <ResultScreen result={result} onRestart={handleRestart} />
        ) : (
          <QuestionScreen
            key={question.id}
            question={question}
            step={state.index + 1}
            total={QUESTIONS.questions.length}
            hint={QUESTIONS.hint}
            onChoose={handleChoose}
            onBack={state.index > 0 ? handleBack : undefined}
          />
        )}
      </main>

      <footer className="app__footer">
        <p className="app__notice">이 결과는 재미로 보는 참고용입니다</p>
        <div id="ad-slot" />
      </footer>
    </div>
  );
}
