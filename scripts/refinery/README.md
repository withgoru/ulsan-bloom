# 울산공단 야경 제작

[게임에서 재생하는 파일](../../src/memorial/flight/ulsan-night.mp4)은 정면의 공단, 철골 가까이, 항구 위를 차례로 지나는 20초짜리 3D 영상이다. 사용자가 제공한 두 장의 사진에서 하늘과 작업등의 대비, 철골 발판, 배관과 수증기를 참고했다. 건물 위치와 비행 경로는 장면에 맞춰 구성했다. 실제 항공 촬영이나 특정 사업장의 설비 배치 자료로 사용할 수 없다.

일반 게임 실행과 배포에는 아래 도구를 설치할 필요가 없다. 저장소에 담긴 MP4와 세 장의 WebP를 Vite가 빌드한다. 처음 영상을 열기 전에는 MP4를 요청하지 않는다.

| 구간 | 구도와 움직임 |
| --- | --- |
| 0~6.5초 | 차량의 전조등과 후미등이 움직이는 길 위에서 공단으로 접근한다. |
| 6.5~13.5초 | 배관 너머로 조명을 받은 분별탑과 철골 발판을 가로지르며 고도를 높인다. |
| 13.5~20초 | 물에 비치는 불빛에서 출발해 부두와 탱크, 공단 전체가 보일 때까지 멀어진다. |

[지형·구조물과 광원](district.py), [재질·수면 반사와 수증기](lighting.py), [비행 경로와 전체 렌더링](render.py)을 분리했다. 3D 공간에 조도를 미리 계산해 두고 각 프레임에 차량의 이동, 항공 장애등의 점멸, 바람을 타고 퍼지는 수증기와 수면 반사를 합성한다.

## 같은 환경에서 다시 만들기

Debian 13, Python 3.12.14, FFmpeg 7.1.5, Mesa 25.0.7의 EGL·OpenGL 4.5와 llvmpipe를 사용했다. OpenGL 3.3 이상, FFmpeg의 `libx264rgb`, `libx264`, `libwebp` 인코더가 필요하다. 작업용 RGB 무손실 원본은 약 1.1GiB다. 다음 명령은 저장소 루트에서 실행한다. 결과는 Git에서 제외한 `test-results/refinery/`에 만든다.

```sh
out=test-results/refinery
mkdir -p "$out"
python3 -m venv "$out/venv"
. "$out/venv/bin/activate"
python -m pip install numpy==2.3.5 scipy==1.17.0 moderngl==5.12.0 glcontext==3.3.0
export PYTHONDONTWRITEBYTECODE=1
export LP_NUM_THREADS=3 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python scripts/refinery/render.py "$out" --width 1920 --samples 4 --frames 0.5 9 19.95
for pair in '0.5 skyline' '9 pipes' '19.95 harbour'
do
  set -- $pair
  ffmpeg -loglevel error -y -i "$out/$1.png" -vf scale=880:-2:flags=lanczos \
    -c:v libwebp -quality 87 "$out/$2.webp"
done
```

세 PNG의 구도를 먼저 확인한다. 기기마다 렌더링과 압축 결과가 조금씩 다를 수 있다. 아래 명령은 초당 30장씩 600장을 만들고 장면 전환 지점에 키 프레임을 둔다. MP4의 재생 정보를 앞에 배치해 전송 중에도 재생할 수 있다.

```sh
python scripts/refinery/render.py "$out" --width 1920 --samples 4
ffmpeg -nostdin -loglevel error -y -i "$out/flight.mkv" \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -c:v libx264 -threads 4 -preset slow -crf 22 -maxrate 4800k -bufsize 8000k \
  -profile:v high -level:v 4.1 -g 60 -force_key_frames "0,6.5,13.5" \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart \
  -metadata title='울남9경 · 울산공단 야경' -an "$out/ulsan-night.mp4"
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,nb_frames,avg_frame_rate \
  -of default=nw=1 "$out/ulsan-night.mp4"
```

영상을 확인한 뒤 적용할 때만 `ulsan-night.mp4`, `skyline.webp`, `pipes.webp`, `harbour.webp` 네 파일을 [재생 자산 폴더](../../src/memorial/flight/)에 복사한다. 길이나 구간 경계를 바꾸면 [재생기의 위치 막대와 구간 버튼](../../index.html), [재생 안내](../../src/memorial/flight.ts), 인코딩 명령, [브라우저 시험](../../tests/memorial.spec.ts)도 함께 맞춘다. [실제 화면과 검증 방법](../../docs/evidence/yard/README.md#울산공단-야경)을 참고한다.
