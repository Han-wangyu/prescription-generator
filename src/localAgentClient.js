import { hasCachedModelWeights } from './localAgentModel.mjs'

const idleTimeout = 4 * 60_000

let worker
let stopRequest
let modelLoaded = false

function clientError(code) {
  return Object.assign(new Error(code), { code })
}

function abortError() {
  return new DOMException('本次已取消。', 'AbortError')
}

export function releaseLocalAgent() {
  if (stopRequest) {
    stopRequest(abortError())
  } else {
    worker?.terminate()
    worker = undefined
    modelLoaded = false
  }
}

export async function generateLocalDraft(source, { signal, onProgress, allowWeightDownload = false } = {}) {
  if (typeof Worker !== 'function' || typeof WebAssembly !== 'object') throw clientError('unsupported')
  if (stopRequest) throw clientError('busy')
  if (signal?.aborted) throw abortError()

  if (allowWeightDownload !== true && !modelLoaded) {
    const cached = await hasCachedModelWeights()
    if (signal?.aborted) throw abortError()
    if (stopRequest) throw clientError('busy')
    if (!cached && !modelLoaded) throw clientError('download-required')
  }

  try {
    worker ??= new Worker(new URL('./localAgent.worker.js', import.meta.url), { type: 'module' })
  } catch {
    throw clientError('load')
  }

  const session = worker
  return new Promise((resolve, reject) => {
    let timer

    function settle(error, result) {
      clearTimeout(timer)
      session.removeEventListener('message', receive)
      session.removeEventListener('error', onError)
      session.removeEventListener('messageerror', onError)
      signal?.removeEventListener('abort', onAbort)
      stopRequest = undefined

      if (error) {
        session.terminate()
        worker = undefined
        modelLoaded = false
        reject(error)
      } else {
        modelLoaded = true
        resolve(result)
      }
    }

    function resetTimer() {
      clearTimeout(timer)
      timer = setTimeout(() => settle(clientError('timeout')), idleTimeout)
    }

    function receive({ data }) {
      if (data.type === 'progress') {
        resetTimer()
        onProgress?.({ phase: data.phase, progress: data.progress, device: data.device })
      } else if (data.type === 'result') {
        settle(null, data.result)
      } else if (data.type === 'error') {
        settle(clientError(data.code))
      }
    }

    function onError(event) {
      event.preventDefault()
      settle(clientError('load'))
    }

    function onAbort() {
      settle(abortError())
    }

    stopRequest = settle
    session.addEventListener('message', receive)
    session.addEventListener('error', onError)
    session.addEventListener('messageerror', onError)
    signal?.addEventListener('abort', onAbort, { once: true })
    resetTimer()
    try {
      session.postMessage({ source, allowWeightDownload: allowWeightDownload === true })
    } catch {
      settle(clientError('generate'))
    }
  })
}
