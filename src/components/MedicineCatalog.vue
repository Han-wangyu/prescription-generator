<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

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
    count: Number.isFinite(count) ? count : '',
    method: typeof method === 'string' ? method.trim() : '',
    times: typeof times === 'string' ? times.trim() : '',
    pills: typeof pills === 'string' ? pills.trim() : '',
  }
}

function entryKey(entry) {
  // Separate keys let different tabs change individual records independently.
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
  <details class="mx-4 my-4 rounded border border-gray-300 p-3 text-sm">
    <summary class="cursor-pointer font-semibold">常用药品</summary>
    <p class="mb-3 mt-2 text-gray-700">
      药品和用量保存在当前浏览器。填入记录时会替换处方里的现有用药字段。
    </p>
    <div class="flex flex-wrap items-center gap-2">
      <label for="medicine-catalog">已保存记录</label>
      <select
        id="medicine-catalog"
        v-model="selectedKey"
        class="w-full rounded border border-gray-300 bg-white px-2 py-1 sm:w-64"
        :disabled="entries.length === 0"
      >
        <option disabled value="">{{ entries.length ? '请选择' : '暂无记录' }}</option>
        <option v-for="entry in entries" :key="entryKey(entry)" :value="entryKey(entry)">
          {{ entryLabel(entry) }}
        </option>
      </select>
      <button
        type="button"
        class="rounded border border-gray-400 px-2 py-1 disabled:opacity-50"
        :disabled="!selectedEntry"
        @click="applySelectedEntry"
      >
        填入用药栏
      </button>
      <button
        type="button"
        class="rounded border border-gray-400 px-2 py-1 disabled:opacity-50"
        :disabled="!selectedEntry"
        @click="removeSelectedEntry"
      >
        移除所选
      </button>
      <button type="button" class="rounded border border-gray-400 px-2 py-1" @click="saveCurrentMedication">
        保存当前用药
      </button>
    </div>
    <p class="mt-2" role="status">{{ message }}</p>
  </details>
</template>
