# 4. System Diagrams

The context and processing diagrams are images (SVG and PNG in [`diagrams/`](diagrams)). The others are
Mermaid, so GitHub renders them; paste one into mermaid.live to export it.

## 4.1 Use case diagram

```mermaid
flowchart LR
    Admin(["👤 Администратор"])
    Pharm(["👤 Эм зүйч"])
    Cash(["👤 Кассчин"])

    subgraph PharmaCare["PharmaCare апп"]
        UC1([Нэвтрэх / гарах])
        UC2([Тойм харах])
        UC3([Эм хайх])
        UC4([Үйлчлүүлэгч удирдах])
        UC5([Борлуулалт хийх / төлбөр тооцоо])
        UC6([Захиалгын түүх харах])
        UC7([Жор баталгаажуулах])
        UC8([Цуврал хүлээн авах])
        UC9([Нөөц тохируулах / актлах])
        UC10([Захиалга буцаах])
        UC11([Эм ба ангилал удирдах])
        UC12([Нийлүүлэгч удирдах])
        UC13([Тайлан харах])
        UC14([Ажилтны бүртгэл удирдах])
        UC15([Тохиргоо өөрчлөх])
    end

    Cash --- UC1 & UC2 & UC3 & UC4 & UC5 & UC6
    Pharm --- UC7 & UC8 & UC9 & UC10 & UC11 & UC12 & UC13
    Admin --- UC14 & UC15

    UC5 -. "«include»" .-> UC3
    UC5 -. "«extend» жортой эм" .-> UC7
    UC8 -. "«include»" .-> UC12
```

**Generalisation (inheritance) between actors:** a Pharmacist can do everything a Cashier can, and an
Administrator can do everything a Pharmacist can. In a UML tool, draw this as hollow-triangle arrows
*Pharmacist → Cashier* and *Administrator → Pharmacist*; the diagram above links each actor only to the use cases
it adds.

## 4.2 Context diagram (DFD level 0)

![Context diagram: PharmaCare and its six external entities](diagrams/context-diagram.svg)

[SVG](diagrams/context-diagram.svg) · [PNG](diagrams/context-diagram.png)

## 4.3 Processing diagram (DFD level 1)

![Processing diagram: seven processes with their inputs, outputs and data stores](diagrams/processing-diagram.svg)

[SVG](diagrams/processing-diagram.svg) · [PNG](diagrams/processing-diagram.png)

### Process 4.0 in detail

The most important process, followed from input to output.

![Sale processing across staff, app, server and database](diagrams/sale-processing.svg)

[SVG](diagrams/sale-processing.svg) · [PNG](diagrams/sale-processing.png)

What each screen takes in and shows is in [chapter 9](09-screen-io-design.md).

## 4.4 Activity diagrams

### A. Receive a new batch

```mermaid
flowchart TD
    A([Эхлэл]) --> B[Нөөц → Хүлээн авах хэсгийг нээх]
    B --> C[Эм сонгох]
    C --> D[Нийлүүлэгч сонгож, цувралын дугаар, тоо,<br/>худалдан авсан үнэ, дуусах огноо оруулах]
    D --> E{Зөв үү?<br/>тоо > 0, үнэ ≥ 0,<br/>дуусах огноо > өнөөдөр,<br/>цувралын дугаар давхардаагүй}
    E -- Үгүй --> F[Талбарын алдааг харуулах] --> D
    E -- Тийм --> G[[BEGIN TRANSACTION]]
    G --> H[medicine_batches мөр нэмэх<br/>үлдэгдэл = 0]
    H --> I[stock_movements RECEIPT +тоо нэмэх<br/>триггер үлдэгдэл = тоо болгоно]
    I --> J[[COMMIT]]
    J --> K[Нөөц ба анхааруулгыг шинэчлэх]
    K --> L([Төгсгөл])
```

### B. Checkout (process a sale)

