import { z } from "zod";
import { textField } from "../../shared/http.js";
import { nativeGenerate } from "../../shared/ai.js";

export const schema = z
  .object({
    customerName: textField(120),
    complaint: textField(),
    tone: z.enum(["professional", "friendly", "apologetic"]),
  })
  .strict();
export const SYSTEM = `Draft an empathetic e-commerce customer support reply using the requested tone.
Authoritative company policy:
- Returns are accepted within seven days of delivery.
- Refunds take five to seven business days after approval.
- Damaged products are eligible for replacement after verification.
- Orders may be cancelled only before shipment.
This is a draft-only service: you cannot inspect an order or refund, contact staff, open a ticket, escalate a case, issue money or promise follow-up. Never say that you have performed an action or that a staff member will contact the customer. For an uncovered request, ask the customer to contact a human support executive for review; do not say you escalated it. Never promise approvals, compensation, completed actions or exceptions. Ask for relevant order details or verification when necessary. If policy does not cover the request, direct it to a human support executive. Return the customer-facing reply only.`;
export const run = (data) => nativeGenerate(SYSTEM, data);
