import type { Question } from "../types";

interface QuestionScreenProps {
  question: Question;
  step: number;
  total: number;
  hint: string;
  onChoose: (optionId: string) => void;
  onBack?: () => void;
}

export function QuestionScreen({
  question,
  step,
  total,
  hint,
  onChoose,
  onBack,
}: QuestionScreenProps) {
  const percent = Math.round((step / total) * 100);

  return (
    <section className="screen" aria-label={`${step}번째 문항`}>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-label="문항 진행"
      >
        <span className="progress__count">
          {step} / {total}
        </span>
        <span className="progress__track">
          <span className="progress__bar" style={{ width: `${percent}%` }} />
        </span>
      </div>

      <h1 className="question__prompt">{question.prompt}</h1>
      <p className="question__hint">{hint}</p>

      <div className="question__options">
        {question.options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="option"
            onClick={() => onChoose(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* 상단 헤더·뒤로가기 버튼 대신, 선택지 아래 보조 텍스트 링크 하나만 둡니다. */}
      {onBack ? (
        <button type="button" className="question__back" onClick={onBack}>
          앞 문항 다시 고르기
        </button>
      ) : null}
    </section>
  );
}
