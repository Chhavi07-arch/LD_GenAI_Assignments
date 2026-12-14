import { z } from 'zod';
import { promptSchema, textField } from '../../shared/http.js';
import { agentService } from '../../shared/ai.js';
import { loggedTool, searchTool } from '../../shared/tools.js';

export const schema = promptSchema;
export const products = [
  { id: 1, name: 'Lenovo IdeaPad', category: 'laptop', price: 45000, stock: 8, ram: '8GB' },
  { id: 2, name: 'ASUS Vivobook', category: 'laptop', price: 55000, stock: 5, ram: '16GB' },
  { id: 3, name: 'MacBook Air', category: 'laptop', price: 90000, stock: 3, ram: '16GB' },
  { id: 4, name: 'Dell Inspiron', category: 'laptop', price: 60000, stock: 0, ram: '16GB' },
  { id: 5, name: 'Logitech Mouse', category: 'accessories', price: 1500, stock: 20 },
  { id: 6, name: 'Mechanical Keyboard', category: 'accessories', price: 3500, stock: 12 },
];
const normalize = value => value.trim().toLowerCase();
export const findProducts = name => products.filter(p => normalize(p.name).includes(normalize(name)));
export function filterProducts({ category, maxPrice, minRamGB }) {
  return products.filter(p => normalize(p.category) === normalize(category)
    && (maxPrice === undefined || p.price <= maxPrice)
    && (minRamGB === undefined || (p.ram && Number.parseInt(p.ram, 10) >= minRamGB)));
}
export const filterSchema = z.object({ category: textField(80), maxPrice: z.number().finite().nonnegative().optional(), minRamGB: z.number().finite().positive().optional() });
export function bundlePrice({ items, budget }) {
  const quantities = new Map();
  for (const { productId, quantity } of items) quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  const selected = [...quantities].map(([id, quantity]) => ({ product: products.find(p => p.id === id), quantity }));
  if (selected.some(item => !item.product)) return { found: false, error: 'Unknown product' };
  const total = selected.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
  return { found: true, total, budget, withinBudget: total <= budget, allInStock: selected.every(({ product, quantity }) => product.stock >= quantity), remaining: budget - total, currency: 'INR' };
}
export const makeInternalTools = () => [
  loggedTool('search_product', 'Find fictional store products by name. Multiple matches must be disambiguated.', z.object({ productName: textField(100) }), ({ productName }) => ({ products: findProducts(productName), currency: 'INR' })),
  loggedTool('filter_products', 'Filter store products by category, inclusive maxPrice and minimum RAM GB. Includes unavailable items with stock=0.', filterSchema, input => ({ products: filterProducts(input), currency: 'INR' })),
  loggedTool('check_stock', 'Check actual fictional store availability by product name.', z.object({ productName: textField(100) }), ({ productName }) => ({ products: findProducts(productName).map(p => ({ name: p.name, stock: p.stock, available: p.stock > 0 })) })),
  loggedTool('calculate_bundle', 'Calculate combined INR price and stock for selected product IDs and quantities against a budget.', z.object({ items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(100) })).min(1).max(20), budget: z.number().finite().nonnegative() }), bundlePrice),
];
export const SYSTEM = `Help a shopper using the fictional store catalogue in INR. Use internal tools for every store fact; never present stock=0 as immediately purchasable. Apply category/budget/RAM constraints through filter_products. For bundles use calculate_bundle for exact price and stock checks.
Use Tavily only for explicit external comparisons/current market research, never ordinary store lookups. External price claims require actual search results and retrieved source URLs. Distinguish fictional store prices from external offers. Catalogue model identifiers/configurations are incomplete: never claim an exact like-for-like comparison. Disclose unavailable evidence or failed search. General educational questions may be answered directly without tools.`;
export const run = agentService({ system: SYSTEM, makeTools: () => [...makeInternalTools(), searchTool()] });
