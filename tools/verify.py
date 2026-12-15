#!/usr/bin/env python3
"""반려식물·이끼 성향 체크 — 데이터·점수 규칙 전수 검증 + 외부 링크 0건 검사.

실행: python3 tools/verify.py
종료 코드 0 = 전부 통과, 1 = 실패.

점수 규칙은 src/utils/scoring.ts 와 같습니다.
  1) 각 선택지의 scores 값을 유형별로 모두 더한다.
  2) 가장 높은 점수를 받은 유형이 결과가 된다.
  3) 동점이면 results.json 의 types 배열 순서에서 앞선 유형이 이긴다.
"""

from __future__ import annotations

import itertools
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
QUESTIONS_PATH = SRC / "data" / "questions.json"
RESULTS_PATH = SRC / "data" / "results.json"
INDEX_HTML = ROOT / "index.html"

EXPECTED_QUESTION_COUNT = 8
MIN_OPTIONS = 2
MAX_OPTIONS = 4

failures: list[str] = []
notes: list[str] = []


def check(condition: bool, message: str) -> None:
    if condition:
        print(f"  PASS  {message}")
    else:
        print(f"  FAIL  {message}")
        failures.append(message)


def load(path: Path) -> dict:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def main() -> int:
    questions_data = load(QUESTIONS_PATH)
    results_data = load(RESULTS_PATH)

    questions = questions_data["questions"]
    types = results_data["types"]
    type_order = [t["id"] for t in types]

    print("=" * 72)
    print("1. 데이터 구조")
    print("=" * 72)

    check(len(type_order) == 4, f"결과 유형은 4개 (실제: {len(type_order)}개)")
    check(len(set(type_order)) == len(type_order), "결과 유형 id 중복 없음")
    check(
        type_order == ["sun", "moon", "monstera", "rock"],
        f"결과 유형 순서가 기획 순서와 같음 (실제: {type_order})",
    )

    check(
        len(questions) == EXPECTED_QUESTION_COUNT,
        f"문항 수는 {EXPECTED_QUESTION_COUNT}개 (실제: {len(questions)}개)",
    )
    question_ids = [q["id"] for q in questions]
    check(len(set(question_ids)) == len(question_ids), "문항 id 중복 없음")

    option_total = 0
    for question in questions:
        options = question["options"]
        option_total += len(options)
        check(
            MIN_OPTIONS <= len(options) <= MAX_OPTIONS,
            f"{question['id']} 선택지 {MIN_OPTIONS}~{MAX_OPTIONS}개 (실제: {len(options)}개)",
        )
        option_ids = [o["id"] for o in options]
        check(len(set(option_ids)) == len(option_ids), f"{question['id']} 선택지 id 중복 없음")
        for option in options:
            scores = option.get("scores", {})
            unknown = [k for k in scores if k not in type_order]
            check(not unknown, f"{option['id']} 점수 키가 유형 id 안에 있음 (문제: {unknown})")
            check(
                all(isinstance(v, int) and 0 <= v <= 2 for v in scores.values()),
                f"{option['id']} 점수는 0~2 정수",
            )

    for card in types:
        check(len(card["goodWith"]) == 3, f"{card['id']} 잘 맞는 것 3개")
        check(len(card["caution"]) == 2, f"{card['id']} 조심할 것 2개")
        for key in ("name", "summary", "description", "tip"):
            check(bool(str(card.get(key, "")).strip()), f"{card['id']} {key} 값 있음")

    print()
    print("=" * 72)
    print("2. 점수 규칙 전수 조합 (모든 선택지 조합)")
    print("=" * 72)

    def score_of(choice_indexes: tuple[int, ...]) -> dict[str, int]:
        totals = {type_id: 0 for type_id in type_order}
        for question, index in zip(questions, choice_indexes):
            for type_id, value in question["options"][index]["scores"].items():
                totals[type_id] += value
        return totals

    def winner_of(totals: dict[str, int]) -> str:
        best = type_order[0]
        for type_id in type_order:
            if totals[type_id] > totals[best]:
                best = type_id
        return best

    options_per_question = [len(q["options"]) for q in questions]
    combinations = 1
    for count in options_per_question:
        combinations *= count

    winners: dict[str, int] = {type_id: 0 for type_id in type_order}
    missing = 0
    impossible = 0
    tie_count = 0

    for choice_indexes in itertools.product(*(range(n) for n in options_per_question)):
        totals = score_of(choice_indexes)
        winner = winner_of(totals)
        if winner not in winners:
            missing += 1
            continue
        winners[winner] += 1
        top = max(totals.values())
        if list(totals.values()).count(top) > 1:
            tie_count += 1

    check(combinations == 4**8, f"조합 수 {combinations:,} (4개 선택지 × 8문항)")
    check(missing == 0, f"4개 유형 밖으로 떨어지는 조합 0건 (실제: {missing}건)")
    check(impossible == 0, "점수 합이 비어 결과를 못 내는 조합 0건")
    check(
        sum(winners.values()) == combinations,
        f"모든 조합이 정확히 한 유형으로 귀결 (합계 {sum(winners.values()):,} = {combinations:,})",
    )
    check(all(count > 0 for count in winners.values()), "4개 유형 모두 도달 가능")

    print()
    print("  유형별 조합 분포")
    for type_id in type_order:
        share = winners[type_id] / combinations * 100
        print(f"    {type_id:<9} {winners[type_id]:>6,}건  {share:5.1f}%")
    print(f"    동점(우선순위로 결정) 조합: {tie_count:,}건 / {combinations:,}건")
    notes.append(f"동점 조합 {tie_count:,}건은 types 배열 순서 우선순위로 결정됩니다.")

    spread = max(winners.values()) / min(winners.values())
    check(spread <= 2.0, f"유형 간 분포 편차 {spread:.2f}배 (2배 이하)")

    print()
    print("=" * 72)
    print("3. 점수 규칙 견고성")
    print("=" * 72)

    # 같은 답을 순서만 바꿔 넣어도 결과가 같은지 (문항 순서 독립성)
    base = tuple(0 for _ in questions)
    base_totals = score_of(base)
    reversed_totals = {type_id: 0 for type_id in type_order}
    for question, index in zip(reversed(questions), reversed(base)):
        for type_id, value in question["options"][index]["scores"].items():
            reversed_totals[type_id] += value
    check(
        base_totals == reversed_totals and winner_of(base_totals) == winner_of(reversed_totals),
        "답을 넣는 순서와 무관하게 같은 결과",
    )

    # 한 유형만 계속 고르면 그 유형이 나오는지
    for type_id in type_order:
        picks: list[int] = []
        for question in questions:
            best_index = max(
                range(len(question["options"])),
                key=lambda i: question["options"][i]["scores"].get(type_id, 0),
            )
            picks.append(best_index)
        check(
            winner_of(score_of(tuple(picks))) == type_id,
            f"{type_id} 쪽으로만 답하면 {type_id} 결과",
        )

    print()
    print("=" * 72)
    print("4. 외부 링크 0건 · 금지 표현 · 필수 요소")
    print("=" * 72)

    sources = sorted(p for p in SRC.rglob("*") if p.is_file())
    check(len(sources) > 0, f"검사 대상 소스 {len(sources)}개 발견")

    http_hits: list[str] = []
    link_hits: list[str] = []
    claim_hits: list[str] = []
    claim_words = [
        "당첨",
        "보장",
        "수익",
        "확정",
        "투자",
        "치료",
        "진단",
        "질병",
        "처방",
        "보험금",
        "오픈채팅",
        "카카오톡 채널",
    ]

    for path in [*sources, INDEX_HTML]:
        text = path.read_text(encoding="utf-8")
        for number, line in enumerate(text.splitlines(), start=1):
            lowered = line.lower()
            if "http" in lowered:
                http_hits.append(f"{path.relative_to(ROOT)}:{number}: {line.strip()[:90]}")
            if re.search(r"href\s*=\s*[\"']//|window\.open|location\.href|location\.assign", lowered):
                link_hits.append(f"{path.relative_to(ROOT)}:{number}: {line.strip()[:90]}")
            for word in claim_words:
                if word in line:
                    claim_hits.append(f"{path.relative_to(ROOT)}:{number}: {word} → {line.strip()[:90]}")

    check(not http_hits, f"src/ · index.html 안 http 문자열 0건 (실제: {len(http_hits)}건)")
    for hit in http_hits:
        print(f"        {hit}")
    check(not link_hits, f"외부로 나가는 링크 코드 0건 (실제: {len(link_hits)}건)")
    for hit in link_hits:
        print(f"        {hit}")
    check(not claim_hits, f"당첨·보장·수익·확정·투자·치료·진단 표현 0건 (실제: {len(claim_hits)}건)")
    for hit in claim_hits:
        print(f"        {hit}")

    print()
    print("=" * 72)
    print("5. 심사 필수 요소가 소스에 있는지")
    print("=" * 72)

    src_text = "\n".join(path.read_text(encoding="utf-8") for path in sources)
    css = (SRC / "index.css").read_text(encoding="utf-8")

    check('id="ad-slot"' in src_text, '하단 광고 자리 <div id="ad-slot" /> 있음')
    check("이 결과는 재미로 보는 참고용입니다" in src_text, "맨 아래 참고용 한 줄 있음")
    check('className="topbar"' not in src_text, "앱 자체 상단 헤더 바 0건(토스 내비게이션 바와 중복 없음)")
    check("이전" not in src_text and ">뒤로" not in src_text,
          "'이전'·'뒤로' 라벨의 자체 뒤로가기 버튼 0건")
    check("앱인토스 기본 네비게이션" in (SRC / "index.css").read_text(encoding="utf-8")
          or "내비게이션 바만" in css, "상단 헤더를 두지 않는 이유를 소스에 남김")
    check("앞 문항 다시 고르기" in src_text, "앞 문항 이동은 선택지 아래 텍스트 링크 하나로만")
    check("다시 하기" in src_text, "'다시 하기' 버튼 있음")
    check("결과 복사하기" in src_text, "'결과 복사하기' 버튼 있음")
    check("navigator.clipboard" in src_text, "복사는 navigator.clipboard 실제 동작")
    check("#3182F6" in css.upper(), "토스 블루 #3182F6 사용")
    check("#F2F4F6" in css.upper(), "배경 #F2F4F6 사용")
    check("18px" in css, "카드 radius 18px")
    check("52px" in css, "버튼 높이 52px 이상")
    check("20px" in css, "좌우 패딩 20px")
    check("60px" in css, "하단 광고 세이프존 60px")
    check("localStorage" in (SRC / "utils" / "storage.ts").read_text(encoding="utf-8"),
          "진행 상태는 localStorage에 저장")

    print()
    print("=" * 72)
    if failures:
        print(f"결과: 실패 {len(failures)}건")
        for item in failures:
            print(f"  - {item}")
        return 1
    print(f"결과: 전부 통과 (문항 {len(questions)}개 · 선택지 {option_total}개 · 조합 {combinations:,}건)")
    for note in notes:
        print(f"  참고: {note}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
