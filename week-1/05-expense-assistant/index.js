import { z } from 'zod';
import { promptSchema, textField } from '../../shared/http.js';
import { agentService } from '../../shared/ai.js';
import { loggedTool } from '../../shared/tools.js';

export const schema = promptSchema;
export const expenses = [
  { id: 1, category: 'food', amount: 450 }, { id: 2, category: 'travel', amount: 1200 },
  { id: 3, category: 'shopping', amount: 2500 }, { id: 4, category: 'food', amount: 800 },
  { id: 5, category: 'entertainment', amount: 1500 }, { id: 6, category: 'travel', amount: 600 },
  { id: 7, category: 'food', amount: 950 }, { id: 8, category: 'shopping', amount: 3000 },
  { id: 9, category: 'utilities', amount: 1800 }, { id: 10, category: 'entertainment', amount: 700 },
];
export const monthlyBudget = 20000;
export const total = (data = expenses) => data.reduce((sum, item) => sum + item.amount, 0);
export const breakdown = (data = expenses) => data.reduce((result, item) => ({ ...result, [item.category]: (result[item.category] || 0) + item.amount }), {});
export function categoryTotal(category, data = expenses) {
  const key = category.trim().toLowerCase();
  const matched = data.filter(item => item.category === key);
  return { category: key, found: matched.length > 0, total: total(matched), currency: 'INR' };
}
export function budgetStatus(proposedAmount, data = expenses, budget = monthlyBudget) {
  const spent = total(data);
  const remaining = budget - spent;
  return { budget, total: spent, remaining, currency: 'INR', ...(proposedAmount === undefined ? {} : {
    proposedAmount, affordable: proposedAmount <= remaining, remainingAfterPurchase: remaining - proposedAmount,
    overBudgetBy: Math.max(0, proposedAmount - remaining),
  }) };
}
export const makeTools = () => [
  loggedTool('get_total_expenses', 'Total recorded spending in one fictional month, INR.', z.object({}), () => ({ total: total(), currency: 'INR' })),
  loggedTool('get_category_expenses', 'Total spending for one category; unknown categories have found=false.', z.object({ category: textField(100) }), ({ category }) => categoryTotal(category)),
  loggedTool('get_expense_breakdown', 'Spending grouped by category, including the highest category.', z.object({}), () => {
    const categories = breakdown(); return { categories, highestCategory: Object.keys(categories).sort((a, b) => categories[b] - categories[a])[0] || null, currency: 'INR' };
  }),
  loggedTool('get_budget_status', 'Budget, spent and remaining INR. Supply proposedAmount to calculate affordability and exact shortfall in JavaScript.', z.object({ proposedAmount: z.number().finite().nonnegative().optional() }), ({ proposedAmount }) => budgetStatus(proposedAmount)),
];
export const SYSTEM = `Answer questions about the provided fictional monthly expenses in INR. Use actual tools for all expense facts and arithmetic. For a proposed purchase use get_budget_status with proposedAmount; never calculate a shortfall yourself. Combined questions may require several tools. Unknown categories are unrecorded, not verified zero spending. Ground discretionary budgeting suggestions in retrieved breakdowns. Do not modify data or give investment advice.`;
export const run = agentService({ system: SYSTEM, makeTools, requireTool: true });
