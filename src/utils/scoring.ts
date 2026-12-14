import questionData from "../data/questions.json";
import resultData from "../data/results.json";
import type {
  AnswerMap,
  Question,
  QuestionSet,
  ResultSet,
  ResultType,
  TypeId,
} from "../types";

export const QUESTIONS = questionData as QuestionSet;
export const RESULTS = resultData as ResultSet;

/** 동점일 때 이기는 순서. results.json 의 types 배열 순서를 그대로 씁니다. */
export const TYPE_ORDER: TypeId[] = RESULTS.types.map((type) => type.id);

export type ScoreBoard = Record<TypeId, number>;

export function createEmptyScores(): ScoreBoard {
  const board = {} as ScoreBoard;
  for (const typeId of TYPE_ORDER) {
    board[typeId] = 0;
  }
  return board;
}

/** 고른 선택지의 점수를 유형별로 모두 더합니다. 화면과 무관한 순수 함수예요. */
export function scoreAnswers(
  questions: readonly Question[],
  answers: AnswerMap,
): ScoreBoard {
  const board = createEmptyScores();

  for (const question of questions) {
    const optionId = answers[question.id];
    if (!optionId) {
      continue;
    }
    const option = question.options.find((candidate) => candidate.id === optionId);
    if (!option) {
      continue;
    }
    for (const typeId of TYPE_ORDER) {
      const value = option.scores[typeId];
      if (typeof value === "number") {
        board[typeId] += value;
      }
    }
  }

  return board;
}

/** 가장 높은 점수의 유형. 동점이면 TYPE_ORDER 에서 앞선 유형이 이깁니다. */
export function pickTypeId(board: ScoreBoard): TypeId {
  let best = TYPE_ORDER[0];
  for (const typeId of TYPE_ORDER) {
    if (board[typeId] > board[best]) {
      best = typeId;
    }
  }
  return best;
}

export function findType(typeId: TypeId): ResultType {
  const found = RESULTS.types.find((type) => type.id === typeId);
  if (!found) {
    throw new Error(`결과 유형을 찾지 못했어요: ${typeId}`);
  }
  return found;
}

export function evaluateAnswers(answers: AnswerMap): ResultType {
  return findType(pickTypeId(scoreAnswers(QUESTIONS.questions, answers)));
}

export function isComplete(answers: AnswerMap): boolean {
  return QUESTIONS.questions.every((question) => Boolean(answers[question.id]));
}

/** 결과 카드와 같은 내용을 복사용 텍스트로 만듭니다. 주소나 링크는 넣지 않아요. */
export function buildCopyText(result: ResultType): string {
  return [
    `${result.emoji} ${result.name}`,
    result.summary,
    "",
    "[ 잘 맞는 것 ]",
    ...result.goodWith.map((item) => `- ${item}`),
    "",
    "[ 이런 편이에요 ]",
    ...result.caution.map((item) => `- ${item}`),
    "",
    "이 결과는 재미로 보는 참고용입니다.",
  ].join("\n");
}
