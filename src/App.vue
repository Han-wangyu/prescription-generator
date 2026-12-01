<script setup>
import {computed, ref} from "vue";
import domtoimage from 'dom-to-image'
import DraftAssistant from './components/DraftAssistant.vue'
import MedicineCatalog from './components/MedicineCatalog.vue'

const id = Math.floor(Math.random() * 100000000000) + 1;
const name = ref('');
const sex = ref('');
const bornYear = ref('');
const date = ref('');
const sick = ref('');
const medicine = ref('');
const count = ref('');
const method = ref('');
const times = ref('');
const pills = ref('');

const formFields = { name, sex, bornYear, date, sick, medicine, count, method, times, pills };
const currentFields = computed(() => Object.fromEntries(
  Object.entries(formFields).map(([key, field]) => [key, field.value]),
));

function applyFields(fields) {
  for (const [key, value] of Object.entries(fields)) {
    formFields[key].value = value;
  }
}

const age = computed(() => {
  const birthYear = Number(bornYear.value);
  const dateYear = /^(\d{4})(?=$|[-/.年])/.exec(date.value.trim())?.[1];
  const referenceYear = dateYear ? Number(dateYear) : new Date().getFullYear();

  if (!Number.isInteger(birthYear) || birthYear <= 0 || birthYear > referenceYear) {
    return '';
  }

  return `${referenceYear - birthYear}岁`;
});

const preview = ref(null);
const isExporting = ref(false);
const exportError = ref('');

async function downloadPrescription() {
  isExporting.value = true;
  exportError.value = '';

  try {
    const dataUrl = await domtoimage.toJpeg(preview.value, { quality: 0.95 });
    const link = document.createElement('a');
    link.download = 'prescription.jpeg';
    link.href = dataUrl;
    link.click();
    location.reload();
  } catch {
    exportError.value = '下载失败，请重试。';
  } finally {
    isExporting.value = false;
  }
}

</script>

<template>
  <header class="bg-blue-300 p-4 mb-10">
    <div class="max-w-5xl">
      <div class="text-4xl font-bold text-white">
        Prescription Generator
      </div>
    </div>
  </header>
  <DraftAssistant :current-fields="currentFields" @apply="applyFields" />

  <h2 id="prescription-form-title" class="mx-4 mb-2 font-semibold">处方表单</h2>
  <div class="mx-4 grid grid-cols-1 md:grid-cols-3" role="group" aria-labelledby="prescription-form-title">
    <label class="mb-2">
      姓名：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="name" type="text">
    </label>
    <label class="mb-2">
        性别：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="sex" type="text">
    </label>
    <label class="mb-2">
      出生年份：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="bornYear" type="number">
    </label>
    <label class="mb-2">
      日期：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="date" type="text" placeholder="YYYY-MM-DD">
    </label>
    <label class="mb-2">
      临床诊断：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="sick" type="text">
    </label>
    <label class="mb-2">
      药品种类/规格：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="medicine" type="text">
    </label>
    <label class="mb-2">
      数量：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="count" type="number">
    </label>
    <label class="mb-2">
      使用方式：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="method" type="text">
    </label>
    <label class="mb-2">
      每日服用次数：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="times" type="text">
    </label>
    <label class="mb-2">
      每次服用片数：
      <input
          class="rounded border border-gray-300 text-gray-900 placeholder-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          v-model="pills" type="text">
    </label>
  </div>

  <MedicineCatalog :current-medication="{ medicine, count, method, times, pills }" @apply="applyFields" />

  <div class="flex flex-col items-center">
    <button id="btn" type="button" :disabled="isExporting" @click="downloadPrescription">
      {{ isExporting ? '生成中…' : '下载' }}
    </button>
    <p v-if="exportError" class="text-sm text-red-700" role="alert">{{ exportError }}</p>
  </div>

    <div id="test" ref="preview" class="bg-white px-4 py-20 [overflow-wrap:anywhere] sm:px-10">
      <!-- title -->
      <div class="text-2xl mb-2">
        <h1 class="flex justify-center">
          处方笺
        </h1>
        <p class="text-center text-sm">仅供演示</p>
      </div>

      <!-- Information -->
      <div class="flex flex-wrap justify-between">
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
      <div class="mb-5 flex flex-wrap justify-between">
        <!-- Line -->
        <div class="mt-2 w-full border-2 border-transparent border-b-black"></div>

        <div class="text-4xl">
          Rp
        </div>
      </div>

      <!-- Name & Count -->
      <div class="flex flex-wrap justify-between">
        <div>{{ medicine }}</div>
        <div v-if="count !== ''">&times;{{ count }}盒</div>
      </div>

      <!-- How to take -->
      <div class="flex flex-wrap justify-between">
        <div>
          用法：{{ method }}
          <span v-if="pills.trim()" class="inline-block">每次{{ pills }}片</span>
          <span v-if="times.trim()" class="inline-block">每日{{ times }}次</span>
        </div>
      </div>

      <!-- Empty -->
      <div class="mb-72 mt-4 flex flex-wrap justify-between">
        <div>以下空白</div>
      </div>

      <footer>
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
</template>

<style>
#btn {
  display: inline-block;
  background: forestgreen;
  color: #fff;
  border: none;
  padding: 10px 20px;
  margin: 5px;
  border-radius: 5px;
  cursor: pointer;
  text-decoration: none;
  font-size: 15px;
  font-family: inherit;
}

#btn:disabled {
  cursor: wait;
  opacity: 0.65;
}
</style>
