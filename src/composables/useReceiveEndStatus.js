import { onScopeDispose, readonly, ref } from 'vue'

// 后端 LocalDateTime 按项目时区 Asia/Shanghai 返回不带时区的时间字符串
const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000
const NAIVE_DATE_TIME_RE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/

/**
 * 解析后端返回的领取截止时间（YYYY-MM-DDTHH:mm:ss，按 Asia/Shanghai 理解）。
 * 缺失、空值或解析失败返回 null，调用方应沿用原上下架状态。
 */
export function parseReceiveEnd(value) {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text) return null
  const match = NAIVE_DATE_TIME_RE.exec(text)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = match[6] === undefined ? 0 : Number(match[6])
  const millisecond = match[7] ? Number((match[7] + '000').slice(0, 3)) : 0
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return null
  }

  const wallMs = Date.UTC(year, month - 1, day, hour, minute, second, millisecond)
  const check = new Date(wallMs)
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute ||
    check.getUTCSeconds() !== second
  ) {
    return null
  }
  return wallMs - SHANGHAI_OFFSET_MS
}

/**
 * 与后端 now.isAfter(receiveEnd) 保持一致：恰好等于截止时刻时尚未过期。
 */
export function isReceiveExpired(receiveEnd, nowMs = Date.now()) {
  const endMs = parseReceiveEnd(receiveEnd)
  if (endMs === null) return false
  return nowMs > endMs
}

/**
 * 页面级共享时钟 + 状态列展示派生。只派生展示值，不修改 row.status。
 * 每页调用一次即可，离开页面时自动清理计时器。
 */
export function useReceiveEndStatus() {
  const now = ref(Date.now())
  let timeoutId = null
  let intervalId = null

  const tick = () => {
    now.value = Date.now()
  }
  const handleVisibilityChange = () => {
    if (!document.hidden) tick()
  }

  // 对齐到下一个整秒，页面停留跨过领取截止时间时标签可自动更新
  const delay = 1000 - (Date.now() % 1000)
  timeoutId = setTimeout(() => {
    tick()
    intervalId = setInterval(tick, 1000)
  }, delay)
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }

  onScopeDispose(() => {
    clearTimeout(timeoutId)
    clearInterval(intervalId)
    timeoutId = null
    intervalId = null
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  })

  const getStatusTag = (row, endField) => {
    const isOn = row?.status === 1
    const originalStatus = isOn ? '上架' : '下架'
    if (!isReceiveExpired(row?.[endField], now.value)) {
      return {
        type: isOn ? 'success' : 'info',
        label: originalStatus,
        title: undefined
      }
    }
    return {
      type: 'info',
      label: '已过期',
      title: `领取已截止，原上架状态为${originalStatus}`
    }
  }

  return { now: readonly(now), getStatusTag }
}
