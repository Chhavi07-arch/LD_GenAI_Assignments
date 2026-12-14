import { baseApp, finishApp, route, validate, upstream } from '../shared/http.js';
import * as support from './01-customer-support/index.js';
import * as interview from './02-interview-evaluator/index.js';
import * as career from './03-career-research/index.js';
import * as helpdesk from './04-university-helpdesk/index.js';
import * as expenses from './05-expense-assistant/index.js';
import * as shopping from './06-shopping-advisor/index.js';

export const assignments = [
  ['/support/reply', support], ['/interview/evaluate', interview], ['/career/analyze', career],
  ['/helpdesk/chat', helpdesk], ['/expenses/chat', expenses], ['/shopping/chat', shopping],
];
export function createApp(overrides = {}) {
  const app = baseApp();
  for (const [path, assignment] of assignments) app.post(path, route(async (req, res) => {
    const data = validate(assignment.schema, req.body);
    const response = await upstream(() => (overrides[path] || assignment.run)(data));
    res.json({ response });
  }));
  return finishApp(app);
}
