---
title: "지연 마이그레이션과 롤백"
description: "기존 데이터를 덮어쓰지 않고 읽고, 리비전을 확인해 수정한 뒤 이전 버전으로 돌아갈 때 손실이 생기는지 검사합니다."
---

주문 가격을 원화 금액 하나로 저장하다가 금액과 통화를 함께 저장하도록 바꾼다고 가정해 봅시다. 고객은 예전 주문을 그대로 열 수 있어야 합니다. 반대로 새로 등록한 10달러짜리 주문이 롤백 후 10원으로 보이면 안 됩니다. 앱과 호스트의 역할은 [아키텍처 개요](../architecture/)에서 확인하세요.

:::note[신뢰할 수 있는 로컬 예제]
[로컬 실습](../../guide/lab/)에 포함된 `@langboard/app` 0.1.0-alpha.2를 사용합니다. 데이터는 메모리에만 저장됩니다. 이미 배포된 [패널 SDK 0.2.7](../../guide/start/)은 별도의 API를 사용합니다. 이 예제는 서버 마이그레이션이나 자동 백그라운드 작업, 영구 저장소 복구를 수행하지 않습니다.
:::

## 변경 범위에 맞춰 변환 방식 고르기

데이터 형식마다 버전을 명시한 `DataSchema`를 정의합니다. 앱 전용 데이터와 공유 네임스페이스, 컬렉션의 검증 및 변환 함수는 소유 앱이 제공합니다. 다른 앱은 권한이 있으면 `sharedPluginData.forApp(ownerAppId)`로 읽을 수 있지만 원본을 마이그레이션할 수는 없습니다. [데이터 소유권](../data/)도 확인하세요.

| 변경 내용 | 구현 방법 |
| --- | --- |
| 선택 필드 추가 | `validate`에서 필드가 없는 값도 허용하면 별도 변환이 필요 없습니다. |
| 호환되는 기본값 추가 | `defaults: { enabled: true }`를 지정합니다. 현재 버전에서도 검증 전에 객체의 최상위 누락 필드를 채웁니다. 기존 `false`는 유지되며 명시적인 `null`은 그대로 검증을 통과해야 합니다. |
| 필드 이름 변경 | `upgrade: v => ({ name: v.old, old: undefined })`처럼 직접 연결합니다. 두 이름이 이미 존재할 때의 충돌 처리도 정하세요. |
| 단위 변경, 필드 분리 또는 구조 변경 | 지원하는 입력 버전별로 부작용 없는 동기 함수 `upgrade(value, fromVersion)`를 작성합니다. 의미가 불분명하면 거부합니다. 역변환이 필요하면 `downgrade(value, toVersion)`도 제공합니다. |

객체 패치는 최상위 필드만 병합합니다. 생략한 필드는 유지하고 명시적으로 `undefined`를 지정한 키는 삭제합니다. 중첩 객체는 통째로 교체하므로 유지할 내부 필드를 직접 복사하세요. 저장된 버전에서 요청한 버전으로 바꿀 때 `upgrade`는 한 번만 호출됩니다. 중간 변환이 필요하면 함수 안에서 처리하세요.

## 예전 주문을 읽고 한 번 수정하기

알파 패키지가 설치된 프로젝트에서 두 코드 블록을 순서대로 `orders.mjs`에 저장하고 Node.js 22.13 이상으로 `node orders.mjs`를 실행하세요. 예제는 임시 컬렉션의 키 하나에만 접근을 허용합니다. v1에서 모든 가격이 원화로 정의되어 있었기에 KRW를 지정할 수 있습니다.

```js
import { editRecord, preflightRollback, projectRecord } from '@langboard/app';
import { createDataContext, createMemoryStore } from '@langboard/app/host';

const v1 = { version: 1, validate: v => Number.isFinite(v?.price) };
const v2 = {
  version: 2,
  upgrade(v, fromVersion) {
    if (fromVersion !== 1 || !v1.validate(v)) throw Error('Unknown price');
    return { price: { amount: v.price, currency: 'KRW' } };
  },
  validate: v => Number.isFinite(v?.price?.amount)
    && ['KRW', 'USD'].includes(v.price.currency),
  downgrade(v, toVersion) {
    if (toVersion !== 1 || v.price.currency !== 'KRW') throw Error('Unsafe price');
    return { price: v.price.amount };
  },
};

const data = createDataContext(createMemoryStore(), {
  orgId: 'demo', appId: 'shop', userId: 'buyer', deviceId: 'lab',
  authorize: (action, d) => ['read', 'write'].includes(action)
    && d.kind === 'collection' && d.name === 'orders' && d.key === 'A',
});
const orders = data.collections('orders');
const first = await orders.set('A', { price: 1200, note: 'gift' },
  { schema: v1, expectedRevision: 0 });

const view = await orders.read('A', v2);
const stored = await orders.read('A');
console.log(view.version, stored.version, stored.revision); // 2 1 1
const saved = await editRecord(orders, 'A', v2, v => ({
  price: { ...v.price, amount: 1500 },
}));
console.log(saved.version, saved.revision, saved.value.note); // 2 2 gift
```

