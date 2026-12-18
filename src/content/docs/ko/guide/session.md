---
title: "패널 세션 API"
description: "0.2.7 패널에서 호스트 정보와 상태를 읽고 요청을 취소하는 방법입니다."
---

[인사 패널](../start/)은 `connectPanel`로 신뢰하는 부모 창과 전용 채널을 엽니다. 호스트는 세션 정보와 별도로 권한을 확인합니다.

## 세션 구성 요소

| 구성 요소 | 사용처 |
| --- | --- |
| `context` | `project_uid`, `app_key`, `app_version`, `language` 읽기 |
| `state`와 `saveState` | 호스트 보존 정책에 따라 작은 JSON 초안 저장·복원 |
| `design`과 `widgets` | 호스트 테마와 선택적 UI 자원 사용. 없으면 기본 HTML로 표시 |
| `signal` | 세션 종료 시 요청과 이벤트 구독 취소 |
| `close()`와 `dispose()` | 닫기 요청 또는 세션 정리. 타이머는 `onDispose`에서 해제 |

## 한 페이지씩 읽기

```js
const page = await session.request('resources.list', { cursor: null });
if (!session.signal.aborted) render(page.items);
```

다음 페이지를 요청할 때 `next_cursor`를 넘깁니다. 커서가 없으면 끝냅니다. 읽기가 거부되면 이전 결과를 지우고 정상적으로 빈 목록을 받은 경우와 구분해 안내하세요.

| 요청 | 성공 시 의미 |
| --- | --- |
| `resources.list` | 현재 앱과 보드에서 허용한 리소스 한 페이지 |
| `signals.list` | 선택한 제공자의 신호 |
| `interactions.list` | 카드에서 읽을 수 있는 상호작용 |
| `interactions.open` | 사람이 답할 수 있는 양식이 열림 |
| `runtimes.open` | 호스트 실행 제어 화면이 열림 |

답변 제출 후 다시 조회하세요. 양식만 열어서는 답변이 저장되지 않습니다.

## 초기 연결이 지연될 때

부모 브리지와 출처, 이벤트 등록 시점을 확인하세요. 시작 시 한 번만 연결하고 프레임에는 `allow-scripts allow-forms`와 `no-referrer`를 지정하세요. 초기 메시지에 인증 정보를 넣지 마세요.
