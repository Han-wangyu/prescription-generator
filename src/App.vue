<script setup>
import { computed, ref } from 'vue'
import { toJpeg } from 'html-to-image'
import { Download, FileText, Pill, RefreshCw, RotateCcw, Sparkles } from '@lucide/vue'
import DraftAssistant from './components/DraftAssistant.vue'
import MedicineCatalog from './components/MedicineCatalog.vue'

function generatePrescriptionId() {
  return Math.floor(Math.random() * 100000000000) + 1
}

const id = ref(generatePrescriptionId())
const name = ref('')
const sex = ref('')
const bornYear = ref('')
const date = ref('')
const sick = ref('')
const medicine = ref('')
const count = ref('')
const method = ref('')
const times = ref('')
const pills = ref('')

const formFields = { name, sex, bornYear, date, sick, medicine, count, method, times, pills }
const currentFields = computed(() => Object.fromEntries(
  Object.entries(formFields).map(([key, field]) => [key, field.value]),
))

function applyFields(fields) {
  for (const [key, value] of Object.entries(fields)) {
    if (Object.hasOwn(formFields, key)) {
      formFields[key].value = value
    }
  }
}

function fillDemoData() {
  applyFields({
    name: '示例甲',
    sex: '男',
    bornYear: 2001,
    date: new Date().toISOString().slice(0, 10),
    sick: '演示诊断（季节性感冒）',
    medicine: '演示片 10mg × 12片/盒',
    count: 2,
    method: '口服',
    times: '3',
    pills: '1/2',
  })
}

function resetForm() {
  for (const field of Object.values(formFields)) {
    field.value = ''
  }
  id.value = generatePrescriptionId()
}

function refreshId() {
  id.value = generatePrescriptionId()
}

const age = computed(() => {
  const birthYear = Number(bornYear.value)
  const dateYear = /^(\d{4})(?=$|[-/.年])/.exec(String(date.value).trim())?.[1]
  const referenceYear = dateYear ? Number(dateYear) : new Date().getFullYear()

  if (!Number.isInteger(birthYear) || birthYear <= 0 || birthYear > referenceYear) {
    return ''
  }

  return `${referenceYear - birthYear}岁`
})

const preview = ref(null)
const isExporting = ref(false)
const exportError = ref('')
const exportNotice = ref('')