```mermaid
flowchart TD
    A([Эхлэл]) --> B[Эм хайж сагсанд нэмэх]
    B --> C{Жортой эм үү?}
    C -- Тийм --> D{Эм зүйч нэвтэрсэн<br/>эсвэл зөвшөөрсөн үү?}
    D -- Үгүй --> E[Эмийг хориглож, эм зүйч дуудах] --> B
    D -- Тийм --> F[Жор бүртгэх / сонгох] --> G
    C -- Үгүй --> G[Тоо оруулах]
    G --> H{Өөр эм байна уу?}
    H -- Тийм --> B
    H -- Үгүй --> I[Сонголтоор: үйлчлүүлэгч, хөнгөлөлт]
    I --> J[Төлбөрийн хэлбэр сонгох → Баталгаажуулах]
    J --> K[[BEGIN TRANSACTION]]
    K --> L{Мөр бүрд: зарах боломжтой<br/>үлдэгдэл ≥ тоо?}
    L -- Үгүй --> M[[ROLLBACK]] --> N[Аль эм дутууг харуулах] --> G
    L -- Тийм --> O[orders + order_items<br/>одоогийн үнээр нэмэх]
    O --> P[FEFO-оор цуврал хуваарилах:<br/>эрт дуусахыг түрүүлж]
    P --> Q[SALE хөдөлгөөн нэмэх<br/>триггер quantity_remaining-ийг хасна]
    Q --> R[Нийт дүн, COMPLETED, PAID төлөв тавих]
    R --> S[[COMMIT]]
    S --> T[Баримт харуулах]
    T --> U([Төгсгөл])
```

### C. Refund

```mermaid
flowchart TD
    A([Эхлэл]) --> B[Дууссан захиалгыг нээх]
    B --> C[Буцаах мөр, тоо, шалтгааныг сонгох]
    C --> D{тоо ≤ зарсан − өмнө буцаасан?}
    D -- Үгүй --> E[Алдаа харуулах] --> C
    D -- Тийм --> F[Буцаасан эмийг дахин зарах эсэхийг тэмдэглэх]
    F --> G[[BEGIN TRANSACTION]]
    G --> H[Анхны цувралд RETURN +тоо<br/>сүүлд хуваарилснаас эхэлнэ]
    H --> I{Дахин зарах уу?}
    I -- Үгүй --> J[WRITE_OFF −тоо, шалтгаантай]
    I -- Тийм --> K
    J --> K[quantity_returned, refunded_amount,<br/>payment_status шинэчлэх]
    K --> L{Бүгдийг буцаасан уу?}
    L -- Тийм --> M[төлөв = REFUNDED]
    L -- Үгүй --> N[төлөв COMPLETED хэвээр]
    M & N --> O[[COMMIT]] --> P([Төгсгөл])
```

### D. Daily expiry check

```mermaid
flowchart TD
    A([Апп нээгдэх / тойм шинэчлэгдэх]) --> B[Үлдэгдэлтэй идэвхтэй цувралуудыг унших]
    B --> C{expiry_date < өнөөдөр?}
    C -- Тийм --> D[EXPIRED гэж тэмдэглэх:<br/>борлуулалтаас хасах, улаан анхааруулга]
    C -- Үгүй --> E{дуусах огноо ≤ өнөөдөр + анхааруулах хоног?}
    E -- Тийм --> F[NEAR EXPIRY гэж тэмдэглэх: шар анхааруулга]
    E -- Үгүй --> G[Хэвийн]
    D --> H[Эм зүйч актлах<br/>WRITE_OFF хөдөлгөөн]
```

## 4.5 Sequence diagram — checkout

```mermaid
sequenceDiagram
    actor C as Кассчин
    participant UI as SellScreen
    participant S as services/sales.ts
    participant R as runInTransaction
    participant DB as SQLite

    C->>UI: "Борлуулалт батлах" дарах
    UI->>S: checkout(сагс, үйлчлүүлэгч, төлбөр, хөнгөлөлт)
    S->>S: эрх болон жортой эмийн жорыг шалгах
    S->>R: runInTransaction()
    R->>DB: BEGIN
    loop сагсны мөр бүр
        R->>DB: SELECT sellable batches ORDER BY expiry_date
        DB-->>R: цувралууд
        alt үлдэгдэл хүрэлцэхгүй
            R->>DB: ROLLBACK
            R-->>S: InsufficientStock(medicine)
            S-->>UI: алдаа
            UI-->>C: "Амоксициллин ердөө 4 үлдсэн"
        end
    end
    R->>DB: INSERT orders (PENDING), order_items
    R->>DB: INSERT stock_movements (SALE, −n)
    Note over DB: trg_movement_apply триггер:<br/>quantity_remaining −= n
    R->>DB: UPDATE orders SET нийт дүн, COMPLETED, PAID
    Note over DB: trg_orders_status триггер мөр,<br/>нийт дүн, хуваарилалтыг шалгана
    R->>DB: COMMIT
    R-->>S: order_id
    S-->>UI: баримтын мэдээлэл
    UI-->>C: Баримт
```

