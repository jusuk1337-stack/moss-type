import { describe, expect, it } from "vitest";
import questionsData from "../data/questions.json";
import resultsData from "../data/results.json";
import type { AnswerMap, QuestionSet, ResultSet } from "../types";
import {
  QUESTIONS,
  RESULTS,
  TYPE_ORDER,
  buildCopyText,
  createEmptyScores,
  evaluateAnswers,
  pickTypeId,
  scoreAnswers,
} from "./scoring";

const questions = QUESTIONS.questions;
const questionsFile = questionsData as QuestionSet;
const resultsFile = resultsData as ResultSet;

function* allAnswerSets(): Generator<AnswerMap> {
  const positions = questions.map(() => 0);

  while (true) {
    const answers: AnswerMap = {};
    for (let index = 0; index < questions.length; index += 1) {
      answers[questions[index].id] = questions[index].options[positions[index]].id;
    }
    yield answers;

    let cursor = questions.length - 1;
    while (cursor >= 0) {
      positions[cursor] += 1;
      if (positions[cursor] < questions[cursor].options.length) {
        break;
      }
      positions[cursor] = 0;
      cursor -= 1;
    }
    if (cursor < 0) {
      return;
    }
  }
}

describe("문항·유형 데이터", () => {
  it("8문항이고 선택지는 2~4개다", () => {
    expect(questionsFile.questions).toHaveLength(8);
    for (const question of questionsFile.questions) {
      expect(question.options.length).toBeGreaterThanOrEqual(2);
      expect(question.options.length).toBeLessThanOrEqual(4);
      expect(question.prompt.trim().length).toBeGreaterThan(0);
      const optionIds = question.options.map((option) => option.id);
      expect(new Set(optionIds).size).toBe(optionIds.length);
    }
    expect(questionsFile.hint.trim().length).toBeGreaterThan(0);
  });

  it("선택지 점수는 정해진 4개 유형 키만 쓴다", () => {
    for (const question of questionsFile.questions) {
      for (const option of question.options) {
        for (const [typeId, value] of Object.entries(option.scores)) {
          expect(TYPE_ORDER).toContain(typeId);
          expect(Number.isInteger(value)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(2);
        }
      }
    }
  });

  it("결과 유형은 4개이고 카드 필수 요소가 다 있다", () => {
    expect(resultsFile.types).toHaveLength(4);
    expect(RESULTS.types.map((type) => type.id)).toEqual([
      "sun",
      "moon",
      "monstera",
      "rock",
    ]);

    const names = new Set<string>();
    for (const type of resultsFile.types) {
      expect(type.name.trim().length).toBeGreaterThan(0);
      expect(type.summary.trim().length).toBeGreaterThan(0);
      expect(type.goodWith).toHaveLength(3);
      expect(type.caution).toHaveLength(2);
      expect(type.tip.trim().length).toBeGreaterThan(0);
      names.add(type.name);
    }
    expect(names.size).toBe(4);
  });
});

describe("점수 계산", () => {
  it("답이 하나도 없으면 정해진 순서의 첫 유형이 나온다", () => {
    const empty = createEmptyScores();
    expect(empty).toEqual({ sun: 0, moon: 0, monstera: 0, rock: 0 });
    expect(pickTypeId(empty)).toBe(TYPE_ORDER[0]);
    expect(evaluateAnswers({})).toBe(RESULTS.types[0]);
  });

  it("문항 순서를 바꿔 넣어도 같은 점수가 나온다", () => {
    const forward: AnswerMap = {};
    const backward: AnswerMap = {};
    questions.forEach((question, index) => {
      const option = question.options[index % question.options.length];
      forward[question.id] = option.id;
    });
    [...questions].reverse().forEach((question, index) => {
      const option = question.options[index % question.options.length];
      backward[question.id] = option.id;
    });

    expect(scoreAnswers(questions, backward)).toEqual(scoreAnswers(questions, forward));
  });

  it("8문항 모든 선택지 조합이 4개 유형 중 하나로 떨어진다", () => {
    const expectedCombinations = questions.reduce(
      (total, question) => total * question.options.length,
      1,
    );
    expect(expectedCombinations).toBe(4 ** 8);

    const winners: Record<string, number> = {};
    const unknown: string[] = [];
    let counted = 0;
    let ties = 0;

    for (const answers of allAnswerSets()) {
      const board = scoreAnswers(questions, answers);
      const winner = pickTypeId(board);
      const result = evaluateAnswers(answers);

      if (!TYPE_ORDER.includes(winner) || result.id !== winner) {
        unknown.push(Object.values(answers).join(","));
      }

      const top = Math.max(...TYPE_ORDER.map((typeId) => board[typeId]));
      if (TYPE_ORDER.filter((typeId) => board[typeId] === top).length > 1) {
        ties += 1;
      }

      winners[winner] = (winners[winner] ?? 0) + 1;
      counted += 1;
    }

    expect(counted).toBe(expectedCombinations);
    expect(unknown).toHaveLength(0);
    expect(Object.keys(winners).sort()).toEqual([...TYPE_ORDER].sort());

    const counts = TYPE_ORDER.map((typeId) => winners[typeId] ?? 0);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(expectedCombinations);
    for (const count of counts) {
      expect(count).toBeGreaterThan(0);
    }
    expect(Math.max(...counts) / Math.min(...counts)).toBeLessThanOrEqual(2);
    expect(ties).toBeLessThan(expectedCombinations);
  });

  it("한 유형 쪽으로만 답하면 그 유형이 결과로 나온다", () => {
    for (const typeId of TYPE_ORDER) {
      const answers: AnswerMap = {};
      for (const question of questions) {
        const best = [...question.options].sort(
          (left, right) => (right.scores[typeId] ?? 0) - (left.scores[typeId] ?? 0),
        )[0];
        answers[question.id] = best.id;
      }
      expect(evaluateAnswers(answers).id).toBe(typeId);
    }
  });

  it("동점이면 types 배열에서 앞선 유형 하나만 고른다", () => {
    expect(pickTypeId({ sun: 5, moon: 5, monstera: 5, rock: 5 })).toBe("sun");
    expect(pickTypeId({ sun: 4, moon: 9, monstera: 4, rock: 4 })).toBe("moon");
    expect(pickTypeId({ sun: 3, moon: 3, monstera: 8, rock: 3 })).toBe("monstera");
    expect(pickTypeId({ sun: 2, moon: 2, monstera: 2, rock: 3 })).toBe("rock");
  });
});

describe("복사 텍스트", () => {
  it("주소나 링크 없이 유형 이름과 잘 맞는 것·조심할 것이 들어 있다", () => {
    for (const type of RESULTS.types) {
      const text = buildCopyText(type);
      expect(text).toContain(type.name);
      expect(text).toContain(type.summary);
      for (const item of type.goodWith) {
        expect(text).toContain(item);
      }
      for (const item of type.caution) {
        expect(text).toContain(item);
      }
      expect(text).not.toContain("://");
      expect(text.toLowerCase()).not.toContain("www.");
      expect(text).not.toMatch(/공유|링크|URL|url/);
      expect(text.trimEnd().endsWith("이 결과는 재미로 보는 참고용입니다.")).toBe(true);
    }
  });
});
