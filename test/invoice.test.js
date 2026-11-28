'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function orderFixture(id, items, coupon) {
  return {
    id,
    date: '15/03/2022',
    customer: 'In-memory characterization fixture',
    paymentMode: 'cash',
    status: 'completed',
    items,
    coupon
  };
}

function calculateBoth(id, items, coupon) {
  const order = orderFixture(id, items, coupon);
  return {
    invoiceFigures: invoice.computeInvoiceFigures(order),
    checkoutFigures: pricing.computeTotals(items, coupon)
  };
}

test('CURRENT BEHAVIOUR: order #1001 uses the supplied 5% and 12% gstRate values without a coupon', () => {
  const items = [
    { id: 1, name: 'Rice', sku: 'STP-001', price: 200, qty: 2, hsn: '1006', gstRate: 5 },
    { id: 6, name: 'Ghee', sku: 'DRY-001', price: 500, qty: 1, hsn: '0405', gstRate: 12 }
  ];
  const { invoiceFigures, checkoutFigures } = calculateBoth(1001, items, '');

  assert.deepEqual(invoiceFigures, {
    subtotal: 900,
    discount: 0,
    tax: 80,
    cgst: 40,
    sgst: 40,
    total: 980,
    rows: [
      { name: 'Rice', sku: 'STP-001', hsn: '1006', qty: 2, price: 200, gstPercent: 5, line: 400, lineTax: 20 },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', qty: 1, price: 500, gstPercent: 12, line: 500, lineTax: 60 }
    ]
  });
  assert.equal(checkoutFigures.tax, 80);
  assert.equal(checkoutFigures.total, 980);
});

test('CURRENT BEHAVIOUR: order #1002 applies SAVE10 to subtotal before GST', () => {
  const items = [
    { id: 1, name: 'Rice', sku: 'STP-001', price: 400, qty: 1, hsn: '1006', gstRate: 5 },
    { id: 6, name: 'Ghee', sku: 'DRY-001', price: 600, qty: 1, hsn: '0405', gstRate: 12 }
  ];
  const { invoiceFigures, checkoutFigures } = calculateBoth(1002, items, 'SAVE10');

  assert.deepEqual(invoiceFigures, {
    subtotal: 1000,
    discount: 100,
    tax: 82.8,
    cgst: 41.4,
    sgst: 41.4,
    total: 982.8,
    rows: [
      { name: 'Rice', sku: 'STP-001', hsn: '1006', qty: 1, price: 400, gstPercent: 5, line: 400, lineTax: 18 },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', qty: 1, price: 600, gstPercent: 12, line: 600, lineTax: 64.8 }
    ]
  });
  assert.equal(invoiceFigures.discount, checkoutFigures.discount);
  assert.equal(invoiceFigures.tax, checkoutFigures.tax);
  assert.equal(invoiceFigures.total, checkoutFigures.total);
});

test('CURRENT BEHAVIOUR: order #1004 enforces SAVE10 maximum discount on subtotal ₹2,240', () => {
  const items = [
    { id: 1, name: 'Rice', sku: 'STP-001', price: 1000, qty: 1, hsn: '1006', gstRate: 5 },
    { id: 6, name: 'Ghee', sku: 'DRY-001', price: 1240, qty: 1, hsn: '0405', gstRate: 12 }
  ];
  const { invoiceFigures, checkoutFigures } = calculateBoth(1004, items, 'SAVE10');

  assert.deepEqual(invoiceFigures, {
    subtotal: 2240,
    discount: 150,
    tax: 185.49,
    cgst: 92.75,
    sgst: 92.74,
    total: 2275.49,
    rows: [
      { name: 'Rice', sku: 'STP-001', hsn: '1006', qty: 1, price: 1000, gstPercent: 5, line: 1000, lineTax: 46.65 },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', qty: 1, price: 1240, gstPercent: 12, line: 1240, lineTax: 138.84 }
    ]
  });
  assert.equal(invoiceFigures.discount, checkoutFigures.discount);
  assert.equal(invoiceFigures.tax, checkoutFigures.tax);
  assert.equal(invoiceFigures.total, checkoutFigures.total);
});

test('CURRENT BEHAVIOUR: order #1008 with only 18% items and no coupon matches checkout totals', () => {
  const items = [
    { id: 8, name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', price: 140, qty: 1, hsn: '0902', gstRate: 18 },
    { id: 12, name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', price: 180, qty: 2, hsn: '2106', gstRate: 18 }
  ];
  const { invoiceFigures, checkoutFigures } = calculateBoth(1008, items, '');

  assert.deepEqual(invoiceFigures, {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590,
    rows: [
      { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, lineTax: 25.2 },
      { name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', hsn: '2106', qty: 2, price: 180, gstPercent: 18, line: 360, lineTax: 64.8 }
    ]
  });
  assert.equal(checkoutFigures.tax, 90);
  assert.equal(checkoutFigures.total, 590);
});

test('invoice matches checkout HSN slabs and capped SAVE10 discount before tax', () => {
  const items = [
    { id: 1, name: 'Rice', sku: 'STP-001', price: 1000, qty: 1, hsn: '1006' },
    { id: 6, name: 'Ghee', sku: 'DRY-001', price: 1240, qty: 1, hsn: '0405' }
  ];
  const { order, invoiceFigures, checkoutFigures } = calculateBoth(1004, items, 'SAVE10');

  assert.deepEqual(invoiceFigures, {
    subtotal: 2240,
    discount: 150,
    tax: 185.49,
    cgst: 92.75,
    sgst: 92.74,
    total: 2275.49,
    rows: [
      { name: 'Rice', sku: 'STP-001', hsn: '1006', qty: 1, price: 1000, gstPercent: 5, line: 1000, lineTax: 46.65 },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', qty: 1, price: 1240, gstPercent: 12, line: 1240, lineTax: 138.84 }
    ]
  });
  assert.equal(invoiceFigures.subtotal, checkoutFigures.subtotal);
  assert.equal(invoiceFigures.discount, checkoutFigures.discount);
  assert.equal(invoiceFigures.tax, checkoutFigures.tax);
  assert.equal(invoiceFigures.cgst, checkoutFigures.cgst);
  assert.equal(invoiceFigures.sgst, checkoutFigures.sgst);
  assert.equal(invoiceFigures.total, checkoutFigures.total);
  assert.deepEqual(invoiceFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax })),
    checkoutFigures.lines.map(({ gstPercent, tax }) => ({ gstPercent, lineTax: tax })));

  const html = invoice.render({ ...order, total: checkoutFigures.total });
  assert.match(html, /₹46\\.65/);
  assert.match(html, /₹138\\.84/);
  assert.match(html, /₹2275\\.49/);
});