## 4.6 State diagrams

### Order

```mermaid
stateDiagram-v2
    [*] --> PENDING : сагс хадгалсан
    [*] --> COMPLETED : төлбөр тооцоо (төлсөн)
    PENDING --> COMPLETED : төлбөр тооцоо (нөөц хасагдсан)
    PENDING --> CANCELLED : цуцлах (нөөц өөрчлөгдөхгүй)
    COMPLETED --> COMPLETED : хэсэгчилсэн буцаалт
    COMPLETED --> REFUNDED : бүрэн буцаалт (нөөц буцсан)
    CANCELLED --> [*]
    REFUNDED --> [*]
```

Stock is deducted **only** on the transition into `COMPLETED`, so it can't be deducted twice (BR-07). A `PENDING`
order holds no stock.

### Batch (derived state)

```mermaid
stateDiagram-v2
    [*] --> SELLABLE : хүлээн авсан
    SELLABLE --> NEAR_EXPIRY : анхааруулах хугацаанд орсон
    NEAR_EXPIRY --> EXPIRED : дуусах огноо өнгөрсөн
    SELLABLE --> DEPLETED : үлдэгдэл = 0
    NEAR_EXPIRY --> DEPLETED : үлдэгдэл = 0
    DEPLETED --> SELLABLE : буцаалт / нэмэх тохируулга
    SELLABLE --> QUARANTINED : татан авалт / тусгаарлалт
    NEAR_EXPIRY --> QUARANTINED : татан авалт / тусгаарлалт
    QUARANTINED --> SELLABLE : чөлөөлсөн
    EXPIRED --> DEPLETED : акталсан
```

## 4.7 Software architecture

```mermaid
flowchart TB
    subgraph P["Төхөөрөмж: src/screens, src/components"]
        S1[Тойм] --- S2[Эмүүд] --- S3[Нөөц] --- S4[Борлуулалт / Захиалга] --- S5[Үйлчлүүлэгчид] --- S6[Тайлан] --- S7[Тохиргоо]
    end
    API["POST /api/rpc<br/>сессийн токен ба эрхийг шалгана"]
    subgraph B["Сервер: src/services"]
        B1[Бүртгэл ба эрх] --- B2[Төлбөр тооцоо / FEFO] --- B3[Нөөц хүлээн авах ба тохируулах] --- B4[Буцаалт]
    end
    subgraph D["Сервер: src/db"]
        D1[Схем, триггер, view] --- D2[Унших асуулга ба тайлан<br/>параметртэй SQL] --- D3[Транзакц]
    end
    DB[("Turso (libSQL) өгөгдлийн сан<br/>бүх төхөөрөмжид нэг")]
    P -- HTTPS --> API --> B --> D --> DB
```

| Layer | Responsibility | Must not |
| --- | --- | --- |
| Presentation | Forms, lists, navigation, showing errors | Write SQL or decide business rules |
| Business logic | Permissions, FEFO, totals, Rx check, state transitions | Know about UI components |
| Data access | SQL, transactions, migrations | Contain UI text |
| Database | Constraints as the last line of defence | — |

### Technology choices

| Component | Choice | Notes |
| --- | --- | --- |
| Framework | **Expo (React Native)**, SDK 58 | One code base for Android, iOS and the web |
| Language | TypeScript | |
| Database | **Turso (libSQL)** through `@libsql/client` | `server/libsqlDb.ts` gives it the same async API as `expo-sqlite`; versioned migrations in `src/db/migrations.impl.ts` |
| Server | One **Vercel** function, `api/rpc.ts` | Checks the sign-in token and role, then runs the service |
| Navigation | Custom bottom tabs + a "More" menu; move to **Expo Router** if more screens are added | — |
| Password hashing | PBKDF2-HMAC-SHA256 in plain TypeScript (`src/services/password.ts`) | No native module needed; verified against Node's crypto |
| Tests | Node's test runner against the real schema and services, on `node:sqlite` and a local libSQL file (`npm test`) | 70 automated tests |

### Transactions

Transactions run on the server, next to the database. `server/libsqlDb.ts` opens a libSQL write transaction for each
checkout, refund or stock change and rolls it back if any step fails, so two devices selling the same batch cannot
oversell it. Within one server instance, `src/db/transaction.ts` also queues writes so that two can never interleave.
