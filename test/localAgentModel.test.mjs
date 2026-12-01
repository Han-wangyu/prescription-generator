import assert from 'node:assert/strict'
import test from 'node:test'
import { hasCachedModelWeights, isModelWeightDownload, MODEL_CACHE_NAME, MODEL_WEIGHT_URL } from '../src/localAgentModel.mjs'

test('checks the complete pinned weights in Cache Storage without opening or downloading them', async () => {
  const response = new Response(null, { headers: { 'content-length': '512096557' } })
  const storage = {
    async match(url, options) {
      assert.equal(url, MODEL_WEIGHT_URL)
      assert.deepEqual(options, { cacheName: MODEL_CACHE_NAME })
      return response
    },
  }

  assert.equal(await hasCachedModelWeights(storage), true)
  assert.equal(response.bodyUsed, false)
})

test('requires download confirmation for missing, partial or unavailable cached weights', async () => {
  const cases = [undefined, new Response(null, { status: 206 }), new Response(null, { headers: { 'content-length': '1024' } })]
  for (const response of cases) {
    assert.equal(await hasCachedModelWeights({ match: async () => response }), false)
  }
  assert.equal(await hasCachedModelWeights({ match: async () => { throw new Error('Storage unavailable') } }), false)
})

test('guards binary weight GET requests and allows lightweight requests', () => {
  assert.equal(isModelWeightDownload(MODEL_WEIGHT_URL), true)
  assert.equal(isModelWeightDownload(`${MODEL_WEIGHT_URL}?download=true`), true)
  assert.equal(isModelWeightDownload(new Request(MODEL_WEIGHT_URL)), true)
  assert.equal(isModelWeightDownload(MODEL_WEIGHT_URL, { method: 'HEAD' }), false)
  assert.equal(isModelWeightDownload(MODEL_WEIGHT_URL.replace('onnx/model_quantized.onnx', 'tokenizer.json')), false)
  assert.equal(isModelWeightDownload(MODEL_WEIGHT_URL.replace('huggingface.co', 'example.com')), false)
})
