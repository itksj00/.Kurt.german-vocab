// 에빙하우스 망각곡선 기반 고정 복습 주기 (일 단위).
// stage 0 = 막 외운 상태 → 1일 뒤 첫 복습, 이후 맞힐 때마다 한 단계씩 올라감.
export const REVIEW_INTERVALS_DAYS = [1, 2, 4, 7, 15, 30] as const;
const MAX_STAGE = REVIEW_INTERVALS_DAYS.length - 1;

const DAY_MS = 24 * 60 * 60 * 1000;

export function isDue(nextReviewAt: string | null, now = Date.now()): boolean {
  return !nextReviewAt || new Date(nextReviewAt).getTime() <= now;
}

// 현지 시간 기준 days일 뒤 0시. 복습 시각이 아니라 날짜로 주기를 센다.
// (예: 월요일 22시에 풀고 1일 단계면 화요일 0시부터 복습 대상)
export function startOfDayAfter(days: number, now = Date.now()): string {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).toISOString();
}

export type SrsUpdate = { review_stage: number; next_review_at: string };

// 복습 예정일보다 이 배수 이상 늦게 풀었으면(예: 1일 단계인데 3일 넘게 지남) 맞혀도 단계를 올리지 않는다.
export const OVERDUE_FACTOR = 2;

// 복습 결과에 따른 다음 단계/일정.
// - 틀림: 잊어버린 것으로 보고 처음(1일)으로 리셋
// - 맞힘: 한 단계 상승 (마지막 단계는 30일 간격 유지)
//   단, dueAt(원래 복습 예정일)을 주면 그 단계 간격의 OVERDUE_FACTOR배보다 더 밀린 경우 단계를 올리지 않고 유지한다.
export function nextSchedule(
  currentStage: number,
  correct: boolean,
  now = Date.now(),
  dueAt?: string | null
): SrsUpdate {
  const overdueMs = dueAt ? now - new Date(dueAt).getTime() : 0;
  const tooLate = overdueMs > OVERDUE_FACTOR * REVIEW_INTERVALS_DAYS[Math.min(currentStage, MAX_STAGE)] * DAY_MS;
  const stage = correct ? (tooLate ? Math.min(currentStage, MAX_STAGE) : Math.min(currentStage + 1, MAX_STAGE)) : 0;
  const days = REVIEW_INTERVALS_DAYS[stage];
  return {
    review_stage: stage,
    next_review_at: startOfDayAfter(days, now),
  };
}

// 퀴즈 결과 한 건을 일정에 반영할지 판단한다. null이면 일정을 바꾸지 않는다.
// - 복습 시기가 된 단어: 틀림 → 처음(1일)으로 리셋, 맞힘 → 한 단계 상승
// - 아직 복습 시기가 아닌 단어(연습으로 미리 푼 경우): 맞혀도 틀려도 일정 유지
export function reviewUpdate(
  word: { review_stage: number; next_review_at: string | null },
  wrong: boolean,
  now = Date.now()
): SrsUpdate | null {
  if (!isDue(word.next_review_at, now)) return null;
  return wrong
    ? nextSchedule(word.review_stage, false, now)
    : nextSchedule(word.review_stage, true, now, word.next_review_at);
}

// 30일 단계(마지막 단계)까지 올라온 단어인지
export function isMastered(stage: number): boolean {
  return stage >= MAX_STAGE;
}

// 카드에 표시할 암기 주기 정보: 현재 단계(1부터)와 그 단계의 복습 간격(일)
export function stageInfo(stage: number): { n: number; total: number; days: number } {
  const i = Math.max(0, Math.min(Math.trunc(stage) || 0, MAX_STAGE));
  return { n: i + 1, total: REVIEW_INTERVALS_DAYS.length, days: REVIEW_INTERVALS_DAYS[i] };
}

// 복습 예정일보다 며칠 늦었는지 (일정이 없거나 아직 예정 전이면 0)
export function overdueDays(nextReviewAt: string | null, now: number): number {
  if (!nextReviewAt) return 0;
  const ms = now - new Date(nextReviewAt).getTime();
  return ms > 0 ? Math.floor(ms / DAY_MS) : 0;
}
