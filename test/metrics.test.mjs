import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, collectMetrics } from '../index.js'

function finitePercent(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}

test('collectMetrics returns a complete snapshot', async () => {
  await new Promise((resolve) => setTimeout(resolve, 20))
  const metrics = await collectMetrics()

  assert.ok(finitePercent(metrics.cpu))
  assert.ok(metrics.memory.total > 0)
  assert.ok(metrics.memory.used >= 0 && metrics.memory.used <= metrics.memory.total)
  assert.ok(finitePercent(metrics.memory.percent))
  if (metrics.storage !== null) {
    assert.ok(metrics.storage.total > 0)
    assert.ok(metrics.storage.used >= 0 && metrics.storage.used <= metrics.storage.total)
    assert.ok(finitePercent(metrics.storage.percent))
  }
})

test('apply registers the authenticated metrics fetch route', async () => {
  let route
  let registeredEffect
  const ctx = {
    effect(callback) {
      registeredEffect = callback()
      return registeredEffect
    },
    connection: {
      fetch: {
        register(candidate) {
          route = candidate
          return async () => {}
        },
      },
    },
  }

  apply(ctx)

  assert.equal(typeof registeredEffect, 'function')
  assert.equal(route.path, '/api/system-metrics')
  assert.deepEqual(route.methods, ['GET'])
  assert.equal(route.requestBody, 'buffered')

  const response = await route.fetch(new Request('http://127.0.0.1/api/system-metrics'))
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.match(response.headers.get('content-type') ?? '', /application\/json/)

  const body = await response.json()
  assert.ok(finitePercent(body.cpu))
  assert.ok(body.memory.total > 0)
  assert.ok(body.memory.used >= 0 && body.memory.used <= body.memory.total)
})
