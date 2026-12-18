---
title: "실제 보드에 연결하기"
description: "로컬 실습에서 설치된 패널로 넘어갈 때 필요한 점검 목록입니다."
---

## 설치 전 준비

1. 대상 설치의 [호스트 호환성 가이드](https://github.com/Langboard/langboard/blob/dc8cc1d5e70cc451cc93d481ba2491fed0b59762/docs/app-release-compatibility.md)에서 패널과 연산 지원 여부를 확인하세요.
2. 사용자가 접근 가능한 승인된 HTTPS 출처에서 번들을 제공하세요. 폐쇄망에서는 자원을 함께 묶어 내부 주소에서 제공하세요.
3. 인스턴스 관리자에게 버전이 있는 앱 정의와 패널 주소 등록을 요청하세요. 테스트 보드 관리자는 `panels.render`를 허용합니다. 인사 예제에는 카드 쓰기 권한이 필요 없습니다.
4. 리소스를 읽으려면 `resources.read`를 선언하고 보드에서 허용한 뒤 연결과 리소스를 선택하세요. 실습 체크박스는 실제 권한에 영향을 주지 않습니다.

## 설치 후 확인

| 시도 | 예상 결과 |
| --- | --- |
| 같은 세션에서 저장 후 다시 열기 | 동일 사용자의 초안 복원 가능 |
| 사용자 또는 보드 전환 | 이전 초안이 노출되지 않음 |
| 읽기 권한 회수 | 새 요청이 거부되고 이전 결과가 사라짐 |
| 표시 권한 회수 | 호스트가 프레임을 제거하고 채널을 닫음 |

[등록과 동의 규약](https://github.com/Langboard/langboard/blob/dc8cc1d5e70cc451cc93d481ba2491fed0b59762/docs/external-app-sdk.md#registration-updates-and-board-consent)을 따르세요. 충돌이 발생하면 최신 설정을 읽고 저장하세요. 신뢰하는 출처가 바뀌면 다시 동의해야 할 수 있습니다.

## 카드에 읽기 전용 인사말 게시하기

:::caution[개발 프리뷰]
이 예제는 Python SDK `0.2.45rc18`과 `panel-card`를 지원하는 호스트가 필요합니다. 기본 패널 실습은 이 기능 없이도 실행됩니다. 지원 여부를 알 수 없다면 [로컬 구독 실습](../lab/#카드-변경-구독하기)에서 먼저 확인하세요.
:::

조직 앱이 서버에서 실행될 때, 카드 열람자에게 보여 줄 필드만 새 객체에 담으세요. 패널 전용 데이터는 앱의 비공개 `card` 데이터와 다른 앱을 위한 `shared-card` 데이터를 읽지 않습니다. 서버에 이미 구성한 조직 앱 연결을 사용하세요. 브라우저와 데스크톱에 앱 인증 정보를 전달하지 마세요.

```python
from langboard_sdk import AppNamespace

async def publish(transport, board_uid, resource_uid, card_uid):
    panel = AppNamespace(transport, board_uid, resource_uid, "panel-card", card_uid=card_uid)
    return await panel.replace(expected_revision=0, data={"greeting": "Hello!"})
```

1. 보드에서 앱에 `panels.render`, `resources.read`, `cards.read`, `data.read`, `data.write`를 승인하고 리소스를 선택하세요. 쓰기 권한은 게시 앱에만 필요합니다.
2. 위 함수를 한 번 실행하세요. 리비전 0은 최초 게시를 뜻합니다. 이미 게시했다면 `await panel.read()`로 현재 값을 확인하고 충돌을 해결한 뒤 최신 리비전을 지정하세요. 한 번에 최대 64 KiB의 JSON 객체 전체가 교체됩니다.
3. 웹에서 해당 카드 주소 뒤에 `?panelApp=hello`를 붙이고 앱 데이터 열기를 선택하세요. 데스크톱에서는 카드의 앱 패널에 앱 키를 입력하세요. `hello`는 설치한 앱 키로 바꾸세요.
4. 인사말을 변경하고 다시 게시하세요. 패널은 알림을 받은 뒤 권한을 다시 확인하고 최신 값을 읽습니다. 보드 동의를 철회했다가 다시 승인했다면 게시 앱에서 해당 값을 명시적으로 다시 게시해야 합니다.

패널 조회에는 웹 또는 데스크톱 로그인 세션이 필요합니다. 사용자 API 키로는 읽을 수 없습니다. 카드 공개 범위가 바뀌면 새 독자에게 보여 줄 내용을 다시 확인한 뒤 재게시하세요. 현재는 카드 수정 시각을 공개 범위 버전으로 사용하므로 다른 카드 편집 후에도 재게시가 필요할 수 있습니다.
