# 나의 꽃을 찾아서

[**정원에서 플레이하기**](https://withgoru.github.io/ulsan-bloom/) · [2028 울산국제정원박람회 홍보 협력 제안서](https://withgoru.github.io/ulsan-bloom/proposal/) · [배포 기록](https://github.com/withgoru/ulsan-bloom/actions/workflows/pages.yml)

**내가 색칠한 꽃을 찾아 태화강국가정원을 걷는 1인칭 웹 게임입니다.** 네 명소에서 금화를 모으면 정원 열두 곳 중 무작위로 한 곳에 내 꽃이 핍니다. 지도를 따라 꽃을 찾고, 직접 고른 구도에 꽃 원본과 가상정원 좌표를 담아 JPG로 간직하세요.

[실행](#실행) · [홈 화면에 추가](#휴대폰에서-넓게-플레이하기) · [조작과 퀘스트](#체험-방법) · [메모리얼가든](#꽃-뒤의-메모리얼가든) · [조선소](#조선소-둘러보기) · [포니](#포니-둘러보기) · [공단 야경](#울산공단-야경) · [태화루 안내판](#십리대밭교에서-태화루-보기) · [관찰 수첩](#관찰-수첩과-숨은-풍경) · [빌드와 배포](#정적-빌드와-배포) · [검증 결과](#검증-결과)

| [전체 지도](docs/evidence/trail-map.jpg) | [십리대밭교에서 본 태화루](docs/evidence/hall-film.jpg) | [십리대숲에서 저장한 JPG](docs/evidence/trail-print.jpg) |
| --- | --- | --- |
| ![두 지구의 산책로와 명소를 표시한 지도](docs/evidence/trail-map.jpg) | ![북쪽 난간 너머 강물에 비친 태화루](docs/evidence/hall-film.jpg) | ![대숲의 코스모스와 관찰 기록 네 개가 담긴 기념사진](docs/evidence/trail-print.jpg) |

2028 울산국제정원박람회 사전 홍보를 위해 만든 가상정원입니다. PC와 모바일 브라우저에서 가로·세로로 즐길 수 있습니다. 로그인이나 앱 설치, 위치·카메라 권한은 필요 없습니다.

> **[메모리얼가든](#꽃-뒤의-메모리얼가든)**은 내 꽃을 발견하면 꽃 뒤에 열리는 포탈로 들어갑니다. 입구에서 첫 금화를 모은 뒤 세 산업의 금화를 찾아가면 [LNG 운반선과 골리앗 크레인](#조선소-둘러보기), [주홍색 포니](#포니-둘러보기), [드론 시점의 울산공단 야경](#울산공단-야경)을 볼 수 있습니다. 두 정원 모두 [세로로 플레이](docs/evidence/portrait/README.md)할 수 있습니다.

## 실행

브라우저에서 [정원 열기](https://withgoru.github.io/ulsan-bloom/)를 누르세요. WebGL 2를 지원하는 브라우저가 필요합니다.

1. **꽃 색칠하기**에서 도안을 고르고 꽃잎을 누릅니다. **빈 곳 채우기**를 사용하면 한 번에 완성할 수 있습니다.
2. **퀘스트 시작**을 누릅니다. 걷기, 시선 돌리기, 지도 열기를 연습한 뒤 금빛 점선을 따라 금화 네 개를 모으세요.
3. 분홍색 경로를 따라가 **내 꽃 발견**을 누릅니다. 사진 구도를 잡은 뒤 **촬영하기 → JPG 저장**을 선택하세요.

### 휴대폰에서 넓게 플레이하기

시작 화면 아래에서 **홈 화면에 추가해 넓게 즐기기**를 누르세요. 추가 후 홈 화면의 **나의 꽃을 찾아서** 아이콘으로 실행하면 지원 기기에서 주소창 없이 열립니다. 바로 체험하려면 **꽃 색칠하기**를 누르면 됩니다.

| 기기 | 홈 화면에 추가하는 방법 |
| --- | --- |
| Android Chrome | 안내 안에 **홈 화면에 추가** 버튼이 보이면 눌러 설치합니다. 버튼이 없으면 Chrome 메뉴 **⋮ → 홈 화면에 추가 → 설치**를 선택하세요. 버전에 따라 **앱 설치**로 표시됩니다. |
| iPhone·iPad | Safari의 **공유 → 홈 화면에 추가**를 선택합니다. **웹 앱으로 열기**가 보이면 켜고 **추가**를 누르세요. [Apple 안내](https://support.apple.com/ko-kr/guide/iphone/iphea86e5236/ios)도 참고할 수 있습니다. |

메신저 안에서 설치 메뉴가 보이지 않으면 Safari나 Chrome으로 주소를 여세요. **브라우저와 홈 화면 앱의 기록은 분리될 수 있습니다.** 기존 꽃은 처음 색칠한 곳에서 이어가세요. 기기 간 동기화는 지원하지 않습니다.

세로로 들면 위에서 도안을 고르고 가운데 꽃을 칠한 뒤 아래에서 색을 바꿉니다. 가로로 돌리면 도구가 양옆으로 이동합니다. 공간이 좁으면 꽃 이름을 눌러 도안을 바꿀 수 있습니다.

| [꽃 색칠하기](docs/evidence/portrait/color.jpg) | [산책](docs/evidence/portrait/walk.jpg) | [꽃 뒤의 포탈](docs/evidence/portrait/portal.jpg) | [메모리얼가든](docs/evidence/portrait/arrival.jpg) |
| --- | --- | --- | --- |
| ![도안 열 가지와 팔레트](docs/evidence/portrait/color.jpg) | ![실개천 꽃길의 이동 패드와 지도](docs/evidence/portrait/walk.jpg) | ![내 꽃과 메모리얼가든 입구](docs/evidence/portrait/portal.jpg) | ![매립지의 첫 금화](docs/evidence/portrait/arrival.jpg) |

세로 산책 화면에서 왼쪽 위의 은화, 오른쪽 위의 쌍안경을 누르면 각각 은화 수첩과 관찰 수첩이 열립니다. 이동은 왼쪽 아래 패드, 시선 전환은 화면 드래그, 전체 지도는 오른쪽 아래 미니맵을 사용하세요.

| [시작 화면](docs/evidence/mobile-home.jpg) | [꽃 색칠](docs/evidence/mobile-studio.jpg) | [정원 산책](docs/evidence/mobile-walk.jpg) |
| --- | --- | --- |
| ![홈 화면 추가 안내와 바로 시작 버튼](docs/evidence/mobile-home.jpg) | ![좌우 도구 사이에 놓인 커다란 코스모스](docs/evidence/mobile-studio.jpg) | ![은화와 관찰 수첩 개수를 한 줄로 표시한 산책 화면](docs/evidence/mobile-walk.jpg) |

### 내 컴퓨터에서 실행하기

**Node.js 22.18 이상**과 npm이 필요합니다. 현재 작업본의 `package.json`이 있는 폴더에서 실행하세요.

```sh
npm ci
npm run dev
```

<http://localhost:5173/>를 브라우저에서 엽니다. Vite가 다른 포트를 표시하면 터미널에 나온 주소를 사용하세요.

같은 네트워크의 휴대폰으로 접속하려면 신뢰할 수 있는 네트워크에서 `npm run dev -- --host 0.0.0.0`을 실행하고 터미널의 **Network** 주소를 여세요. 정원이 열리지 않으면 브라우저의 그래픽 가속과 WebGL 2 지원 여부를 확인하세요.

### 산책 중 선택할 수 있는 활동

| 하고 싶은 일 | 시작하는 곳 |
| --- | --- |
| [태화루를 가까이 보기](#십리대밭교에서-태화루-보기) | 지도 1번 십리대밭교 중앙의 북쪽 난간에서 초록색 안내판을 읽고 3배까지 확대합니다. |
| [관찰 수첩 일곱 칸 채우기](#관찰-수첩과-숨은-풍경) | 출발지 실개천의 백로부터 관찰합니다. 동물 네 종을 기록하면 사진에 **흔적 띠**를 넣을 수 있습니다. |
| [반구대 암각화 이야기 보기](#삼호지구와-반구대-암각화-은화) | 은화 수첩에서 **가까운 은화로**를 누릅니다. 여덟 개를 모으면 삼호 강변으로 이동합니다. |
| [별빛 아래 고래 무리 만나기](#강가의-동물과-비밀-명령) | 지도 4번 태화강 전망대 앞 안내판에서 옥상에 올라 **강의 암호**를 풉니다. |

이 활동들은 꽃 발견과 JPG 저장에 필요한 금화 퀘스트와 별개입니다.

## 꽃송이 색칠하기

첫 화면의 **꽃 색칠하기**를 누릅니다. [15초 조작 영상](docs/evidence/studio.mp4)에서 튤립에 두 가지 그라데이션을 넣는 과정을 볼 수 있습니다. 정원에 갈 때 줄기와 잎이 붙습니다.

1. [열 가지 도안](docs/evidence/index.html#flowers)에서 코스모스·튤립·벚꽃·해바라기·장미·연꽃·수국·팬지·수선화·나팔꽃 중 하나를 고릅니다. 아주 작은 가로 창에서는 [꽃 이름](docs/evidence/64-compact.jpg)을 눌러 바꿉니다.
2. **단색**은 13색 중 하나를 고릅니다. **그라데이션**은 팔레트에서 첫 색과 끝 색을 차례로 선택합니다. 위쪽의 색을 눌러 한쪽만 바꾸거나 가운데 화살표로 두 색을 맞바꿉니다.
3. 꽃잎이나 꽃술을 누르면 한 면에 색이 들어갑니다. **빈 곳 채우기**는 칠하지 않은 면만 한 번에 채웁니다. 키보드에서는 Tab으로 도안에 초점을 맞추고 방향키로 면을 고른 뒤 Enter나 스페이스로 칠합니다.
4. **지우개**로 한 면을 비우거나 전체 지우기, 되돌리기, 다시 실행을 사용합니다. 도안을 오가도 각각의 색과 최근 40단계 이력이 편집 중에 유지됩니다. 한 면 이상 칠하면 출발할 수 있습니다. 남은 면은 밝은 바탕색으로 남습니다.

| [빈 도안](docs/evidence/61-studio.jpg) | [두 색으로 세 면 칠하기](docs/evidence/62-gradient.jpg) | [빈 곳만 채우기](docs/evidence/63-mobile.jpg) |
| --- | --- | --- |
| ![튤립 도안](docs/evidence/61-studio.jpg) | ![빨강과 노랑으로 칠한 튤립](docs/evidence/62-gradient.jpg) | ![남은 세 면을 분홍과 흰색으로 채운 튤립](docs/evidence/63-mobile.jpg) |

## 처음부터 시작하거나 이어가기

새로고침하면 항상 첫 화면을 엽니다. 저장된 꽃이 있으면 다음과 같이 진행합니다.

- **처음부터 시작**은 새 도안을 엽니다. 색칠을 마치고 교체를 확인할 때까지 이전 꽃과 진도를 보존합니다.
- **산책 이어가기**는 같은 꽃과 연습, 금화와 은화, 식재 위치, 발견 기록, 보행 시점을 복원합니다. 이전 버전의 손그림은 새 도안을 한 번만 색칠해 [교체를 확인](docs/evidence/65-replace.jpg)하면 같은 산책을 이어갈 수 있습니다. 취소하면 기존 기록은 그대로 남습니다.
- **내 꽃으로 퀘스트 다시 시작**은 [색칠한 꽃](docs/evidence/37-resume.jpg)을 유지하고 조작 연습부터 다시 출발합니다. 금화와 암각화 은화, 관찰 수첩도 처음부터 모읍니다.

## 배경과 화풍 선택

처음에는 **강변 필름**을 사용합니다. 첫 화면, 색칠 화면, 산책 중 오른쪽 위 [배경](docs/evidence/35-backgrounds.jpg)이나 숫자 1·2·3으로 바꿉니다. 첫 화면에서 십리대밭교가 고른 화풍으로 바뀌며, 산책과 JPG에도 같은 화풍이 적용됩니다. 시점과 진행 기록, 직접 칠한 꽃의 색은 유지됩니다.

| 1 · 햇살 정원 | 2 · 강변 필름 | 3 · 수묵 담채 |
| --- | --- | --- |
| ![햇살 정원의 십리대밭교](docs/evidence/looks/arch-plain.webp) | ![강변 필름의 십리대밭교](docs/evidence/looks/arch-film.webp) | ![수묵 담채의 십리대밭교](docs/evidence/looks/arch-ink.webp) |
| 밝은 색과 둥근 나무가 특징입니다. | 기본 화풍입니다. 낮은 채도와 잎 사이로 비치는 빛, 강물에 비친 흰 아치가 태화강의 인상을 살립니다. | 처마와 대나무를 가는 먹선으로 표현합니다. 담담한 배경에 내 꽃이 또렷하게 보입니다. |
| [만회정](docs/evidence/looks/pavilion-plain.webp) · [십리대숲](docs/evidence/looks/bamboo-plain.webp) | [만회정](docs/evidence/looks/pavilion-film.webp) · [십리대숲](docs/evidence/looks/bamboo-film.webp) | [만회정](docs/evidence/looks/pavilion-ink.webp) · [십리대숲](docs/evidence/looks/bamboo-ink.webp) |

개발 서버에서 <http://localhost:5173/docs/evidence/looks/>를 열면 6개 시점에서 두 화풍을 겹쳐 보거나 각각 확대할 수 있습니다. 게임 주소 뒤에 `?look=plain`, `?look=film`, `?look=ink`를 붙이면 해당 화풍으로 시작합니다. 주소로 지정한 값이 있으면 우선합니다. 그 외에는 이 브라우저에서 마지막으로 선택한 화풍을 사용합니다.

## 체험 방법

1. 꽃송이를 색칠하고 **퀘스트 시작**을 누르면 이 브라우저에 내 꽃과 산책 진도가 저장됩니다. 화면 위쪽의 목표를 누르면 [산책 수첩](docs/evidence/23-checklist.jpg)이 열립니다.
2. **조작 연습**은 걷기, 시선 돌리기, 지도 열기를 한 번씩 해보면 끝납니다. 순서는 자유입니다. PC는 WASD·방향키와 마우스 드래그, 터치는 왼쪽 이동 패드와 다른 손의 화면 드래그를 사용합니다.
3. **코인 모으기**에서는 십리대밭교, 만회정, 은하수 다리, 태화강 전망대 입구의 [금빛 코인](docs/evidence/25-coin.jpg) 가까이 걸어갑니다. 나침반과 금빛 점선, 바닥의 금빛 화살표가 다음 장소를 안내합니다. 길이 시선 뒤쪽이면 **길 방향 보기**를 누르세요. 꽃이 핀 뒤에는 분홍빛 화살표가 내 꽃 근처까지 이어집니다. [수첩](docs/evidence/28-collection.jpg)이나 지도에서 다른 곳을 먼저 고를 수 있습니다. 주운 코인은 다시 집계하지 않습니다.
4. **내 꽃 찾기**는 네 번째 금화를 주웠을 때 시작합니다. 줄기와 잎을 붙인 꽃이 [12개 후보지](docs/evidence/sites.jpg) 중 한 곳에 피어납니다. 그 순간부터 미니맵과 [전체 지도](docs/evidence/32-flower-map.jpg)에 내 위치와 꽃이 함께 표시됩니다. 분홍 점선을 따라 걸으세요.
5. 처음 가까이 다가가면 [꽃 주위에 빛과 별](docs/evidence/15-arrival.jpg)이 한 번 피어납니다. 꽃송이나 **내 꽃 발견**을 누릅니다. 꽃이 시야 밖이면 **꽃 쪽으로 보기**를 누르세요. 발견 후 **꽃 보기**로 배율을 초기화하고 구도를 가운데 맞출 수 있습니다.
6. **촬영하기**를 누른 뒤 **JPG 저장** 또는 **다시 찍기**를 고릅니다. 사진에는 실제 장면과 원본 그림, 꽃이 핀 구역과 가상정원 좌표가 담깁니다. 조작 버튼과 발견 효과는 들어가지 않습니다.

| 조작 | PC | 터치 |
| --- | --- | --- |
| 걷기와 시선 돌리기 | WASD 또는 방향키로 이동, 마우스 드래그로 시선 회전 | 왼쪽 패드로 이동, 다른 손으로 화면 드래그 |
| 안내판 읽기 | 가까이에서 E 키 또는 안내판 클릭 | 안내판이나 화면 아래 안내판 버튼 누르기 |
| [산책 장면 확대](docs/evidence/24-zoom.jpg) | 휠 또는 +와 − 키 | 산책 화면에서 두 손가락 벌리기·오므리기 |
| 관찰 수첩 | 쌍안경 또는 N 키, 닫을 때 Esc | 쌍안경, 닫기 버튼 |
| 1배로 복귀 | 위쪽 중앙의 배율 또는 0 키 | 배율 누르기 |
| 전체 지도 열고 닫기 | 오른쪽 아래 미니맵 또는 M 키, 닫을 때 Esc 가능 | 미니맵 누르기, 닫기 버튼 |
| 지도 이동·확대 | 드래그, 휠, +와 − 버튼 | 드래그, 핀치, +와 − 버튼 |

산책 배율은 1~3배이고 확대할 때만 숫자가 보입니다. 지도는 북쪽 고정으로 별도 5배까지 확대됩니다. 지도 번호나 시설 이름을 고르면 안내판으로 가는 길을 표시합니다. 꽃이 핀 뒤에는 **내 꽃**으로 경로를 되돌릴 수 있습니다.

기기를 돌리면 누르고 있던 이동과 드래그 입력이 풀립니다. 색칠, 위치와 시선, 열어 둔 지도와 촬영한 사진은 그대로 이어집니다. 처음 보는 안내는 산책 중 [4초간 두 배 크기](docs/evidence/22-practice.jpg)로 표시한 다음 [작은 크기](docs/evidence/38-guide.jpg)로 남습니다. 지도를 보는 동안은 안내 시간이 흐르지 않습니다.

오른쪽 위 스피커를 누르면 [음량 슬라이더](docs/evidence/39-volume.jpg)가 열립니다. 처음 열거나 새로고침하면 **0%**입니다. 100%까지 드래그하거나 화살표 키로 조절할 수 있고, Home 키로 소리를 끌 수 있습니다. 바람, 새소리, 수집 알림, 만회정의 종소리와 특별 장면의 음악·빗소리에 함께 적용됩니다.

## 꽃 뒤의 메모리얼가든

태화강의 금화 네 개를 모아 **내 꽃 발견**을 누르면 [꽃 뒤에 포탈](docs/evidence/memorial/portal.jpg)이 열립니다. 사진은 언제든 찍을 수 있고, [저장한 JPG](docs/evidence/memorial/flower.jpg)에는 포탈이 보이지 않습니다.

1. **메모리얼가든**을 눌러 [삼산·여천매립장](docs/evidence/memorial/arrival.jpg)에 도착하면 앞에 있는 금화까지 걸어가세요. 산책로와 물빛극장이 열리면서 [다른 코인 13개](docs/evidence/memorial/map.jpg)가 나타납니다.
2. 미니맵이나 **M**으로 지도를 열고 목적지를 고르세요. **방향 맞추기** 또는 **E**로 길을 바라보고 걷습니다. 조선·자동차·석유화학과 다섯 가지 미래 주제의 모형이 하나씩 솟아납니다. 첫 금화를 포함해 아홉 개를 모으면 [내 꽃이 다시 핍니다](docs/evidence/memorial/blossom.jpg).
3. 문수축구경기장 이야기에서 **경기장 둘러보기**를 누르세요. 조감·정면·W석·S9·야경에서 드래그하거나 좌우 방향키로 돌릴 수 있습니다. 모은 금화의 이야기는 지도에서 다시 엽니다.
4. 별도로 오방색 다섯 개를 모으면 [섬에서 펼쳐지는 처용무](docs/evidence/memorial/cheoyongmu.mp4)를 볼 수 있습니다. 지도에서 공연을 다시 보거나 [처용탈](docs/evidence/memorial/angles.jpg)을 확대해 돌려 보세요. **태화강으로**를 누르면 첫 정원으로 돌아갑니다.

[![한삼을 하늘로 뿌리는 황색 무용수와 양옆의 홍색·흑색 무용수](docs/evidence/memorial/silk.jpg)](docs/evidence/memorial/cheoyongmu.mp4)

**[달빛 아래 처용무](docs/evidence/memorial/cheoyongmu.mp4)** · 20초. 5초부터 한삼을 뿌릴 때 손이 내려온 뒤에도 천 끝이 잠시 더 솟습니다. 15초에는 청색 무용수가 발을 딛고 옆으로 무게를 옮깁니다. [네 장면의 수정 전후 비교](docs/evidence/memorial/comparison.jpg)와 [공연 동작과 자료](docs/MEMORIAL.md#처용탈과-섬-공연)를 볼 수 있습니다.

| [W석 승강기 타워와 로비](docs/evidence/memorial/west.jpg) | [S9 콘크리트 골조](docs/evidence/memorial/south.jpg) | [빅 크라운 야경](docs/evidence/memorial/night.jpg) |
| --- | --- | --- |
| ![유리 로비 양쪽의 타워](docs/evidence/memorial/west.jpg) | ![남측 경사보와 외부 계단](docs/evidence/memorial/south.jpg) | ![경기장 지붕의 주황빛 조명과 파란 관중석](docs/evidence/memorial/night.jpg) |

[정원 조성 과정과 이야기의 출처](docs/MEMORIAL.md) · [문수구장과 처용탈을 바로 돌려 보기](http://localhost:5173/docs/evidence/memorial/) (개발 서버 실행 중)

### 조선소 둘러보기

[![왼쪽으로 뻗은 검은 선수와 붉은 수선부, 하얀 화물창 덮개, 선미 선교가 보이는 LNG 운반선](docs/evidence/yard/ship-sea.jpg)](docs/evidence/yard/ship-sea.jpg)

첫 금화를 주운 뒤 지도의 **조선**을 선택해 금화까지 걸어가세요. **말뫼의 눈물, 울산의 바다** 안내에서 **조선소 둘러보기**를 누르면 위 구도가 열립니다. 이미 모았다면 지도에서 **조선**을 다시 누르세요.

- **말뫼 → 울산**을 따라가며 스웨덴에서 건너온 크레인을 살펴보세요. **블록 올리기**를 누르면 두 후크가 선체의 일부를 함께 들어 올립니다. [8초 영상](docs/evidence/yard/hoist.mp4)에서 동작을 확인할 수 있습니다.
- **LNG선 → 갑판 → 단면 보기**로 들어가면 영하 162°C의 액체를 담는 금속막과 단열층이 보입니다. **선교**에서는 레이더와 구명정을 찾아보세요.
- 운반선을 옆으로 돌려 [좌현](docs/evidence/yard/ship-port.jpg)과 [우현](docs/evidence/yard/ship-starboard.jpg)의 세 가지 녹색과 흰색 HD HYUNDAI 글자를 살펴보세요.
- 드래그나 방향키로 돌리고 휠, 두 손가락 또는 ＋·－로 최대 3배까지 확대합니다. **배율 숫자**나 **0**으로 구도를 초기화하세요. **장면만 보기**를 누르면 안내가 사라지고 화면을 한 번 누르면 다시 나타납니다.

개발 서버가 실행 중이면 [조선소 모형 바로 보기](http://localhost:5173/docs/evidence/yard/#lng)에서 저장 기록과 별개로 체험할 수 있습니다. [전시 변경 전후와 자료](docs/evidence/yard/README.md) · [다른 산업 모형](docs/MEMORIAL.md#아홉-개의-금화)

### 포니 둘러보기

**자동차** 금화를 모은 뒤 안내에서 **포니 둘러보기**를 누르세요. 정면에서 **그릴**로 다가가면 네 전조등 사이에 작은 HD 배지가 보입니다. 옆으로 돌려 뒷유리까지 이어지는 지붕선과 운전석 거울도 찾아보세요. 모은 금화는 지도에서 다시 열 수 있습니다.

| [정면](docs/evidence/yard/pony-front.jpg) | [그릴과 배지](docs/evidence/yard/pony-grille.jpg) | [차체와 실내](docs/evidence/yard/pony-angle.jpg) |
| --- | --- | --- |
| ![주홍색 포니의 정면](docs/evidence/yard/pony-front.jpg) | ![격자 그릴과 pony 번호판](docs/evidence/yard/pony-grille.jpg) | ![운전석 쪽에서 본 포니](docs/evidence/yard/pony-angle.jpg) |

개발 서버에서 [포니 바로 보기](http://localhost:5173/docs/evidence/yard/#pony) · [그릴 확대](http://localhost:5173/docs/evidence/yard/#grille) · [변경 전후 비교](docs/evidence/yard/README.md#포니와-선박의-두-표식)

### 울산공단 야경

[![푸른 산 아래 공단의 분별탑과 작업등, 점멸하는 붉은 불빛과 굴뚝에서 피어오르는 수증기](docs/evidence/yard/works-skyline.jpg)](src/memorial/flight/ulsan-night.mp4)

[**석유화학 금화**](docs/evidence/yard/works-coin.jpg)를 모으면 분별탑과 탱크가 솟아오릅니다. [금화 안내](docs/evidence/yard/works-story.jpg)에서 **공단 야경 보기**를 누르세요. 공단 위에서 출발해 철골과 배관 곁을 지나 울산항으로 날아갑니다. 울산공단의 야경 사진 두 장을 참고해 만든 20초짜리 3D 영상입니다.

- 브라우저가 자동 재생을 차단하면 재생 막대 왼쪽의 **▶**를 누르세요. PC에서는 영상을 연 직후 스페이스바로 멈추고 다시 재생할 수 있습니다.
- **공단 전경 · 철골과 배관 · 울산항** 중 한 곳을 누르면 그 장면으로 이동합니다. 화면을 누르면 조작부가 숨거나 나타납니다. [세로 화면](docs/evidence/yard/works-phone.jpg)에서는 [화면 채우기](docs/evidence/yard/works-fill.jpg)를 누르거나 휴대폰을 돌려 [가로](docs/evidence/yard/works-landscape.jpg)로 볼 수 있습니다.
- 닫으면 읽던 안내로 돌아갑니다. 지도에서 이미 모은 석유화학 금화를 누르면 다시 볼 수 있습니다. 영상을 건너뛰어도 정원은 완성할 수 있습니다.

[MP4 영상](src/memorial/flight/ulsan-night.mp4) · 1920×1080, 30fps, 무음 · [개발 서버에서 바로 보기](http://localhost:5173/docs/evidence/yard/#night) · [제작 과정](scripts/refinery/README.md) · [관람 화면과 검증](docs/evidence/yard/README.md#울산공단-야경)

## 관찰 수첩과 숨은 풍경

왼쪽 **관찰 수첩**을 열고 일곱 개의 그림을 눌러 보세요. 물가의 동물 네 종류와 숨은 풍경 세 곳을 원하는 순서로 찾을 수 있습니다. 꽃 심기나 촬영에 관찰 기록은 필요하지 않습니다.

- 출발지 실개천에서 **2배 이상** 확대하고 흰 새를 **2초** 동안 바라보세요. [첫 관찰](docs/evidence/field-watch.jpg)을 마치면 [세밀화와 장소](docs/evidence/field-plate-egret.jpg)가 남습니다. 청둥오리, 제비와 연어도 찾아보세요. 연어는 물보라가 튀는 자리까지 인정합니다.
- 네 동물을 모두 봤다면 촬영 후 **흔적 띠**를 선택할 수 있습니다. 같은 장면의 [기본 JPG](docs/evidence/field-photo.jpg)와 [띠를 더한 JPG](docs/evidence/field-ribbon.jpg)를 비교해 보세요.
- **은하수 다리** 가운데, **만회정**의 마루 안쪽, 내 꽃을 발견한 뒤 **십리대숲**에서 시선을 움직여 보세요. [장소별 발견 방법과 연출](docs/HIDDEN_GEMS.md)을 확인할 수 있습니다.

## 삼호지구와 반구대 암각화 은화

1. 왼쪽 위 [암각화 은화 수첩](docs/evidence/43-album.jpg)에서 찾을 그림을 고르거나 **가까운 은화로**를 누릅니다. 조작 연습 중에도, 내 꽃을 찾은 뒤에도 모을 수 있습니다.
2. 두 지도에서 [파란 점선](docs/evidence/44-trail.jpg)을 따라 [은화](docs/evidence/45-silver.jpg)에 가까이 걸어갑니다. 다른 순서로 주워도 됩니다. 수첩의 **산책 목표로**를 누르면 원래 길 안내로 돌아갑니다.
3. 삼호지구 세 곳과 그 밖의 다섯 곳에 있는 [여덟 가지 그림](docs/evidence/silver.jpg)을 모두 모으면 마지막 은화 위치와 관계없이 **삼호지구 강변으로 자동 이동**합니다. [바위가 떠오르고 빗속에서 사라지는 장면](docs/evidence/stone.mp4)을 23초 동안 보여줍니다.
4. [보존 이야기](docs/evidence/54-conservation.jpg)에서 **다시 보기** 또는 **산책 계속하기**를 누릅니다. 나중에 은화 수첩에서도 다시 볼 수 있습니다. 최초 장면 도중 새로고침하면 **산책 이어가기**에서 장면을 다시 시작합니다. 첫 관람을 끝내거나 건너뛰면 재접속할 때마다 다시 나오지 않습니다.

실제 울주 대곡리 반구대 암각화는 울주군 반구천에 있습니다. 삼호 강변의 장면은 오랜 풍화와 보존의 중요성을 짧게 표현한 가상 연출입니다. [암면과 윤곽선을 겹쳐 보거나](docs/evidence/index.html#rock) [형상별 위치와 세계유산 자료](docs/BANGUDAE.md)를 확인할 수 있습니다.

## 십리대밭교에서 태화루 보기

1. 전체 지도에서 **1 · 십리대밭교**를 고릅니다. 백로상과 [안내판](docs/evidence/arch-board.jpg)을 지나 흰 아치 사이로 걸어갑니다.
2. 백로상 쪽에서 출발하면 다리 중앙 왼편이 북쪽 난간입니다. 초록색 [태화루 안내판](docs/evidence/hall-board.jpg)을 누르거나 가까이에서 **E** 키를 누르세요. 화면 아래의 **태화루 안내판** 버튼도 같은 설명을 엽니다.
3. 안내판에서 황룡연과 태화루의 역사, 2014년에 다시 지은 누각의 특징을 살펴보세요. [원문 세 곳](docs/LANDMARKS.md#북쪽-난간의-안내판과-출처)은 새 탭에서 열립니다. **닫기**는 원래 시선으로 돌아가고 **태화루 바라보기**는 위치와 배율을 유지하며 [북동쪽 강 굽이](docs/evidence/hall-film.jpg)로 시선을 돌립니다.
4. 마우스 휠이나 두 손가락으로 [3배까지 확대](docs/evidence/hall-detail.jpg)하면 기와골, 청록색 단청, 붉은 난간과 돌기둥이 보입니다. [지도](docs/evidence/webkit-hall-map.jpg)에서 태화루는 다리 북동쪽의 지붕 표식입니다. 태화루는 다리에서 감상하는 경관입니다. 이 안내판과 연결된 추가 금화는 없습니다.

| 북쪽 난간에서 찾을 표지 | 안내판을 열면 보이는 설명 | 태화루를 3배로 확대했을 때 |
| --- | --- | --- |
| ![태화루 입면도가 그려진 초록색 표지](docs/evidence/hall-plaque.jpg) | ![황룡연과 누각의 역사, 태화루 바라보기 버튼](docs/evidence/hall-card.jpg) | ![숲 위로 보이는 팔작지붕과 붉은 난간](docs/evidence/hall-detail.jpg) |

[다리에서 태화루까지 시선을 옮기는 영상 16초](docs/evidence/hall.mp4) · [한국관광공사 대한민국 구석구석](https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=686d16cd-bfca-4abc-8b4b-6e3db9e1ee03) · [『고려사』 성종 16년 기록](https://db.history.go.kr/id/kr_003r_0180_0020_0010) · [울산역사문화대전](https://www.grandculture.net/ulsan/toc/GC80010125)

## 안내판과 전망대

가까이에서 안내판을 직접 누르거나 화면 아래의 안내판 버튼, PC의 E 키로 설명을 엽니다. 닫기 또는 Esc로 산책을 이어갑니다. [시설별 자료와 가상 좌표](docs/LANDMARKS.md)에 형태와 위치를 대조한 근거를 정리했습니다.

| 전체 지도 | 둘러볼 곳 |
| --- | --- |
| [1 · 십리대밭교](docs/evidence/arch-board.jpg) | 입구의 백로상과 두 흰 아치, 청록색 아치, 나무 바닥과 [태화루 안내판](docs/evidence/hall-board.jpg) |
| [2 · 은하수 다리](docs/evidence/milky-board.jpg) | 국가정원교 아래에 매달린 보행로와 물이 비치는 유리 바닥 |
| [3 · 만회정](docs/evidence/pavilion-board.jpg) | 돌계단, 기와 처마, 강을 향해 열린 [마루](docs/evidence/19-porch.jpg) |
| [4 · 태화강 전망대](docs/evidence/tower-board.jpg) | 옛 취수탑과 연결 통로. 안내판에서 **전망대에서 둘러보기**를 누르면 [옥상](docs/evidence/18-terrace.jpg)에 오릅니다. 드래그로 둘러보고 **산책로로 돌아가기**를 누릅니다. |

## 강가의 동물과 비밀 명령

출발점에서 남쪽 나무다리 양옆을 보세요. 물가에 [백로](docs/evidence/egret.webp)가 서 있고 [청둥오리 한 쌍](docs/evidence/mallards.webp)이 헤엄칩니다. 실개천과 본류에서는 [연어](docs/evidence/salmon.webp)가 뛰고 위로 [제비](docs/evidence/swallows.webp)가 지나갑니다. [동물과 움직임 보기](docs/evidence/index.html#wildlife).

<details>
<summary>태화강 전망대 옥상의 암호와 보상 보기</summary>

4번 태화강 전망대 앞 안내판에서 **전망대에서 둘러보기**를 누릅니다. 옥상에서 키보드로 **BLUE**를 입력하거나 **강의 암호**를 눌러 B → L → U → E 순으로 터치합니다. [고래 한 마리와 돌고래 다섯 마리](docs/evidence/31-whale.jpg)가 18초 동안 나타납니다.

카메라가 [별빛 사이를 헤엄치는 무리](docs/evidence/moonlight.jpg)를 따라 이동합니다. 장면이 끝나면 이전 옥상 시점과 배율로 돌아옵니다. 옥상에서 암호를 다시 입력하면 또 만날 수 있습니다.

</details>

두 특별 장면에는 **일시 정지**, **지도**, **건너뛰기**와 음량 조절이 있습니다. 지도를 열면 재생이 멈춥니다. 재생 중 기기를 돌리면 장면이 이어지고, 직접 멈춰 두었다면 같은 시점에서 기다립니다. 기기의 동작 줄이기 설정을 켜면 카메라 이동이 줄어듭니다. 관찰 수첩의 별자리와 꽃빛도 한 장면으로 보여주고 방향 안내를 그대로 남깁니다.

## 저장과 지도

- 촬영 시점의 화면 비율을 유지하고 꽃 원본과 좌표를 사진 아래에 붙입니다. 예를 들어 390×844에서 촬영한 [세로 JPG](docs/evidence/portrait/flower.jpg)는 1600×3691입니다. 매우 긴 화면에서는 사진 전체를 비례 축소해 높이를 4096px 이내로 맞춥니다.
- 한 송이의 도안 ID와 버전, 면별 색 번호, 투명 PNG, 산책 진도와 첫 관찰의 시점·날짜를 IndexedDB에 보관합니다. PNG Blob 저장이 거부되면 같은 바이트를 ArrayBuffer로 저장합니다. 출발 전 편집 중인 내용은 새로고침하면 사라집니다. 이전 지도와 맞지 않는 위치는 **내 꽃 복구하기**로 도안을 확인하고 새로 출발합니다.
- 자유 필기, 글자나 사진 삽입은 제공하지 않습니다. 면 밖을 누르거나 드래그해도 흔적이 남지 않습니다. 정원과 사진은 검증한 도안과 색 번호로 꽃을 다시 만들고 위치명은 정원 데이터에서 가져옵니다. 저장된 임의 이미지가 있어도 사진에 합성하지 않습니다. 이 처리는 정상 앱 사용과 로컬 기록 복원에 적용됩니다. 이용자가 직접 수정한 프로그램이나 편집한 JPG까지 검증할 수는 없습니다.
- 브라우저·기기·사이트 출처가 다르면 기록이 공유되지 않습니다. 사이트 데이터 삭제 시 산책 기록도 삭제됩니다. 브라우저 저장이 차단되면 창을 닫기 전에 기념사진을 내려받으세요. 그림 업로드, GPS, 카메라 권한 요청은 없습니다.
- [공간 자료와 배치 근거](docs/GEOGRAPHY.md)에 강, 십리대숲과 두 지구의 대조 지점을 기록했습니다. 실제 방문용 길찾기에 사용할 수 없습니다. 산책로와 식재, 시설의 세부 형태는 체험에 맞춰 재구성했습니다.

## 정적 빌드와 배포

```sh
npm run build
npm run preview -- --base /ulsan-bloom/
```

기본 포트에서 <http://localhost:4173/ulsan-bloom/>을 열면 저장소 하위 경로 조건으로 확인할 수 있습니다. Vite가 다른 포트를 출력하면 해당 포트를 사용하세요. `file://`로 열면 브라우저가 모듈을 차단할 수 있습니다.

### 박람회 홍보 협력 제안서

[웹 제안서](https://withgoru.github.io/ulsan-bloom/proposal/)에서 게임 화면을 확대하고 현장 사진 인증 제안과 삼산·여천매립장 개발 구상을 읽을 수 있습니다. **게임 열기**를 누르면 공개 정원이 새 탭에서 열립니다.

- HTML 원본은 `proposal/index.html`입니다. 위 미리보기에서는 <http://localhost:4173/ulsan-bloom/proposal/>을 엽니다. 게임의 오프라인 저장 목록에서 이 문서를 제외했습니다.
- 제출용 PDF는 `.hidden/ulsan-garden-proposal.pdf`에 보관합니다. GitHub Pages 배포에는 포함되지 않습니다. 공개 저장소에서는 누구나 이 파일을 읽을 수 있습니다.

### 홈 화면 앱과 오프라인 실행

- 일반 탭에서는 브라우저 도구 모음을 제외한 영역에 게임을 맞춥니다. 홈 화면 앱에서는 상태 표시줄 뒤까지 배경을 그리고 버튼은 노치와 홈 표시줄을 피해 배치합니다. iPhone에서 보고된 빈 띠가 실제로 사라졌는지는 [실기기 확인](docs/evidence/portrait/README.md#실기기에서-확인할-것)이 필요합니다.
- `npm run build`가 [앱 설정](public/manifest.webmanifest)과 아이콘을 복사하고 [서비스 워커](src/worker.js)에 빌드 파일 목록과 내용 해시를 넣습니다. 시작 주소와 서비스 워커의 범위는 현재 배포 폴더입니다. 아이콘을 다시 만들 때만 `node scripts/app-icons.mjs`를 실행하세요.
- 첫 방문은 인터넷 연결이 필요합니다. HTTPS 또는 같은 기기의 localhost에서 정적 빌드를 열고 워커가 저장을 마치면 오프라인에서도 다시 실행할 수 있습니다. 저장 공간이 부족하거나 브라우저 데이터를 지운 경우 다시 연결해야 합니다. 개발 서버에서는 워커를 등록하지 않습니다.
- 공단 야경 영상은 **공단 야경 보기**를 처음 눌렀을 때 약 12.4MB를 받습니다. 현재 버전의 영상이 끝까지 저장되면 오프라인에서도 재생합니다. 파일이 없고 연결이 끊긴 경우 [세 장면을 사진으로 보고](docs/evidence/yard/works-unavailable.jpg), 연결이 돌아오면 **다시 불러오기**를 누르세요.
- 온라인에서는 새 시작 페이지를 먼저 요청합니다. 업데이트 중인 탭의 게임 파일은 그 창을 닫을 때까지 유지됩니다. 업데이트가 보이지 않으면 열어 둔 게임 창을 모두 닫고 인터넷에 연결한 상태에서 다시 여세요. 브라우저 데이터를 지우면 꽃과 수집 기록까지 사라질 수 있습니다.

### GitHub Pages 자동 배포

[Pages 설정](https://github.com/withgoru/ulsan-bloom/settings/pages)의 **Build and deployment → Source**는 **GitHub Actions**입니다. [배포 워크플로](.github/workflows/pages.yml)는 PR 병합이나 직접 푸시로 `main`이 갱신될 때 실행됩니다.

1. Node.js 24에서 `npm ci`와 `npm test`를 실행합니다. `npm run build`가 타입 검사, Vite 빌드와 서비스 워커 생성을 수행합니다.
2. 모든 검사가 성공하면 상대 경로로 빌드된 `dist/`의 내용만 [공개 사이트](https://withgoru.github.io/ulsan-bloom/)에 게시합니다. 빌드가 실패하면 이전 배포가 유지됩니다.
3. [Actions 실행 기록](https://github.com/withgoru/ulsan-bloom/actions/workflows/pages.yml)에서 커밋과 `build` · `deploy` 결과를 확인합니다. 수동으로 다시 배포하려면 **Run workflow**에서 `main`을 선택하세요.

## 검증 결과

### 명세 1.19 석유화학 금화와 울산공단 야경

게임 코드 `a148116`에서 [단위 시험 46개와 Chromium 브라우저 시험 45개](docs/evidence/yard/flight-checks.txt)가 통과했습니다. 별도 폴더에 새로 설치해 빌드한 파일 37개가 모두 기존 빌드와 일치했습니다. 첫 정원의 꽃과 JPG 저장, 메모리얼가든의 코인 14개, 석유화학 금화를 두 번째와 아홉 번째로 얻었을 때의 관람과 복귀를 확인했습니다.

[설치 앱을 업데이트한 뒤](docs/evidence/yard/README.md#설치한-앱에서-연결을-끊고-확인하기) 영상이 없을 때의 사진 보기와 저장 후 오프라인 재생을 확인했습니다. Linux용 WebKit과 Firefox에서도 재생 중 화면 회전, 지도 재관람과 오프라인 구간 이동을 확인했습니다. iPhone과 Android 실기기의 재생 성능, iOS Safari와 홈 화면 앱의 여백은 미검증입니다.

### 명세 1.18 포니와 LNG선 표식

`580035b`의 게임 코드에서 단위 시험 46개와 두 정원을 걷는 경로를 포함한 Chromium 브라우저 시험 43개가 통과했습니다. [포니의 정면과 그릴](docs/evidence/yard/README.md#포니와-선박의-두-표식), 화면 회전, 지도에서의 재관람과 저장 기록을 확인했습니다.

### 명세 1.17 LNG 운반선과 말뫼의 눈물

[조선소의 다섯 시점과 단면](docs/evidence/yard/README.md) · [전시 변경 전후](docs/evidence/yard/index.html#garden) · [시험 결과](docs/evidence/yard/checks.txt)

`ce19571`에서 단위 시험 44개와 Chromium 브라우저 시험 42개를 통과했습니다. 조선 금화 수집, 인양, 두 손가락 확대와 화면 전환, 단면 보기, 지도 재관람과 저장 복귀를 확인했습니다. Linux WebKit과 Firefox에서도 조선소를 열었습니다. Chromium 설치 앱은 이전 버전의 꽃과 조선 기록을 보존했고 오프라인에서 새 전시를 열었습니다. 실제 iPhone과 Android 기기의 성능, iOS Safari와 홈 화면 앱의 아래쪽 여백은 미검증입니다.

### 명세 1.16 두 정원의 세로 플레이

Debian 13에서 [단위 시험 40개와 브라우저 시험 41개](docs/evidence/portrait/checks.txt)를 모두 통과했습니다. [세로 플레이 기록과 원본 JPG](docs/evidence/portrait/README.md)에서 터치 이동과 포탈 진입, 고래·암각화·처용무, 화면 회전과 홈 화면 앱의 안전 여백 검증을 볼 수 있습니다. Linux Chromium에 앱을 설치하고 임시 서버를 종료한 뒤 [세로 산책](docs/evidence/portrait/pwa-after.jpg)과 [회전 후 지도](docs/evidence/portrait/pwa-return.jpg)를 확인했습니다. [이전 설치 앱 업데이트](docs/evidence/portrait/README.md#기존-설치-앱-업데이트) 후 꽃과 진행 기록도 유지했습니다. 실제 iOS·Android의 실행과 iPhone에서 보고된 메뉴바 높이의 여백은 미검증입니다.

### 명세 1.15 메모리얼가든과 처용무

Debian 13에서 [단위 시험 38개와 장거리 경로를 포함한 브라우저 시험 38개](docs/evidence/memorial/checks.txt)가 통과했습니다. 브라우저 시험 중 36개가 첫 실행에서 통과했고, 첫 정원 로딩에 시간이 걸린 2개는 영상 출력과 CPU를 분리해 재실행했습니다. 새 폴더에서 잠금 파일로 다시 빌드한 33개 파일이 모두 일치했습니다. Chromium 156에서는 [두 번째 지도](docs/evidence/memorial/complete.jpg)의 14곳을 걸어서 찾고, [568×320 터치 화면](docs/evidence/memorial/mobile-west.jpg)에서 경기장 감상과 가로 복귀를 확인했습니다. Linux Firefox 162와 WebKit 27.2에서도 저장된 산책을 이용해 경기장과 처용탈, 공연, 태화강 복귀를 확인했습니다. [검증 방법과 실기기 확인 범위](docs/MEMORIAL.md#검증-방법)를 참고하세요.

### 명세 1.12 로컬 검증

Debian 13에서 Node.js 24.22.3과 npm 11.19.1을 사용했습니다. 단위 시험 27개와 타입 검사, 정적 빌드가 통과했습니다. 별도 폴더에서 잠금 파일로 의존성을 다시 설치해 만든 파일 28개가 원래 빌드와 모두 일치했습니다.

| 범위 | 결과 |
| --- | --- |
| Chromium 156 · WebGL 2 · SwiftShader | `/ulsan-bloom/`에서 긴 산책 경로를 포함한 Playwright 시험 32개가 모두 통과했습니다. 금화 네 개를 모아 초화정원에 핀 꽃을 찾고 [흔적 띠가 담긴 JPG](docs/evidence/quest-meadow.jpg)를 저장했습니다. 이후 십리대숲에서 관찰 수첩 일곱 칸을 완성했습니다. |
| 가로 화면 | Chromium 터치 환경의 844×280에서 [적용 전](docs/evidence/mobile-before.png)과 [적용 후](docs/evidence/mobile-studio.jpg)의 도안 한 변이 151px에서 250px로 늘었습니다. 좌우 47px와 아래 21px의 안전 여백을 적용하면 235px입니다. |
| 화면 안전 여백 | 가로 화면과 여백 아홉 가지 조합에서 [전체 지도](docs/evidence/mobile-map.jpg)와 [은화](docs/evidence/mobile-album.jpg)·관찰·산책 수첩을 열어 버튼 가장자리와 중앙 입력을 확인했습니다. 처음 진입한 정원에서 네 화면 모두 스크롤 없이 버튼을 누를 수 있었습니다. |
| 앱 설치와 재실행 | Chromium 156의 임시 프로필에 설치한 [앱 창](docs/evidence/mobile-app.jpg)에서는 설치 안내가 사라졌습니다. 시험 서버를 끄고 새로고침한 뒤 꽃을 색칠해 [정원에 입장](docs/evidence/mobile-app-walk.jpg)하고, 지도를 열고 닫은 뒤 다시 열어 **산책 이어가기**를 확인했습니다. |
| 오프라인 촬영 | 844×280 터치 환경에서 네트워크를 차단한 뒤 십리대숲의 이전 정원 기록을 복원했습니다. 이동 패드로 꽃을 찾아 촬영하고 화면을 돌린 뒤 [1600×759 JPG](docs/evidence/mobile-offline.jpg)를 내려받아 확인했습니다. |
| 업데이트 | 이전 탭이 열려 있는 동안 새 버전을 적용했습니다. 모든 탭을 닫은 뒤 이전 게임 캐시만 정리됐고 다른 프로젝트의 캐시와 IndexedDB 값이 유지됐습니다. |
| WebKit 27.2 · Firefox 162 | Linux에서 844×280으로 설정하고 오프라인에서 다시 열어 색칠, 3D 정원 입장, 지도, 두 수첩과 재실행을 확인했습니다. |
| 미검증 | 실제 iPhone·Android의 설치 메뉴, 주소창, 노치와 하단 홈 표시기, 기기별 저장 공간 공유 여부는 확인하지 못했습니다. 설치 창의 응답과 iPhone 브라우저 식별자, 화면 크기와 안전 여백은 모의 설정입니다. |

### 명세 1.11 공개 배포 당시 검증

2026년 12월 16일에 [구현 버전 65f46a2](https://github.com/withgoru/ulsan-bloom/commit/65f46a24170072c190ba26ffb105935eb1e9eb37)를 로컬에서 검증하고 [첫 자동 배포](https://github.com/withgoru/ulsan-bloom/actions/runs/49737859823) 후 공개 주소에서 두 가지 브라우저 시험을 실행했습니다. 로컬 환경은 Debian 13, Node.js 24.22.3, npm 11.19.1입니다.

| 범위 | 결과 |
| --- | --- |
| GitHub Pages | 공개 파일 22개가 로컬 빌드와 일치했습니다. PC에서 금화 네 개를 모으고 [십리대밭교 앞에서 JPG를 저장](docs/evidence/pages-quest.jpg)했습니다. 터치 에뮬레이션에서는 태화루 안내판과 화면 회전, 세 화풍을 확인했습니다. |
| 단위 시험과 정적 빌드 | 27개 통과. 별도 폴더에서 의존성을 다시 설치해 빌드한 파일 22개가 기존 결과와 일치했습니다. |
| Chromium 156 · WebGL 2 · SwiftShader | 하위 경로에서 Playwright 통합 시험 27개 통과. 세로 안내와 배경 수정 후 회전·터치·안내판 관련 6개를 다시 실행해 모두 통과했습니다. |
| Linux용 Playwright Firefox·WebKit | 저장 위치를 준비해 안내판과 수첩, 사진 저장을 확인했습니다. [브라우저별 화면과 JPG](docs/evidence/index.html#browsers)를 남겼습니다. |
| 미검증 | 실제 iOS Safari와 Android Chrome의 조작·GPU·오디오·파일 저장, 공식 GIS 경계, 울산시 관람시설 네 곳의 원문 사진과 지도는 [후속 확인 항목](PROGRESS.md#7-남은-검증과-첫-행동)입니다. |

### 화면과 영상

GitHub에서는 아래 사진과 영상을 직접 열 수 있습니다. 비교 화면과 동영상 모음은 `npm run dev`를 실행한 뒤 [검증 페이지](http://localhost:5173/docs/evidence/)와 [화풍 비교 페이지](http://localhost:5173/docs/evidence/looks/)에서 확인하세요. 정적 게임 빌드에는 두 페이지를 포함하지 않습니다.

| 장면 | 사진과 영상 |
| --- | --- |
| 색칠과 퀘스트 | [튤립 색칠 15초](docs/evidence/studio.mp4) · [산책 수첩](docs/evidence/23-checklist.jpg) · [식재 후보 12곳](docs/evidence/sites.jpg) |
| 관찰과 촬영 | [관찰과 숨은 풍경 36초](docs/evidence/field.mp4) · [일곱 칸을 채운 수첩](docs/evidence/trail-book.jpg) · [기본 JPG](docs/evidence/trail-quest.jpg) · [흔적 띠 JPG](docs/evidence/trail-print.jpg) |
| 백로상과 식생 | [백로상](docs/evidence/landscape/statue-after.jpg) · [강변 초지](docs/evidence/landscape/meadow-after.jpg) · [십리대숲](docs/evidence/landscape/bamboo-after.jpg) |
| 강 위의 장면 | [물가의 동물과 별빛 고래](docs/evidence/wildlife.mp4) · [삼호 강변의 암각화와 보존 이야기](docs/evidence/stone.mp4) |

## 검증 재현

[홈 화면과 오프라인 시험](tests/install.spec.ts)은 설치 안내를 건너뛰거나 닫는 경우, 앱 모드, 하위 경로와 오프라인 정원 진입을 확인합니다. 브라우저의 설치 응답과 iPhone 설정은 모의 입력입니다. 이 시험과 [짧은 화면의 도안 시험](tests/studio.spec.ts)만 실행하려면 빌드 후 `npm run test:e2e -- tests/install.spec.ts tests/studio.spec.ts`를 사용하세요.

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

출발 지점을 따로 준비하지 않고 하나의 산책에서 네 동물과 세 장소를 모두 찾으려면 긴 경로로 실행합니다. 시작할 때 꽃을 색칠해 새로 출발합니다. 실제 조작으로 금화와 관찰 기록을 모으고 꽃을 찾은 뒤 두 장의 JPG와 대숲의 꽃빛을 확인합니다. 식재 결과에 따라 걷는 거리가 달라집니다.

```sh
FIELD_TRIP=1 CHROMIUM_PATH="$(command -v chromium)" EVIDENCE=test-results/trail npm run test:e2e -- -g 'both quests'
```

- [관찰 시험](tests/field.spec.ts)은 실제 휠·드래그·두 손가락 입력으로 동물을 기록합니다. [수첩](docs/evidence/field-complete.jpg)과 장소 연출은 별도의 출발 좌표를 저장해 걸음을 줄이고, 촬영한 두 JPG의 장면과 좌우 정보 영역을 비교합니다.
- [세로 시험](tests/portrait.spec.ts)은 390×844에서 색칠과 터치 조작, JPG 내려받기, 포탈 진입과 두 번째 지도를 검사합니다. `FIELD_TRIP=1`이면 네 금화를 직접 모아 무작위 식재 지점까지 걷습니다. 기본 실행은 조작 연습 후 저장한 산책을 이어갑니다. 안전 여백과 회전도 함께 시험하려면 빌드 후 `FIELD_TRIP=1 npm run test:e2e -- tests/portrait.spec.ts`를 사용하세요.
- [색칠 시험](tests/studio.spec.ts)은 10종의 91개 면을 PC와 세 가지 터치 화면 크기에서 하나씩 확인합니다. 작은 가로 창과 화면 가장자리 여백이 있는 기기 조건에서는 버튼의 표시 범위와 지우기, 되돌리기를 검사합니다. [복원 시험](tests/garden.spec.ts)은 편집 화면과 저장 이미지나 구역명이 바뀌었을 때의 출력, 손그림 교체와 취소, 수집·발견 상태의 보존을 검사합니다.
- 단위 시험은 좌표, 보행 경계, 식재 접근성, 배율, 연습과 코인 중복 방지, 한 번의 추첨과 저장 유효성을 확인합니다. 각 은화를 마지막 순서에 두고 여덟 경우 모두 같은 강변에 도착하는지도 검사합니다.
- Playwright가 정적 빌드를 `/ulsan-bloom/`에서 엽니다. PC 순회 시험은 꽃송이를 색칠하고 시간 간격을 조절해 키보드와 마우스로 이동합니다. 첫 코인 뒤 새로고침해 이어가고, 무작위로 나온 지점까지 찾아가 JPG를 받습니다. 이 순회에서 저장 위치와 식재 난수는 바꾸지 않습니다. 안내판을 추가한 뒤에는 관찰 수첩 일곱 장을 완성하고 [십리대숲의 JPG](docs/evidence/index.html#trail)를 확인했습니다. 이전에는 같은 꽃으로 [첫 산책](docs/evidence/taehwa-quest.jpg)과 [두 번째 산책](docs/evidence/taehwa-repeat.jpg)을 진행해 서로 다른 두 지점에서 저장한 결과를 비교했습니다.
- 별도 PC 시험은 삼호지구 서쪽 끝까지 갔다가 동쪽 호랑이 은화를 마지막으로 얻습니다. 획득과 동시에 저장된 보행 좌표, 연출 도중 지도, 설명과 산책 재개를 검사합니다. 터치 시험은 꽃을 발견하고 은화 7개를 가진 상태를 준비한 후 배 은화를 얻습니다. 장면 도중 새로고침 및 회전, 원본 유지와 재생 완료 기록을 확인합니다.
- 위치 호환 시험에서는 실제로 색칠한 꽃에 과거 형식의 십리대숲 좌표를 붙여 이어갑니다. PC 세 화풍과 터치 촬영을 같은 위치에서 확인합니다. 터치 안내판 시험은 전망대 앞과 십리대밭교 중앙의 시점을 각각 복원합니다. 정원을 불러온 뒤 네트워크를 끊어도 태화루 안내판을 열고, 화면을 돌렸다가 돌아와 누각으로 시선을 맞출 수 있는지 확인합니다. 터치 조작은 데스크톱 Chromium 에뮬레이션입니다.
- Linux의 Playwright [Firefox·WebKit에서 내려받은 사진과 산책 화면](docs/evidence/index.html#browsers)도 확인했습니다. 두 브라우저에서 동작 줄이기를 켜고 수첩 일곱 장면과 흔적 띠 JPG를 확인했습니다. 위치별 시험은 각 장소에서 이어갔습니다. 이전 삼호지구 시험에서는 은화 일곱 개를 모은 상태와 꽃 위치를 각각 준비했습니다. 실제 스마트폰과 Safari는 미검증입니다.
- [검증 기록과 한계](PROGRESS.md) · [화면과 사진 모음](docs/evidence/index.html) · [제품 명세](SPEC.md) · [개발 지침](AGENTS.md)

아래 명령은 정적 빌드 후 [두 번째 정원의 시험](tests/memorial.spec.ts)만 실행합니다. 포탈 시험은 첫 정원의 금화 네 개와 꽃 앞 위치에서 시작합니다. 조선소와 포니는 첫 금화를 모은 뒤 각 금화 위치에서 시작합니다. 야경 시험은 석유화학이 두 번째와 아홉 번째 금화인 경우를 확인합니다. `FIELD_TRIP=1`을 주면 두 번째 정원의 14곳을 모두 걷습니다.

```sh
FIELD_TRIP=1 CHROMIUM_PATH="$(command -v chromium)" EVIDENCE=test-results/memorial npm run test:e2e -- tests/memorial.spec.ts
```

### 화면과 영상 재생성

검증용 페이지는 저장소의 `docs/evidence/`에 있습니다. 게임 빌드에는 비교용 사진과 브라우저 시험 코드를 포함하지 않습니다. 개발 서버를 `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`로 실행한 뒤 다른 터미널에서 다음 명령을 실행합니다.

```sh
export CHROMIUM_PATH="$(command -v chromium)"
node scripts/flowers.mjs --sites
node scripts/studio.mjs
node scripts/compare.mjs
node scripts/compare.mjs --covers
node scripts/compare.mjs --landscape
node scripts/field.mjs
node scripts/wildlife.mjs --video
node scripts/wildlife.mjs --stone --video
node scripts/wildlife.mjs --hall --video
node scripts/memorial.mjs --video
# 1080p 48fps로 저장하려면 위 명령 대신 아래 명령을 사용합니다.
node scripts/memorial.mjs --full-hd
```

Playwright 내장 Chromium을 설치했다면 환경 변수는 생략합니다. 동영상에는 FFmpeg의 libx264가 필요합니다.

- `flowers.mjs`는 도안 10종의 빈 면·단색·그라데이션 비교와 색칠 화면 4장을 만듭니다. `--sites`를 붙이면 12곳의 보행 경로에서 꽃에 접근할 수 있는지와 화면 안에 꽃이 들어오는지 검사하고 [비교 사진](docs/evidence/sites.jpg)을 저장합니다. [같은 12곳에 문을 열어](docs/evidence/memorial/portals.jpg) 클릭 범위와 촬영할 때 포탈이 사라지는지도 검사합니다.
- `studio.mjs`는 브라우저에서 튤립을 선택하고 색칠한 다음 되돌리기와 다시 실행을 누릅니다. 녹화할 때만 마우스 표시와 클릭 위치를 추가합니다.
- `compare.mjs`는 색칠 화면에서 완성한 꽃을 사용해 1440×810 화풍 비교 이미지 18장을 만듭니다. 특정 장소만 갱신하려면 `node scripts/compare.mjs arch bamboo`처럼 장소 ID를 넘깁니다. `--covers`는 첫 화면 배경 세 장을 만듭니다. `--landscape`는 강변 필름에서 백로상과 식생 10개 시점을 저장합니다. [전후 비교](docs/evidence/index.html#landscape)의 이전 사진은 5440a70에서 같은 시점으로 찍었습니다.
- `field.mjs`는 색칠한 꽃을 들고 출발해 백로를 발견한 뒤, [세 장소의 숨은 장면](docs/evidence/index.html#field-movie)을 1280×720, 초당 12장으로 기록합니다. 장소별 출발 위치와 대숲의 꽃 자리를 지정하고 마우스로 시선을 바꿉니다. 각 장면에서 수첩 개수가 늘어나는지 검사합니다.
- `wildlife.mjs`는 정해진 시각마다 실제 3D 장면을 다시 그려 초당 24장으로 합칩니다. 다리 위에서 난간까지 이동해 1배에서 3배로 당기는 [태화루 영상](docs/evidence/hall.mp4)은 16초입니다. 조작 화면을 뺀 장면이며, 이동 중 카메라가 보행 가능한지 매 프레임 검사합니다. 정지 화면만 만들려면 `--video`를 생략하세요. 암각화 영상은 장면 23초에 설명 7초를 덧붙였습니다. 게임에서는 보존 설명을 직접 닫을 때까지 읽을 수 있습니다.
- [`memorial.mjs`](scripts/memorial.mjs)는 [검토 화면](docs/evidence/memorial/index.html)에서 문수구장의 다섯 시점을 저장합니다. 공연은 게임과 같은 코드로 20초간 그립니다. `--video`는 `cheoyongmu.mp4`(1280×720, 24fps), `--full-hd`는 `cheoyongmu-1080p.mp4`(1920×1080, 48fps)를 만듭니다. 두 방식 모두 4.42초와 6.04초의 사진도 저장합니다. 합성 음악을 넣기 위해 FFmpeg에 AAC 인코더가 필요합니다. 기본 출력 경로는 `test-results/memorial-export`이고 `EVIDENCE`로 바꿀 수 있습니다.

## 코드와 자산

| 파일 | 역할 |
| --- | --- |
| `src/scene/portal.ts`, `src/memorial/index.ts`, `plan.ts`, `map.ts` | 꽃 뒤 포탈, 두 번째 정원 이동·수집·복원과 경로 |
| `src/memorial/world.ts`, `industry.ts`, `future.ts`, `stories.ts` | 매립지와 정원, 코인별 모형, 울산 산업과 미래 이야기 |
| `src/memorial/yard/`, `motor.ts`, `pony/`, `inspect.ts` | 조선소, LNG 운반선의 구조·표식, 포니와 입체 감상 |
| `src/memorial/flight.ts`, `flight/`, [제작 도구](scripts/refinery/README.md) | 석유화학 금화의 야경 영상과 구간 이동, 오프라인 장면 사진 |
| `src/memorial/stadium.ts`, `grandstand.ts`, `westStand.ts`, `venue.ts` | 문수구장, 콘크리트 골조와 W석 로비, 다섯 시점 |
| `src/memorial/mask.ts`, `study.ts`, `dance.ts`, `score.ts` | 처용탈 입체 모형, 섬 공연과 합성 음악 |
| `src/memorial/steps.ts`, `choreography.ts`, `costume.ts`, `embroidery.ts` | 다섯 무용수의 디딤과 몸짓, 의상과 자수 |
| `src/memorial/hansam.ts`, `drape.ts` | 한삼 열 장의 움직임, 주름과 가장자리 |
| `src/scene/taehwaru.ts`, `src/scene/horizon.ts` | 태화루, 강변 절벽과 차량교, 강 건너 시가지 |
| `src/world.ts`, `src/walk.ts` | 가상 좌표와 지형, 지점, 보행 경계, 산책 경로 |
| `src/places.ts`, `src/elevations.ts` | 네 관람시설과 태화루 안내판의 설명·좌표와 도판 |
| `src/looks.ts`, `src/zoom.ts`, `src/arrival.ts` | 화풍, 배율과 첫 접근 효과 |
| `src/journey.ts`, `src/journal.ts`, `src/medal.ts` | 연습과 코인, 식재 추첨, 산책 수첩과 기념 주화 |
| `src/field.ts`, `src/fieldwork.ts`, `src/fieldArt.ts` | 동물과 장소 판정, 시선 유지 시간, 잉크와 고래 별자리 |
| `src/fieldbook.ts`, `src/plates.ts` | 관찰 수첩, 동물 세밀화와 단서 |
| `src/scene/chime.ts`, `src/scene/fireflies.ts`, `src/scene/sightline.ts` | 처마 풍경과 파문, 꽃빛, 동물 가림 검사 |
| `src/scene/monument.ts`, `src/scene/trees.ts`, `src/scene/meadow.ts` | 십리대밭교 백로상, 수목과 가까운 풀잎 |
| `src/silver.ts`, `src/engravings.ts`, `src/album.ts` | 은화 도안과 배치, 삼호 강변 이동, 수첩과 보존 안내 |
| `src/guidance.ts`, `src/sound.ts` | 조작 안내, 전체 음량과 효과음 |
| `src/scene/wildlife.ts`, `src/riverSecret.ts` | 물가의 새와 연어, 옥상 암호 |
| `src/cinema.ts`, `src/films.ts`, `src/scene/movie.ts` | 고래 무리와 암각화 장면의 카메라, 자막, 비와 강물 |
| `src/main.ts`, `src/controls.ts`, `src/ui.ts` | 화면 전환, 조작, 정지 및 재개 |
| `src/install.ts`, `src/mobile.css`, `src/portrait.css` | 홈 화면 추가 안내와 표시 영역, 가로·세로 화면의 도구와 수첩 배치 |
| `src/scene/framing.ts` | 산책 시야와 특별 장면의 구도 보정 |
| `public/manifest.webmanifest`, `src/worker.js`, `scripts/build-worker.mjs` | 앱 시작 주소와 아이콘, 오프라인 실행과 버전별 캐시 관리 |
| `src/templates.ts`, `src/drawing.ts`, `src/studio.css` | 꽃 10종과 면별 그라데이션 방향, 색칠, 편집 이력과 투명 출력 |
| `src/storage.ts` | 원본과 산책 진도의 IndexedDB 저장 및 복원 |
| `src/scene/`, `src/map.ts`, `src/postcard.ts` | Three.js 정원, 두 지도, 실제 렌더 장면과 원본의 JPEG 합성 |

- TypeScript 7.0.2, Vite 8.4.3, Three.js 0.187.0, Lucide 1.92.0, Playwright 1.66.0을 사용했습니다. 정확한 의존성은 [잠금 파일](package-lock.json)에 있습니다.
- 꽃송이 도안과 정원의 지형, 대나무, 꽃, 물, 시설, 표지판은 코드로 생성합니다. 효과음은 Web Audio로 합성합니다. 첫 화면은 직접 만든 3D 정원의 실제 렌더입니다. 기본 배경 일러스트는 이 프로젝트용으로 생성했습니다. 시작 화면에서는 세 가지 화풍의 렌더를 선택할 수 있습니다. 꽃 아이콘은 직접 만든 SVG입니다. 공식 로고, 외부 항공사진, 조감도, 실시간 지도 타일은 배포물에 넣지 않았습니다.
- 느티나무 껍질과 땅의 풀은 Charlotte Baglioni의 [Japanese Zelkova Bark](https://polyhaven.com/a/japanese_zelkova_bark)와 [Leafy Grass](https://polyhaven.com/a/leafy_grass) 색상 지도를 768픽셀 WebP로 변환해 사용합니다. [Poly Haven CC0 이용 조건](https://polyhaven.com/license)을 따르며, 실행 중 외부 서버에 요청하지 않습니다.
- 반구대 암각화의 주 암면은 사용자가 제공한 형상도와 사진, 세계유산센터의 현장 사진을 참고해 구성했습니다. 별도 바위 질감은 Poly Haven의 [Cliff Side](https://polyhaven.com/a/cliff_side) 1K 확산색 및 OpenGL 노멀 맵을 WebP로 변환해 사용했습니다. [CC0](https://polyhaven.com/license)이며 제작자와 적용 범위는 [암면 자료](docs/BANGUDAE.md)에 적었습니다.
- [Three.js MIT](public/licenses/three.txt) · [Lucide ISC 및 MIT](public/licenses/lucide.txt). 글꼴은 Google Fonts의 [Noto Sans KR](https://github.com/google/fonts/tree/main/ofl/notosanskr)과 [Yeon Sung](https://github.com/google/fonts/tree/main/ofl/yeonsung)을 필요한 글자만 WOFF2로 묶었습니다. [Noto Sans KR 조건](public/fonts/notosanskr.txt) · [Yeon Sung 조건](public/fonts/yeonsung.txt). 화면 문구를 추가하면 `npm test`가 글꼴에 없는 글자를 알려 줍니다. `node scripts/fonts.mjs`로 다시 묶으세요. 새 제목을 제목 글꼴로 표시하면 [글자 목록](scripts/font-text.mjs)에도 넣습니다.
