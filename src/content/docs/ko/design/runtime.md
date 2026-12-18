---
title: "실행 권한과 생명주기"
description: "앱과 패널의 수명을 나누고, 임시 상태를 분리하고, 데스크톱 전용 기능에 권한을 적용합니다."
---

검토자가 패널에서 필터를 바꾼 뒤 닫았습니다. 다시 열면 필터는 복원하되, 닫힌 패널에는 이벤트가 전달되지 않아야 합니다. 로그아웃하면 필터도 지워야 합니다. 이 동작을 구현하려면 호스트와 앱, 각 화면이 어떤 자원을 언제 정리할지 정해 두세요.

[아키텍처 개요](../architecture/)에서 설명하듯, 배포된 패널 프로토콜은 `@langboard/app-panel` **0.2.7**입니다. 가이드에 포함된 `@langboard/app` **0.1.0-alpha.2**는 신뢰할 수 있는 앱을 호스트와 같은 프로세스에서 실행합니다. 격리된 UI는 [패널 예제](../../guide/start/)로 시작하세요. 신뢰할 수 없는 코드를 알파 어댑터로 실행하지 마세요.

## 조직에서 설치부터 제거까지 관리하기

다음은 호스트가 구현할 설치 정책입니다. 아래의 로컬 예제에서는 인스턴스와 화면의 수명만 실습합니다.

| 시점 | 호스트가 처리할 일 |
| --- | --- |
| 설치와 첫 실행 | 조직 소유의 설치 기록에 패키지 출처와 버전을 고정합니다. [호환성](../releases/)과 요청 권한을 확인한 뒤 허용된 보드에서 처음 필요할 때 활성화합니다. |
| 업데이트 | 새 권한은 다시 동의를 받고 [데이터 변환과 복구](../migrations/)를 시험합니다. 기존 세션에 새 코드를 섞지 않습니다. 기존 작업을 마치거나 취소한 뒤 새 버전으로 세션을 엽니다. |
| 사용 중지와 권한 회수 | 해당 범위에서 새 호출과 예약 실행을 막고 기존 구독과 화면을 정리합니다. 진행 중인 작업은 저장 직전에도 권한을 재확인합니다. 일시 중지 상태에서는 영구 데이터를 보존합니다. |
| 제거 | 자격 증명과 연결을 해제하고 다른 앱에 제공한 참조를 사용 불가로 표시합니다. 조직의 보관 정책에 따라 해당 앱의 데이터만 격리하거나 삭제합니다. 앱 소유 카드의 이관과 삭제는 별도 결정입니다. 다른 앱의 데이터와 일반 보드 콘텐츠는 유지합니다. |
| 재설치 | 같은 앱 ID라도 이전 동의나 보관 데이터를 자동으로 되살리지 않습니다. 출처와 조직을 확인하고 복원할 데이터와 권한을 다시 승인받습니다. |

## 자원을 어디에 연결할까

Adobe XD의 플러그인과 패널이 서로 다른 수명을 갖는다는 점을 설계에 참고했습니다. 패널을 여러 번 열고 닫아도 플러그인은 계속 로드된 상태일 수 있습니다. 화면 표시와 갱신은 빠르게 마치고, 입력하는 동안 초안을 조금씩 저장하세요. 마지막 콜백이 실행되지 않아도 호스트가 화면을 정리할 수 있어야 합니다. 아래 훅은 Langboard에서 제공합니다.

| 수명 | 시작과 사용 | 정리 |
| --- | --- | --- |
| 앱 인스턴스(알파) | 호스트가 `activateApp(app, host)`로 앱을 활성화하고 명령마다 `instance.run()`을 호출합니다. 앱 전체에서 쓸 리스너는 `instance.listen()`으로 연결합니다. 명령에는 `ctx.signal`이 전달됩니다. | `instance.dispose()`는 앱에 중단 신호를 보내고 열린 패널을 모두 닫은 뒤 전용 캐시를 비웁니다. 동기 정리 함수는 `instance.onDispose()`에 등록합니다. |
| 개별 화면(알파) | `instance.openPanel(identity)`로 하위 범위를 만듭니다. 이벤트에는 `panel.listen()`, 네트워크 요청에는 `panel.signal`, 타이머와 구독 정리에는 `panel.onDispose()`를 씁니다. | `panel.dispose()`는 해당 화면만 정리합니다. 뒤늦게 도착한 결과는 무시하세요. 앱과 패널 모두 중단 신호를 먼저 보내고 등록 역순으로 정리 함수를 실행합니다. |
| 격리된 프레임(0.2.7) | 호스트는 화면에 보이는 프레임이 로드되면 한 번만 `createPanelHost`를 호출합니다. 패널은 `connectPanel({ expectedHostOrigin, onShow, onDispose })`로 접속합니다. | `session.close()`는 호스트에 닫기를 요청하고 `session.dispose()`는 클라이언트 자원을 해제합니다. 호스트도 별도로 `createPanelHost`가 반환한 정리 함수를 호출하고 진행 중인 작업을 취소합니다. |

## 패널 닫기, 보드 전환, 로그아웃 실습

