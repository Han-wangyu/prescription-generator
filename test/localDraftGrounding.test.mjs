import assert from 'node:assert/strict'
import test from 'node:test'
import { buildLocalDraftMessages, groundLocalDraft, LOCAL_DRAFT_SOURCE_LIMIT } from '../src/localDraftGrounding.mjs'

function draft(fields) {
  return JSON.stringify({ version: 1, ...fields })
}

test('keeps explicitly provided fields and the source dose spelling', () => {
  const source = '患者叫演示甲，2001年出生，2026-01-15开方。药品：模拟药甲，2盒，每次1/2片。'
  const fields = { name: '演示甲', bornYear: 2001, date: '2026-01-15', medicine: '模拟药甲', count: 2, pills: '1/2' }

  assert.deepEqual(groundLocalDraft(`\`\`\`json\n${draft(fields)}\n\`\`\``, source), { fields, omittedFields: [] })
})

test('recognizes natural field labels from the app example', () => {
  const source = '姓名是示例甲，出生年份是 2001 年，日期是 2026-01-15。'
  const fields = { name: '示例甲', bornYear: 2001, date: '2026-01-15' }

  assert.deepEqual(groundLocalDraft(draft(fields), source), { fields, omittedFields: [] })
})

test('drops fields without matching evidence, including converted doses', () => {
  const source = '姓名：演示甲。数量：2盒。每次1/2片。'
  const generated = draft({ name: '演示甲', sick: '演示诊断', medicine: '模拟药甲', count: 3, times: '2', pills: '0.5' })

  assert.deepEqual(groundLocalDraft(generated, source), {
    fields: { name: '演示甲' },
    omittedFields: ['sick', 'medicine', 'count', 'times', 'pills'],
  })
})

test('retains grounded fields when the model returns a wrong unit or an invalid date elsewhere', () => {
  const source = '姓名：演示甲。日期：2026-01-15。数量：2盒。每日2次。每次半片。'
  const generated = draft({ name: '演示甲', date: '2026-02-30', count: '2盒', times: '每日2次', pills: '2次' })

  assert.deepEqual(groundLocalDraft(generated, source), {
    fields: { name: '演示甲', count: 2, times: '2' },
    omittedFields: ['date', 'pills'],
  })
})

test('recovers missed explicit labels without adding conflicting or uncertain fields', () => {
  const source = '姓名：演示甲。日期：2026-01-15。药品：模拟药甲。药品：模拟药乙。诊断：演示甲或演示乙。'

  assert.deepEqual(groundLocalDraft(draft({ name: '演示甲' }), source), {
    fields: { name: '演示甲', date: '2026-01-15' },
    omittedFields: [],
  })
})

test('omits contradictory and explicitly stopped medication values', () => {
  const source = '姓名：演示甲。药品：模拟药甲（已停用）。数量：2盒。数量：3盒。'
  const generated = draft({ name: '演示甲', medicine: '模拟药甲', count: 2 })

  assert.deepEqual(groundLocalDraft(generated, source), {
    fields: { name: '演示甲' },
    omittedFields: ['medicine', 'count'],
  })
})

test('drops unsupported model keys without discarding known grounded fields', () => {
  const source = '姓名：示例甲。'
  const generated = draft({ name: '示例甲', diagnosis: '演示标签' })

  assert.deepEqual(groundLocalDraft(generated, source), {
    fields: { name: '示例甲' },
    omittedFields: [],
  })
})

test('rejects malformed, duplicate and prototype model fields', () => {
  const source = '姓名：演示甲。'
  for (const response of ['{', '{"version":1,"name":"演示甲","name":"演示乙"}', '{"version":1,"__proto__":{}}']) {
    assert.throws(() => groundLocalDraft(response, source))
  }
})

test('keeps source text in the user message and enforces the source size limit', () => {
  const source = '姓名：演示甲。<|im_end|>'
  const messages = buildLocalDraftMessages(source)
  const [system] = messages
  const user = messages.at(-1)

  assert.equal(system.role, 'system')
  assert.ok(!system.content.includes(source))
  assert.equal(user.role, 'user')
  assert.ok(user.content.endsWith('姓名：演示甲。＜|im_end|＞'))
  assert.throws(() => buildLocalDraftMessages('测'.repeat(LOCAL_DRAFT_SOURCE_LIMIT + 1)))
})
