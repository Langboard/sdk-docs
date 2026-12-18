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