- **읽기** 단계에서 `version`은 데이터 형식을, `revision`은 특정 저장 시점을 구분합니다. 스키마를 지정한 읽기는 `projectRecord(first, v2)`와 같이 원래 리비전을 유지한 채 검증된 복사본을 반환합니다. 스키마 없이 다시 읽으면 저장된 v1이 나옵니다.
- **수정** 시 `editRecord`는 레코드를 다시 읽고 패치를 적용한 뒤 스키마와 방금 읽은 리비전을 `set`에 넘깁니다. 레코드가 없으면 실패합니다. 새로 만들 때는 `expectedRevision: 0`을 사용하세요. 이미 현재 버전이면 `upgrade`를 건너뛰고 기본값 적용과 검증만 수행합니다.
- **충돌 처리**가 필요한 입력 폼에서는 열어 둔 시점의 리비전과 수정 후 전체 값을 `orders.set('A', editedValue, { schema: v2, expectedRevision: view.revision })`처럼 전달하세요. 위 예제의 저장 이후 리비전 1로 쓰면 `Revision conflict`가 발생하고 저장된 리비전은 2로 유지됩니다. 최신 값을 다시 읽고 변경 내용을 비교해 충돌을 해결한 뒤 사용자의 수정을 반영하세요.

## 여러 버전이 섞인 상태에서 롤백 연습하기

미수정 주문, 수정한 주문, 외화 주문을 각각 별도의 스냅샷으로 준비합니다. 외화 주문은 검사에만 사용합니다.

```js
const usd = projectRecord({
  ...saved, value: { ...saved.value, price: { amount: 10, currency: 'USD' } },
}, v2);
console.log(preflightRollback([first, saved], v2, v1));
// { ok: true, blocked: [] }
console.log(preflightRollback([first, saved, usd], v2, v1));
// { ok: false, blocked: [2] }
```

`preflightRollback(records, current, previous)`은 이전 버전 레코드를 해당 스키마로 바로 검증합니다. 현재 버전 레코드는 현재 스키마로 읽고, 역변환 함수가 있으면 적용한 뒤 이전 스키마로 검증하고 다시 업그레이드합니다. 이때 처음 읽은 현재 값과 결과가 같아야 합니다. USD를 조용히 버리는 역변환도 이 비교에서 걸러집니다. 알 수 없는 버전, 잘못된 값, 변환 실패는 `blocked`에 입력 배열의 0부터 시작하는 인덱스로 표시됩니다.

**검사를 통과해도 저장된 레코드는 바뀌지 않습니다.** 알파 저장소는 새 버전 위에 낮은 스키마 버전을 쓰는 요청을 거부합니다. [런타임 롤백](../releases/) 전에 쓰기를 멈추고 스키마별로 현재 레코드를 모두 검사하세요. 이전 런타임이 저장된 버전을 읽을 수 없다면 현재 런타임을 유지한 채 수정 버전을 배포하거나 별도로 변환한 복사본에서 변경 내역을 대조하세요. 최신 수정 사항과 접근 권한을 확인한 뒤 쓰기를 재개합니다. 백업으로 최신 작업을 덮어쓰지 마세요.

이전 스키마와 런타임, 검증한 복구 절차를 함께 보관하세요. 로컬 저장소는 폐기 전까지만 키별 최근 32개 리비전을 유지합니다. 영구 저장소의 복구 대책은 별도로 준비하세요. 호스트에서 일괄 변환한다면 진행 위치를 기록하고 이미 변환한 레코드는 건너뛰며 매번 쓰기 전에 같은 방식으로 리비전을 확인하세요.
