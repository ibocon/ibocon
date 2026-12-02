---
title: "staging에서는 태그를 갱신하고 production에서는 이미지를 고정한다"
description: "staging의 태그 갱신과 production의 이미지 다이제스트 고정이 각각 무엇을 보장하는지 설명한다. Flux와 Kustomize 예시를 비교하고, 검증한 이미지가 운영 설정에 들어갔는지 확인하는 기준을 제시한다."
pubDate: 2026-12-02
tags: ["kubernetes", "gitops", "flux"]
authoringVersion: 1
audience: "topic-new-developer"
articleType: "concept"
coverImage: "/post-covers/gitops-image-pinning.svg"
draft: true
---

## 핵심 요약

staging에서는 Flux가 선택한 [이미지 태그](/glossary/#image-tag)로 배포 후보를 따라갈 수 있다. production에서는 검증한 [이미지 다이제스트](/glossary/#image-digest)를 Git에 기록하면 태그가 이동해도 배포 설정이 같은 이미지를 가리킨다. 두 설정이 각각 어떤 값을 선택하는지 살펴보고, staging에서 확인한 이미지와 production이 요청하는 이미지를 대조하는 방법을 설명한다.

## 알아야 할 최소 개념: 이미지 참조를 읽는다

| 참조 예시 | 선택 기준 |
| --- | --- |
| `registry.example.com/demo/worker:staging-42` | 레지스트리에서 태그에 연결된 이미지를 찾는다. 같은 태그를 다시 게시할 수 있으면 연결 대상이 바뀐다. |
| `registry.example.com/demo/worker@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef` | 다이제스트가 가리키는 매니페스트나 이미지 인덱스를 요청한다. 레지스트리에 그 대상이 없으면 가져오기에 실패할 수 있다. |

두 참조는 형식을 비교하기 위한 예시다. Kubernetes는 태그와 다이제스트가 함께 지정되면 다이제스트로 이미지를 가져온다. [Kubernetes 이미지 문서](https://kubernetes.io/docs/concepts/containers/images/)

## 동작 원리: 후보를 고르고 배포할 이미지를 고정한다

### staging에서는 태그 필드에 들어갈 값을 제한한다

staging 설정에서는 Kustomize의 `newTag`에 붙은 Flux 마커에 `:tag`를 추가했다. 이 접미사는 Flux가 선택한 이미지 참조에서 태그만 꺼내 해당 필드에 쓰도록 지정한다. 아래 예시에서 자동화가 다음 후보를 선택하면 `newTag`에 새 태그가 들어간다.

```yaml
images:
  - name: registry.example.com/demo/worker
    newTag: staging-42 # {"$imagepolicy": "flux-system:demo-staging:tag"}
```

`:tag`는 갱신할 값의 종류를 지정한다. 자동화 후보를 `staging-42` 같은 이름으로 제한하려면 별도로 `ImagePolicy`의 `filterTags`를 설정한다. 태그 필터가 검사하는 것은 이름이므로, 후보가 테스트를 통과했는지는 별도로 확인한다. [Flux 이미지 갱신 가이드](https://fluxcd.io/flux/guides/image-update/), [Flux 이미지 정책](https://fluxcd.io/flux/components/image/imagepolicies/)

### production에서는 배포 설정에 다이제스트를 기록한다

production 설정에는 Kustomize의 `images` 항목을 추가하고 `digest`를 지정했다. 다음 예시는 선택한 다이제스트를 배포 설정에 반영하는 형식이다.

```yaml
images:
  - name: registry.example.com/demo/worker
    digest: sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

Kustomize가 생성한 워크로드의 `image` 값에 `@sha256:…`가 붙으면 Kubernetes는 그 다이제스트를 요청한다. 같은 설정을 다시 적용할 때 staging 태그가 다른 이미지로 이동해도 production의 참조는 그대로다. 새 이미지를 배포하려면 Git의 다이제스트를 갱신하고 변경을 반영해야 한다.

## 적용할 때 확인할 점: 검증 대상과 배포 대상을 대조한다

1. staging에서 테스트한 이미지의 다이제스트를 테스트 결과와 함께 기록한다. 테스트가 끝난 뒤 같은 태그를 다시 조회하면 그 사이에 게시된 다른 이미지를 선택할 수 있다.
2. 기록한 다이제스트를 production에 반영하고 Kustomize가 생성한 워크로드의 `image` 값과 대조한다. 여러 아키텍처를 담은 이미지라면 이미지 인덱스와 플랫폼별 매니페스트를 구분해 같은 종류의 다이제스트를 비교한다.
3. 배포 후에는 워크로드 상태와 이미지 가져오기 결과를 확인한다. 다이제스트를 고정하면 요청할 대상이 정해진다. 레지스트리 접근 권한, 이미지 보존, 배포 성공은 각각 확인해야 한다.

## 마무리

staging에서는 자동화가 어떤 후보를 골라 어느 필드를 갱신하는지 확인한다. production 변경을 검토할 때는 생성된 `image` 값의 다이제스트를 staging 테스트 결과와 먼저 대조한다.
