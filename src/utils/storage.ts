import type { AnswerMap, TypeId } from "../types";

const PROGRESS_KEY = "moss-type/progress/v1";
const RESULT_KEY = "moss-type/result/v1";

export interface SavedProgress {
  index: number;
  answers: AnswerMap;
  updatedAt: number;
}

export interface SavedResult {
  typeId: TypeId;
  answers: AnswerMap;
  savedAt: number;
}

function getStorage(): Storage | null {
  try {
    const storage = window.localStorage;
    const probeKey = "moss-type/probe";
    storage.setItem(probeKey, "1");
    storage.removeItem(probeKey);
    return storage;
  } catch {
    return null;
  }
}

function isAnswerMap(value: unknown): value is AnswerMap {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return Object.values(value as Record<string, unknown>).every(
    (answer) => typeof answer === "string",
  );
}

/** 진행 상태 저장. 기기 안에서만 쓰고 서버로 보내지 않아요. */
export function saveProgress(progress: SavedProgress): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // 저장 공간이 가득 차면 진행 저장만 건너뜁니다.
  }
}

export function loadProgress(): SavedProgress | null {
  const storage = getStorage();
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(PROGRESS_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const candidate = parsed as Partial<SavedProgress>;
    if (
      typeof candidate.index !== "number" ||
      typeof candidate.updatedAt !== "number" ||
      !isAnswerMap(candidate.answers)
    ) {
      return null;
    }
    return {
      index: candidate.index,
      answers: candidate.answers,
      updatedAt: candidate.updatedAt,
    };
  } catch {
    return null;
  }
}

export function clearProgress(): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(PROGRESS_KEY);
  } catch {
    // 지우지 못해도 화면은 그대로 진행됩니다.
  }
}

/** 최근 결과 저장. 다시 하기를 눌러도 지우지 않고 새 결과로 덮어씁니다. */
export function saveResult(result: SavedResult): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }
  try {
    storage.setItem(RESULT_KEY, JSON.stringify(result));
  } catch {
    // 저장 공간이 가득 차면 최근 결과 저장만 건너뜁니다.
  }
}

export function loadResult(): SavedResult | null {
  const storage = getStorage();
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(RESULT_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const candidate = parsed as Partial<SavedResult>;
    if (typeof candidate.typeId !== "string" || typeof candidate.savedAt !== "number") {
      return null;
    }
    return {
      typeId: candidate.typeId as TypeId,
      answers: isAnswerMap(candidate.answers) ? candidate.answers : {},
      savedAt: candidate.savedAt,
    };
  } catch {
    return null;
  }
}
