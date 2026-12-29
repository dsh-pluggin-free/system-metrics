/**
 * Host half of the system metrics bundle: serves a small authenticated JSON
 * snapshot of host CPU, memory, and storage usage on the shared `/api` bridge.
 */

import os from 'node:os'
import { readFile, statfs } from 'node:fs/promises'

const ROUTE = '/api/system-metrics'

function sampleCpu() {
  let idle = 0
  let total = 0
  for (const cpu of os.cpus()) {
    const times = cpu.times
    idle += times.idle
    total += times.user + times.nice + times.sys + times.irq + times.idle
  }
  return { idle, total }
}

let previousCpu = sampleCpu()
let lastCpuPercent = 0

function readCpuPercent() {
  const current = sampleCpu()
  const totalDelta = current.total - previousCpu.total
  const idleDelta = current.idle - previousCpu.idle
  previousCpu = current
  if (totalDelta <= 0) return lastCpuPercent
  const percent = 100 * (1 - idleDelta / totalDelta)
  lastCpuPercent = Math.min(100, Math.max(0, percent))
  return lastCpuPercent
}

async function readMemory() {
  const total = os.totalmem()
  let available = os.freemem()
  if (process.platform === 'linux') {
    try {
      const meminfo = await readFile('/proc/meminfo', 'utf8')
      const match = /^MemAvailable:\s+(\d+)\s+kB$/m.exec(meminfo)
      if (match !== null) available = Number(match[1]) * 1024
    } catch {
      // Fall back to os.freemem() when /proc/meminfo is unavailable.
    }
  }
  const used = Math.max(0, total - available)
  return {
    used,
    total,
    percent: total > 0 ? (used / total) * 100 : 0,
  }
}

async function readStorage() {
  const candidates = [
    process.env.DSH_PROFILE_DIR,
    os.homedir(),
    process.platform === 'win32' ? undefined : '/',
  ].filter((candidate) => typeof candidate === 'string' && candidate.length > 0)

  for (const candidate of candidates) {
    try {
      const stats = await statfs(candidate)
      const total = stats.blocks * stats.bsize
      const used = Math.max(0, (stats.blocks - stats.bfree) * stats.bsize)
      return {
        used,
        total,
        percent: total > 0 ? (used / total) * 100 : 0,
      }
    } catch {
      // Try the next candidate; a host can lack a home directory or the path
      // may not be readable in a sandboxed process.
    }
  }
  return null
}

/**
 * Read one fresh metrics snapshot. CPU usage is measured since the previous
 * read, so a client polling once per second receives a one-second average.
 * @returns {Promise<{ cpu: number, memory: object, storage: object | null }>}
 */
export async function collectMetrics() {
  const [memory, storage] = await Promise.all([readMemory(), readStorage()])
  return {
    cpu: readCpuPercent(),
    memory,
    storage,
  }
}

/**
 * Register the authenticated metrics endpoint on the Connection fetch bridge.
 * @param {object} ctx - Host plugin context with `connection`.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async () => {
      const metrics = await collectMetrics()
      return new Response(JSON.stringify(metrics), {
        status: 200,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
        },
      })
    },
  }), 'system-metrics: /api/system-metrics')
}

export const inject = ['connection']
