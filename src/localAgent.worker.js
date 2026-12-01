import { env, pipeline } from '@huggingface/transformers'
import { buildLocalDraftMessages } from './localDraftGrounding.mjs'
import { MODEL_CACHE_NAME, MODEL_ID, MODEL_REVISION, MODEL_WEIGHT_FILE, isModelWeightDownload } from './localAgentModel.mjs'

env.allowLocalModels = false
env.cacheKey = MODEL_CACHE_NAME
const wasm = env.backends.onnx.wasm
if (wasm && !self.crossOriginIsolated) wasm.numThreads = 1

let generator
let device = self.navigator.gpu ? 'webgpu' : 'wasm'
let allowWeightDownload = false
let downloadRequired = false

const modelFetch = env.fetch
env.fetch = (input, options) => {
  if (!allowWeightDownload && isModelWeightDownload(input, options)) {
    // The browser may have evicted the weights after the main thread checked them.
    downloadRequired = true
    throw new Error('Model weight download requires confirmation')
  }
  return modelFetch(input, options)
}

function progress(phase, percent) {
  self.postMessage({ type: 'progress', phase, progress: percent, device })
}

async function loadGenerator() {
  progress('loading')
  generator = await pipeline('text-generation', MODEL_ID, {
    revision: MODEL_REVISION,
    dtype: 'q8',
    device,
    progress_callback: (event) => {
      if (!allowWeightDownload || event.file !== MODEL_WEIGHT_FILE) return
      if (event.status === 'progress' && Number.isFinite(event.progress)) {
        progress('downloading', Math.round(event.progress))
      } else if (event.status === 'download') {
        progress('downloading')
      }
    },
  })
}

async function run(messages) {
  let stage = 'load'
  try {
    if (!generator) await loadGenerator()

    stage = 'generate'
    progress('generating')
    const output = await generator(messages, {
      do_sample: false,
      max_new_tokens: 256,
    })
    const response = output[0]?.generated_text?.at(-1)
    if (response?.role !== 'assistant' || typeof response.content !== 'string') throw new Error('Invalid model output')
    self.postMessage({ type: 'result', result: response.content })
  } catch {
    if (downloadRequired) {
      self.postMessage({ type: 'error', code: 'download-required' })
      return
    }
    if (device === 'webgpu') {
      try {
        await generator?.dispose()
      } catch {
        // A lost GPU device may also prevent disposal.
      }
      generator = undefined
      device = 'wasm'
      await run(messages)
    } else {
      self.postMessage({ type: 'error', code: stage })
    }
  }
}

self.addEventListener('message', async ({ data: { source, allowWeightDownload: approved } }) => {
  allowWeightDownload = approved === true
  downloadRequired = false
  try {
    await run(buildLocalDraftMessages(source))
  } catch {
    self.postMessage({ type: 'error', code: 'generate' })
  } finally {
    allowWeightDownload = false
  }
})
