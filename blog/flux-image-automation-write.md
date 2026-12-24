---
title: "Flux 이미지 자동화가 멈춘 지점을 Git 푸시까지 추적한다"
description: "새 이미지가 선택됐는데 Git 저장소의 배포 설정이 그대로일 때, Flux 상태와 로그로 실패 단계를 좁힌다. 자동화가 사용하는 GitHub 배포 키의 쓰기 권한을 확인하고 원격 커밋으로 복구를 검증한다."
pubDate: 2026-12-02
tags: ["kubernetes"]
authoringVersion: 1
audience: "topic-new-developer"
articleType: "incident"
coverImage: "/post-covers/flux-image-automation-write.svg"
draft: false
---

<span id="핵심-요약"></span>

## 새 이미지가 올라와도 배포 설정은 그대로였다
<!-- section-role: summary -->

스테이징에서 새 이미지가 선택된 뒤에도 원격 브랜치의 배포 설정은 이전 태그에 머물렀다. 스테이징 이미지 자동화용 키를 발급하는 도구가 GitHub에 읽기 전용 키를 등록하도록 고정돼 있었다. 이미지 자동화가 쓰는 저장소에 한해 쓰기 키를 발급할 수 있게 바꿨다. 새 이미지가 올라왔는데 배포 설정이 그대로라면 이미지 선택, 파일 변경, 원격 푸시 순서로 확인한다.

<span id="영향"></span>

## 새 태그를 골랐지만 Git 푸시가 거부됐다
<!-- section-role: impact -->

읽기 전용 배포 키[^deploykey]로도 Flux는 저장소를 읽을 수 있다. 같은 키로 푸시하면 GitHub가 거부하므로, 이미지가 선택된 뒤에도 원격 브랜치의 배포 설정은 이전 태그에 머문다. 다음은 어느 단계에서 막혔는지 보여 주는 예시다.

```text
ImagePolicy demo-api: latestRef.tag=v1.4.2
GitRepository demo-config: Ready=True
ImageUpdateAutomation demo-api-staging: Ready=False
  push failed: repository write access denied
```

이 예시에서 정책은 이미 새 태그를 골랐고 저장소도 읽을 수 있다. 자동화의 현재 상태 메시지나 같은 실행의 컨트롤러 로그가 푸시 거부를 가리킬 때 쓰기 권한을 확인한다. 새 태그가 선택되지 않았다면 정책의 태그 필터와 레지스트리 조회부터 확인한다.

<span id="즉시-차단"></span>

## 자동화가 푸시하는 저장소에만 쓰기 키를 발급한다
<!-- section-role: containment -->

키 발급 도구의 기본값을 읽기 전용으로 유지하고 쓰기는 명시적으로 요청하도록 했다. 처음에는 스테이징의 한 서비스에만 쓰기 옵션을 허용했고, 이후 허용 목록에 있는 서비스만 명시적으로 옵션을 요청할 수 있게 넓혔다. 이 변경으로 자동화가 푸시하는 저장소에만 쓰기 키를 발급할 수 있게 됐다.

키를 교체할 때는 Flux가 저장소를 계속 읽을 수 있는지 확인한다. 새 공개키를 대상 저장소에 등록하고 해당 키 쌍을 쓰도록 [Secret](/glossary/#kubernetes-secret) 참조를 맞춘다. 새 키로 조회와 푸시가 되는 것을 확인한 뒤 이전 키를 정리한다.

<span id="원인"></span>

## Flux가 실제로 사용하는 배포 키를 찾는다
<!-- section-role: cause -->

GitHub에서 확인할 키는 Flux가 대상 저장소에 연결할 때 사용하는 키다. `ImagePolicy`는 레지스트리의 태그 중 정책에 맞는 이미지를 고른다. `ImageUpdateAutomation`은 `GitRepository`가 가리키는 저장소에서 지정 경로를 읽고 이미지 갱신 마커[^marker]가 붙은 값을 바꾼다. 바뀐 파일이 있으면 커밋을 만들고 대상 브랜치에 푸시한다.

권한을 확인할 때는 자동화의 `spec.sourceRef`를 따라 `GitRepository`의 저장소 URL과 `spec.secretRef.name`을 확인한다. 그 Secret에 연결된 공개키가 GitHub의 대상 저장소에서 쓰기를 허용하는지 확인한다. 키 이름에 `write`가 들어 있어도 등록 상태가 읽기 전용일 수 있다. 키에 쓰기가 허용돼 있다면 실제 푸시 브랜치와 그 브랜치에 적용된 보호 규칙을 확인한다.

| 관찰한 신호 | 다음에 확인할 항목 |
| --- | --- |
| 정책이 이전 태그를 고른다. | 레지스트리가 새 태그를 제공하는지, 태그가 필터를 통과하는지 확인한다. |
| 새 태그가 선택됐지만 자동화가 변경할 파일을 찾지 못한다. | 정책을 참조하는 마커, 갱신 경로, 체크아웃 브랜치를 확인한다. |
| 저장소 체크아웃이 인증 오류로 실패한다. | 저장소 URL과 Secret 참조, 등록된 키의 짝을 확인한다. |
| 체크아웃 뒤 푸시가 권한 오류로 거부된다. | 실제 배포 키의 쓰기 권한과 푸시 브랜치 규칙을 확인한다. |

<span id="재발-방지"></span>

## 원격 커밋에서 이미지 태그가 바뀌었는지 확인한다
<!-- section-role: prevention -->

복구 여부는 대상 브랜치에 새 커밋이 생겼는지, 그 커밋에서 배포 설정의 태그가 바뀌었는지로 판단한다.

- 자동화가 푸시하는 저장소에만 쓰기 키를 등록했는지 확인한다.
- 키 교체 후 `GitRepository`가 대상 저장소의 리비전을 다시 읽는지 확인한다.
- 푸시 복구를 판정할 때 `ImageUpdateAutomation`의 `lastPushTime`이 갱신됐는지, `lastPushCommit`이 대상 원격 브랜치에 있는지 확인한다. 해당 커밋에서 배포 설정의 태그가 정책이 선택한 값으로 바뀌었는지까지 확인한다.

상태에 남은 이전 푸시의 커밋 ID는 과거 성공을 가리킨다. 원격 파일에 이미 원하는 값이 있으면 이번 실행에서 새 커밋이 생기지 않을 수 있다. 새 푸시를 검증하기 전에 정책이 고른 값과 원격 파일의 현재 값이 다른지 확인한다. [Flux 이미지 갱신 자동화](https://fluxcd.io/flux/components/image/imageupdateautomations/)

<span id="마무리"></span>

## 배포 설정이 멈추면 태그 선택부터 확인한다
<!-- section-role: closing -->

새 이미지가 발행됐는데 배포 설정이 그대로라면 정책이 고른 태그부터 확인한다. 정책이 새 태그를 골랐고 푸시가 거부됐다면 실제 배포 키와 대상 브랜치를 확인한다. 복구 판정은 원격 브랜치에서 새 커밋과 바뀐 이미지 값을 대조해 마친다.

[^deploykey]: 배포 키는 GitHub 저장소 하나에 등록하는 SSH 공개키이며, 등록할 때 쓰기 허용 여부를 설정한다.
[^marker]: 이미지 갱신 마커는 Flux가 어떤 정책으로 이미지 값을 바꿀지 지정하는 YAML 주석이다.
