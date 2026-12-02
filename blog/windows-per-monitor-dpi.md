---
title: "Windows 앱의 흐릿한 화면을 DPI 매니페스트로 진단한다"
description: "배율이 다른 모니터로 Windows 앱을 옮길 때 화면이 흐릿해지면 실행 프로젝트의 매니페스트를 확인한다. Per-Monitor V2 선언을 비교하고 해상도를 고정한 채 글자와 입력 위치를 점검하는 방법을 설명한다."
pubDate: 2026-12-02
tags: ["dotnet", "maui"]
authoringVersion: 1
audience: "topic-new-developer"
articleType: "tutorial"
coverImage: "/post-covers/windows-per-monitor-dpi.svg"
draft: true
---

## 핵심 요약

배율이 다른 모니터로 창을 옮긴 뒤 화면 전체가 흐려지면 Windows 실행 프로젝트의 [앱 매니페스트](/glossary/#application-manifest)에서 기본 [DPI 인식](/glossary/#dpi-awareness) 선언을 확인한다. `ApplicationManifest`가 가리키는 파일에서 `PerMonitorV2` 설정을 확인하고, 실제 배포본을 두 모니터 사이에서 옮겨 글자와 입력 위치를 비교한다.

## 시작하기 전

디스플레이 해상도는 화면에 표시하는 픽셀의 가로·세로 개수다. UI 배율은 같은 논리 크기의 요소를 몇 픽셀로 그릴지 결정한다. 해상도를 1920×1080으로 고정해도 배율을 100%에서 150%로 바꾸면 96 논리 단위에 대응하는 길이는 96픽셀에서 144픽셀로 늘어난다.

DPI 비인식 창은 Windows가 비트맵을 확대하므로 배율이 높은 화면에서 글자가 흐려질 수 있다. 시스템 DPI 인식 창은 기준 DPI에서 그리므로 그 값과 배율이 다른 모니터로 옮길 때 같은 현상이 나타날 수 있다. Per-Monitor V2 창은 모니터를 옮길 때 DPI 변경 알림을 받으며, Windows는 제목 표시줄 같은 비클라이언트 영역도 새 DPI에 맞춰 조정한다. 앱이나 UI 프레임워크는 콘텐츠 배치와 그리기를 새 DPI에 맞춰 처리한다. [Windows 데스크톱 앱의 고해상도 지원](https://learn.microsoft.com/ko-kr/windows/win32/hidpi/high-dpi-desktop-application-development-on-windows)

## 따라 하기

### Windows 빌드가 사용하는 매니페스트를 찾는다

.NET MAUI 앱의 실행 프로젝트에서 `.csproj`의 `ApplicationManifest`와 이 속성이 적용되는 Windows 빌드 조건을 확인한다. 공용 라이브러리에서 설정을 가져오는 프로젝트라면 가져온 `.targets`도 확인한다.

한 Windows 앱에서는 이전에 실행 프로젝트가 DPI 인식 매니페스트를 명시적으로 연결하지 않았다. 변경 후에는 Windows 빌드의 `ApplicationManifest`가 새 `Platforms\Windows\app.manifest`를 가리키고, 그 파일에 다음 두 선언을 둔다. 아래는 기존 매니페스트에서 비교할 `windowsSettings` 부분이다.

```xml
<windowsSettings xmlns="urn:schemas-microsoft-com:asm.v3">
  <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness>
  <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/PM</dpiAware>
</windowsSettings>
```

Windows 10 버전 1703 이상에서는 `PerMonitorV2`를 지원한다. Windows 10 버전 1607부터는 `dpiAwareness`가 있으면 `dpiAware`보다 우선하며, 지원하는 값을 순서대로 찾는다. 1607에서도 모니터별 DPI 인식이 필요하다면 `PerMonitorV2, PerMonitor`처럼 그 버전이 지원하는 값을 함께 선언한다. `true/PM`은 `dpiAwareness`를 읽지 않는 구버전을 위한 선언으로, Windows 8.1에서는 모니터별 DPI 인식을 요청한다. [Windows 프로세스의 기본 DPI 인식 설정](https://learn.microsoft.com/ko-kr/windows/win32/hidpi/setting-the-default-dpi-awareness-for-a-process)

## 검증

프로젝트 파일과 XML을 검사하는 테스트는 빌드 설정과 선언의 누락을 잡는다. 화면 결과는 같은 배포 방식으로 빌드한 실행 파일을 띄워 확인한다.

1. 디스플레이 해상도는 그대로 두고 두 모니터의 배율을 각각 100%와 150%로 설정한다.
2. 100% 화면에서 앱을 열고 창을 150% 화면으로 완전히 옮겼다가 되돌린다. 150% 화면에서 앱을 처음 열었을 때도 같은 항목을 확인한다.
3. 각 화면에서 글자 윤곽과 아이콘 선명도, 창 크기와 잘림을 비교한다. 스크롤 영역 위에 포인터를 두고 휠을 굴린 뒤, 보이는 버튼을 클릭해 예상한 영역이 반응하는지 확인한다.

## 문제 해결

지원되는 Windows에서 선언을 추가한 뒤에도 창 전체가 흐리면 실행 중인 파일이 방금 빌드한 배포본인지, Windows 빌드에 해당 매니페스트가 연결됐는지 확인한다. 창 핸들로 `GetWindowDpiAwarenessContext`를 호출하면 실행 중인 창의 DPI 인식 상태를 확인할 수 있다. 한 MAUI 라이브러리에서는 이 값을 읽어 모니터별 DPI 인식 상태에 이르지 못한 창을 경고한다. `GetAwarenessFromDpiAwarenessContext`의 모니터별 인식 결과는 V1과 V2에 공통이므로, V2까지 확인하려면 `AreDpiAwarenessContextsEqual`로 `DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2`와 비교한다. [Windows DPI 인식 컨텍스트](https://learn.microsoft.com/ko-kr/windows/win32/hidpi/dpi-awareness-context)

V2로 동작하는 창에서 특정 이미지나 컨트롤만 흐리거나 잘리면 해당 요소의 이미지 배율과 DPI 변경 시 크기 계산을 확인한다. 클릭이나 휠 위치만 어긋나면 포인터 좌표를 논리 단위와 물리 픽셀 사이에서 변환하는 부분부터 살핀다.

## 마무리

흐릿해진 창을 만나면 Windows 실행 프로젝트에서 매니페스트 연결과 DPI 인식 선언을 확인한다. 이어 해상도를 고정하고 배율이 다른 화면 사이에서 같은 창을 옮겨 선명도, 배치, 입력 위치가 함께 맞는지 확인한다.
