# 알록달록 색칠놀이

아이들이 마우스나 터치로 동물 그림을 색칠하고 스티커로 꾸밀 수 있는 한국어 웹앱입니다.

## 실행

저장소를 내려받아 브라우저에서 `index.html`을 엽니다. 별도 설치나 빌드가 필요 없습니다.

## 사용법

- 고양이, 토끼, 곰돌이, 강아지 중 하나를 고릅니다.
- 색연필과 반짝이풀은 처음 누른 칸 안에서만 칠해집니다. 굵기는 세 단계로 조절할 수 있습니다.
- 물통으로 한 칸을 채우거나 지우개로 문지른 부분만 지울 수 있습니다.
- 스티커를 고르고 그림을 눌러 붙입니다. 떼기를 선택한 뒤 스티커를 누르면 제거됩니다.
- 되돌리기와 다시하기로 수정하고 저장하기로 PNG를 내려받습니다.

그림을 바꿔도 작업 내용은 유지됩니다. 새로고침하거나 창을 닫으면 초기화되므로 먼저 저장하세요.

## 화면과 파일 구조

첫 화면은 그림 목록입니다. 그림을 선택하면 전용 색칠판이 열립니다. **그림 목록** 버튼이나 브라우저 뒤로 가기로 돌아갈 수 있습니다. 도안별 주소는 `index.html#cat`처럼 고유 ID를 사용합니다.

- `index.html`과 `styles.css`에서 화면 구성과 반응형 스타일을 관리합니다.
- `drawings/`에는 주제별 도안이 있습니다.
- `js/shared.js`는 SVG 도형 함수와 도안 등록 함수를 제공합니다.
- `js/gallery.js`는 목록, 화면 이동, 도안별 작업 기록을 관리합니다.
- `js/palette.js`와 `js/editor.js`는 팔레트, 색칠 도구와 PNG 저장을 담당합니다.

## 도안 추가하기

예를 들어 `drawings/space.js`를 만들고 다음 내용을 넣습니다.

```js
registerDrawing({
  id: 'planet',
  name: '행성',
  background: '#ebe7ff',
  artwork: '<circle cx="350" cy="275" r="180" fill="white"/>',
  preview: '<circle cx="350" cy="275" r="180" fill="#b19aff"/>'
})
```

`index.html`에서 `drawings/animals.js` 다음 줄에 `<script src="drawings/space.js"></script>`를 추가합니다. 같은 파일에서 여러 번 등록할 수 있습니다. 등록 순서로 목록이 만들어집니다.

고유 ID는 영문 소문자, 숫자, 하이픈만 사용합니다. SVG 좌표 범위는 700 × 550입니다. 색칠할 도형마다 `fill="white"`를 명시하고, 선은 `fill="none"`으로 둡니다. 이동과 확대는 도형을 감싸는 그룹에 적용합니다. 미리보기인 `preview`를 생략하면 원본 도안이 표시됩니다. 직접 작성하거나 검토한 SVG만 사용하세요.

## 단일 파일로 테스트하기

`kids-coloring.html`을 다운로드해 브라우저로 열면 됩니다. CSS와 JavaScript, 도안이 모두 포함되어 있습니다.

개발할 때는 원본 파일을 수정하고 프로젝트 폴더에서 `python3 scripts/build.py`를 실행해 `kids-coloring.html`을 다시 만드세요. 생성한 파일도 원본과 함께 커밋합니다.

## 선화 PNG에서 SVG 도안 만들기

이 저장소의 Codex 스킬 [coloring-page](.agents/skills/coloring-page/SKILL.md)는 이미지 생성, 영역 검수, 등록과 테스트 순서를 안내합니다. 예를 들어 `$coloring-page 아기 공룡 도안을 만들고 색칠 테스트까지 해줘`라고 요청하세요.

PNG가 있으면 변환과 테스트에 LLM이나 API 키가 필요 없습니다. Node.js 18 이상, ImageMagick 6의 identify와 convert, Python 3을 사용합니다. 브라우저 테스트에는 Python Playwright와 Chromium이 필요합니다. 시스템 Chromium이 없다면 Playwright의 Chromium을 설치하세요.

```sh
node scripts/trace.cjs puppy
node scripts/trace.cjs puppy --write
python3 scripts/check_page.py puppy
```

첫 명령은 검토용 SVG와 영역 좌표를 만듭니다. 두 번째 명령은 설정에 따라 도안을 생성하고 앱과 단일 HTML을 갱신합니다. 세 번째 명령은 단일 HTML에서 지정한 두 지점을 검사합니다. 전체 설정 예시는 [강아지 설정](sources/puppy.json)을 참고하세요. 새 원본을 사용할 때는 윤곽 번호와 경계 보정 좌표를 다시 확인하세요.
