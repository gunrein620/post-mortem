# post-mortem

라즈베리파이 한 대에서 Next.js 화면과 WebSocket 서버를 같은 포트로 실행하는 팀 회고용 포스트잇 보드입니다.

## 구조

- DB 없음
- 외부 서비스 없음
- 서버 메모리에만 room/note/actionItem 저장
- 서버 재시작 시 회고 데이터 삭제
- `npm run start` 하나로 웹 앱과 WebSocket 서버 동시 실행
- 웹 접속: `http://라즈베리파이IP:3000`
- WebSocket: `ws://라즈베리파이IP:3000/ws`

## 로컬 개발

```bash
npm install
npm run dev
```

## 라즈베리파이 동기화

로컬 프로젝트 루트는 다음 위치입니다.

```bash
/Users/kunwoopark/WS/jungle-12/vivecoding/post-mortem
```

라즈베리파이 프로젝트 루트는 다음 위치로 고정합니다.

```bash
~/ws/post-mortem
```

로컬에서 라즈베리파이로 동기화합니다.

```bash
rsync -av --delete \
  --exclude node_modules \
  --exclude .next \
  --exclude .git \
  /Users/kunwoopark/WS/jungle-12/vivecoding/post-mortem/ \
  rpi:~/ws/post-mortem/
```

## 라즈베리파이 실행

```bash
ssh rpi
cd ~/ws/post-mortem
npm install
npm run build
HOST=0.0.0.0 PORT=3000 npm run start
```

같은 네트워크에 있는 팀원들은 브라우저에서 아래 주소로 접속합니다.

```bash
http://라즈베리파이IP:3000
```

## 사용 흐름

1. 진행자가 홈에서 회고방을 생성합니다.
2. 진행자 보드 URL로 이동합니다.
3. 화면에 표시된 방 코드를 팀원에게 알려줍니다.
4. 팀원은 같은 URL에 접속한 뒤 방 코드와 닉네임을 입력합니다.
5. 팀원은 카테고리 없이 포스트잇을 작성합니다.
6. 진행자는 미분류 포스트잇을 드래그해 카테고리로 분류합니다.
7. 정리 화면에서 공감 순으로 회고 내용을 보고 액션 아이템을 작성합니다.
