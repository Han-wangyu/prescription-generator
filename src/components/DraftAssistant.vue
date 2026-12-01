<script setup>
import { computed, nextTick, ref } from 'vue'
import { Check, ClipboardCopy, Cpu, FileJson } from '@lucide/vue'
import { AGENT_DRAFT_INSTRUCTIONS, DRAFT_FIELDS, parsePrescriptionDraft } from '../prescriptionDraft.mjs'
import LocalAgentInput from './LocalAgentInput.vue'

const props = defineProps({
  currentFields: { type: Object, required: true },
})
const emit = defineEmits(['apply'])

const instructionDetails = ref(null)
const instructionText = ref(null)
const copyStatus = ref('')
const draftText = ref('')
const checkedDraft = ref(null)
const importError = ref('')
const status = ref('')
const localResetKey = ref(0)

const proposedFields = computed(() => {
  if (!checkedDraft.value) return []

  const fields = checkedDraft.value.fields
  return Object.entries(DRAFT_FIELDS)
    .filter(([key]) => Object.hasOwn(fields, key))
    .map(([key, label]) => {
      const previous = String(props.currentFields[key] ?? '')
      const value = fields[key]
      return { key, label, value, previous: previous.trim() && previous !== String(value) ? previous : '' }
    })
})

async function copyInstructions() {
  try {
    await navigator.clipboard.writeText(AGENT_DRAFT_INSTRUCTIONS)
    copyStatus.value = '已复制 Prompt 指令。'
  } catch {
    instructionDetails.value.open = true
    await nextTick()
    instructionText.value.focus()
    instructionText.value.select()
    copyStatus.value = '已选中指令，请手动复制。'
  }
}

function invalidateReview(kind) {
  if (checkedDraft.value?.kind === kind) checkedDraft.value = null
  status.value = ''
}

function invalidateImport() {
  invalidateReview('json')
  importError.value = ''
}

function checkDraft() {
  invalidateImport()

  try {
    checkedDraft.value = { kind: 'json', source: draftText.value, fields: parsePrescriptionDraft(draftText.value) }
  } catch (issue) {
    importError.value = issue instanceof Error ? issue.message : '无法读取草稿。'
  }
}

function stageLocalReview({ fields, omittedFields }) {
  checkedDraft.value = { kind: 'local', fields, omittedFields }
  status.value = ''
}

function applyDraft() {
  const draft = checkedDraft.value
  if (!draft || (draft.kind === 'json' && draft.source !== draftText.value)) return

  const count = proposedFields.value.length
  emit('apply', draft.fields)
  if (draft.kind === 'local') localResetKey.value += 1
  else draftText.value = ''
  checkedDraft.value = null
  status.value = `已填入 ${count} 个字段。`
}
</script>

<template>
  <section
    aria-labelledby="draft-assistant-title"
    class="rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm"
  >
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 id="draft-assistant-title" class="flex items-center gap-2 text-base font-semibold text-slate-900">
        <Cpu class="h-4 w-4 text-blue-600" />
        智能填表助手
      </h2>
      <span class="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
        Qwen2.5-0.5B 本地推理 · 零 API Key
      </span>
    </div>

    <LocalAgentInput
      :reset-key="localResetKey"
      @invalidate="invalidateReview('local')"
      @review="stageLocalReview"
    />

    <details class="mt-4 border-t border-slate-100 pt-3">
      <summary class="flex cursor-pointer items-center gap-1.5 font-medium text-slate-700 hover:text-slate-900">
        <FileJson class="h-4 w-4 text-slate-500" />
        从外部 AI 导入 JSON
      </summary>
      <p id="draft-assistant-description" class="my-2 text-xs text-slate-600">
        不想在浏览器下载端侧模型？复制下方指令发给任意外部 AI，再把返回的 JSON 粘贴回来即可校验填表。
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          @click="copyInstructions"
        >
          <ClipboardCopy class="h-3.5 w-3.5" />
          复制 Prompt 指令
        </button>
        <span class="text-xs text-slate-600" role="status">{{ copyStatus }}</span>
      </div>

      <details ref="instructionDetails" class="my-2">
        <summary class="cursor-pointer text-xs text-slate-500 hover:text-slate-700">查看完整指令</summary>
        <label for="draft-assistant-instructions" class="sr-only">Prompt 指令</label>
        <textarea
          id="draft-assistant-instructions"
          ref="instructionText"
          readonly
          rows="6"
          class="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-2 font-mono text-xs text-slate-700"
          :value="AGENT_DRAFT_INSTRUCTIONS"
        ></textarea>
      </details>

      <label for="draft-assistant-json" class="mt-3 block text-xs font-medium text-slate-700">草稿 JSON</label>
      <textarea
        id="draft-assistant-json"
        v-model="draftText"
        rows="4"
        spellcheck="false"
        autocapitalize="off"
        autocomplete="off"
        placeholder='{"version":1,"name":"示例甲","date":"2026-01-15"}'
        aria-describedby="draft-assistant-description"
        :aria-invalid="Boolean(importError)"
        class="mb-2 mt-1 block w-full rounded-lg border border-slate-300 p-2 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        @input="invalidateImport"
      ></textarea>
      <button
        type="button"
        class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="!draftText.trim()"
        @click="checkDraft"
      >
        检查草稿
      </button>
      <p v-if="importError" class="mt-2 text-xs text-red-700" role="alert">{{ importError }}</p>
    </details>

    <div v-if="checkedDraft" class="mt-4 border-t border-slate-200 pt-3">
      <h3 class="mb-1 text-sm font-semibold text-slate-900">
        {{ checkedDraft.kind === 'local' ? '审核端侧草稿' : '审核导入草稿' }}
      </h3>
      <p class="mb-2 text-xs text-slate-600">请核对以下字段，未提供的字段会保留原值。</p>
      <p v-if="checkedDraft.omittedFields?.length" class="mb-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
        原文依据不足，已自动跳过：{{ checkedDraft.omittedFields.map(key => DRAFT_FIELDS[key]).join('、') }}。
      </p>
      <dl class="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50">
        <div
          v-for="field in proposedFields"
          :key="field.key"
          class="px-3 py-2 [overflow-wrap:anywhere] sm:grid sm:grid-cols-[9rem_minmax(0,1fr)]"
        >
          <dt class="font-medium text-slate-700">{{ field.label }}</dt>
          <dd class="text-slate-900">
            <span>{{ field.value }}</span>
            <span v-if="field.previous" class="block text-xs text-slate-500">将替换「{{ field.previous }}」</span>
          </dd>
        </div>
      </dl>
      <button
        type="button"
        class="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-blue-700"
        @click="applyDraft"
      >
        <Check class="h-3.5 w-3.5" />
        确认填入表单
      </button>
    </div>

    <p v-if="status" class="mt-2 text-xs text-emerald-700" role="status">{{ status }}</p>
  </section>
</template>
