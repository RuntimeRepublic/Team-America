# AMD-001: Jubilee Rebate for People 65 and Older

**Status:** Draft for team review, December 8, 2026
**Amends:** the team draft in [`../drafts/FairTax-Act-draft.md`](../drafts/FairTax-Act-draft.md), based on H.R. 25 (119th Congress)
**Depends on:** the tax ledger in the Every-Tax-Dollar bill (RuntimeRepublic/Every-Tax-Dollar)
**Work card:** TA-CWC-007

> This is a working draft for discussion, written by team members with AI help. It is not legal advice and has not been reviewed by legislative counsel. Numbers marked UNVERIFIED have not been checked against an official source.

## In plain words

Once you turn 65, you can claim back each month the FairTax you paid on last month's spending, above what your prebate already covers. The rebate covers spending up to twice the poverty line. For one person that is at most about $306 a month (UNVERIFIED, using a $15,960 poverty line). Claims run through the tax ledger: you tap your Jubilee card or phone at checkout, approve the claim on your phone, and the money comes with your next prebate. You can take it as cash or put it in your federal R72 account. The rebate is permanent.

**Why:** seniors live on fixed incomes. Most of today's seniors also paid income and payroll tax on the money they now spend. Under the FairTax as written, a retiree with little federal tax today can end up paying more (see the "Ruth" household on runtimerepublic.com/demo). This amendment fixes that for spending up to twice the poverty line.

## Amendment text

Insert the following new section in the title of the draft that covers the family consumption allowance (prebate), with the section number to be assigned:

### SEC. ___. JUBILEE REBATE FOR INDIVIDUALS AGE 65 AND OLDER.

(a) In General.--Each qualified individual is entitled to a Jubilee rebate for each month, equal to the lesser of--

(1) the tax imposed by this Act and paid on the individual's qualified purchases made during the preceding month, reduced by the individual's share of the family consumption allowance for that month; or

(2) the Jubilee cap for that month.

(b) Qualified Individual.--The term "qualified individual" means an individual who--

(1) has attained age 65 on or before the first day of the month for which the rebate is claimed; and

(2) has registered with the Social Security Administration for the Jubilee rebate.

(c) Jubilee Cap.--The Jubilee cap for a month is the product of--

(1) the sales tax rate in effect for that month; and

(2) the monthly poverty level for a household of one, as used for the family consumption allowance.

The cap covers the tax on spending between the poverty level and twice the poverty level, the part of spending not already covered by the family consumption allowance.

(d) Each Individual Separately.--The rebate and the cap apply to each qualified individual separately. Each spouse who is a qualified individual has their own cap. The rebate does not extend to any other member of the household.

(e) Qualified Purchases.--

(1) In general.--A qualified purchase is a purchase of taxable property or services for personal use by the qualified individual that is recorded on the tax ledger with the individual's identifier--

(A) at the time of sale; or

(B) within 24 hours after the sale, from the individual's own registered device.

(2) Exclusions.--The following are not qualified purchases: gift cards, prepaid cards, money orders, stored-value instruments, precious metals held as investments, and any property purchased for resale or for use in a business.

(3) Delivery.--A purchase delivered by shipment is a qualified purchase only if shipped to the individual's own address on file with the Social Security Administration.

(4) Returns.--If a qualified purchase is returned or refunded, the tax on it is removed from the month in which it was claimed or, if already paid, from the next month's rebate.

(f) Claims.--

(1) Approval.--A rebate is paid only after the qualified individual approves the claim for that month on their registered device. No rebate is paid automatically.

(2) Deadline.--A claim for a month must be approved within 12 months after the end of that month.

(3) One claim per receipt.--A receipt recorded on the tax ledger may be included in only one claim.

(g) Verification.--

(1) Tax actually received.--A rebate may be paid only on tax that the vendor has remitted and the ledger shows as received by the Treasury, matched to the receipt.

(2) Age.--The Social Security Administration confirms to the ledger only whether an identifier belongs to an individual aged 65 or older. The ledger does not store dates of birth.

(3) Death.--An identifier is closed upon the individual's death, as shown in Social Security Administration records.

(h) Unusual Months.--If an individual's qualified purchases for a month exceed 150 percent of the median of their monthly qualified purchases over the preceding 12 months, the portion of the rebate above that level is held until the individual gives a short explanation, such as a move, a medical need, or replacing a major household item. For an individual with less than 12 months of history, the median for individuals of the same household size and region is used.

(i) Payment.--

(1) Timing.--The Social Security Administration pays the rebate with the individual's next family consumption allowance payment.

(2) Destination.--At the individual's election, the rebate is paid to the individual's own account or deposited in the individual's federal Rule of 72 (R72) account. A rebate may not be paid to any other person.

(3) Ledger record.--Each payment is recorded on the tax ledger as a draw with its own address.

(j) Alerts.--The individual receives a notice on their registered device for each tagged purchase and each claim, and may name one trusted contact to receive a monthly summary.

(k) Privacy.--For the Jubilee rebate, the tax ledger records only the individual's identifier, the receipt identifier, the vendor, the date, and the amount of tax. It does not record the items purchased.

(l) Corrections and Penalties.--

(1) Self-correction.--An individual who reports an incorrect claim within 12 months after payment repays the excess with no penalty.

(2) Fraud.--Penalties apply only to organized or repeated fraud. [Penalty amounts and the reporting reward to be set; UNVERIFIED pending counsel review.]

(m) Public Reporting.--The Social Security Administration publishes each month the total Jubilee rebates paid, by State, with no information about any individual.

(n) Duration.--This section is permanent.

## Worked examples

All amounts monthly, single person, using a $15,960 annual poverty line (UNVERIFIED) and the 23% tax-inclusive rate.

| Person | Spending (tax included) | FairTax paid | Covered by prebate | Jubilee rebate | Net FairTax |
|---|---|---|---|---|---|
| Ruth, retiree | $1,636 | $376 | $306 | $71 | $0 |
| Senior at the cap | $2,660 | $612 | $306 | $306 | $0 |
| Senior spending $10,000 | $10,000 | $2,300 | $306 | $306 (cap) | $1,688 |
| Maria, age 40 | $1,525 | $351 | $306 | $0 (not 65) | $45 |

## Cost

- Upper limit (UNVERIFIED): about 60 million people aged 65 or older × $306 × 12 ≈ $220 billion a year, if every senior claimed the full cap.
- The real cost is lower: many seniors spend less than twice the poverty line, and some will not claim.
- The ledger publishes the actual amount every month, so Congress works from real numbers, not estimates.

## AGCL check

| Test | Result |
|---|---|
| Protects life, liberty and property | Yes. Keeps spending up to twice the poverty line tax-free for seniors on fixed incomes. |
| Enumerates and limits government power | Yes. Tagging is opt-in, the ledger does not see items bought, and every payment has an address. |
| Future generations | Cost is published monthly; the team should watch it as the population ages. |

## Decided

- **Couples:** each spouse who is 65 or older has their own cap (subsection (d)), not one cap per household. Confirmed by James, December 8, 2026.
- **Duration:** permanent.

## Open items

1. **Penalty amounts and the reporting reward** (subsection (l)(2)).
2. **Name in the bill text:** keep "Jubilee rebate" or use "senior rebate."
3. **Placement and section number** once the draft's numbering is final.
4. **Check the poverty line and the 65-and-older population figure** against HHS and Census sources before publishing the worked examples.
