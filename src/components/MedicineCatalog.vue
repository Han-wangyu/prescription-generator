<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Bookmark, Save, Trash2 } from '@lucide/vue'

const props = defineProps({
  currentMedication: { type: Object, required: true },
})
const emit = defineEmits(['apply'])

const storagePrefix = 'prescription-generator.medicine-catalog.v1:'
const entries = ref([])
const selectedKey = ref('')
const message = ref('')
const selectedEntry = computed(() => entries.value.find((entry) => entryKey(entry) === selectedKey.value))

function toEntry({ medicine, count, method, times, pills }) {
  return {
    medicine: typeof medicine === 'string' ? medicine.trim() : '',
    count: Number.isFinite(Number(count)) && String(count).trim() !== '' ? Number(count) : '',
    method: typeof method === 'string' ? method.trim() : '',
    times: typeof times === 'string' ? times.trim() : '',
    pills: typeof pills === 'string' ? pills.trim() : '',
  }
}

function entryKey(entry) {
  return storagePrefix + JSON.stringify(entry)
}

function entryLabel(entry) {
  return [
    entry.medicine,
    entry.count !== '' && `${entry.count} 盒`,
    entry.method,
    entry.times && `每日 ${entry.times} 次`,
    entry.pills && `每次 ${entry.pills} 片`,
  ].filter(Boolean).join(' · ')
}

function readEntries() {
  return Object.keys(window.localStorage)
    .filter((key) => key.startsWith(storagePrefix))
    .sort()
    .map((key) => JSON.parse(key.slice(storagePrefix.length)))
    .filter((entry) => entry && typeof entry === 'object')
    .map(toEntry)
    .filter((entry) => entry.medicine)
}

function refresh(event) {
  if (event && event.key !== null && !event.key.startsWith(storagePrefix)) return
  try {
    entries.value = readEntries()
    if (!selectedEntry.value) selectedKey.value = ''
  } catch {
    message.value = '无法读取本浏览器的常用药品。'
  }
}

function saveCurrentMedication() {
  const entry = toEntry(props.currentMedication)
  if (!entry.medicine) {
    message.value = '请先填写药品种类或规格。'
    return
  }

  const key = entryKey(entry)
  try {
    const storage = window.localStorage
    const alreadySaved = storage.getItem(key) !== null
    storage.setItem(key, '')
    entries.value = readEntries()
    selectedKey.value = key
    message.value = alreadySaved ? '这条用药记录已保存。' : '已保存到本浏览器。'
  } catch {
    message.value = '无法保存常用药品，请检查浏览器的存储权限。'
  }
}

function applySelectedEntry() {
  if (!selectedEntry.value) return

  emit('apply', selectedEntry.value)
  message.value = '已填入所选用药记录。'
}

function removeSelectedEntry() {
  if (!selectedEntry.value) return

  try {
    window.localStorage.removeItem(selectedKey.value)
    entries.value = readEntries()
    selectedKey.value = ''
    message.value = '已移除所选用药记录。'
  } catch {
    message.value = '无法移除所选用药记录，请检查浏览器的存储权限。'
  }
}

onMounted(() => {
  refresh()
  window.addEventListener('storage', refresh)
})
onUnmounted(() => window.removeEventListener('storage', refresh))
</script>

<template>
  <details class="rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm">
    <summary class="flex cursor-pointer items-center gap-2 font-semibold text-slate-900">
      <Bookmark class="h-4 w-4 text-emerald-600" />
      常用药品收藏夹
      <span v-if="entries.length" class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-600">
        {{ entries.length }}
      </span>
    </summary>
    <p class="mb-3 mt-2 text-xs text-slate-600">
      药品和用量保存在当前浏览器 localStorage 中，支持多标签页同步。填入时会替换处方里的现有用药字段。
    </p>
    <div class="flex flex-wrap items-center gap-2">
      <label for="medicine-catalog" class="sr-only">已保存记录</label>
      <select
        id="medicine-catalog"
        v-model="selectedKey"
        class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 sm:w-64"
        :disabled="entries.length === 0"
      >
        <option disabled value="">{{ entries.length ? '选择已保存的用药记录' : '暂无记录' }}</option>
        <option v-for="entry in entries" :key="entryKey(entry)" :value="entryKey(entry)">
          {{ entryLabel(entry) }}
        </option>
      </select>
      <button
        type="button"
        class="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="!selectedEntry"
        @click="applySelectedEntry"
      >
        填入用药栏
      </button>
      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="!selectedEntry"
        @click="removeSelectedEntry"
      >
        <Trash2 class="h-3.5 w-3.5" />
        移除
      </button>
      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
        @click="saveCurrentMedication"
      >
        <Save class="h-3.5 w-3.5" />
        保存当前用药
      </button>
    </div>
    <p v-if="message" class="mt-2 text-xs text-slate-600" role="status">{{ message }}</p>
  </details>
</template>
