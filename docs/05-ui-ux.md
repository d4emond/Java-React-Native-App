# 5. Interface and navigation

## 5.1 Navigation map

```mermaid
flowchart TD
    Login[Нэвтрэх] --> Tabs
    subgraph Tabs["Доод цэс"]
        T1[🏠 Тойм]
        T2[💊 Эмүүд]
        T3[🛒 Борлуулалт]
        T4[📦 Нөөц]
        T5[☰ Бусад]
    end
    T2 --> M1[Эмийн дэлгэрэнгүй] --> M2[Эм нэмэх / засах]
    M1 --> I2
    T3 --> C1[Сагс] --> C2[Төлбөр тооцоо] --> C3[Баримт]
    C1 --> RX[Жорын маягт]
    T4 --> I1[Цувралын жагсаалт] --> I2[Цувралын дэлгэрэнгүй ба хөдөлгөөний түүх]
    T4 --> I3[Нөөц хүлээн авах]
    I2 --> I4[Тохируулах / актлах]
    T5 --> O1[Захиалгууд] --> O2[Захиалгын дэлгэрэнгүй] --> O3[Буцаалт]
    T5 --> CU[Үйлчлүүлэгчид] --> CU2[Үйлчлүүлэгчийн дэлгэрэнгүй + захиалга]
    T5 --> SU[Нийлүүлэгчид]
    T5 --> RP[Тайлан]
    T5 --> US[Ажилтнуудын бүртгэл]
    T5 --> ST[Тохиргоо]
    T5 --> SQL[SQL консол: зөвхөн администратор]
```

The same five tabs appear in a bottom bar on phones and a sidebar on wider screens. Less frequent screens go under **More**.

## 5.2 Screen specifications

Every input field, rule and output, with screenshots, is in [chapter 9](09-screen-io-design.md).

### Login
- Sign in with a username and password. The password field has a show/hide control.
- On a fresh database, the form creates the first administrator.
- With demo mode enabled, **Use a sample account** opens the sample workspace as an administrator, pharmacist or cashier.
- On wide screens, an illustrated capsule panel and short description sit beside the form. The artwork gently drifts once, then settles. On phones, the form follows the app bar.

### Dashboard
- The heading shows the date alongside shortcuts to a new sale, medicine search, and stock receipt for staff who can receive stock.
- **Net sales, last 7 days** is a column chart with the week's total and the change from the week before. Hover or tap a column to read its day.
- A banner with the pharmacy name greets the staff member; labeled sections separate today's metrics from activity and inventory.
- Four cards show net sales and order count for the day, sellable units, and stock value at cost.
- **Needs attention** opens the relevant expired, expiring or low-stock filter. On phones this panel appears above recent sales.
- The wider layout pairs recent sales and low stock with the attention queue and batch expiry list.

### Medicines (catalogue)
- Search bar (brand, generic name, barcode) + filter chips: category, *Rx only*, *Low stock*, *Out of stock*, *Inactive*.
- Row: brand + strength, generic name, price, stock badge (green / amber "low" / red "out"), **Rx** badge.
- **+ Add** (Admin, Pharmacist). Detail screen shows batches, total stock, last sold.

### Sell (point of sale)
```
┌──────────────────────────────┐
│ 🔍 Search medicine…          │
│ Panadol 500mg     2,500₮  [+]│
│ Amoxil 500mg Rx   8,900₮  [+]│
├──── Cart (3) ────────────────┤
│ Panadol 500mg   [-] 2 [+]  5,000│
│ Vit C 1000mg    [-] 1 [+] 12,000│
│ Customer: Walk-in  ▾         │
│ Discount: 0₮                 │
│ TOTAL               17,000₮  │
│ [ Save ]   [  Checkout  ]    │
└──────────────────────────────┘
```
- `+` disabled when no sellable stock; quantity can't exceed sellable stock.
- Rx item opens the prescription form first (pharmacist only).
- Category chips under the search field narrow the list.
- Checkout sheet: payment method (Cash / Card / QPay / Other) → **Confirm**. For cash, entering the amount received shows the change to give back.
- Receipt: pharmacy name, order number, date, cashier, lines, total, payment method, footer. **New sale** button.

