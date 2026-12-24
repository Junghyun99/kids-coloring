# 알록달록 색칠놀이

아이들이 마우스나 터치로 46개 도안을 색칠하고 스티커로 꾸밀 수 있는 한국어 웹앱입니다.

## 실행

휴대폰에서는 `dist/kids-coloring-mobile.html` 하나를 다운로드해 브라우저로 엽니다. 46개 도안과 모든 도구가 포함되어 있습니다. 세로 화면에서는 그림 아래에, 가로 화면에서는 그림 양옆에 도구와 팔레트를 배치합니다. 두 단일 HTML 파일은 `python3 scripts/build.py`로 함께 생성됩니다.

저장소를 내려받아 브라우저에서 `index.html`을 엽니다. 별도 설치나 빌드가 필요 없습니다.

## 사용법

- 네 칸(전체), 곰(동물), 왕관(동화 인물), 사과(과일), 당근(채소) 그림에서 그림을 고릅니다. [새 도안 40개와 배경 목록](COLLECTION.md)도 볼 수 있습니다.
- 색연필과 반짝이풀은 처음 누른 칸 안에서만 칠해집니다. 굵기는 세 단계로 조절할 수 있습니다.
- 그림 주변의 빈 곳을 물통으로 누르면 배경 전체가 한 색으로 채워집니다. 빈 곳에서 색연필이나 반짝이풀을 시작하면 그림 뒤에만 그려집니다.
- 물통으로 한 칸을 채우거나 지우개로 문지른 부분만 지울 수 있습니다.
- 11개 도구를 도구 막대에서 바로 선택합니다. 아래 여섯 도구는 처음 누른 칸 안에서만 작동하고 굵기와 무지개색을 지원합니다.
  - 크레파스는 납작한 끝과 사선으로 끊기는 왁스 결이 보이고 수채화 붓은 가장자리가 부드러우며 덧칠할수록 진해집니다.
  - 형광펜은 반투명한 사각 펜촉으로 그립니다. 무늬 롤러는 팔레트에서 색과 하트, 물방울, 꽃, 체크 무늬를 함께 고릅니다.
  - 별빛 브러시는 별을 일정한 간격으로 찍습니다. 스프레이는 누르고 있는 동안 점이 촘촘해집니다.
- 스티커를 고르고 그림을 눌러 붙입니다. 팔레트의 빼기 표시가 있는 지우개를 선택한 뒤 스티커를 누르면 제거됩니다.
- ＋와 −로 최대 3배까지 확대하고 이동 버튼으로 화면을 끌 수 있습니다. 저장하면 전체 그림이 담깁니다.
- 처음 색칠할 때 도구별 효과음과 짧은 그림 효과가 나타납니다. 집 옆 스피커로 소리를 켜고 끕니다. 브라우저 저장소가 허용되면 설정이 유지됩니다. 기기의 동작 줄이기 설정을 켜면 그림 효과가 생략됩니다.
- 되돌리기와 다시하기로 수정하고 보라색 아래 화살표로 PNG를 내려받습니다.

그림을 바꿔도 작업 내용은 유지됩니다. 새로고침하거나 창을 닫으면 초기화되므로 먼저 저장하세요.

## 화면과 파일 구조

첫 화면은 그림 목록입니다. 그림을 선택하면 전용 색칠판이 열립니다. 집 모양 버튼이나 브라우저 뒤로 가기로 돌아갈 수 있습니다. 도안별 주소는 `index.html#cat`처럼 고유 ID를 사용합니다.

- `src/core/`에서 칸 판정, 포인터 입력, 확대, 작업 기록과 PNG 저장을 관리합니다.
- `src/tools/`에는 물통, 스티커, 지우개와 색연필·반짝이풀이 공유하는 브러시가 있습니다. 질감 생성은 `src/effects/`에서 담당합니다.
- `src/ui/`는 화면 이동, 도구와 팔레트를 관리합니다. 갤러리는 화면 근처의 도안부터 미리보기를 그립니다.
- `src/styles/`에는 공통, 목록, 색칠판, 모바일 스타일이 있습니다.
- `assets/drawings/`는 주제별 도안, `sources/`는 변환 원본, `dist/`는 배포 파일입니다.

## 도안 직접 추가하기

예를 들어 `assets/drawings/space/space.js`를 만들고 다음 내용을 넣습니다.

```js
registerDrawing({
  id: 'planet',
  name: '행성',
  category: '우주',
  background: '#ebe7ff',
  artwork: '<circle cx="350" cy="275" r="180" fill="white"/>',
  preview: '<circle cx="350" cy="275" r="180" fill="#b19aff"/>'
})
```

`python3 scripts/build.py`를 실행하면 주제 폴더의 JS 파일을 찾아 `assets/manifest.json`과 `index.html`의 도안 구간, PC·모바일 배포 파일을 갱신합니다. 파일 키는 주제 전체에서 고유해야 합니다. `assets/order.txt`에 있는 파일을 먼저 표시하며 나머지는 파일 키 순서로 추가합니다. 같은 파일에서 여러 번 등록할 수 있습니다. 등록 순서로 목록이 만들어집니다. 도안의 `category` 값으로 필터가 자동 생성됩니다. 변환기로 만든 도안은 sources의 JSON에 `category`를 지정합니다. 생략하면 기존 도안과 같이 동물에 포함됩니다.

