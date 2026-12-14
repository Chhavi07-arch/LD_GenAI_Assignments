import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lookup, makeTools as universityTools } from '../04-university-helpdesk/index.js';
import { total, breakdown, categoryTotal, budgetStatus, makeTools as expenseTools } from '../05-expense-assistant/index.js';
import { findProducts, filterProducts, bundlePrice, makeInternalTools } from '../06-shopping-advisor/index.js';
import { finalAgentText, messageText, assertSearchEvidence } from '../../shared/ai.js';
import { AIMessage, ToolMessage } from '@langchain/core/messages';

test('university: normalize aliases and preserve scholarship qualification', () => {
  assert.match(lookup(' EXAMS ').information, /December 15/);
  assert.match(lookup('scholarship').information, /eligible to apply/);
  assert.equal(lookup('hostel Wi-Fi password').found, false);
  assert.equal(lookup('__proto__').found, false);
});
test('university tool validates types and executes actual lookup', async () => {
  const [tool] = universityTools();
  assert.match(await tool.invoke({ topic: 'library' }), /8 AM to 10 PM/);
  await assert.rejects(() => tool.invoke({ topic: 5 }));
});
test('expenses: all reference totals, empty data and unknown category', () => {
  assert.equal(total(), 13500);
  assert.deepEqual(breakdown(), { food: 2200, travel: 1800, shopping: 5500, entertainment: 2200, utilities: 1800 });
  assert.equal(categoryTotal(' FOOD ').total, 2200);
  assert.equal(categoryTotal('rent').found, false);
  assert.equal(total([]), 0);
});
test('expenses: exact remaining, proposed purchase and exceeded budget', () => {
  assert.equal(budgetStatus().remaining, 6500);
  assert.equal(budgetStatus(8000).overBudgetBy, 1500);
  assert.equal(budgetStatus(6500).affordable, true);
  assert.equal(budgetStatus(undefined, [{ amount: 25000 }]).remaining, -5000);
});
test('all four expense tools execute and validate proposed amount', async () => {
  const tools = expenseTools();
  const inputs = [{}, { category: 'food' }, {}, { proposedAmount: 8000 }];
  for (let i = 0; i < tools.length; i++) assert.ok(JSON.parse(await tools[i].invoke(inputs[i])));
  await assert.rejects(() => tools[3].invoke({ proposedAmount: -1 }));
});
test('shopping: inclusive price, RAM and unavailable product metadata', () => {
  const matches = filterProducts({ category: ' LAPTOP ', maxPrice: 60000, minRamGB: 16 });
  assert.deepEqual(matches.map(p => p.name), ['ASUS Vivobook', 'Dell Inspiron']);
  assert.equal(matches[1].stock, 0);
  assert.equal(findProducts('macbook air')[0].price, 90000);
  assert.deepEqual(findProducts('nonexistent'), []);
  assert.deepEqual(filterProducts({ category: 'accessories', minRamGB: 8 }), []);
});
test('shopping: bundle price, repeated IDs, unavailable and unknown products', () => {
  assert.deepEqual(bundlePrice({ items: [{ productId: 2, quantity: 1 }, { productId: 5, quantity: 1 }, { productId: 6, quantity: 1 }], budget: 60000 }), {
    found: true, total: 60000, budget: 60000, withinBudget: true, allInStock: true, remaining: 0, currency: 'INR',
  });
  assert.equal(bundlePrice({ items: [{ productId: 2, quantity: 3 }, { productId: 2, quantity: 3 }], budget: 500000 }).allInStock, false);
  assert.equal(bundlePrice({ items: [{ productId: 4, quantity: 1 }], budget: 60000 }).allInStock, false);
  assert.equal(bundlePrice({ items: [{ productId: 99, quantity: 1 }], budget: 1 }).found, false);
});
test('shopping tool validation and all three required tools execute', async () => {
  const tools = makeInternalTools();
  assert.match(await tools[0].invoke({ productName: 'MacBook Air' }), /90000/);
  assert.match(await tools[1].invoke({ category: 'laptop', maxPrice: 60000 }), /Dell Inspiron/);
  assert.match(await tools[2].invoke({ productName: 'Dell Inspiron' }), /"available":false/);
  await assert.rejects(() => tools[1].invoke({ category: 'laptop', maxPrice: -1 }));
  await assert.rejects(() => tools[1].invoke({ category: 'laptop', minRamGB: 0 }));
});
test('only final assistant text is returned; tool and reasoning blocks excluded', () => {
  assert.equal(messageText({ content: [{ type: 'reasoning', text: 'hidden' }, { type: 'text', text: 'Visible' }] }), 'Visible');
  assert.equal(finalAgentText({ messages: [new AIMessage('Final answer')] }), 'Final answer');
  assert.throws(() => finalAgentText({ messages: [new ToolMessage({ content: 'Raw data', tool_call_id: '1' })] }));
  assert.throws(() => finalAgentText({ messages: [new AIMessage({ content: '', tool_calls: [{ id: '1', name: 'lookup', args: {} }] })] }));
});
test('search evidence: provider error objects and empty results cannot count as evidence', () => {
  for (const data of [{ error: 'Search unavailable' }, { results: [] }]) {
    const message = new ToolMessage({ name: 'tavily_search', content: JSON.stringify(data), tool_call_id: 'search' });
    assert.throws(() => assertSearchEvidence([message], 'Unsupported answer'));
  }
});
test('search evidence: final source links must have been retrieved', () => {
  const message = new ToolMessage({ name: 'tavily_search', content: JSON.stringify({ results: [{ url: 'https://example.com/jobs' }] }), tool_call_id: 'search' });
  assert.doesNotThrow(() => assertSearchEvidence([message], 'Sources: [Posting](https://example.com/jobs)'));
  assert.throws(() => assertSearchEvidence([message], 'Sources: https://invented.example/jobs'));
  assert.throws(() => assertSearchEvidence([message], 'No sources supplied'));
  assert.doesNotThrow(() => assertSearchEvidence([], 'Direct educational answer'));
});
