# ibocon

## 블로그 글 작성

- 글을 새로 쓰거나 실질 개정할 때는 `author-technical-blog-post` 스킬로 시작하고 `docs/convention/blog-authoring.md`, `blog-title.md`, `blog-presentation.md`를 모두 적용한다. 기존 이관 글을 실질 개정하면 `authoringVersion: 1`로 opt-in한다.
- 본문, 제목, 목록, 표, 각주는 한다체(문어체, `-다`)로 쓴다. 존댓말(`-합니다`, `-해요`)은 쓰지 않는다. 어조 기준 글은 `blog/kubernetes-alertmanager-postfix-open-relay.md`다.
- 용어는 `site/src/data/glossary.json`의 표준 표기만 쓰고 글마다 첫 등장을 `/glossary/#id`로 연결한다(`docs/convention/blog-terminology.md`).
- 저장한 뒤 `site/scripts`의 `Test-BlogAuthoringConvention.ps1`, `Test-BlogTerminology.ps1`, `Test-BlogTitleConvention.ps1`, `Test-BlogPresentationConvention.ps1`을 실행해 exit 0을 확인한다.

이 파일의 하단 managed block은 Garden Harness bootstrap이 관리한다.

<!-- HARNESS:START -->
- 시작: `lib/Garden.Harness/src/agents/AGENT_CONTEXT.md`; 원칙: `lib/Garden.Harness/src/PRINCIPLES.md`; 에이전트 동기화: `lib/Garden.Harness/src/agents/scripts/Sync-SharedAgents.ps1`
- 라우터: `lib/Garden.Harness/src/agents/skills/orchestrate-workflows/SKILL.md`
- 워크플로우: `lib/Garden.Harness/src/core/docs/harness-workflow.md`
- 검증: `lib/Garden.Harness/src/agents/skills/verify-completion/SKILL.md`
- 작업 단위: 말단 이슈 1개 = 브랜치 `<type>/<n>-<slug>` 1개 = 작업 트리 1개 = PR 1개(`Closes #n`). 인수 조건 묶음 2개 이상, diff 약 400줄 초과, 저장소 2개 이상이면 착수 전에 하위 이슈로 나눈다: `lib/Garden.Harness/src/git/docs/architecture/issue-pr-workflow.md#작업-단위-불변식`
- GitHub 쓰기: 관리 저장소 목록(`lib/Garden.Harness/src/git/scripts/github-managed-repositories.psd1`)에 없는 저장소의 이슈·PR·라벨·프로젝트 항목·설정은 바꾸지 않는다: `lib/Garden.Harness/src/git/docs/convention/managed-repositories.md`
<!-- HARNESS:END -->
