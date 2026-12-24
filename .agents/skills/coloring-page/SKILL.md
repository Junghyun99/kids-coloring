---
name: coloring-page
description: 아동용 색칠놀이 도안을 생성하거나 PNG 선화를 칸별 SVG로 변환해 등록하고 색칠 기능을 검증할 때 사용한다. 그림의 의미와 사용성은 LLM이 검토하고 변환과 기능 검사는 로컬 스크립트로 실행한다.
---

# 색칠놀이 도안 제작

저장소 루트에서 실행한다. 예시 키 `puppy`를 대상 파일 키로 바꾼다. 새 키는 영문 소문자, 숫자, 하이픈으로 만들고 기존 파일 및 등록 ID와 중복되지 않게 한다.

## 작업 분담

| 단계 | LLM이 판단할 일 | 도구가 실행할 일 |
|---|---|---|
| 원본 | 요청에 맞는 구도, 난이도, 선화 채택 여부 | 이미지 생성 도구가 새 PNG 제작 |
| SVG 변환 | 분리할 부위, 고정할 세부 묘사, 보정 위치 | `trace.cjs`가 흑백 분리, 윤곽 추출, 곡선 변환, 칸 계산 |
| 미리보기 | 기본 배색의 적합성, 필요한 색 변경 | `trace.cjs`가 기본 팔레트와 지정 색 적용 |
| 등록 | 검토한 도안 이름과 예상 칸 수 확정 | `trace.cjs --write`가 SVG와 JS 생성, 목록 등록, 단일 HTML 빌드 |
| 기능 검사 | 실패 원인과 작은 칸의 사용성 검토 | `check_page.py`가 좌표와 이웃 추정, 브라우저 조작, 픽셀 비교, 보고서 생성 |

새 그림은 이미지 생성 도구로 만든다. PNG와 검토된 JSON이 있으면 변환과 기능 검사는 모델 호출 없이 실행할 수 있다.

## 실행 경로

- **검사만 요청**하면 4단계로 간다. 소스가 바뀌어 번들이 오래됐으면 먼저 `python3 scripts/build.py`를 실행한다.
- **같은 원본과 설정으로 재빌드**하면 3단계부터 실행한다.
- **새 PNG 또는 변경된 선화**는 1단계부터 진행한다. 사용자 제공 PNG가 적합하면 이미지 생성을 생략한다.

### 1. LLM 판단과 이미지 생성 도구 — 원본 준비

요청한 주제, 자세, 소품을 아래 프롬프트에 반영한다.

> Original preschool coloring book page of [subject], landscape 14:11. One large expressive subject, simple silhouette, few props. Bold smooth black lines of even width on pure white. Fully enclose every independently paintable region, especially where limbs meet the body. Large blank cells, clear separations. Keep all contours within a 6% white margin. No shadows, gray, texture, text, border or hatching.

원본을 보고 잘림, 열린 선, 지나치게 작은 무늬를 확인한다. 생성한 그림에 결함이 많으면 구도를 단순화해 다시 생성한다. 선택한 원본을 `sources/puppy.png`로 저장하고 `sources/puppy.json`에 이름을 기록한다. 최소 설정은 `{"name":"공놀이 강아지"}`다. 기존 설정을 참고하되 다른 그림의 좌표와 번호를 복사하지 않는다.

### 2. 스크립트 분석 → LLM 검토 → 설정 반영

`node scripts/trace.cjs puppy`를 실행한다. 출력의 윤곽 번호, 편집 여부, 원본 기준 경계 상자와 `review/puppy.svg`를 원본과 대조한다.

- **LLM 판단** — 예를 들어 얼굴과 귀가 한 칸으로 연결됐다면 각각 칠해야 하는지 판단한다. 분리가 필요하면 `bridges`에 `[시작X, 시작Y, 끝X, 끝Y, 반지름]`을 기록한다. 원본 PNG 왼쪽 위가 좌표 원점이다.
- **스크립트 처리** — 같은 명령을 다시 실행해 보정선을 적용하고 윤곽을 재계산한다. 필요에 따라 흑백 분리 기준 `threshold`와 작은 윤곽 제거 기준 `minArea`를 조정한다. 경계가 달라지면 번호가 바뀔 수 있으므로 기존 `locked`와 `colors`를 비우고 결과를 다시 검토한다.
- **LLM 판단** — 눈의 반사광처럼 흰색을 유지할 윤곽 번호는 `locked`에 넣는다. 기본 배색을 바꿀 때만 `colors`에 윤곽 번호와 소문자 6자리 색상 코드(# 제외)를 넣는다. 재실행 후 시각적으로 확인한 최종 칸 수를 `expected`에 기록한다. 수치가 달라졌다면 원인을 먼저 확인한다.

### 3. 스크립트 실행 — 등록과 빌드

`node scripts/trace.cjs puppy --write`로 예상 칸 수를 확인하고 `assets/drawings/animals/puppy.svg`, 같은 경로의 JS, `assets/manifest.json`, `index.html`, `dist/kids-coloring.html`, `dist/kids-coloring-mobile.html`을 갱신한다. 출력 폴더는 JSON의 category와 `scripts/catalog.py`의 매핑으로 정한다. 새 파일은 빌드에서 자동 등록된다. 목록 순서를 지정할 때만 `assets/order.txt`에 파일 키를 추가하고 다시 빌드한다. 생성된 경로를 직접 수정하지 말고 원본이나 설정을 수정해 재생성한다.

### 4. 스크립트 실행 — 기능 검사

`python3 tests/check_page.py puppy`를 실행한다. 전체 검사에는 키를 생략한다. 별도 테스트 좌표 입력은 필요 없다. `python3 tests/smoke.py`와 `python3 tests/check_background.py`로 목록과 두 배포판의 동작을 검사한다. 등록 로직 변경 시 `python3 tests/check_registration.py`로 반복 변환도 검사한다.

- 모든 색칠 가능 SVG 요소에서 내부 대표점 하나와 이웃 칸을 찾는다. 터치 물통, 마우스 색연필, 경계 침범과 되돌리기를 검사한다.
- 도안별 내부 반경이 가장 큰 칸에서 다시하기, 지우개, 반짝이와 PNG 저장도 검사한다.
- `review/report.json`과 `review/report.html`에서 수치와 오류를 읽는다. 보고서 번호는 색칠 가능한 요소의 순번이다. 설정 파일에는 변환기가 출력한 윤곽 번호를 사용한다.

### 5. LLM 판단 — 결과 검토와 재시도

- **실패** — 보고서의 위치와 오류를 확인한다. 선화 문제는 2단계로 돌아간다. 도구나 검사기 문제는 원인을 수정하고 영향을 받는 도안을 다시 검사한다. 실행이 중단되면 미검증으로 보고한다.
- **작은 칸 경고** — 기본 내부 반경 10px 미만은 기능 검사에 통과할 수 있다. 아동이 누르기 어려운 주요 부위라면 확대하거나 단순화한다. 유지한 경고는 결과에 적는다.
- **시각 검토** — 새 도안의 목록 미리보기와 `review/puppy-test.png`를 확인한다. 귀와 얼굴처럼 의도와 다르게 합쳐진 칸은 기능 검사만으로 찾기 어렵다. 시각 검토를 생략했다면 그 사실을 명시한다.

최종 결과에는 **자동 검사 결과**와 **시각 검토 및 보정 내역**을 구분하고 SVG, 단일 HTML과 보고서를 제공한다. 업로드는 요청이 있을 때 진행하고 review 폴더는 제외한다.
