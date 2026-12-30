# 9. Screen design: input and output

What each screen takes in, what the system does with it, and what it shows back. The process numbers match the
[processing diagram](04-system-diagrams.md#43-processing-diagram-dfd-level-1). Screenshots are the running app with
sample records.

| Screen | Process | Main input | Main output | Who |
| --- | --- | --- | --- | --- |
| [Sign in](#91-sign-in) | 1.0 | Username, password | Session and role | All staff |
| [Overview](#92-overview) | 6.0 | None (opens by itself) | Today's figures, 7-day sales, alerts | All staff; cashiers see their own sales |
| [Medicines](#93-medicines) | 2.0 | Search, filters, medicine form | Catalogue with stock | All view; pharmacist and administrator edit |
| [Sell and checkout](#94-sell-and-checkout) | 4.0 | Cart, prescription, payment | Order and receipt | All staff; prescription items need a pharmacist |
| [Inventory](#95-inventory) | 3.0 | Delivery, count correction | Batches, movement log | All view; pharmacist and administrator change |
| [Orders and refunds](#96-orders-and-refunds) | 5.0 | Returned quantities, reason | Refund and new order status | Pharmacist and administrator refund |
| [Reports](#97-reports) | 6.0 | Report, period | Summary, chart, table | Pharmacist and administrator; profit is administrator only |
| [Customers, suppliers, categories](#98-customers-suppliers-and-categories) | 2.0 | Contact and category forms | Lists | See each table |
| [Staff accounts and settings](#99-staff-accounts-and-settings) | 7.0 | Account form, settings | Account list, new defaults | Administrator |

**Rules shared by every form.** Money is a whole number of tögrög from 0 to 10,000,000 (`12,500`, `12 500` and `12500`
are all accepted). Dates are typed as `YYYY-MM-DD`. The server checks every field again. A wrong field turns red with the
reason below it, and nothing is saved until all fields are right.

## 9.1 Sign in

![Sign-in screen](screenshots/io/sign-in.png)

| Input | Control | Required | Rule |
| --- | --- | --- | --- |
| Username | Text | Yes | Must belong to an active account |
| Password | Hidden text with show/hide | Yes | Compared with the stored salted hash |
| Full name | Text | First run only | 2 to 100 characters; creates the first administrator |

| Output | When |
| --- | --- |
| Overview screen, with the staff member's name and role in the sidebar | Correct details |
| One message for a wrong username or password, so neither is revealed | Wrong details |
| "Deactivated" message | The account was switched off |

## 9.2 Overview

![Overview with today's figures, the 7-day sales chart and alerts](screenshots/io/overview.png)

<img src="screenshots/mobile-overview.png" alt="Overview on a phone, with a day's sales read out from the chart" width="260">

**Input:** none. Buttons lead to **New sale**, **Find a medicine** and **Receive stock**; each alert opens the matching filtered list.

| Output | Format | Source |
| --- | --- | --- |
| Net sales today, orders today, average sale | Money, number | `orders`, less refunds |
| Sellable units, stock value at cost | Number, money | `medicine_batches` |
| Net sales, last 7 days, and the change from the 7 days before | Column chart, percentage | `orders` by day |
| Needs attention | Counts of expired, expiring and low-stock items | Batch and stock views |
| Recent sales, low stock, expiring batches | Lists of 6, 8 and 8 rows | `orders`, `medicines`, `medicine_batches` |

## 9.3 Medicines

![Medicine catalogue](screenshots/io/medicines.png)

**Input:** search by brand, generic name or barcode; category; filter (all, low, out of stock, prescription, inactive).
**Output:** name, form, unit, category, sellable stock with a level bar, price, and an **Rx** mark. Selecting a row shows its details and batches.

![Add medicine form showing field errors](screenshots/io/medicine-form.png)

| Input | Control | Required | Rule |
| --- | --- | --- | --- |
| Brand name, generic name | Text | Yes | Up to 100 characters |
| Category | List | Yes | An active category; administrators can type a new one to add it |
| Strength | Text | No | Up to 30 characters |
| Dosage form | List | Yes | One of 13 forms, such as tablet or syrup |
| Unit sold | Text | Yes | Up to 30 characters, such as "box of 20" |
| Selling price | Number | Yes | Money rule above |
| Min. stock level | Number | Yes | 0 to 100,000; starts at the default from Settings |
| Barcode | Number | No | 8 to 14 digits |
| Prescription only | Switch | No | On: a pharmacist must record a prescription at sale |

**Output after saving:** the medicine appears in the catalogue with zero stock. A new price applies to later sales only.

## 9.4 Sell and checkout

![Sell screen with category filters and cart](screenshots/io/sell.png)

| Input | Control | Rule |
| --- | --- | --- |
| Search or barcode, category | Text, filter chips | Narrows the list |
| Add, − and + | Buttons | Quantity stays between 1 and the sellable stock |

**Output:** price, stock left after the cart, quantity in the cart, line totals and subtotal.

### Prescription form

Opens when a prescription-only medicine is added. A cashier is told to ask a pharmacist.

![Prescription form](screenshots/io/prescription.png)

| Input | Required | Rule |
| --- | --- | --- |
| Patient name, prescriber | Yes | 2 to 100 characters |
| Prescription number | No | Up to 40 characters |
| Issue date | Yes | Not in the future; starts as today |

**Output:** a saved prescription linked to the cart line, with the signed-in pharmacist recorded as the person who checked it.

### Checkout

![Checkout form with cash received and change](screenshots/io/checkout.png)

| Input | Control | Required | Rule |
| --- | --- | --- | --- |
| Customer | List | No | Walk-in unless chosen |
| Discount | Number | No | Not above the subtotal; cashiers up to 10% |
| Payment method | Chips | Yes | Cash, card, QPay or other |
| Cash received | Number and quick amounts | No | Cash only; at least the total. Used to work out change and not stored |

**Output on the form:** item lines, subtotal, discount, total and change.

### Receipt

![Receipt after a completed sale](screenshots/io/receipt.png)

**Output:** pharmacy name, order number (`PC-YYYYMMDD-NNNN`), time, staff member, customer, items, subtotal, discount, amount
paid and method, cash received, change, and footer text. Stock drops at the same moment, earliest expiry first. If stock ran
out in the meantime, the form shows how many are left and nothing is saved.

## 9.5 Inventory

![Batch list with state, expiry and remaining stock](screenshots/io/inventory.png)

**Input:** batches or movement log; search by medicine or batch; state filter.
**Output:** batch, supplier, state, expiry date, and remaining out of received with a level bar.

### Receive stock

![Receive stock form](screenshots/io/receive-stock.png)

| Input | Control | Required | Rule |
| --- | --- | --- | --- |
| Medicine | List | Yes | An active medicine |
| Supplier | List | No | "No supplier" is for opening stock |
| Batch / lot number | Text | Yes | Up to 40 characters, saved in capitals; not already used for this medicine |
| Quantity | Number | Yes | 1 to 1,000,000 |
| Cost per unit | Number | Yes | Money rule above; a warning appears if it is above the selling price |
| Expiry date | Date | Yes | After today |
| Received date | Date | Yes | Not in the future; starts as today |

**Output:** a new batch and a RECEIPT line in the movement log.

### Batch details, adjust and write off

| Batch details | Adjust stock |
| --- | --- |
| ![Batch details and movement history](screenshots/io/batch-detail.png) | ![Adjust stock form](screenshots/io/adjust-stock.png) |

| Input | Required | Rule |
| --- | --- | --- |
| Change (adjust) | Yes | Not zero; the result must stay between 0 and the quantity received |
| Quantity (write off) | Yes | 1 up to what is left |
| Reason | Yes | 3 to 200 characters |

**Output:** a new movement line with time, staff member and reason. Earlier lines are never edited. **Quarantine** stops a batch from being sold.

## 9.6 Orders and refunds

![Order list](screenshots/io/orders.png)

**Input:** order number or customer, period, status. **Output:** order, time, customer, items, staff member, amount after refunds, status.

![Refund form](screenshots/io/refund.png)

| Input | Control | Required | Rule |
| --- | --- | --- | --- |
| Quantity per item | Number | At least one item | Not more than sold less already returned |
| Reason | Text | Yes | At least 3 characters |
| Put back on the shelf | Switch | Yes | Off: the returned items are written off |

**Output:** refund amount (discount shared in proportion), status **Partly refunded** or **Refunded**, and stock returned to the original batches.

## 9.7 Reports

| Over time | Ranked |
| --- | --- |
| ![Sales by day with a column chart](screenshots/io/reports.png) | ![Best-selling medicines with bars](screenshots/io/reports-ranking.png) |

**Input:** one of 11 reports, and a period (today, 7, 30 or 90 days, 1 year) for reports that use one.

| Output | Shown for |
| --- | --- |
| Summary line | Sales by day, expiry, stock value, losses, profit |
| Column chart by day, week or month, depending on the period | Sales by day, profit |
| Bar chart of the top 8 | Best sellers, sales by category, stock value, customers |
| Full table | Every report |

Definitions of each figure are in [chapter 7](07-reports.md).

## 9.8 Customers, suppliers and categories

![Customer form](screenshots/io/customer-form.png)

| Form | Input | Rule | Who |
| --- | --- | --- | --- |
| Customer | Full name (required), phone, email, notes | Name 2 to 100 characters; phone 6 to 20 digits and `+ - ( )`; valid email | All staff |
| Supplier | Name (required), contact person, phone, email, address | Same phone and email rules | Pharmacist, administrator |
| Category | Name (required), description | Name 2 to 50 characters | Administrator |

**Output:** customers with order count, total spent and last visit; suppliers with batch count; categories with medicine count.

## 9.9 Staff accounts and settings

| Staff account | Settings |
| --- | --- |
| ![Staff account form](screenshots/io/staff-form.png) | ![Settings](screenshots/io/settings.png) |

| Input | Required | Rule |
| --- | --- | --- |
| Full name | Yes | 2 to 100 characters |
| Username | Yes | 3 to 30 letters, digits, `.` or `_`; not already used; fixed after creation |
| Role | Yes | Administrator, pharmacist or cashier |
| Password | Yes for a new account | At least 8 characters with a letter and a digit |
| Pharmacy name, receipt footer | Yes | 1 to 100 characters |
| Near-expiry warning | Yes | 1 to 365 days |
| Default minimum stock | Yes | 0 to 100,000 |
| Auto-lock | Yes | 1 to 240 minutes |

**Output:** account list with role and last sign-in. Settings change the receipt, the expiry alerts, the default for new medicines and the lock timer.
Language and theme belong to the device, and any staff member can change them.
