import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { AIMessage } from '@langchain/core/messages';
import { agentService } from '../../shared/ai.js';
import { makeTools as universityTools } from '../04-university-helpdesk/index.js';
import { makeTools as expenseTools } from '../05-expense-assistant/index.js';

// Tests the real createAgent loop and real tools, with a deliberately scripted model.
class ScriptedModel extends BaseChatModel {
  constructor(responses) { super({}); this.responses = responses; this.inputs = []; }
  _llmType() { return 'scripted-test-model'; }
  bindTools() { return this; }
  async _generate(messages) {
    this.inputs.push(messages);
    const message = this.responses.shift();
    if (!message) throw new Error('Unexpected model invocation');
    return { generations: [{ message, text: typeof message.content === 'string' ? message.content : '' }] };
  }
}
test('real agent executes two university lookups before returning final text', async () => {
  const model = new ScriptedModel([
    new AIMessage({ content: '', tool_calls: [
      { id: 'fees-call', name: 'get_university_information', args: { topic: 'fees' } },
      { id: 'exam-call', name: 'get_university_information', args: { topic: 'examination' } },
    ] }), new AIMessage('Fees: December 5. Examinations: December 15.'),
  ]);
  const run = agentService({ system: 'Use tools.', makeTools: universityTools, requireTool: true, getModel: () => model });
  assert.match(await run({ prompt: 'When are exams and fees due?' }), /December 5/);
  assert.equal(model.inputs.length, 2);
  const results = model.inputs[1].filter(m => m.getType() === 'tool');
  assert.equal(results.length, 2);
  assert.ok(results.some(m => m.content.includes('December 15')));
});
test('real multi-tool expense execution supplies deterministic amounts to model', async () => {
  const model = new ScriptedModel([
    new AIMessage({ content: '', tool_calls: [
      { id: 'breakdown', name: 'get_expense_breakdown', args: {} },
      { id: 'budget', name: 'get_budget_status', args: { proposedAmount: 8000 } },
    ] }), new AIMessage('Scripted final answer.'),
  ]);
  const run = agentService({ system: 'Use tools.', makeTools: expenseTools, requireTool: true, getModel: () => model });
  await run({ prompt: 'Highest expense and can I spend 8000?' });
  const data = model.inputs[1].filter(m => m.getType() === 'tool').map(m => JSON.parse(m.content));
  assert.ok(data.some(d => d.highestCategory === 'shopping'));
  assert.ok(data.some(d => d.overBudgetBy === 1500));
});
test('required research cannot silently succeed without a tool execution', async () => {
  const model = new ScriptedModel([new AIMessage('Unsupported answer')]);
  const run = agentService({ system: 'Use tools.', makeTools: universityTools, requireTool: true, getModel: () => model });
  await assert.rejects(() => run({ prompt: 'Fees?' }), error => error.status === 502);
});
