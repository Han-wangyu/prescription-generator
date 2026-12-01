<script setup>
import { computed, nextTick, ref } from 'vue'
import { AGENT_DRAFT_INSTRUCTIONS, DRAFT_FIELDS, parsePrescriptionDraft } from '../prescriptionDraft.mjs'

const props = defineProps({
  currentFields: { type: Object, required: true },
})
const emit = defineEmits(['apply'])

const instructionDetails = ref(null)
const instructionText = ref(null)
const copyStatus = ref('')
const draftText = ref('')
const checkedDraft = ref(null)
const error = ref('')
const status = ref('')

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

function clearReview() {
  checkedDraft.value = null
  error.value = ''
  status.value = ''
}

function checkDraft() {
  clearReview()

  try {
    checkedDraft.value = { source: draftText.value, fields: parsePrescriptionDraft(draftText.value) }
  } catch (issue) {
    error.value = issue instanceof Error ? issue.message : '无法读取草稿。'
  }
}

function applyDraft() {
  if (!checkedDraft.value || checkedDraft.value.source !== draftText.value) return

  const count = proposedFields.value.length
  emit('apply', checkedDraft.value.fields)
  draftText.value = ''
  clearReview()
  status.value = `已填入 ${count} 个字段。`
}
</script>

<template>
  <section aria-labelledby="draft-assistant-title" class="mx-4 my-4 rounded border border-gray-300 p-3 text-sm">
    <h2 id="draft-assistant-title" class="font-semibold">Agent 草稿导入</h2>
    <p id="draft-assistant-description" class="mb-3 mt-2 text-gray-700">
      粘贴 Agent 整理好的 JSON，核对后填入表单。导入在当前浏览器内处理。
    </p>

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
      :aria-invalid="Boolean(error)"
      class="mb-2 mt-1 block w-full rounded border border-gray-300 p-2"
      @input="clearReview"
    ></textarea>
    <button
      type="button"
      class="rounded border border-gray-400 px-2 py-1 disabled:opacity-50"
      :disabled="!draftText.trim()"
      @click="checkDraft"
    >
      检查草稿
    </button>
    <p v-if="error" class="mt-2 text-red-700" role="alert">{{ error }}</p>

    <div v-if="checkedDraft" class="mt-3">
      <p class="mb-2 text-gray-700">请核对以下字段。未提供的字段会保留。</p>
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
