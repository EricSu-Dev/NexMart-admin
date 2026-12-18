import { ElNotification } from 'element-plus'
import request from '@/utils/request'

const WS_PATH = '/ws/order'
const RECONNECT_DELAY = 3000
const ORDER_AUDIO = new URL('../叮咚，你有新订单.mp3', import.meta.url).href

function buildWsUrl(ticket) {
  const url = new URL(WS_PATH, window.location.origin)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  url.searchParams.set('ticket', ticket)
  return url.toString()
}

let ws = null
let reconnectTimer = null
let isManualClose = false

function playOrderSound() {
  const audio = new Audio(ORDER_AUDIO)
  audio.play().catch(e => console.warn('[WebSocket] 音频播放失败:', e))
}

async function connect() {
  isManualClose = false
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return
  let data
  try {
    ({ data } = await request.post('/common/ws-ticket?channel=order'))
  } catch (error) {
    console.error('[WebSocket] Failed to get ticket:', error)
    if (!isManualClose) reconnect()
    return
  }
  if (isManualClose || ws) return
  ws = new WebSocket(buildWsUrl(data.ticket))

  ws.onopen = () => {
    console.log('[WebSocket] 连接成功')
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
  }

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      handleMessage(data)
    } catch (e) {
      console.error('[WebSocket] 消息解析失败:', e)
    }
  }

  ws.onerror = (error) => {
    console.error('[WebSocket] 连接错误:', error)
  }

  ws.onclose = () => {
    ws = null
    console.log('[WebSocket] 连接关闭')
    if (!isManualClose) {
      reconnect()
    }
  }
}

function handleMessage(data) {
  const { type, orderId, amount, time } = data

  if (type === 'NEW_ORDER') {
    playOrderSound()
    ElNotification({
      title: '新订单通知',
      message: `订单 #${orderId} 支付成功，金额 ¥${amount}，时间 ${time}`,
      type: 'success',
      duration: 0,
      position: 'top-right'
    })
  } else if (type === 'REFUND_APPLY') {
    ElNotification({
      title: '退款申请通知',
      message: `订单 #${orderId} 申请退款，金额 ¥${amount}，时间 ${time}`,
      type: 'warning',
      duration: 0,
      position: 'top-right'
    })
  } else if (type === 'CANCEL_ORDER') {
    ElNotification({
      title: '取消订单通知',
      message: `订单 #${orderId} 已取消，金额 ¥${amount}，时间 ${time}`,
      type: 'info',
      duration: 0,
      position: 'top-right'
    })
  } else if (type === 'CANCEL_REFUND_APPLY') {
    ElNotification({
      title: '取消退款申请通知',
      message: `订单 #${orderId} 已取消退款申请，金额 ¥${amount}，时间 ${time}`,
      type: 'info',
      duration: 0,
      position: 'top-right'
    })
  }
}

function reconnect() {
  if (reconnectTimer) {
    return
  }
  console.log(`[WebSocket] ${RECONNECT_DELAY / 1000} 秒后尝试重连...`)
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connect()
  }, RECONNECT_DELAY)
}

function disconnect() {
  isManualClose = true
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (ws) {
    ws.close()
    ws = null
  }
}

export function useWebSocket() {
  return {
    connect,
    disconnect
  }
}