고유 ID는 영문 소문자, 숫자, 하이픈만 사용합니다. SVG 좌표 범위는 700 × 550입니다. 색칠할 도형마다 `fill="white"`를 명시하고, 선은 `fill="none"`으로 둡니다. 이동과 확대는 도형을 감싸는 그룹에 적용합니다. 미리보기인 `preview`를 생략하면 원본 도안이 표시됩니다. 직접 작성하거나 검토한 SVG만 사용하세요.

## 단일 파일로 테스트하기

`dist/kids-coloring.html`을 다운로드해 브라우저로 열면 됩니다. CSS와 JavaScript, 도안이 모두 포함되어 있습니다.

개발할 때는 원본 파일을 수정하고 프로젝트 폴더에서 `python3 scripts/build.py`를 실행해 `dist/kids-coloring.html`을 다시 만드세요. 생성한 파일도 원본과 함께 커밋합니다.

## 선화 PNG에서 SVG 도안 만들기

이 저장소의 Codex 스킬 [coloring-page](.agents/skills/coloring-page/SKILL.md)는 이미지 생성, 영역 검수, 등록과 테스트 순서를 안내합니다. 예를 들어 `$coloring-page 아기 공룡 도안을 만들고 색칠 테스트까지 해줘`라고 요청하세요.

PNG가 있으면 변환과 테스트에 LLM이나 API 키가 필요 없습니다. Node.js 18 이상, ImageMagick 6의 identify와 convert, Python 3을 사용합니다. 브라우저 테스트에는 Python Playwright와 Chromium이 필요합니다. 시스템 Chromium이 없다면 Playwright의 Chromium을 설치하세요.

```sh
node scripts/trace.cjs puppy
node scripts/trace.cjs puppy --write
python3 tests/check_page.py puppy
```

첫 명령은 검토용 SVG와 영역 좌표를 만듭니다. 두 번째 명령은 설정에 따라 도안을 생성하고 앱과 단일 HTML을 갱신합니다. 세 번째 명령은 단일 HTML에서 해당 도안의 모든 칸을 검사합니다. 전체 설정 예시는 [강아지 설정](sources/puppy.json)을 참고하세요. 새 원본을 사용할 때는 윤곽 번호와 경계 보정 좌표를 다시 확인하세요.

## 색칠 자동 검사

Python 3.10 이상에서 다음 명령으로 검사 환경을 준비합니다.

```sh
python3 -m pip install -r tests/requirements-test.txt
python3 -m playwright install chromium
python3 scripts/build.py
python3 tests/smoke.py
python3 tests/check_tools.py
python3 tests/check_feedback.py
python3 tests/check_background.py
python3 tests/check_page.py
```

`smoke.py`는 갤러리, 도구와 화면 전환을 검사하고 `check_background.py`는 PC와 모바일의 배경 색칠을 확인합니다. `python3 tests/check_registration.py`는 임시 폴더에서 새 도안 등록과 중복 방지를 검사합니다.

`check_page.py`는 단일 HTML에 등록된 도안과 sources의 설정 파일을 모두 읽습니다. 특정 도안만 검사하려면 `python3 tests/check_page.py puppy dino`처럼 파일 키를 나열합니다. 직접 그린 기본 도안에는 cat, rabbit, dog, bear 같은 등록 ID를 사용합니다.

- 700×550 기준으로 색칠할 수 있는 SVG 요소를 구분해 경계에서 가장 먼 내부 픽셀을 찾습니다. 하나의 요소에 떨어진 부분이 여럿 있으면 대표점 하나를 사용합니다.
- 각 칸을 터치로 채워 기준 이미지와 비교합니다. 색연필은 같은 칸에서 누른 채 이웃 칸 중심까지 갔다가 돌아옵니다. 가까운 칸이 없으면 바깥쪽 두 방향으로 이동합니다. 각 동작 뒤 원상 복구도 검사합니다.
- 이웃은 윤곽 두께를 감안한 거리 추정입니다. 기본 간격은 14px이며 `--gap`으로 조정합니다. 색연필 경계 검사는 안티앨리어싱을 고려해 가장자리 1px와 채널 차이 24 이하를 허용합니다.
- 대표 칸 하나에서 다시하기, 지우개와 반짝이, 2100×1650 PNG 저장을 추가로 확인합니다. 형태의 의미나 모든 가능한 손동작까지 판별하지는 않습니다.
- `review/report.html`은 위치가 표시된 단독 보고서이며 `review/report.json`에는 좌표와 판정 데이터가 있습니다. 보고서 번호는 칠할 수 있는 요소의 1부터 시작하는 순번입니다. 경계 침범 수는 도구별 검출 픽셀 합입니다.
- 내부 반경 10px 미만은 주황색 검토 대상으로 표시합니다. 이 값은 `--radius`로 조정합니다. 경고만 있으면 종료 코드 0, 기능 실패가 있으면 1입니다. 작은 칸은 실제 화면에서 누르기 쉬운지 검토하세요.

브라우저 없이 검사기 자체를 확인하려면 `python3 -B tests/test_check_page.py`를 실행합니다. 합성 도안으로 중앙점 선택, 인접 판정, 작은 칸, 누락과 경계 침범 검출을 검사합니다.

## 효과음 관리

Sound로 만든 효과음을 도구 ID와 같은 이름으로 `assets/sounds/`에 저장합니다. 빌드할 때 두 단일 HTML 파일에 MP3가 포함됩니다. `tests/check_feedback.py`로 실제 오프라인 재생, 시각 효과, 음소거와 동작 줄이기를 검사합니다.
