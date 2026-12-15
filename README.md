# 나의 꽃을 찾아서

태화강국가정원에 직접 그린 꽃송이 하나를 심고, 꽃을 찾아 걸으며 기념사진을 남기는 가로 화면용 웹 체험입니다. 설치형 앱이나 서버 계정은 필요 없습니다.

[첫 화면](docs/evidence/01-home.jpg) · [산책](docs/evidence/03-walk.jpg) · [전체 지도](docs/evidence/04-map.jpg) · [PC에서 저장한 JPG](docs/evidence/taehwa-bloom.jpg) · [터치로 저장한 JPG](docs/evidence/taehwa-touch.jpg)

![십리대숲에서 그린 꽃을 발견하고 실제로 내려받은 기념사진](docs/evidence/taehwa-bloom.jpg)

## 실행

Node.js 22.18 이상과 npm을 사용합니다. 검증한 환경은 Node.js 24.22.3, npm 11.19.1입니다. 정원에 들어가려면 WebGL 2를 지원하는 브라우저에서 그래픽 가속을 켜세요.

```sh
npm ci
npm run dev
```

터미널에 표시되는 개발 서버 주소를 가로 창에서 엽니다. 기본 주소는 <http://localhost:5173/>입니다. 다른 기기로 같은 네트워크에서 접속할 때는 신뢰할 수 있는 네트워크에서만 `npm run dev -- --host 0.0.0.0`을 사용하세요.

## 체험 방법

1. **꽃 그리기**를 눌러 꽃송이만 그립니다. 색과 붓 굵기를 정하고 지우개, 되돌리기, 다시 실행, 전체 지우기를 쓸 수 있습니다. 키보드에서는 Ctrl 또는 ⌘와 Z를 누릅니다. Shift를 함께 누르면 다시 실행합니다.
2. **정원에 심기**를 누르면 줄기와 잎이 붙습니다. 태화지구의 아홉 지점 중 하나에 무작위로 심습니다. 언제든지 오른쪽 아래 원형 미니맵에서 파란 화살표와 분홍 꽃을 보고 점선을 따라가세요. 지도의 위쪽이 북쪽입니다.
3. **PC**에서는 WASD 또는 방향키로 걷고 마우스를 드래그해 둘러봅니다. **터치**에서는 왼쪽 패드를 움직이면서 다른 손으로 장면을 드래그할 수 있습니다.
4. 미니맵이나 M 키로 전체 지도를 엽니다. 확대·축소 버튼, 휠, 두 손가락 확대와 드래그로 살펴보세요. 닫기, M 또는 Esc로 직전 위치와 시선으로 돌아갑니다.
5. 꽃이 가까워지면 꽃송이나 **내 꽃 발견**을 누릅니다. 꽃이 시야 밖이면 **꽃 쪽으로 보기**를 누르세요. 발견 후 **꽃 보기**로 가운데에 맞추거나 드래그로 구도를 잡습니다.
6. **촬영하기**를 누르고 미리보기에서 **JPG 저장** 또는 **다시 찍기**를 선택합니다. 사진에는 산책 화면, 원본 꽃, 구역명, 꽃의 가상정원 좌표가 담깁니다.

세로 또는 정사각형 화면에서는 일시정지합니다. 가로로 돌아오면 그림이나 산책을 이어갑니다. 처음에는 소리가 꺼져 있습니다. 상단 스피커 버튼으로 바람과 새소리, 알림음을 켤 수 있습니다.

## 저장과 지도

- 사용자가 심은 꽃 한 개의 투명 PNG, 식재 지점과 좌표, 지도 버전, 발견 상태, 마지막 시점을 이 브라우저의 IndexedDB에 보관합니다. 새 꽃은 **새로 심기** 확인 후 기존 기록을 교체합니다. 저장된 지점이 새 지도와 맞지 않으면 **그림 복구하기**로 원본부터 불러옵니다.
- 심기 전의 그림은 새로고침하면 사라집니다. 브라우저·기기·사이트 주소가 다르면 기록이 공유되지 않습니다. 사이트 데이터 삭제 시 기록도 삭제됩니다. 브라우저 저장이 차단되면 창을 닫기 전에 기념사진을 내려받으세요. 그림 업로드, GPS, 카메라 권한 요청은 없습니다.
- [공간 자료와 배치 근거](docs/GEOGRAPHY.md)에 강, 십리대숲과 두 지구의 대조 지점을 기록했습니다. 실제 방문용 길찾기에는 사용할 수 없습니다. 산책로와 식재, 시설의 세부 형태는 체험에 맞춰 재구성했습니다.

