import { z } from 'zod';
import { promptSchema, textField } from '../../shared/http.js';
import { agentService } from '../../shared/ai.js';
import { loggedTool } from '../../shared/tools.js';

export const schema = promptSchema;
export const universityInformation = Object.freeze({
  attendance: 'Students must maintain a minimum attendance of 75%.',
  examination: 'End-term examinations begin on December 15.',
  fees: 'The semester fee payment deadline is December 5.',
  library: 'The library is open from 8 AM to 10 PM.',
  assignments: 'Late submissions carry a penalty of 10% per day.',
  scholarship: 'Students with a CGPA above 9 are eligible to apply for a merit scholarship.',
});
export function lookup(topic) {
  const key = topic.trim().toLowerCase();
  const aliases = { exams: 'examination', exam: 'examination', fee: 'fees', scholarships: 'scholarship', assignment: 'assignments' };
  const normalized = aliases[key] || key;
  return Object.hasOwn(universityInformation, normalized)
    ? { found: true, topic: normalized, information: universityInformation[normalized], fictional: true }
    : { found: false, topic: normalized, information: 'Information unavailable; contact university administration.' };
}
export const makeTools = () => [loggedTool('get_university_information', 'Retrieve fictional university policy for attendance, examination, fees, library, assignments or scholarship; unknown topics return not found.', z.object({ topic: textField(100).describe('Canonical topic such as examination or library') }), ({ topic }) => lookup(topic))];
export const SYSTEM = `Answer university helpdesk questions using only actual get_university_information results for university facts. Available topics: attendance, examination, fees, library, assignments, scholarship. Retrieve each relevant topic for multi-topic questions. Missing information must be disclosed. Do not invent consequences of attendance shortfalls, passwords, dates with unspecified years, or guaranteed scholarships. Eligibility to apply is not an award. No web search.`;
export const run = agentService({ system: SYSTEM, makeTools, requireTool: true });