의존성을 설치한 가이드 프로젝트 루트에서 아래 코드를 `node --input-type=module`의 표준 입력으로 전달하세요. `createLifetime`으로 `activateApp`이 사용하는 생명주기 로직만 따로 실행합니다. 호스트가 이미 접근 권한을 확인했다고 가정합니다.

```js
import assert from 'node:assert/strict';
import { createLifetime } from '@langboard/app/host';
import { PanelStateCache } from '@langboard/app-panel';

const cache = new PanelStateCache();
const app = createLifetime(cache);
const identity = {
  account: 'reviewer', project_uid: 'releases', app_key: 'review', app_version: '1'
};
const events = new EventTarget();
let visits = 0;
const panel = app.openPanel(identity);
panel.listen(events, 'refresh', () => visits++);
panel.saveState({ filter: 'open' });
events.dispatchEvent(new Event('refresh'));
panel.dispose();
events.dispatchEvent(new Event('refresh'));
assert.equal(visits, 1);
assert.equal(app.signal.aborted, false);

const other = app.openPanel({ ...identity, project_uid: 'support' });
assert.equal(other.state, null);
other.dispose();
const restored = app.openPanel(identity);
assert.equal(restored.state.filter, 'open');
app.dispose();
assert.equal(restored.signal.aborted, true);
const next = createLifetime(cache);
assert.equal(next.openPanel(identity).state, null);
next.dispose();
```

알파의 캐시 키는 정확히 `JSON.stringify([account, project_uid, app_key, app_version])`입니다. 네 값 모두 공백을 제외한 문자가 있는 문자열이어야 합니다. 앱 인스턴스별로 전용 캐시를 제공하세요. 식별자 없이 `openPanel()`을 호출하면 복원이 꺼지고 `saveState()`가 예외를 던집니다. 키에 카드 ID가 없으므로 같은 보드 안에서도 카드를 바꿀 때는 이전 카드에만 해당하는 값을 지우세요.

## 세션을 무효화하는 시점

- **패널을 숨기거나 닫을 때** 화면을 정리하고 구독과 타이머를 해제합니다. 0.2.7에서는 편집 중에 작은 JSON 초안(최대 16 KiB)을 수시로 저장하세요. 전송 대기 중인 마지막 변경은 사라질 수 있습니다. 인증 정보, 업무 기록, 작업 대기열은 초안에 넣지 마세요.
- **다시 열거나 보드를 옮길 때** 데이터를 표시하기 전에 현재 동의 범위와 카드 접근 권한을 확인합니다. 패널 URL과 고정해 둔 리비전을 다시 확인하고 변경됐다면 새 세션을 만듭니다. 캐시에 초안이 있어도 접근 권한은 별도로 확인해야 합니다.
- **권한을 회수하거나 로그아웃·계정 전환을 할 때** 해당 인스턴스를 정리하고 이전 응답은 버립니다. 0.2.7 호스트가 캐시를 공유한다면 권한 회수 시 해당 앱의 키를 모두 삭제하고, 계정 전환이나 로그아웃 시 세션 캐시 전체를 비웁니다. 호스트가 따로 저장한 민감한 화면 데이터도 지웁니다. 다시 권한을 받은 뒤에만 [Phoenix 구독](../collaboration/)을 연결하세요.

`panels.render`는 유지하고 `resources.read`만 회수해 보세요. [패널 세션](../../guide/session/)은 열릴 수 있지만, 호스트가 `resources.list`를 거부하고 화면에서 이전 결과가 사라져야 합니다. `panels.render`까지 회수하면 프레임 자체가 사라져야 합니다.

## 데스크톱 기능을 안전하게 제공하기

알파에서는 `defineApp`에 `optional: { 'native.openExternal': 1 }`을 선언합니다. 웹 호스트는 이 기능을 생략하고 복사할 수 있는 링크를 보여 줄 수 있습니다. 데스크톱 호스트는 아래 제공자만 해당 작업에 등록하고 버전 1을 지원한다고 알립니다.

```js
import { externalLinkProvider } from '@langboard/app/host';

export function desktopLinks(openExternalUrl) {
  return externalLinkProvider(openExternalUrl, ['https://langboard.github.io']);
}
```

사용자가 클릭하면 `ctx.supports('native.openExternal')`을 확인한 뒤 `await ctx.invoke('native.openExternal', 'https://langboard.github.io/sdk-docs/')`를 호출합니다. 이 검사는 기능 지원 여부만 알려 줍니다. 호스트는 사용자가 직접 요청했는지와 동의 여부를 확인해야 합니다. 라우터는 실행 전과 결과 반환 전에 `caller`와 `provider` 권한을 검사합니다. 어댑터는 허용 목록 밖의 출처, HTTPS 이외의 프로토콜, 인증 정보나 쿼리 문자열 또는 프래그먼트가 있는 URL을 거부합니다. 네이티브 콜백에서도 자체 정책을 적용하세요. 네이티브 명령을 직접 노출하거나 거부된 실행을 자동으로 다시 시도하지 마세요.

인증 정보는 [호스트가 관리하는 연결](../connections/)에 보관하세요. 클라이언트를 완전히 종료해도 계속해야 하는 작업은 [서버 자동화 설계](../automation/)를 참고하세요.
