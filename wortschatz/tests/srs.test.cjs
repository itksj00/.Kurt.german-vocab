// 실행: npx tsc lib/srs.ts lib/sort.ts --outDir /tmp/x6 --module commonjs --target es2022 --skipLibCheck  후  TZ=Europe/Berlin node tests/srs.test.cjs
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("assert");
const { nextSchedule, startOfDayAfter, isDue, reviewUpdate, isMastered } = require("/tmp/x6/srs.js");
const { undoPatch, sortPatch } = require("/tmp/x6/sort.js");

const at = (y, m, d, h, mi = 0) => new Date(y, m - 1, d, h, mi).getTime(); // 현지 시각
const day = (iso) => { const d = new Date(iso); return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]; };

// 같은 날 몇 시에 풀어도 다음 복습은 현지 N일 뒤 0시
for (const h of [0, 9, 22, 23]) {
  assert.deepStrictEqual(day(nextSchedule(0, true, at(2026, 11, 2, h)).next_review_at), [2026, 11, 4, 0, 0]); // 0→1단계: 2일
  assert.deepStrictEqual(day(nextSchedule(3, false, at(2026, 11, 2, h)).next_review_at), [2026, 11, 3, 0, 0]); // 오답: 1일
}
// 최종 단계 유지(30일), 월 경계
assert.deepStrictEqual(day(nextSchedule(5, true, at(2026, 11, 2, 22)).next_review_at), [2026, 12, 2, 0, 0]);
assert.strictEqual(nextSchedule(5, true, at(2026, 11, 2, 22)).review_stage, 5);
// 22시에 푼 1일 단계 항목은 다음 날 아침 9시에 이미 복습 대상
const wrong = nextSchedule(2, false, at(2026, 11, 2, 22));
assert.strictEqual(isDue(wrong.next_review_at, at(2026, 11, 3, 9)), true);
assert.strictEqual(isDue(wrong.next_review_at, at(2026, 11, 2, 23, 59)), false);
// 서머타임 전환(2026-03-29)을 지나도 0시 유지
assert.deepStrictEqual(day(startOfDayAfter(2, at(2026, 3, 28, 22))), [2026, 3, 30, 0, 0]);
// 너무 늦게 푼 경우 단계 유지 (기존 동작)
const late = nextSchedule(1, true, at(2026, 11, 10, 12), new Date(at(2026, 11, 5, 0)).toISOString());
assert.strictEqual(late.review_stage, 1);
// 분류/되돌리기도 내일 0시
assert.deepStrictEqual(day(undoPatch(at(2026, 11, 2, 22)).next_review_at), [2026, 11, 3, 0, 0]);
assert.deepStrictEqual(day(sortPatch("known", at(2026, 11, 2, 22)).next_review_at), [2026, 11, 3, 0, 0]);

// ── 복습 결과 반영 규칙 ──
const iso = (t) => new Date(t).toISOString();
const NOW = at(2026, 11, 20, 12);
// 복습 시기가 된 단어: 맞히면 한 단계 상승, 틀리면 1일 단계로 리셋
const dueWord = { review_stage: 4, next_review_at: iso(at(2026, 11, 20, 0)) };
assert.strictEqual(reviewUpdate(dueWord, false, NOW).review_stage, 5);
assert.strictEqual(reviewUpdate(dueWord, true, NOW).review_stage, 0);
// 아직 복습 시기가 아닌 단어(연습): 맞혀도 틀려도 일정을 건드리지 않는다
const futureWord = { review_stage: 4, next_review_at: iso(at(2026, 11, 29, 0)) };
assert.strictEqual(reviewUpdate(futureWord, true, NOW), null);
assert.strictEqual(reviewUpdate(futureWord, false, NOW), null);
// 일정이 없는 단어는 복습 대상
assert.strictEqual(reviewUpdate({ review_stage: 0, next_review_at: null }, false, NOW).review_stage, 1);
// 30일 단계 판정
assert.strictEqual(isMastered(4), false);
assert.strictEqual(isMastered(5), true);
console.log("srs: all tests passed");
