---
title: "독자가 얻는 결과를 한 문장으로 쓴다"
description: "이 글은 독자가 해결하려는 문제와 적용할 수 있는 판단 기준을 설명하며, 필요한 배경, 동작 원리, 검증 방법과 주의할 조건까지 차례로 연결합니다."
pubDate: 2026-11-11
tags: ["architecture"]
authoringVersion: 1
audience: "topic-new-developer"
# coverImage: "/post-covers/<slug>.svg"  # 본문 첫 이미지가 1.4~2.4:1이 아니면 1200x630 SVG 커버를 지정한다
articleType: "concept"
draft: true
---

<!-- 초안에서는 예시 제목을 본문이 답하는 문구로 바꾼다. 기준은 docs/convention/blog-authoring.md의 섹션 제목과 목록을 따른다. -->

## 독자가 맞닥뜨린 문제와 얻을 결과를 먼저 제시한다
<!-- section-role: summary -->

이 글이 설명하는 문제와 독자가 얻을 결과를 먼저 쓴다. 필요한 선행 지식이나 다루지 않는 범위가 있다면 함께 밝힌다.

## 동작을 이해하는 데 필요한 개념을 소개한다
<!-- section-role: background -->

글 전체를 이해하는 데 필요한 핵심 용어 2~3개를 역할 중심의 쉬운 말로 설명한다. 한 번만 나오는 보조 용어는 본문에 풀지 않고 각주로 둔다.

## 입력이 어떤 경로를 거쳐 결과가 되는지 설명한다
<!-- section-role: explanation -->

원인과 결과 또는 입력과 처리와 결과를 차례로 연결한다.

## 적용할 조건과 실패 신호를 확인한다
<!-- section-role: application -->

독자가 자신의 환경에서 확인할 조건, 실패 신호, 또는 적용하지 않을 조건을 쓴다.

## 다음에 먼저 확인할 한 가지를 남긴다
<!-- section-role: closing -->

기억할 판단 기준과 다음 행동 하나를 남긴다.

<!-- 문체: 본문·제목·각주는 한다체(-다)로 쓴다. 존댓말 종결은 Test-BlogAuthoringConvention.ps1이 blog-authoring-tone-polite-ending으로 실패시킨다: docs/convention/blog-authoring.md 문체 -->
<!-- 용어집 용어: 등록된 용어는 표준 표기로 쓰고 글마다 첫 등장을 [용어](/glossary/#id)로 연결한다: docs/convention/blog-terminology.md -->
<!-- 용어 설명: 용어집에 없는 보조 용어는 본문에 이름만 쓰고 `용어[^이름]`처럼 참조한 뒤, 글 끝에 `[^이름]: 한 문장 설명.`으로 정의한다. 문장 안 설명 괄호는 쓰지 않는다: docs/convention/blog-authoring.md 용어와 문단 -->
<!-- 분량: 본문 공백 제외 4,000자(10분) 이하(코드 블록·mermaid 제외). 넘기면 독자의 질문 단위로 글을 나눈다: docs/convention/blog-authoring.md -->
<!-- 그림·커버를 넣을 때: docs/convention/blog-presentation.md, docs/guide/blog-presentation-guide.md -->
<!-- 저장 후: pwsh -NoProfile -File site/scripts/Test-BlogAuthoringConvention.ps1, Test-BlogTitleConvention.ps1, Test-BlogPresentationConvention.ps1 -->
