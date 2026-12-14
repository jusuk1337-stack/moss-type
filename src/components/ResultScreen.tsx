import { useState } from "react";
import type { ResultType } from "../types";
import { copyText } from "../utils/clipboard";
import { buildCopyText } from "../utils/scoring";

interface ResultScreenProps {
  result: ResultType;
  onRestart: () => void;
}

type CopyState = "idle" | "copied" | "failed";

export function ResultScreen({ result, onRestart }: ResultScreenProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");

  const handleCopy = async () => {
    const copied = await copyText(buildCopyText(result));
    setCopyState(copied ? "copied" : "failed");
  };

  return (
    <section className="screen screen--result" aria-label="성향 결과">
      <p className="result__eyebrow">나의 반려식물·이끼 성향</p>
      <div className="result__badge" aria-hidden="true">
        {result.emoji}
      </div>
      <h1 className="result__name">{result.name}</h1>
      <p className="result__summary">{result.summary}</p>
      <p className="result__description">{result.description}</p>

      <div className="card">
        <h2 className="card__title">잘 맞는 것</h2>
        <ul className="list">
          {result.goodWith.map((item) => (
            <li key={item} className="list__item list__item--good">
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h2 className="card__title">이런 편이에요</h2>
        <ul className="list">
          {result.caution.map((item) => (
            <li key={item} className="list__item">
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="result__tip">
        <p className="result__tip-title">작은 팁</p>
        <p>{result.tip}</p>
      </div>

      <div className="actions">
        <button type="button" className="button button--primary" onClick={handleCopy}>
          결과 복사하기
        </button>
        <button type="button" className="button button--ghost" onClick={onRestart}>
          다시 하기
        </button>
        <p className="copy-state" role="status" aria-live="polite">
          {copyState === "copied"
            ? "결과를 복사했어요. 메모나 메시지에 붙여 넣어 보세요."
            : null}
          {copyState === "failed"
            ? "복사하지 못했어요. 화면의 내용을 길게 눌러 복사해 주세요."
            : null}
        </p>
      </div>
    </section>
  );
}
