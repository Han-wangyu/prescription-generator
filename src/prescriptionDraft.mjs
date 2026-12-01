export const DRAFT_FIELDS = Object.freeze({
  name: '姓名',
  sex: '性别',
  bornYear: '出生年份',
  date: '日期',
  sick: '临床诊断',
  medicine: '药品种类/规格',
  count: '数量',
  method: '使用方式',
  times: '每日服用次数',
  pills: '每次服用片数',
})

export const AGENT_DRAFT_INSTRUCTIONS = `请把我接下来提供的演示处方资料整理成一个 JSON 对象。只转录资料明确给出的值。缺少、含糊或无法明确对应的字段直接省略。剂量、诊断、日期和用法由原资料提供，禁止推断、补齐或换算。

固定包含 "version": 1。以下字段均可省略：
${Object.entries(DRAFT_FIELDS).map(([key, label]) => `- ${key}：${label}`).join('\n')}

bornYear 是四位整数。count 是非负数字。其他字段是非空文本。date 使用 YYYY-MM-DD。times 和 pills 转录明确给出的次数和片数，例如 "1/2"，不附加「次」或「片」。

只输出 JSON，使用扁平结构，不输出说明或额外字段。例如：
{"version":1,"name":"演示甲","medicine":"演示药品"}`

function parseDraftValue(key, value) {
  if (key === 'bornYear') {
    if (!Number.isInteger(value) || value < 1000 || value > 9999) {
      throw new Error('出生年份应为四位整数。')
    }
    return value
  }

  if (key === 'count') {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error('数量应为非负数字。')
    }
    return value
  }

  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${DRAFT_FIELDS[key]}应为非空文本。`)
  }

  const trimmed = value.trim()
  if (trimmed.length > 300) {
    throw new Error(`${DRAFT_FIELDS[key]}过长，请缩短后重试。`)
  }

  if (key === 'date') {
    const date = new Date(`${trimmed}T00:00:00Z`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== trimmed) {
      throw new Error('日期应为有效的 YYYY-MM-DD 日期。')
    }
  }

  return trimmed
}

export function parsePrescriptionDraft(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('请先粘贴 Agent 草稿。')
  }
  if (text.length > 16_384) {
    throw new Error('草稿太长，请只保留一份处方的 JSON。')
  }

  const trimmed = text.trim()
  const fence = /^```(?:json)?[ \t]*\r?\n([\s\S]+?)\r?\n```$/i.exec(trimmed)
  const source = fence ? fence[1] : trimmed
  let draft
  try {
    draft = JSON.parse(source)
  } catch {
    throw new Error('草稿不是有效的 JSON，请按示例检查格式。')
  }

  if (draft === null || typeof draft !== 'object' || Array.isArray(draft)) {
    throw new Error('草稿应为一个 JSON 对象。')
  }
  if (draft.version !== 1) {
    throw new Error('草稿需要包含 "version": 1。')
  }

  const fields = Object.keys(draft).filter((key) => key !== 'version')
  if (fields.length === 0) {
    throw new Error('草稿至少需要提供一个处方字段。')
  }
  if (fields.some((key) => !Object.prototype.hasOwnProperty.call(DRAFT_FIELDS, key))) {
    throw new Error('草稿包含未支持的字段，请按说明检查字段名称。')
  }

  // JSON.parse keeps the last value for duplicate keys. Reject ambiguous drafts.
  const keys = new Set()
  for (const match of source.matchAll(/"(?:[^"\\]|\\.)*"/g)) {
    if (!source.slice(match.index + match[0].length).trimStart().startsWith(':')) continue
    const key = JSON.parse(match[0])
    if (keys.has(key)) throw new Error('草稿包含重复字段，请为每个字段保留一个值。')
    keys.add(key)
  }

  return Object.fromEntries(fields.map((key) => [key, parseDraftValue(key, draft[key])]))
}
