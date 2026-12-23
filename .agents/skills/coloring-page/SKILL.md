---
name: coloring-page
description: 아동용 색칠놀이에 새 도안을 추가하거나 선화 PNG를 칸별 SVG로 변환하고 색칠 동작을 검증할 때 사용한다. AI 이미지 생성부터 도안 등록과 단일 HTML 테스트까지 진행한다.
---

# 색칠놀이 도안 제작

저장소 루트에서 실행한다. 기존 예제는 `sources/puppy.json`이다. 새 도안에는 중복되지 않는 영문 소문자·숫자·하이픈 키를 쓴다. 아래 명령의 puppy를 해당 키로 바꾼다.

## 선화 만들기

사용자가 제공한 적합한 PNG가 있으면 그대로 사용한다. 새 그림이 필요하면 이미지 생성 도구로 요청한 주제의 원본을 만든다. 다음 프롬프트에서 주제와 구도를 조정한다.

> Original preschool coloring book page of [subject], landscape 14:11. One large expressive subject, simple silhouette, few props. Bold smooth black lines of even width on pure white. Fully enclose every independently paintable region, especially where limbs meet the body. Large blank cells, clear separations. Keep all contours within a 6% white margin. No shadows, gray, texture, text, border or hatching.

결과를 확인하고 PNG를 sources/puppy.png에 저장한다. 기존 파일을 임의로 덮어쓰지 않는다. 원본 선이 심하게 끊기거나 작은 무늬가 많으면 구도를 단순화해 다시 생성한다.

## 칸 분리와 검수

1. sources/puppy.json에 새 도안 이름을 기록한다. 최소 예시는 `{"name":"공놀이 강아지"}`이다. id는 기본적으로 파일 키와 같다.
2. `node scripts/trace.cjs puppy`를 실행한다. 출력은 영역 번호, 편집 가능 여부, 원본 픽셀 기준 좌상단과 우하단 좌표다. review/puppy.svg를 브라우저에서 확인한다. 필요하면 SVG를 PNG로 렌더링해 비교한다.
3. 연결된 칸은 bridges 배열에 [시작X,시작Y,끝X,끝Y,반지름]을 추가해 선으로 닫는다. 좌표 원점은 왼쪽 위다. threshold는 흑백 분리 백분율, minArea는 제거할 작은 윤곽의 픽셀 면적이다. **경계가 달라지면 번호도 달라진다.** 이때 locked와 colors를 먼저 비우고 재검토한다.
4. 눈과 코의 반사광 등 고정할 흰 칸 번호를 locked 배열에 넣는다. colors 객체는 영역 번호를 키로, # 없는 소문자 6자리 미리보기 색을 값으로 사용한다. 나머지는 기본 배색이다. 다시 변환해 확인한다.
5. expected에 최종 색칠 칸 수를 적고 testPoints에 서로 다른 두 칸 내부의 원본 픽셀 좌표 두 쌍을 넣는다. 인접한 큰 칸을 골라 두 번째 지점에서 첫 번째까지 선을 그었을 때 경계를 넘도록 한다.

## 앱 등록 및 검증

- `node scripts/trace.cjs puppy --write`로 drawings 아래 SVG와 JS, index.html 등록, kids-coloring.html 재빌드를 실행한다.
- `python3 scripts/check_page.py puppy`로 터치 물통, 마우스 색연필 경계, 되돌리기, 다시하기, 지우개와 PNG 다운로드를 검사한다. 실패하면 위치와 도안 경계를 확인하고 수정 후 재실행한다.
- review/puppy-test.png에서 반짝이와 윤곽 및 두 칸의 경계를 확인한다. 두 지점 검사는 모든 경계의 검증을 대체하지 않는다. 새 도안의 목록 미리보기와 주요 영역도 눈으로 검사한다.
- 최종 SVG와 테스트용 단일 HTML, 칸 수, 수동 보정 내역과 검증 결과를 제공한다. 업로드는 요청이 있을 때 진행하고 review 폴더는 제외한다.
