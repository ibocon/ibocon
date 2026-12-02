---
title: "Secret 준비 상태로 운영 롤아웃의 진행 여부를 판단한다"
description: "운영 배포 관리 주체를 전환할 때 ExternalSecret의 준비 상태와 대상 이름, 실제 Secret의 조회 결과를 확인한다. 세 조건을 어디에서 검사하고 어떤 실패에서 다음 단계를 보류하는지 설명한다."
pubDate: 2026-12-02
tags: ["architecture", "kubernetes", "security"]
authoringVersion: 1
audience: "topic-new-developer"
articleType: "concept"
coverImage: "/post-covers/gitops-secret-readiness.svg"
draft: true
---

## 핵심 요약

운영 서비스의 배포 관리 주체를 바꿀 때는 새 관리 주체의 준비 상태를 확인한 뒤 서비스가 사용할 [Secret](/glossary/#kubernetes-secret)도 확인한다. [ExternalSecret](/glossary/#external-secret)이 준비 상태이고, 생성 대상으로 지정한 이름이 서비스의 기대와 일치하며, 그 이름의 Secret을 실제로 조회할 수 있어야 한다. 세 조건 중 하나라도 확인할 수 없으면 운영 인계의 성공 기록을 남기기 전에 중단한다.

## 알아야 할 최소 개념

ExternalSecret에는 외부 저장소에서 가져올 데이터와 Kubernetes에서 만들 Secret의 대상이 정의된다. 애플리케이션은 생성된 Secret을 참조한다. 준비 상태와 대상 이름을 함께 보면 동기화 신호를 서비스가 기대하는 객체에 연결할 수 있다. [ExternalSecret API](https://external-secrets.io/latest/api/externalsecret/) · [Kubernetes Secret](https://kubernetes.io/docs/concepts/configuration/secret/)

이 사례에서는 배포 관리 주체를 넘기는 단계를 `Adopt`, 기존 관리 주체를 정리하는 단계를 `Retire`로 구분했다. 각 단계의 성공 기록은 현재 운영 상태가 그 단계를 마칠 조건을 충족했다는 증거가 된다.

## 동작 원리

운영 `Adopt`와 `Retire`에서 배포 소스와 컨트롤러의 준비 상태, 리소스를 중복으로 관리하는 주체가 없는지 먼저 확인했다. 그다음 같은 운영 네임스페이스에서 아래 순서로 확인했다.

| 확인하는 항목 | 진행 조건 |
| --- | --- |
| ExternalSecret 상태 | `Ready` 조건의 값이 `True`다. |
| ExternalSecret 대상 | `spec.target.name`이 서비스에 대해 정한 Secret 이름과 같다. |
| 실제 Secret 조회 | 같은 이름의 객체를 운영 네임스페이스에서 조회하는 데 성공한다. |

앞의 두 조건을 통과한 경우에만 실제 Secret을 조회한다. 상태나 이름이 기대와 다르면 준비 조건 미충족으로 중단한다. ExternalSecret 또는 Secret 조회 명령이 실패하면 해당 조회 단계의 오류로 중단한다. 세 조건을 통과하면 인계 결과에 `ProductionSecretReady: true`를 기록한다.

자동 테스트는 배포 소스와 컨트롤러가 준비된 상태에서도 ExternalSecret이 `Ready=False`이면 운영 `Adopt`가 실패하고 성공 결과 파일이 생성되지 않는지를 검사한다. 이 검사는 이미 관측된 배포 상태를 바탕으로 운영 인계 단계의 완료를 판정한다. 실제 배포 변경은 검토한 Git 변경분이 반영되면서 이루어진다.

## 적용할 때 확인할 점

먼저 애플리케이션이 참조할 이름과 운영 네임스페이스를 정한다. 준비 상태가 거짓이거나 빠졌으면 동기화 상태를 확인하고, 대상 이름이 다르면 애플리케이션 참조와 대상 설정을 대조한다. 조회가 실패하면 객체 부재와 조회 권한 오류를 구분한 뒤 같은 검사를 다시 실행한다.

Secret 조회 성공으로 확인할 수 있는 범위는 검사 시점의 객체 존재까지다. 필요한 키나 자격 증명의 유효성은 서비스가 실제 의존 대상에 연결되는지 확인하는 배포 후 검증에서 다룬다.

## 마무리

운영 인계를 완료하기 전에 준비 상태, 대상 이름, 실제 객체 조회를 같은 운영 네임스페이스에서 확인한다. 세 조건을 모두 확인한 시점에만 해당 단계의 성공을 기록한다.
