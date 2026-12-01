<script setup>
import { computed, nextTick, ref } from 'vue'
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
    copyStatus.value = '已复制 Agent 指令。'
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
  <section aria-labelledby="draft-assistant-title" class="mx-4 my-4 rounded border border-gray-300 p-4 text-sm">
    <h2 id="draft-assistant-title" class="mb-3 text-lg font-semibold">处方 Agent</h2>
    <LocalAgentInput
      :reset-key="localResetKey"
      @invalidate="invalidateReview('local')"
      @review="stageLocalReview"
    />

    <details class="mt-4 border-t border-gray-200 pt-3">
      <summary class="cursor-pointer font-medium">从外部 Agent 导入 JSON</summary>
      <p id="draft-assistant-description" class="my-2 text-gray-700">粘贴外部 Agent 整理好的 JSON，在浏览器内检查后填入表单。</p>
      <button type="button" class="rounded border border-gray-400 px-2 py-1" @click="copyInstructions">
        复制 Agent 指令
      </button>
      <span class="ml-2 text-gray-700" role="status">{{ copyStatus }}</span>
      <details ref="instructionDetails" class="my-2">
        <summary class="cursor-pointer">查看 Agent 指令</summary>
        <label for="draft-assistant-instructions" class="sr-only">Agent 指令</label>
        <textarea
          id="draft-assistant-instructions"
          ref="instructionText"
          readonly
          rows="6"
          class="mt-2 w-full rounded border border-gray-300 bg-gray-50 p-2"
          :value="AGENT_DRAFT_INSTRUCTIONS"
        ></textarea>
      </details>

      <label for="draft-assistant-json" class="mt-3 block font-medium">草稿 JSON</label>
      <textarea
        id="draft-assistant-json"
        v-model="draftText"
        rows="4"
        spellcheck="false"
        autocapitalize="off"
        autocomplete="off"
        aria-describedby="draft-assistant-description"
        :aria-invalid="Boolean(importError)"
        class="mb-2 mt-1 block w-full rounded border border-gray-300 p-2"
        @input="invalidateImport"
      ></textarea>
      <button
        type="button"
        class="rounded border border-gray-400 px-2 py-1 disabled:opacity-50"
        :disabled="!draftText.trim()"
        @click="checkDraft"
      >
        检查草稿
      </button>
      <p v-if="importError" class="mt-2 text-red-700" role="alert">{{ importError }}</p>
    </details>

    <div v-if="checkedDraft" class="mt-4 border-t border-gray-200 pt-3">
      <h3 class="mb-1 font-semibold">{{ checkedDraft.kind === 'local' ? '审核端侧草稿' : '审核导入草稿' }}</h3>
      <p class="mb-2 text-gray-700">请核对以下字段。未提供的字段会保留。</p>
      <p v-if="checkedDraft.omittedFields?.length" class="mb-2 text-gray-700">
        原文依据不足，已跳过{{ checkedDraft.omittedFields.map(key => DRAFT_FIELDS[key]).join('、') }}。
      </p>
      <dl class="divide-y divide-gray-200 rounded border border-gray-300">
        <div
          v-for="field in proposedFields"
          :key="field.key"
          class="px-3 py-2 [overflow-wrap:anywhere] sm:grid sm:grid-cols-[9rem_minmax(0,1fr)]"
        >
          <dt class="font-medium">{{ field.label }}</dt>
          <dd>
            <span>{{ field.value }}</span>
            <span v-if="field.previous" class="block text-gray-600">将替换「{{ field.previous }}」</span>
          </dd>
        </div>
      </dl>
      <button type="button" class="mt-2 rounded bg-blue-700 px-2 py-1 text-white" @click="applyDraft">
        填入表单
      </button>
    </div>
    <p class="text-gray-700" :class="{ 'mt-2': status }" role="status">{{ status }}</p>
  </section>
</template>