async function downloadPrescription() {
  if (!preview.value || isExporting.value) return
  isExporting.value = true
  exportError.value = ''
  exportNotice.value = ''

  try {
    const dataUrl = await toJpeg(preview.value, {
      quality: 0.95,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
    })
    const link = document.createElement('a')
    link.download = `prescription-P${id.value}.jpeg`
    link.href = dataUrl
    link.click()
    exportNotice.value = `已导出 prescription-P${id.value}.jpeg`
    id.value = generatePrescriptionId()
  } catch {
    exportError.value = '下载失败，请重试。'
  } finally {
    isExporting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <header class="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Pill class="h-5 w-5" />
          </div>
          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Prescription Generator
            </h1>
            <p class="text-xs text-slate-500 sm:text-sm">
              纯前端演示处方笺生成器 · 实时预览 · 端侧小模型填表 · 一键导出 JPEG
            </p>
          </div>
        </div>
        <span class="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
          仅供演示 · Demo Only
        </span>
      </div>
    </header>

    <main class="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:items-start">
      <!-- 左侧：智能填表 + 表单 + 常用药品 -->
      <div class="space-y-5 lg:col-span-7">
        <DraftAssistant :current-fields="currentFields" @apply="applyFields" />

        <section
          aria-labelledby="prescription-form-title"
          class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 id="prescription-form-title" class="flex items-center gap-2 text-base font-semibold text-slate-900">
              <FileText class="h-4 w-4 text-emerald-600" />
              处方表单
            </h2>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                @click="fillDemoData"
              >
                <Sparkles class="h-3.5 w-3.5 text-emerald-600" />
                填入示例
              </button>
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                @click="resetForm"
              >
                <RotateCcw class="h-3.5 w-3.5" />
                清空
              </button>
            </div>
          </div>

          <div
            class="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
            role="group"
            aria-labelledby="prescription-form-title"
          >
            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
              姓名
              <input
                v-model="name"
                type="text"
                placeholder="例如：示例甲"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
              性别
              <input
                v-model="sex"
                type="text"
                placeholder="男 / 女"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
              出生年份
              <input
                v-model="bornYear"
                type="number"
                placeholder="例如：2001"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
              开方日期
              <input
                v-model="date"
                type="text"
                placeholder="YYYY-MM-DD"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700 sm:col-span-2">
              临床诊断
              <input
                v-model="sick"
                type="text"
                placeholder="例如：演示诊断"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700 sm:col-span-2">
              药品种类 / 规格
              <input
                v-model="medicine"
                type="text"
                placeholder="例如：演示药品 10mg × 12片/盒"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
              数量（盒）
              <input
                v-model="count"
                type="number"
                placeholder="例如：2"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
              使用方式
              <input
                v-model="method"
                type="text"
                placeholder="例如：口服"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
              每日服用次数
              <input
                v-model="times"
                type="text"
                placeholder="例如：3"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>

            <label class="flex flex-col gap-1 text-xs font-medium text-slate-700">
              每次服用片数
              <input
                v-model="pills"
                type="text"
                placeholder="例如：1/2"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
            </label>
          </div>
        </section>

        <MedicineCatalog
          :current-medication="{ medicine, count, method, times, pills }"
          @apply="applyFields"
        />
      </div>

      <!-- 右侧：实时处方笺预览 & 导出 -->
      <div class="space-y-4 lg:sticky lg:top-6 lg:col-span-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-sm font-semibold text-slate-700">实时处方笺预览</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              @click="refreshId"
            >
              <RefreshCw class="h-3.5 w-3.5" />
              换个编号
            </button>
            <button
              id="btn"
              type="button"
              :disabled="isExporting"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-65"
              @click="downloadPrescription"
            >
              <Download class="h-4 w-4" />
              {{ isExporting ? '生成中…' : '导出 JPEG' }}
            </button>
          </div>
        </div>

        <p v-if="exportError" class="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
          {{ exportError }}
        </p>
        <p v-if="exportNotice" class="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700" role="status">
          {{ exportNotice }}
        </p>

        <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
          <div
            id="test"
            ref="preview"
            class="bg-white px-6 py-10 text-black [overflow-wrap:anywhere] sm:px-8"
          >
            <!-- title -->
            <div class="mb-4 text-center">
              <h2 class="text-2xl font-bold tracking-[0.35em]">
                处方笺
              </h2>
              <p class="mt-1 text-xs text-neutral-500">仅供演示</p>
            </div>

            <!-- Information -->
            <div class="flex flex-wrap justify-between gap-y-1.5 text-sm">
              <div class="w-2/3">
                编号：P{{ id }}
              </div>
              <div class="w-1/3">
                日期：{{ date }}
              </div>
              <div class="w-2/3">
                姓名：{{ name }}
              </div>
              <div class="w-1/3">
                性别：{{ sex }}
              </div>
              <div class="w-2/3">
                年龄：{{ age }}
              </div>
              <div class="w-1/3">
                科别：
              </div>
              <div class="w-full">
                地址：
              </div>
              <div class="w-full">
                临床诊断：{{ sick }}
              </div>
            </div>

            <!-- Prescription heading -->
            <div class="mb-4 flex flex-wrap justify-between">
              <div class="mt-3 w-full border-b-2 border-black"></div>
              <div class="mt-2 font-serif text-4xl font-semibold">
                Rp
              </div>
            </div>

            <!-- Name & Count -->
            <div class="flex flex-wrap items-baseline justify-between gap-2 text-base font-medium">
              <div>{{ medicine }}</div>
              <div v-if="count !== ''">&times;{{ count }}盒</div>
            </div>

            <!-- How to take -->
            <div class="mt-1 flex flex-wrap justify-between text-sm">
              <div>
                用法：{{ method }}
                <span v-if="String(pills).trim()" class="ml-1 inline-block">每次{{ pills }}片</span>
                <span v-if="String(times).trim()" class="ml-1 inline-block">每日{{ times }}次</span>
              </div>
            </div>

            <!-- Empty -->
            <div class="mb-40 mt-6 flex flex-wrap justify-between text-xs text-neutral-500">
              <div>以下空白</div>
            </div>

            <footer class="text-sm">
              <div class="grid grid-cols-2 gap-x-4 gap-y-2">
                <div>医&nbsp;&nbsp;师：</div>
                <div>审核医师：</div>
                <div>调&nbsp;&nbsp;配：</div>
                <div>审对/发药人：</div>
              </div>
              <div class="mt-3 flex items-baseline justify-between gap-3 border-t-2 border-black pt-2">
                <div class="text-xs">备注：</div>
                <div class="whitespace-nowrap">金额：__________</div>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
