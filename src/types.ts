export type TypeId = "sun" | "moon" | "monstera" | "rock";

export interface QuestionOption {
  id: string;
  label: string;
  scores: Partial<Record<TypeId, number>>;
}

export interface Question {
  id: string;
  prompt: string;
  options: QuestionOption[];
}

export interface QuestionSet {
  version: number;
  hint: string;
  questions: Question[];
}

export interface ResultType {
  id: TypeId;
  emoji: string;
  name: string;
  summary: string;
  description: string;
  goodWith: string[];
  caution: string[];
  tip: string;
}

export interface ResultSet {
  version: number;
  types: ResultType[];
}

/** 문항 id → 고른 선택지 id */
export type AnswerMap = Record<string, string>;
