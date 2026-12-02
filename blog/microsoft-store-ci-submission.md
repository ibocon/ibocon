---
title: "CI에서 MSIX를 만들고 Microsoft Store 제출에 연결한다"
description: "Orchid.Desktop의 GitHub Actions 사례로 Windows용 MSIX를 만들고 Microsoft Store 제출에 연결하는 흐름을 설명한다. 패키지 생성, CLI 인증, 제출 초안 생성, 최종 게시를 각각 어떤 증거로 확인하는지 짚는다."
pubDate: 2026-12-02
tags: ["dotnet", "maui"]
authoringVersion: 1
audience: "topic-new-developer"
articleType: "concept"
coverImage: "/post-covers/microsoft-store-ci-submission.svg"
draft: false
---

## 핵심 요약

Orchid.Desktop은 GitHub Actions에서 [MSIX](/glossary/#msix)를 만든 뒤, 스토어 제출을 선택한 실행에서 [Microsoft Store Developer CLI](/glossary/#microsoft-store-developer-cli)를 설치하고 인증을 설정한다. 진행 중인 제출과 마지막 게시 제출이 모두 없으면 제출 API에 빈 본문으로 초안 생성을 요청한다. 같은 흐름을 자신의 앱에 적용할 때는 패키지 파일, 제출 ID, 게시 상태를 단계별로 확인한다.

## 알아야 할 최소 개념

MSIX는 Windows에 설치할 앱의 파일과 앱 정보를 묶은 패키지 형식이다. 빌드 머신에서 생성한 패키지 파일은 스토어에 올릴 입력이 된다.

Partner Center의 제출은 패키지와 스토어에 표시할 정보를 묶어 관리하는 단위다. 생성 요청이 성공하면 이후 작업에 사용할 제출 ID가 돌아온다. Microsoft Store Developer CLI는 명령줄에서 패키지 업로드와 제출 처리에 필요한 작업을 호출한다. [제출 생성 API](https://learn.microsoft.com/en-us/windows/uwp/monetize/create-an-app-submission) · [CLI 개요](https://learn.microsoft.com/en-us/windows/apps/publish/msstore-dev-cli/overview)

## 동작 원리

### Windows 빌드에서 제출할 패키지를 만든다

Windows 러너에서 .NET MAUI의 Windows 워크로드를 설치하고 `dotnet publish`로 Release용 x64 빌드를 실행한다. `WindowsPackageType=MSIX`를 지정하고, `GenerateAppxPackageOnBuild=true`를 추가해 빌드 중 패키지 생성을 요청했다. 이 빌드에서는 `AppxPackageSigningEnabled=false`로 패키지 서명을 끈다. 제출 스크립트는 Release 출력 폴더에서 `.msix` 파일을 찾아 다음 단계로 넘기고, 파일이 없으면 중단한다. [패키지 생성과 CLI 설치 변경](https://github.com/ibocon/Orchid.Desktop/commit/0b2049a)

### 제출을 선택한 실행에서 CLI를 설치하고 인증한다

`publish_to_store`을 켜면 `microsoft/setup-msstore-cli@v1`이 러너에 CLI를 설치한다. 다음 단계에서 GitHub Actions에 저장한 인증 정보를 읽어 `msstore reconfigure`로 인증 설정을 구성한다. 앱과 제출 상태를 직접 조회하는 API 호출에는 별도로 발급받은 액세스 토큰을 사용한다. [해당 시점의 워크플로](https://github.com/ibocon/Orchid.Desktop/blob/0de0603/.github/workflows/publish-desktop-windows-store.yml)

### 필요한 경우 빈 본문으로 제출 초안을 요청한다

스크립트는 먼저 앱에 진행 중인 제출이 있는지 읽는다. 상태 확인 뒤 사용 가능한 진행 중 제출이 없고 마지막 게시 제출도 없으면, 앱의 `/submissions` 경로에 `POST`를 보낸다. 이 호출에서 PowerShell의 `-Body '{}'`를 `-Body ''`로 바꿨다. `{}`는 내용이 없는 JSON 객체를 전송한다. 제출 생성 API는 요청 본문을 비우도록 명시한다. [제출 생성 요청 변경](https://github.com/ibocon/Orchid.Desktop/commit/0de0603) · [제출 생성 API의 요청 형식](https://learn.microsoft.com/en-us/windows/uwp/monetize/create-an-app-submission#request-body)

생성 응답의 `id`는 초안을 다시 조회할 때 사용한다. 스크립트는 해당 초안에 필요한 스토어 정보를 채우는 분기를 거쳐 `msstore publish`에 패키지를 전달한다. Microsoft는 CLI를 이미 게시된 앱의 업데이트에 사용하도록 안내한다. 처음 게시하는 앱은 Partner Center에서 첫 게시를 완료한 뒤 CLI 적용을 검토한다. [해당 시점의 워크플로](https://github.com/ibocon/Orchid.Desktop/blob/0de0603/.github/workflows/publish-desktop-windows-store.yml) · [CLI의 첫 게시 요건](https://learn.microsoft.com/en-us/windows/apps/publish/msstore-dev-cli/overview)

## 적용할 때 확인할 점

- 빌드가 끝나면 제출 단계가 실제로 선택한 `.msix`의 경로와 대상 아키텍처를 확인한다. 후보가 여럿 생기는 빌드에서는 전달할 파일을 명시한다.
- 제출 생성 요청이 실패하면 앱 조회의 성공 여부, 생성 분기의 조건, 비어 있어야 하는 요청 본문을 확인한다. 앱에 연령 등급 정보를 입력한 제출이 하나 이상 있는지도 확인한다. 생성이 성공하면 응답의 제출 ID로 후속 상태를 조회한다. [제출 생성 API의 사전 조건](https://learn.microsoft.com/en-us/windows/uwp/monetize/create-an-app-submission#prerequisites)
- 제출을 보낸 뒤에는 Partner Center 또는 상태 API에서 해당 제출이 `Published`에 도달했는지 확인한다. 실패 상태라면 상태 세부 정보에 나타난 오류를 확인한다. [제출 상태 API](https://learn.microsoft.com/en-us/windows/uwp/monetize/get-status-for-an-app-submission)

## 마무리

CI 실행을 점검할 때는 패키지 경로부터 확인하고, 생성된 제출 ID를 따라가 게시 상태를 확인한다. 이 세 가지를 실행 결과에 남기면 작업이 어느 단계까지 진행됐는지 판단할 수 있다.
