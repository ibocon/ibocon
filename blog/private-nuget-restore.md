---
title: "CI 로그에서 사내 NuGet 패키징 실패와 복원 실패를 구분한다"
description: "사내 NuGet 패키지를 쓰는 CI에서 실패가 발생하면 이번 실행의 패키지 산출물, 공급원 매핑, 복원 로그를 차례로 대조한다. 패키징과 복원 중 어느 단계부터 점검할지 판단하는 기준을 정리한다."
pubDate: 2026-12-03
tags: ["dotnet", "nuget", "ci"]
authoringVersion: 1
audience: "topic-new-developer"
articleType: "concept"
coverImage: "/post-covers/private-nuget-restore.svg"
draft: false
---

## 핵심 요약

CI의 패키징 작업이 실패하면 먼저 이번 실행에서 `.nupkg`가 생성됐는지 확인한다. 생성되지 않았다면 첫 오류가 복원, 빌드, 패키징 중 어디에서 발생했는지 찾는다. 소비 프로젝트의 복원이 실패했다면 요청한 패키지 ID와 버전이 공급원에 있는지, [패키지 공급원 매핑](/glossary/#package-source-mapping)이 그 공급원을 검색 대상으로 허용하는지 로그와 대조한다.

## 알아야 할 최소 개념

패키징은 배포할 `.nupkg`를 만든다. 업로드는 이 파일을 공급원에 등록한다. 복원은 프로젝트가 요구하는 패키지와 버전을 찾아 빌드에서 사용할 수 있게 준비한다.

패키지 공급원 매핑을 켜면 NuGet은 패키지 ID와 일치하는 패턴으로 검색할 공급원을 고른다. 직접 참조한 패키지와 그 패키지가 필요로 하는 간접 의존성에도 같은 규칙이 적용된다.

## 동작 원리

### 이번 실행의 패키지 산출물을 찾는다

사내 라이브러리의 배포 작업에서 복원을 먼저 실행하고, 패키징에는 `--no-restore`를 지정했다. 업로드 전에는 출력 디렉터리에 클라이언트 패키지가 생성됐는지 확인했다. 이 순서로 구성하면 실패한 단계에서 먼저 볼 로그를 고를 수 있다.

SDK 스타일 프로젝트에서 복원과 패키징을 나눠 실행하는 예다.

```sh
dotnet restore src/Example.Client/Example.Client.csproj
dotnet pack src/Example.Client/Example.Client.csproj --no-restore --configuration Release --output artifacts/nupkg
```

복원이 성공한 경우에만 두 번째 명령을 실행한다. 패키징이 끝나면 이번 실행의 출력에서 요청한 ID와 버전의 `.nupkg`를 확인한다. 패키징 단계에서 README, 아이콘, 라이선스 파일을 찾지 못했다면 메타데이터가 가리키는 파일의 경로와 패키지 포함 설정을 확인한다. 산출물이 생성됐다면 업로드 단계의 결과와 공급원에 등록된 버전을 확인한다. [dotnet pack 문서](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-pack)

### 패키지 ID가 가리키는 공급원을 확인한다

한 소비 프로젝트에서는 로컬 공급원에 있던 사내 패키지 접두사 규칙을 사내 공급원으로 옮겼다. 다른 프로젝트에서는 같은 접두사 규칙을 사내 공급원에 추가했다. 매핑을 바꾸면 복원 시 어떤 공급원에서 해당 패키지를 검색할지가 달라진다. 복원 성공 여부는 해당 버전이 공급원에 있고 CI에서 접근할 수 있는지까지 확인해야 판단할 수 있다.

다음은 사내 패키지와 공개 패키지를 함께 쓰는 매핑 예시다. 예시의 주소는 실제 사내 공급원 주소로 바꿔야 한다.

```xml
<configuration>
  <packageSources>
    <clear />
    <add key="internal" value="https://packages.example.com/v3/index.json" />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="internal">
      <package pattern="Example.*" />
    </packageSource>
    <packageSource key="nuget.org">
      <package pattern="*" />
    </packageSource>
  </packageSourceMapping>
</configuration>
```

`Example.Client`에는 `*`보다 구체적인 `Example.*`가 적용되어 `internal`에서 검색한다. 복원 로그에 다른 사내 의존성의 ID가 나온다면 그 ID에도 같은 접두사가 적용되는지 확인한다. [패키지 공급원 매핑 문서](https://learn.microsoft.com/en-us/nuget/consume-packages/package-source-mapping)

## 적용할 때 확인할 점

CI에서 실패한 프로젝트와 같은 설정을 사용해 복원 로그를 읽는다. 개발 환경의 전역 패키지 폴더에 이미 패키지가 있으면 NuGet이 공급원을 검색하지 않으므로, 매핑을 확인할 때는 비어 있는 별도 패키지 폴더를 지정한다. 아래 경로는 실행마다 새로 비어 있는 경로로 잡는다.

```sh
dotnet restore src/Example.App/Example.App.csproj --configfile NuGet.config --packages artifacts/restore-check --verbosity detailed
```

로그에서 처음 실패한 패키지 ID, 버전, 메시지를 함께 확인한다.

| 로그 또는 산출물에서 본 신호 | 다음 확인 |
| --- | --- |
| 복원 성공 뒤 패키지에 포함할 파일을 찾을 수 없다고 나온다. | 프로젝트의 패키징 설정과 CI 체크아웃에 포함된 파일을 대조한다. |
| `NU1100`에 매핑이 활성화돼 있고 공급원이 검색 대상에서 빠졌다고 나온다. | CI가 읽은 설정에서 패키지 ID와 매핑 패턴, 공급원 키를 대조한다. |
| 검색한 공급원에 요청 버전이 없다고 나온다. | 같은 ID와 버전으로 생성하고 업로드했는지 확인한다. |
| 로컬 공급원 경로가 없다고 나온다. | 공급원 설정에 남은 상대 경로가 CI에서도 존재하는지 확인한다. |

같은 오류 코드도 메시지에 따라 확인 지점이 달라진다. `NU1100`을 봤다면 먼저 매핑 관련 문구가 함께 나오는지 읽는다. [NU1100 문서](https://learn.microsoft.com/en-us/nuget/reference/errors-and-warnings/nu1100)

## 마무리

실패한 CI 실행에서 첫 오류와 이번 실행의 `.nupkg` 유무를 함께 확인한다. 복원 오류라면 로그에서 패키지 ID와 버전을 가져와 매핑이 허용한 공급원에 그 버전이 등록됐는지 대조한다.
