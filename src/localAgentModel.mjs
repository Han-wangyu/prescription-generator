export const MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct'
export const MODEL_REVISION = '22942cb7d7ba4cc81bb4673549ca4d4614469b5e'
export const MODEL_WEIGHT_FILE = 'onnx/model_quantized.onnx'
export const MODEL_CACHE_NAME = 'transformers-cache'

const modelHost = 'https://huggingface.co'
const modelPath = `/${MODEL_ID}/resolve/`
export const MODEL_WEIGHT_URL = `${modelHost}${modelPath}${MODEL_REVISION}/${MODEL_WEIGHT_FILE}`
const modelWeightBytes = 512096557

export async function hasCachedModelWeights(cacheStorage) {
  try {
    const storage = cacheStorage ?? globalThis.caches
    const response = await storage?.match(MODEL_WEIGHT_URL, { cacheName: MODEL_CACHE_NAME })
    return response?.status === 200 && Number(response.headers.get('content-length')) === modelWeightBytes
  } catch {
    return false
  }
}

export function isModelWeightDownload(input, init) {
  const method = init?.method ?? input?.method ?? 'GET'
  if (method.toUpperCase() !== 'GET') return false

  const url = new URL(input?.url ?? input, MODEL_WEIGHT_URL)
  return url.origin === modelHost && url.pathname.startsWith(modelPath) && url.pathname.endsWith(`/${MODEL_WEIGHT_FILE}`)
}
