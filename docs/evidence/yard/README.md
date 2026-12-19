# 울산의 세 산업

[![흰 화물창과 높은 선미 선교를 갖춘 LNG 운반선을 선수 방향에서 본 게임 화면](ship-sea.jpg)](ship-sea.jpg)

위 사진은 게임의 **LNG선 → 장면만 보기**에서 1280×712로 캡처했다. 선박을 돌리면 반대편 선체와 가려진 갑판도 보인다. 아래 이미지들은 게임 화면을 그대로 저장한 것이다.

## 직접 보기

- **게임에서** 첫 정원의 내 꽃을 발견한 뒤 포탈에 들어간다. 입구의 금화를 모으고 지도에서 **조선**을 고른다. 조선 금화에 다가가면 열리는 [안내](ship-card-portrait.jpg)에서 **조선소 둘러보기**를 누른다. 모은 뒤에는 [지도에서 재관람](ship-card-tablet.jpg)할 수 있다.
- **모형만** 살펴보려면 저장소에서 `npm ci`와 `npm run dev`를 실행한다. [전시 전체](http://localhost:5173/docs/evidence/yard/) 또는 [LNG선](http://localhost:5173/docs/evidence/yard/#lng)을 연다. 터미널에 표시된 포트가 다르면 그 번호를 쓴다. 이 개발용 페이지는 게임의 모형과 조작을 불러오며 플레이어의 저장소를 열지 않는다. 게임 배포 파일에는 개발용 전시 페이지가 들어가지 않는다.
- **야경만** 보려면 [개발 서버에서 영상 열기](http://localhost:5173/docs/evidence/yard/#night) 또는 [MP4 파일](../../../src/memorial/flight/ulsan-night.mp4)을 사용한다. [세 장면의 조작과 검증](#울산공단-야경)은 아래에 정리했다.
- 화면을 밀거나 방향키로 돌린다. 두 손가락·휠·＋·－로 1~3배 확대할 수 있다. 배율 숫자나 **0**으로 시점을 초기화한다. 우측 상단의 **장면만 보기**를 누르면 안내가 숨고, 다시 화면을 누르거나 Esc를 누르면 나타난다. **닫기**나 Esc로 원래 안내에 복귀한다.

| [이전 조선 금화](before.jpg) | [새 조선 금화](ship.jpg) |
| --- | --- |
| ![컨테이너를 쌓은 배와 크레인](before.jpg) | ![골리앗 크레인 아래의 LNG 운반선, 도크와 강판 운반차](ship.jpg) |

동작 줄이기를 끈 상태에서 금화를 주우면 크레인과 선박이 함께 솟는다. [세로 화면에서 멈춘 말뫼 출발 장면](rise.jpg)을 가로로 돌려 재생하면 [육상 건조 자막](growth.jpg)이 이어진다.

변경 전후 두 화면은 금화를 모은 저장 상태에서 지도의 조선을 선택한 결과다. 같은 화면 크기인 1152×648에서 각각의 게임이 보여 주는 첫 안내 구도를 비교했다.

## 크레인이 건넌 바다

| [스웨덴 말뫼](ship-malmo.jpg) | [울산에서 인양 전](ship-down.jpg) | [두 후크로 들어 올린 선체 블록](ship-up.jpg) |
| --- | --- | --- |
| ![벽돌 창고와 흰 코쿰스 크레인](ship-malmo.jpg) | ![붉은 크레인의 와이어가 아래까지 닿은 모습](ship-down.jpg) | ![바닥에서 떠오른 블록과 두 후크](ship-up.jpg) |

[**선체 블록 인양과 하강 영상**](hoist.mp4) · 8초, 1280×720, 무음. 개발용 전시의 울산 화면에서 게임의 두 동작을 실행했다. Playwright의 가상 시계로 움직임을 기록한 뒤 시작·정점·끝에서 잠깐 멈추도록 H.264로 인코딩했다. 재생 속도로 기기 성능을 판단할 수는 없다.

2002년 말뫼 항구를 떠난 코쿰스 크레인은 울산에서 선체를 조립하는 일에 쓰였다. 말뫼에서 들 수 있던 무게와 울산에서 개조한 뒤의 인양 능력을 나누어 소개한다. **울산**에서 블록을 올리거나 내릴 때 고정 도르래와 후크 사이의 와이어만 길이가 바뀐다. 중간에 방향을 바꿔도 두 후크와 블록 사이의 거리는 같다. 동작 줄이기 설정에서는 마지막 위치를 바로 표시한다.

- [스코네 산업사 협회 2002년 소식지 2번 글](https://industrihistoriaiskane.se/arkiv-html/brev/2002/2002-3.htm)에서 7월 29일 시작된 해체와 당시 인양 능력 1,500톤, 목적지 울산을 확인했다.
- [한경 경제용어사전 「말뫼의 눈물」](https://dic.hankyung.com/economy/view/?seq=12183)은 1달러의 매각가와 구매자의 해체 비용 부담, 울산에서 2003년 하반기 가동한 육상 건조 시설과 개조 후 인양 능력 1,600톤을 설명한다. [월간조선의 울산 현장 기록](https://monthly.chosun.com/news/articleView.html?idxno=6691), [울산에서 본 크레인 보도](https://biz.chosun.com/site/data/html_dir/2018/08/16/2018081600268.html)와도 대조했다.
- [울산의 조선업](https://www.investkorea.org/us-kr/cntnts/i-1110/web.do)과 [두 도시의 교류 보도](https://www.fnnews.com/news/202308301042123864)를 참고했다. 현대중공업 50년사 원문은 HTTP 403으로 확인하지 못했다.

## LNG 운반선의 구조

| [갑판과 하역 배관](ship-deck.jpg) | [갑판 → 단면 보기](ship-hold.jpg) | [선미 선교와 구명정](ship-bridge.jpg) |
| --- | --- | --- |
| ![낮은 경사형 덮개를 따라 이어진 배관](ship-deck.jpg) | ![금속막, 단열재와 보조막을 드러낸 화물창 단면](ship-hold.jpg) | ![창 위 레이더, 검은 굴뚝과 선체 옆 구명정](ship-bridge.jpg) |

- [선체](../../../src/memorial/yard/hull.ts)는 길이 방향의 각 단면에서 선폭을 달리해 선수와 수면 아래 굽은 부분을 만들었다. [갑판과 선교](../../../src/memorial/yard/carrier.ts), 구상선수, 앵커, 흘수 눈금, 배관과 연결구, 안테나와 주황색 구명정의 배치에는 사용자가 제공한 사진을 참고했다. [조명](../../../src/memorial/yard/lighting.ts)과 [수면](../../../src/memorial/yard/sea.ts)은 카메라가 움직일 때 그림자와 반사가 보이도록 구성했다.
- [한국민족문화대백과사전 「LNG선」](https://encykorea.aks.ac.kr/Article/E0081026)에서 화물창 형태의 차이와 한국의 멤브레인형 기술 발전을, [미국 에너지정보청](https://www.eia.gov/energyexplained/natural-gas/liquefied-natural-gas.php)에서 천연가스가 약 영하 162°C에서 액화하면 부피가 약 600분의 1로 줄어드는 원리를 확인했다. [울산의 LNG선 건조 현장](https://www.seoul.co.kr/news/economy/industry/2023/03/27/20230327015003)을 참고해 극저온용 소재와 정밀한 용접의 가치에 초점을 맞췄다.
- [GTT의 Mark III 설명](https://www.gtt.fr/activities/gtt-energy/technologies-expertise/membranes/markiii)을 참고해 [빈 화물창 단면](../../../src/memorial/yard/hold.ts)의 주름진 금속막, 단열재와 보조막을 구분했다. 층을 눈으로 구별할 수 있도록 두께를 키웠다. 사진 속 배의 내부 설계나 정확한 선종 세부 사양은 확인하지 못했다.
- 두 항구와 크레인, 선체의 비율은 전시에 맞춰 조정했다. 역사 속 크레인과 현재의 LNG선 기술을 한 전시에서 다룬다. 그 크레인이 사진 속 배를 건조했는지는 확인하지 않았다. 선체와 크레인의 글자는 참고 자료를 보고 모형에 그렸다. 참고 사진 원본은 저장소나 게임에 포함하지 않았다. 표장에 대한 별도 사용 허가나 해당 기업의 참여·후원은 확인하지 않았다.

## 포니와 선박의 두 표식

**자동차 → 포니 둘러보기**에서 [정면](pony-front.jpg)과 [그릴](pony-grille.jpg)을 번갈아 보면 전조등 사이의 배지와 번호판의 글씨가 다르다. 개발 서버에서는 [포니](http://localhost:5173/docs/evidence/yard/#pony)나 [그릴](http://localhost:5173/docs/evidence/yard/#grille)을 바로 연다.

| 변경 전 · `f208626` | 변경 후 |
| --- | --- |
| [![이전 자동차 안내](previous-car.jpg)](previous-car.jpg) | [![주홍색 포니와 둘러보기 버튼](current-car.jpg)](current-car.jpg) |
| [![두 조각으로 보이던 선체 표장](previous-hull.jpg)](previous-hull.jpg) | [![세 면으로 접힌 심벌과 전용 글씨](current-hull.jpg)](current-hull.jpg) |

두 쌍 모두 1280×760 게임 화면이다. 시작할 때 자동차 금화 안내를 띄운 저장 기록으로 불러왔다. 배는 지도에서 조선을 열고 선체를 옆으로 돌려 2배로 확대했다.

- 사용자 제공 포니 정면 사진에서 주홍색 도장, 원형 전조등 네 개와 네모난 테두리, 격자 그릴, 옛 HD 표식, 두 색 방향지시등과 소문자 pony 번호판을 참고했다. [정면만 보기](pony-alone.jpg) · [사선](pony-angle.jpg) · [옆면](pony-profile.jpg) · [뒷면](pony-rear.jpg) · [세로 정면](pony-phone.jpg) · [세로 그릴](pony-phone-grille.jpg)
- 사용자가 제공한 HD HYUNDAI 그림의 비율, 녹색 세 면, H와 A의 비스듬한 획을 [선체에 직접 그렸다](../../../src/memorial/yard/hull.ts). 글자색은 먼저 받은 검은 선체 사진에 맞춰 흰색으로 정했다. [좌현](ship-port.jpg)과 [우현](ship-starboard.jpg)에서 각각 정방향이다.
- 사진 원본은 저장소에 넣지 않았다. 실내와 보이지 않는 부분의 치수는 게임에 맞게 추정했다.

## 울산공단 야경

[![철골과 배관을 지나는 두 번째 장면에서 일시 정지한 가로 화면](works-landscape.jpg)](../../../src/memorial/flight/ulsan-night.mp4)

**[20초 영상 보기](../../../src/memorial/flight/ulsan-night.mp4)** · 1920×1080, 초당 30장, H.264, 약 12.4MB, 무음. 남구청이 소개하는 [울남9경의 울산공단 야경](https://www.ulsannamgu.go.kr/tour/board/tourSights2/432259/view.do)을 주제로 삼았다. 안내의 명칭과 전망 지점은 남구청 페이지의 검색 발췌에서 확인했다. [3D 장면 제작 과정과 재현 명령](../../../scripts/refinery/README.md)에 카메라의 움직임과 가상으로 구성한 범위를 기록했다.

| [아홉 번째 금화](works-story.jpg) | [공단 전경](works-phone.jpg) | [화면 채우기](works-fill.jpg) |
| --- | --- | --- |
| ![석유화학 안내와 공단 야경 보기, 완성된 정원 보기 버튼](works-story.jpg) | ![푸른 저녁 공단과 구간 선택 버튼 세 개](works-phone.jpg) | ![세로 화면을 채우는 분별탑과 철골의 작업등](works-fill.jpg) |

- 메모리얼가든 지도의 **석유화학** 금화를 찾아간다. **공단 야경 보기**에서 0초의 공단 전경, 6.5초의 철골과 배관, 13.5초의 [울산항](works-harbour.jpg)을 선택한다. 조작부는 화면을 누르거나 **장면만 보기**로 숨긴다. 다시 누르거나 Esc를 누르면 돌아온다.
- 닫으면 같은 금화의 안내로 돌아간다. 이 금화가 아홉 번째라면 **완성된 정원 보기**로 이어진다. 모은 금화는 지도로 다시 연다.
- 영상은 처음 볼 때 전송하면서 같은 출처에 저장한다. 전송이 끝나고 현재 버전의 저장본이 있으면 인터넷 연결 없이도 다시 볼 수 있다. 영상 파일을 받지 못하면 [장면 사진](works-unavailable.jpg)과 재시도 버튼이 나타난다. 사진은 게임에 포함된다.

## 정원에서 바뀐 장면들

[물빛극장](theatre.jpg)은 첫 금화를 모은 뒤 보행 가능한 위치에서 바라봤다. 아래 여섯 장은 각각의 금화를 모은 상태에서 지도에서 다시 연 장면이다.

| [자동차](car.jpg) | [석유화학](petro.jpg) | [AI 데이터센터](data.jpg) |
| --- | --- | --- |
| ![원형 전조등 네 개와 크롬 범퍼, 운전석 거울](car.jpg) | ![분별탑과 작업대, 탱크 사이의 배관](petro.jpg) | ![서버와 옥상 냉각 설비](data.jpg) |
| [이차전지](battery.jpg) | [수소산업](hydrogen.jpg) | [부유식 해상풍력](wind.jpg) |
| ![전극과 분리막이 보이는 원통형 전지](battery.jpg) | ![두 칸을 이은 수소전기트램](hydrogen.jpg) | ![해상 작업대와 비틀린 날개의 풍력발전기](wind.jpg) |

초기 국산차의 앞모습과 차체 비율에는 [현대자동차그룹의 포니 기록](https://www.hyundai.co.kr/story/CONT0000000000105123)과 위키미디어 공용의 [앞모습](https://commons.wikimedia.org/wiki/File:Hyundai_Pony_110_Blue_%281%29.jpg)·[뒷모습](https://commons.wikimedia.org/wiki/File:Hyundai_Pony_110_Blue_%2847%29.jpg)을 참고했다. 산업별 자료와 계속 볼 수 있는 문수구장·처용무는 [메모리얼가든 안내](../../MEMORIAL.md)에 정리했다.

## 검증과 재현

[조선소 실행 기록](checks.txt) · [제품 기준 R39~R41, A43~A45](../../../SPEC.md) · [형상과 인양 시험](../../../tests/yard.test.ts) · [터치와 저장 복귀 시험](../../../tests/memorial.spec.ts)

```sh
npm ci
npm test
npm run build
npx playwright install chromium
EVIDENCE=test-results/shipyard npm run test:e2e -- tests/memorial.spec.ts -g 'inspect the LNG ship|inspect the Pony'
EVIDENCE=test-results/flight npm run test:e2e -- tests/memorial.spec.ts -g 'petrochemical coin|missed download'
FIELD_TRIP=1 EVIDENCE=test-results/trail npm run test:e2e
```

시스템 Chromium을 쓰는 Linux에서는 브라우저 설치 명령을 생략하고 시험 명령 앞에 `CHROMIUM_PATH="$(command -v chromium)"`을 추가한다. `EVIDENCE`는 화면을 저장할 경로다.

- 사용자 사진의 1280×712 구도에서 선수 상단, 구상선수, 선미와 수평선 기준점의 투영 오차를 각 축 13px 미만으로 검사한다. 이 값은 네 기준점에만 적용한다. 선체 전체의 치수 일치율을 나타내지 않는다.
- [포니 시점 시험](../../../tests/pony.test.ts)에서 네 가지 화면 비율의 차체와 세로 그릴 확대 구도를 검사한다. 브라우저 시험은 자동차 금화 위치에서 시작한다. 수집 후 [정면](pony-alone.jpg)의 네 전조등과 배지·격자·번호판의 색을 영역별로 확인한다. 1.2배 확대, 회전, 드래그, [안내 복귀](pony-story.jpg)와 지도 재관람 전후의 꽃 데이터와 수집 기록을 비교한다.
- 야경 시험은 석유화학 금화 위치에서 시작한다. 금화 여덟 개가 있는 상태로 마지막 금화를 얻고 390×844에서 재생한다. 장면 버튼 세 개를 눌러 실제 영상 프레임을 비교하고 844×390으로 돌려 재생 위치와 버튼을 확인한다. 정원을 완성하고 네트워크를 끊은 뒤 지도에서 같은 영상을 다시 재생한다. 두 번째 금화로 모으는 경우에는 568×320에서 첫 요청을 차단하고 사진 세 장과 연결 복구 후 이어 보기를 확인한다.
- 조선소 터치 시험은 첫 금화를 모은 상태로 조선 금화 위치에서 시작한다. 실제 수집 판정 후 [세로 화면](ship-portrait.jpg)에서 두 손가락으로 2배 확대하고 가로로 돌려 배율 유지와 초기화를 확인한다. 안내를 숨기고 드래그한 뒤 다시 표시한다. [320×568 인양](ship-lift-phone.jpg), 단면, 선교와 재입장 후 꽃 해시와 산책 기록을 확인한다. 별도의 장거리 시험은 포탈에서 시작해 두 번째 정원의 코인 14개를 직접 걸어 모은다.
- 보조 시험은 조선 안내를 읽고 있는 기록을 준비해 Linux [WebKit 27.2](webkit.jpg)와 [Firefox 162](firefox.jpg)에서 980×560, 390×844, 844×390으로 회전·확대·단면·인양과 지도를 통한 재입장을 확인했다. Chromium에서 두 정원의 첫 시작부터 확인한 경로와 구분한다.
- Linux Chromium의 별도 프로필에 이전 버전을 설치하고 꽃과 읽던 조선 금화를 저장했다. 새 빌드를 받은 뒤 서버를 중단하고 홈 화면 앱으로 다시 실행했다. [기존 조선 안내](resumed.jpg)와 꽃의 바이트가 유지되고 [오프라인 단면](offline.jpg), 크레인과 지도를 다시 열 수 있었다. 이때는 게임 배포 파일만 사용했다.
- **미검증** 범위는 실제 iPhone·Android, iOS Safari와 홈 화면 여백, 모바일 GPU 성능과 실제 스피커 출력이다. 실기기에서는 세로로 조선소를 열고 두 손가락으로 확대한 채 가로로 돌려 화면 가장자리와 버튼을 확인한다. 블록을 올리고 단면을 연 뒤 지도로 돌아가 금화 수를 확인한다.
