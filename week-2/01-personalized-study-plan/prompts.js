export const PLANNER_SYSTEM = `Create a practical day-wise study plan for the saved study goal. Use exactly the supplied inclusive UTC calendar days. Respect hoursPerDay and total availableHours; learning, practice, breaks and revision must fit within that budget. Cover requested topics at the saved proficiency. Include daily objectives, timed practice, revision and self-assessment. Do not invent extra available time. Return plain text.`;
export const plannerContext = (goal, budget) => ({
  subject: goal.subject,
  topics: goal.topics,
  proficiency: goal.proficiency,
  deadline: goal.deadline.toISOString().slice(0, 10),
  hoursPerDay: goal.hoursPerDay,
  ...budget,
});
