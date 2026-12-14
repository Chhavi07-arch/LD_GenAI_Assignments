import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHttpRecorder } from '../../test-support/http-evidence.js';
const { request, save } = createHttpRecorder();
import { createApp } from '../app.js';

const cases = [
  ['/support/reply', { customerName: 'Synthetic Customer', complaint: 'A damaged item arrived yesterday.', tone: 'professional' }, { customerName: 'Test', complaint: 'x', tone: 'rude' }],
  ['/interview/evaluate', { topic: 'JavaScript', difficulty: 'beginner', question: 'What is a closure?', candidateAnswer: 'A function retains access to its lexical scope.' }, { topic: 'JS', difficulty: 'beginner', question: 'x', candidateAnswer: ' ' }],
  ['/career/analyze', { targetRole: 'Backend Developer', currentSkills: [], experienceLevel: 'Fresher', location: 'India' }, { targetRole: 'Backend', currentSkills: [4], experienceLevel: 'Fresher', location: 'India' }],
  ['/helpdesk/chat', { prompt: 'When are exams and fees due?' }, { prompt: 17 }],
  ['/expenses/chat', { prompt: 'Can I spend another INR 8000?' }, { prompt: ' ' }],
  ['/shopping/chat', { prompt: 'Find an available 16GB laptop within INR 60000.' }, { prompt: [] }],
];
for (const [path, valid, invalid] of cases) {
  test(`${path}: valid request returns only final text (injected provider)`, async () => {
    const response = await request(createApp({ [path]: async () => '  Scripted test response  ' })).post(path).send(valid);
    assert.equal(response.status, 200); assert.deepEqual(response.body, { response: 'Scripted test response' });
  });
  test(`${path}: missing input never invokes provider`, async () => {
    let calls = 0;
    const response = await request(createApp({ [path]: async () => { calls++; return 'bad'; } })).post(path).send({});
    assert.equal(response.status, 400); assert.equal(calls, 0);
  });
  test(`${path}: invalid field never invokes provider`, async () => {
    let calls = 0;
    const response = await request(createApp({ [path]: async () => { calls++; return 'bad'; } })).post(path).send(invalid);
    assert.equal(response.status, 400); assert.equal(calls, 0);
  });
  test(`${path}: malformed JSON returns 400`, async () => {
    assert.equal((await request(createApp()).post(path).set('Content-Type', 'application/json').send('{')).status, 400);
  });
  test(`${path}: provider failure returns sanitized 502`, async () => {
    const response = await request(createApp({ [path]: async () => { throw new Error('secret-test-value'); } })).post(path).send(valid);
    assert.equal(response.status, 502); assert.ok(!JSON.stringify(response.body).includes('secret-test-value'));
  });
  test(`${path}: empty provider answer returns 502`, async () => {
    assert.equal((await request(createApp({ [path]: async () => '  ' })).post(path).send(valid)).status, 502);
  });
  test(`${path}: oversized input rejected before provider`, async () => {
    const field = Object.hasOwn(valid, 'prompt') ? 'prompt' : Object.keys(valid)[0];
    assert.equal((await request(createApp()).post(path).send({ ...valid, [field]: 'a'.repeat(10001) })).status, 400);
  });
}

after(() => save(new URL('../evidence/http-responses.json', import.meta.url)));
