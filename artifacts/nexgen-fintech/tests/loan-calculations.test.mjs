// Run with Node 24: node --test tests/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  amortizationCsv, calcMonthlyEmi, compareTransfer, estimateEligibility,
  formatInr, formatCompactInr, PRODUCT_META,
} from '../src/lib/loan-calculations.ts';
import { formatLoanAmount } from '../src/lib/loan-display.ts';
import { formatFileSize } from '../src/lib/loan-documents.ts';

test('EMI retains precision until display and supports zero interest', () => {
  const quote = calcMonthlyEmi(5_000_000, 8.5, 240);
  assert.equal(formatInr(quote.emi), '₹43,391');
  assert.equal(formatInr(quote.totalInterest), '₹54,13,879');
  assert.equal(quote.totalPayment, quote.emi * 240);
  assert.deepEqual(calcMonthlyEmi(1200, 0, 12), {emi: 100, totalPayment: 1200, totalInterest: 0});
  assert.equal(calcMonthlyEmi(1200, 8, 0).emi, 0);
});

test('CSV includes opening balance, full tenure and final payoff', () => {
  assert.equal(amortizationCsv(15000, 9, 3), [
    'Month,Opening Balance,EMI,Principal,Interest,Closing Balance',
    '1,15000,5075,4963,113,10037',
    '2,10037,5075,5000,75,5037',
    '3,5037,5075,5037,38,0',
  ].join('\n'));
  assert.equal(amortizationCsv(5_000_000, 8.5, 240).split('\n').length, 241);
});

test('transfer compares actual savings after fees and does not assume savings', () => {
  const transfer = compareTransfer(5_000_000, 9.5, 8.4, 240, 10_000);
  assert.equal(transfer.breakEvenMonths, 3);
  assert.equal(formatInr(transfer.netSavings), '₹8,37,520');
  assert.equal(transfer.worth, true);
  const increase = compareTransfer(5_000_000, 8.4, 9.5, 240, 10_000);
  assert.equal(increase.worth, false);
  assert.equal(increase.breakEvenMonths, null);
  assert.equal(compareTransfer(500000, 10, 10, 48, 9000).netSavings, -9000);
});

test('eligibility uses the correct assumptions for each product', () => {
  for (const [key, expected] of Object.entries({home: 6193657, lap: 5147359, business: 1233050, personal: 1820690})) {
    const assumptions = PRODUCT_META[key];
    assert.equal(estimateEligibility(125000, 15000, assumptions).maxLoan, expected);
    assert.deepEqual(estimateEligibility(10000, 10000, assumptions), {maxLoan: 0, maxEmiCapacity: 0, lenders: 0});
  }
});

test('display precision stays specific to each screen', () => {
  assert.equal(formatCompactInr(12_345_000), '₹1.23 Cr');
  assert.equal(formatLoanAmount(123456), '₹1.23L');
  assert.equal(formatLoanAmount(123456, 1), '₹1.2L');
  assert.equal(formatFileSize(1023), '1023 B');
  assert.equal(formatFileSize(1024), '1.0 KB');
  assert.equal(formatFileSize(10 * 1024 * 1024), '10.0 MB');
});
