# PR 리뷰와 검증

## 기본 흐름

1. PR에 구현자, 사용자 관점의 완료 조건, 확인할 명령과 실제 동작을 적는다.
2. 사람이 구현했으면 Claude 무료 웹에 관련 diff와 완료 조건을 공유하고 API·데이터 계약과 오류 처리를 검토한다. Claude 무료 웹으로 구현 초안을 만들었으면 사람이 첫 독립 리뷰를 맡는다.
3. 지적은 파일과 줄, 영향받는 입력, 테스트 또는 실제 재현 결과를 확인한 뒤 필요한 것만 수정한다. 반영 여부와 이유는 PR에 기록한다.
4. 최종 head SHA를 확정한 뒤 별도 Codex Plus 세션에서 사용자 흐름, 회귀와 검증 누락을 리뷰한다. 로컬에서는 PR 전용 작업 트리에서 `codex review --base origin/main`을 실행하고 결과와 SHA를 PR에 붙인다.
5. PR Checks의 Verify Page & Play를 확인하고, 실제 앱에서 관찰한 결과와 미검증 항목을 PR에 기록한다. 수정 커밋이 추가되면 영향받는 검사와 최종 리뷰를 다시 실행한다. 머지는 유지보수자가 한다.

## pstack

- Cursor의 프로젝트 범위 설정은 `.cursor/settings.json`에 있다. Cursor에서 저장소를 워크스페이스 루트로 열고 필요 시 `/add-plugin pstack`을 실행한다. `/setup-pstack`에서 실제 사용 가능한 모델만 역할에 지정한다. `/poteto-mode`를 실행할 때 변경 검증에 `verify-page-and-play`를 사용하고 머지·자동화 단계는 사용하지 않는다.
- Claude Code에서 `/plugin marketplace add cursor/plugins`, `/plugin install pstack@cursor-plugins`, `/pstack:setup-pstack` 순으로 진행한다. Claude 무료 계정으로는 Claude Code를 사용할 수 없다. Codex에서는 pstack 명령 대신 AGENTS.md와 같은 검증 스크립트를 사용한다.
- Cursor 원본 확인 기준은 [cursor/plugins c6a1d76](https://github.com/cursor/plugins/tree/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack)이다. Actions에서 pstack을 로드하지 않고, 프로젝트 검증 스크립트를 직접 실행한다. Cursor 전용 Bugbot과 automations에는 의존하지 않는다. [설치 안내](https://cursor.com/marketplace/cursor/pstack)

## Codex 자동 리뷰 댓글

BookFeel의 Codex 설정에서 자동 검토가 활성화돼 있으면 PR을 열 때 Codex Plus 리뷰가 시작된다. `Publish Codex review receipt`는 Codex 봇의 완료 요약을 읽고 별도의 결과 댓글을 남긴다. 지적이 없어도 게시하며, 같은 PR에서 새 커밋의 리뷰가 완료되면 기존 결과 댓글을 갱신한다. 리뷰 한도나 설정 때문에 Codex가 완료 요약을 남기지 않으면 결과 댓글도 생성되지 않는다.

GitHub Actions는 Codex를 호출하지 않는다. `GITHUB_TOKEN`으로 결과 댓글만 처리하며, PR 코드 실행이나 머지는 하지 않는다. 워크플로의 수동 실행은 PR 번호와 Codex 요약 댓글 ID를 받아 기본적으로 게시할 문구를 미리 보여준다. 누락된 댓글을 보충하려면 `publish`를 선택한다.

## 비용과 연결

- GitHub Actions는 PR과 `main` 푸시에서 테스트(있는 경우), 타입 검사, 빌드, 실행 스모크를 수행한다. 리뷰 결과 게시에는 모델 API 호출이 없다. 공개 저장소의 표준 호스팅 러너를 사용하고 API 키가 필요 없다. [GitHub 과금](https://docs.github.com/en/actions/concepts/billing-and-usage)
- Claude 무료 웹에서 수동으로 요청하고, Codex는 기존 ChatGPT Plus의 로컬 사용량 안에서 실행한다. 리뷰 증거가 공개 PR에 적합한지 확인하고 비밀값 및 사적인 정보를 붙여넣지 않는다. [Codex 플랜과 사용량](https://learn.chatgpt.com/docs/pricing)

### 현재 검사 범위

기존에 테스트 스크립트와 GitHub Actions 워크플로가 없었다. `npm test --if-present`는 추후 테스트가 추가되면 자동으로 실행한다. ESLint 설정에는 정의되지 않은 `d`가 있어 현재 실행을 막는다. 이를 통과 기준으로 쓰려면 린트 설정과 기존 위반을 별도로 정리해야 한다. CI는 루트 환경 파일을 작업 디렉터리에 체크아웃하지 않는다. 기존 공개 커밋에 들어간 인증 정보는 관리자가 폐기·교체해야 한다. CI 스모크는 HTTP 기반이며 외부 서비스, 로그인 성공, 실제 브라우저 조작은 PR에서 별도 증빙한다.