### Inventory
- Segments: **Batches** / **Movement log**; filter chips: All, Sellable, Near expiry, Expired, Quarantined, Empty.
- Row: medicine, batch no., remaining / received, expiry date with coloured chip, supplier.
- **Receive stock** (form from activity diagram A).
- **Add medicine** from the medicine dropdown in Receive stock (same form as Medicines); once saved it is selected.
- Batch detail: movement timeline (+40 RECEIPT, −3 SALE PC-…-0007, −1 ADJUSTMENT "count"), buttons **Adjust**, **Write off**, **Quarantine**.

### Orders
- Filters: date range, status, staff. Row: order number, time, customer, items count, total, status chip.
- Detail: lines with batches used, payment, totals, refunds. **Refund** (Pharmacist/Admin), **Cancel** (pending only), **Resume** (pending only).

### Customers
- Search by name/phone, **+ Add**. Detail: contact info, order count, total spent, order list.

### Reports
- Report picker + date range chips (Today, 7, 30, 90 days, 1 year) (see [chapter 7](07-reports.md)). Each report shows a table; sales, profit, best sellers, categories, stock value and customers also have a chart.

### Settings & More
- Settings: pharmacy name, expiry warning days, default min stock, auto-lock.
- Backup: a note that backups are managed in the Turso dashboard.
- Staff accounts (Admin): list, add, change role, deactivate, reset password.
- About: version, schema version, data counts.

## 5.3 Design system

| Element | Guideline |
| --- | --- |
| Colours | Navy (`#141D38`) anchors the sidebar and illustrated panels. Electric blue (`#4355DB`) highlights actions on cool white surfaces, and lime (`#D6F68A`) highlights the active navigation and sales card. Dark mode uses ink surfaces and a lighter blue accent. Violet marks prescription-only medicines, green means healthy stock, amber flags low stock or approaching expiry, and red flags expired or out-of-stock items. Shared colours live in `src/theme.tsx`. |
| Typography | IBM Plex Sans (400/500/600/700): unmistakable I/l/1 and 0/O for drug names and lot numbers, Mongolian Cyrillic and the ₮ sign, tabular figures. 24 pt titles, 15 pt body, 13 pt captions, sentence-case headings; numbers right-aligned |
| Touch | Minimum 44 × 44 pt targets, 8 pt spacing grid, primary action at bottom within thumb reach |
| Feedback | Toast for success, inline red text for field errors, confirmation dialog for destructive actions |
| Empty states | Explain and offer the action, e.g. "No batches yet — **Receive stock**" |
| Accessibility | Labels on icon buttons, don't use colour alone (add text: "Expired"), support system font scaling and dark mode |
| Money | `12,500₮`; never show decimals |
| Dates | Written per language (`Oct 28, 2026` / `2026 оны 10-р сарын 28`); form input stays `YYYY-MM-DD`. Helper text: "in 23 days" / "3 days ago" |
| Language | Mongolian (default) and English, switchable at any time; stored data is never translated |
| Theme | Light and dark; follows the device until the user chooses, then the choice is remembered |
| Navigation | Bottom tabs on phones, a scrollable side rail and workspace breadcrumb from 900 px wide; one icon family (Ionicons outline). The shared-workspace information card appears only when there is sufficient vertical space. |
| Motion | Controls react in 140–320 ms: sheets rise, highlights slide, cards arrive in sequence, buttons lift on hover, and presses get a small spring. The capsule illustration drifts for 3.6 seconds on mount, then stops. Nothing loops except loading skeletons. With *reduce motion* on, only short fades remain. Timings live in `src/components/motion.tsx`. |
