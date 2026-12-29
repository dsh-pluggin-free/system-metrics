window.__ModuleLoader__.load({
  id: 'dsh-system-metrics',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'systemMetrics'

    const zh = {
      cpu: 'CPU',
      memory: '内存',
      storage: '存储',
      title: '系统资源',
      memoryValue: '内存已用 {percent}，{used}/{total}{unit}',
      storageValue: '存储已用 {percent}，{used}/{total}{unit}',
      aria: '系统资源：CPU {cpu}，{memory}，{storage}。存储范围为 DSH 配置目录或用户主目录所在文件系统',
      unavailable: '暂时不可用',
    }
    const en = {
      cpu: 'CPU',
      memory: 'MEM',
      storage: 'DISK',
      title: 'System resources',
      memoryValue: 'memory used {percent}, {used}/{total} {unit}B',
      storageValue: 'storage used {percent}, {used}/{total} {unit}B',
      aria: 'System resources: CPU {cpu}, {memory}, {storage}. Storage is the filesystem holding the DSH profile or home directory',
      unavailable: 'temporarily unavailable',
    }

    let snapshot = { data: null, error: false }
    const listeners = new Set()

    function getSnapshot() {
      return snapshot
    }

    function updateSnapshot(next) {
      snapshot = next
      for (const listener of listeners) listener()
    }

    function subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    }

    function sendRequest(url, init = {}) {
      const carrier = globalThis.__DSH_TRANSPORT__?.fetch
      const request = { credentials: 'same-origin', ...init }
      return carrier === undefined ? fetch(url, request) : carrier(url, request)
    }

    function formatPercent(value) {
      return Number.isFinite(value) ? `${Math.round(value)}%` : '--'
    }

    function capacityValue(metrics) {
      if (metrics === null || metrics === undefined) return null
      const useTebibytes = metrics.total >= 1024 ** 4
      if (useTebibytes) {
        const format = (bytes) => {
          const value = bytes / 1024 ** 4
          return value < 0.1 ? value.toFixed(2) : value.toFixed(1)
        }
        return { used: format(metrics.used), total: format(metrics.total), unit: 'T' }
      }
      const format = (bytes) => String(Math.round(bytes / 1024 ** 3))
      return { used: format(metrics.used), total: format(metrics.total), unit: 'G' }
    }

    function capacityText(metrics) {
      const capacity = capacityValue(metrics)
      if (capacity === null) return '--'
      return `${formatPercent(metrics.percent)} ${capacity.used}/${capacity.total}${capacity.unit}`
    }

    function capacityDetail(metrics, label, translate) {
      const capacity = capacityValue(metrics)
      if (capacity === null) return `${translate(label)} --`
      return translate(label === 'memory' ? 'memoryValue' : 'storageValue', {
        percent: formatPercent(metrics.percent),
        used: capacity.used,
        total: capacity.total,
        unit: capacity.unit,
      })
    }

    function Group({ label, value, labelStyle }) {
      return h('span', { style: { display: 'inline-flex', alignItems: 'baseline', gap: 2, minWidth: 0 } },
        h('span', { style: labelStyle }, label),
        h('span', { style: { fontVariantNumeric: 'tabular-nums' } }, value),
      )
    }

    function MetricsRow({ wide, children, t }) {
      const state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot) ?? snapshot

      if (!wide) return children

      const translate = typeof t === 'function'
        ? t
        : (key) => zh[key] ?? key
      const data = state.data
      const cpu = data === null ? '--' : formatPercent(data.cpu)
      const memory = data === null ? '--' : capacityText(data.memory)
      const storage = data === null ? '--' : capacityText(data.storage)
      const memoryDetail = capacityDetail(data === null ? null : data.memory, 'memory', translate)
      const storageDetail = capacityDetail(data === null ? null : data.storage, 'storage', translate)
      const title = data === null
        ? `${translate('title')}${state.error ? ` — ${translate('unavailable')}` : ''}`
        : translate('aria', {
            cpu,
            memory: memoryDetail,
            storage: storageDetail,
          })
      const labelStyle = {
        color: 'var(--dsw-alias-label-secondary)',
      }

      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6, width: '100%', minWidth: 0 } },
        h('div', {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            gap: 4,
            minWidth: 0,
            overflow: 'hidden',
            color: 'var(--dsw-alias-label-secondary)',
            fontSize: 10.5,
            lineHeight: '15px',
            whiteSpace: 'nowrap',
          },
          title,
          role: 'group',
          'aria-label': title,
        },
        h(Group, { label: translate('cpu'), value: cpu, labelStyle }),
        h(Group, { label: translate('memory'), value: memory, labelStyle }),
        h(Group, { label: translate('storage'), value: storage, labelStyle })),
        children,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'system-metrics: dictionaries')

        ctx.effect(() => {
          let stopped = false
          let inFlight = false
          const controller = new AbortController()

          async function tick() {
            if (inFlight || stopped) return
            inFlight = true
            const requestController = new AbortController()
            const abortFromOwner = () => { requestController.abort() }
            controller.signal.addEventListener('abort', abortFromOwner)
            let timedOut = false
            const timeout = window.setTimeout(() => {
              timedOut = true
              requestController.abort()
            }, 2500)
            try {
              const url = new URL('/api/system-metrics', document.baseURI)
              const init = { signal: requestController.signal, credentials: 'same-origin' }
              const response = await sendRequest(url, init)
              if (!response.ok) throw new Error(`system metrics returned HTTP ${response.status}`)
              const data = await response.json()
              if (!stopped) updateSnapshot({ data, error: false })
            } catch (error) {
              if (!stopped && (error?.name !== 'AbortError' || timedOut)) {
                updateSnapshot({ data: null, error: true })
              }
            } finally {
              window.clearTimeout(timeout)
              controller.signal.removeEventListener('abort', abortFromOwner)
              inFlight = false
            }
          }

          void tick()
          const timer = window.setInterval(tick, 1000)
          return () => {
            stopped = true
            window.clearInterval(timer)
            controller.abort()
          }
        }, 'system-metrics: polling')

        ctx.slots.inject('sidebar.session.action', () => ctx.slots.register({
          name: 'sidebar.session.action',
          id: 'system-metrics',
          order: 10,
          locale: NS,
        }, MetricsRow))
      },
    }
  },
})
