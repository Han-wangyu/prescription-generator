import { env, pipeline } from '@huggingface/transformers'
import { buildLocalDraftMessages } from './localDraftGrounding.mjs'

const model = 'onnx-community/Qwen2.5-0.5B-Instruct'
const revision = '22942cb7d7ba4cc81bb4673549ca4d4614469b5e'
const weights = 'onnx/model_quantized.onnx'

env.allowLocalModels = false
const wasm = env.backends.onnx.wasm
if (wasm && !self.crossOriginIsolated) wasm.numThreads = 1

let generator
let device = self.navigator.gpu ? 'webgpu' : 'wasm'

function progress(phase, percent) {
  self.postMessage({ type: 'progress', phase, progress: percent, device })
}

async function loadGenerator() {
  progress('loading')
  generator = await pipeline('text-generation', model, {
    revision,
    dtype: 'q8',
    device,
    progress_callback: (event) => {
      if (event.file !== weights) return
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

self.addEventListener('message', async ({ data }) => {
  try {
    await run(buildLocalDraftMessages(data))
  } catch {
    self.postMessage({ type: 'error', code: 'generate' })
  }
})