## 정적 빌드와 배포

```sh
npm run build
npm run preview -- --base /ulsan-bloom/
```

기본 포트에서 <http://localhost:4173/ulsan-bloom/>을 열면 저장소 하위 경로 조건으로 확인할 수 있습니다. Vite가 다른 포트를 출력하면 해당 포트를 사용하세요. `file://`로 열면 브라우저가 모듈을 차단할 수 있습니다.

빌드는 타입 검사 후 상대 경로로 `dist/`를 생성합니다. GitHub Pages에서는 승인된 대상의 Pages 게시 경로에 이 디렉터리 **안의 내용**을 그대로 배치하거나, GitHub Actions에서 `dist/`를 Pages 아티팩트로 게시합니다. 게시 루트 바로 아래에 `index.html`, `assets/`, `fonts/`, `licenses/`, `bloom.svg`, `garden.webp`가 있어야 합니다. 이 저장소에서는 공개 배포를 실행하지 않았습니다.

## 검증 재현

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Chromium이 이미 설치된 Linux에서는 브라우저 설치를 생략하고 다음처럼 실행할 수 있습니다. `EVIDENCE`를 지정하면 그 폴더에 화면과 실제 다운로드한 JPG를 저장합니다.

```sh
CHROMIUM_PATH="$(command -v chromium)" EVIDENCE=test-results/evidence npm run test:e2e
```

- `npm test`는 공통 좌표, 수면과 다리, 양 지구에서 모든 식재 후보로 가는 경로, 충돌, 저장 위치 유효성을 검사합니다.
- Playwright는 빌드 결과를 `/ulsan-bloom/`에서 직접 서빙합니다. PC 마우스·키보드와 Chromium 터치 에뮬레이션으로 그리기부터 파일 저장까지 조작합니다. 두 촬영 시험에서는 십리대숲 경로를 재현하려고 식재 때 난수 한 번과 이동 중 시계만 제어합니다. 별도 터치 시험에서는 위치를 고정하지 않고 회전, 두 손가락 조작, 복원과 교체를 검사합니다.
- [검증 기록과 한계](PROGRESS.md) · [화면과 사진 모음](docs/evidence/index.html) · [제품 명세](SPEC.md) · [개발 지침](AGENTS.md)

## 코드와 자산

| 파일 | 역할 |
| --- | --- |
| `src/world.ts`, `src/walk.ts` | 가상 좌표와 지형, 지점, 보행 경계, 산책 경로 |
| `src/main.ts`, `src/controls.ts`, `src/ui.ts` | 화면 전환, 조작, 정지 및 재개 |
| `src/drawing.ts`, `src/storage.ts` | 투명 그림, 편집 이력, 로컬 저장과 복원 |
| `src/scene/`, `src/map.ts`, `src/postcard.ts` | Three.js 정원, 두 지도, 실제 렌더 장면과 원본의 JPEG 합성 |

- TypeScript 7.0.2, Vite 8.4.3, Three.js 0.187.0, Lucide 1.92.0, Playwright 1.66.0을 사용했습니다. 정확한 의존성은 [잠금 파일](package-lock.json)에 있습니다.
- 그림을 제외한 정원의 지형, 대나무, 꽃, 물, 시설, 표지판은 코드로 생성합니다. 효과음은 Web Audio로 합성합니다. 시작 배경은 이 프로젝트를 위해 이미지 생성 도구로 제작한 일러스트이고, 꽃 아이콘은 직접 만든 SVG입니다. 공식 로고, 외부 항공사진, 조감도, 실시간 지도 타일은 배포물에 넣지 않았습니다.
- [Three.js MIT](public/licenses/three.txt) · [Lucide ISC 및 MIT](public/licenses/lucide.txt). 글꼴은 Google Fonts의 [Noto Sans KR](https://github.com/google/fonts/tree/main/ofl/notosanskr)과 [Yeon Sung](https://github.com/google/fonts/tree/main/ofl/yeonsung)을 필요한 글자만 WOFF2로 묶었습니다. [Noto Sans KR 조건](public/fonts/notosanskr.txt) · [Yeon Sung 조건](public/fonts/yeonsung.txt). 한글 문구를 추가할 때는 글꼴에 새 글자가 들어 있는지 확인하세요.
