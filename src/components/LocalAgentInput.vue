<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Sparkles, Square } from '@lucide/vue'
import { generateLocalDraft, releaseLocalAgent } from '../localAgentClient.js'
import { groundLocalDraft, LOCAL_DRAFT_SOURCE_LIMIT } from '../localDraftGrounding.mjs'

const props = defineProps({
  resetKey: { type: Number, default: 0 },
})
const emit = defineEmits(['review', 'invalidate'])

const source = ref('')
const isRunning = ref(false)
const phase = ref('loading')
const progress = ref(null)
const device = ref(null)
const error = ref('')
const status = ref('')
const needsDownloadConfirmation = ref(false)
const generateButton = ref(null)
const declineButton = ref(null)
let controller = null

const tooLong = computed(() => source.value.length > LOCAL_DRAFT_SOURCE_LIMIT)
const phaseLabel = computed(() => {
  if (phase.value === 'checking') return '正在检查模型缓存…'
  if (phase.value === 'downloading') return '正在下载端侧模型…'
  if (phase.value === 'generating') {
    return device.value === 'wasm' ? '正在用 CPU 整理资料，可能需要一点时间…' : '正在本机 WebGPU 整理资料…'
  }
  return '正在加载端侧模型…'
})

function invalidate() {
  needsDownloadConfirmation.value = false
  status.value = ''
  error.value = ''
  emit('invalidate')
}

function abortCurrentRun() {
  const active = controller
  controller = null
  active?.abort()
  isRunning.value = false
}

function cancel() {
  abortCurrentRun()
  status.value = '已取消。演示资料已保留。'
}

function declineDownload() {
  needsDownloadConfirmation.value = false
  status.value = '已暂缓下载，演示资料已保留。'
  nextTick(() => generateButton.value?.focus())
}

function confirmDownload() {
  if (needsDownloadConfirmation.value) generate(true)
}

watch(() => props.resetKey, () => {
  abortCurrentRun()
  needsDownloadConfirmation.value = false
  source.value = ''
  status.value = ''
  error.value = ''
})
onBeforeUnmount(() => {
  abortCurrentRun()
  releaseLocalAgent()
})

async function generate(allowWeightDownload = false) {
  if (isRunning.value || tooLong.value || !source.value.trim()) return

  invalidate()
  const active = new AbortController()
  const original = source.value.trim()
  controller = active
  phase.value = allowWeightDownload ? 'loading' : 'checking'
  progress.value = null
  device.value = null
  isRunning.value = true

  try {
    const generated = await generateLocalDraft(original, {
      signal: active.signal,
      allowWeightDownload,
      onProgress(update) {
        if (controller !== active) return
        phase.value = update.phase
        device.value = update.device ?? null
        progress.value = Number.isFinite(update.progress)
          ? Math.round(Math.min(100, Math.max(0, update.progress)))
          : null
      },
    })
    if (controller !== active) return

    let result
    try {
      result = groundLocalDraft(generated, original)
    } catch {
      error.value = '这次生成的草稿无法校验。请写明字段和值后重试。'
      return
    }

    if (Object.keys(result.fields).length === 0) {
      error.value = '没有从原文核对到可填入的字段。请写明字段和值后重试。'
      return
    }

    emit('review', result)
    status.value = '已生成待审核草稿。'
  } catch (issue) {
    if (controller === active) {
      if (issue?.code === 'download-required') {
        needsDownloadConfirmation.value = true
        nextTick(() => declineButton.value?.focus())
      } else {
        error.value = modelErrorMessage(issue)
      }
    }
  } finally {
    if (controller === active) {
      controller = null
      isRunning.value = false
    }
  }
}

function modelErrorMessage(issue) {
  switch (issue?.code) {
    case 'unsupported': return '当前浏览器无法运行端侧模型。可使用最新版浏览器重试，或改用 JSON 导入。'
    case 'timeout': return '运行超时。请重试，或使用 JSON 导入。'
    case 'load': return '模型加载失败。请检查网络和可用设备内存，再重试。'
    default: return '端侧模型运行失败。请重试，或使用 JSON 导入。'
  }
}
</script>

<template>
  <div class="rounded-xl border border-blue-200/80 bg-blue-50/60 p-3.5">
    <label for="local-agent-source" class="block text-xs font-semibold text-slate-900">输入演示资料</label>
    <p id="local-agent-description" class="mt-0.5 text-xs text-slate-600">
      丢一段自然语言进来，浏览器内置的端侧模型会提取原文明确提供的字段并逐项核对，数据全程不出本机。
    </p>
    <textarea
      id="local-agent-source"
      v-model="source"
      class="mt-2 block w-full resize-y rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-70"
      rows="3"
      placeholder="例如：姓名是示例甲，男，出生年份是 2001 年，日期是 2026-01-15，口服每日3次每次2片。"
      spellcheck="false"
      autocomplete="off"
      aria-describedby="local-agent-description local-agent-limit"
      :aria-invalid="tooLong"
      :disabled="isRunning"
      @input="invalidate"
    ></textarea>
    <div class="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-slate-500">
      <p>缺少模型缓存时，下载约 500 MB 前会请你确认。</p>
      <p id="local-agent-limit" :class="{ 'font-medium text-red-700': tooLong }">
        {{ source.length }} / {{ LOCAL_DRAFT_SOURCE_LIMIT }} 字符<span v-if="tooLong">，请缩短资料</span>
      </p>
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button
        ref="generateButton"
        type="button"
        class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="isRunning || needsDownloadConfirmation || tooLong || !source.trim()"
        @click="generate()"
      >
        <Sparkles class="h-3.5 w-3.5" />
        生成待审核草稿
      </button>
      <button
        v-if="isRunning"
        type="button"
        class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        @click="cancel"
      >
        <Square class="h-3 w-3" />
        取消生成
      </button>
      <p v-if="isRunning || status" class="text-xs text-slate-700" role="status">{{ isRunning ? phaseLabel : status }}</p>
    </div>
    <div
      v-if="needsDownloadConfirmation"
      class="mt-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
      role="group"
      aria-labelledby="local-agent-download-title"
      aria-describedby="local-agent-download-description"
      @keydown.esc.stop.prevent="declineDownload"
    >
      <p id="local-agent-download-title" class="text-xs font-semibold text-slate-900">下载端侧模型？</p>
      <p id="local-agent-download-description" class="mt-1 text-xs text-slate-600">
        下载约 500 MB，需要联网。可以暂不下载，继续手动填写或导入 JSON。
      </p>
      <div class="mt-2.5 flex flex-wrap gap-2">
        <button
          type="button"
          class="cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
          @click="confirmDownload"
        >
          确认下载并生成
        </button>
        <button
          ref="declineButton"
          type="button"
          class="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          @click="declineDownload"
        >
          暂不下载
        </button>
      </div>
    </div>
    <div v-if="isRunning && phase === 'downloading' && progress !== null" class="mt-2 flex items-center gap-2">
      <progress class="w-full accent-blue-600" :value="progress" max="100" aria-label="当前模型下载进度"></progress>
      <span class="text-xs tabular-nums text-slate-700" aria-hidden="true">{{ progress }}%</span>
    </div>
    <p v-if="error" class="mt-2 text-xs text-red-700" role="alert">{{ error }}</p>
  </div>
</template>
