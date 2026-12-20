<template>
  <div>
    <div class="dashboard-heading">
      <h2 class="page-title">概览统计</h2>
      <el-select v-model="trendDays" size="small" class="trend-range" @change="loadTrends">
        <el-option label="近30天" :value="30" />
        <el-option label="近90天" :value="90" />
        <el-option label="近365天" :value="365" />
      </el-select>
    </div>

    <div class="stat-row">
      <div class="stat-card" v-for="card in statCards" :key="card.label">
        <div class="stat-icon" :style="{ background: card.bg }">
          <el-icon size="20" :color="card.color"><component :is="card.icon" /></el-icon>
        </div>
        <div class="stat-body">
          <p class="stat-label">{{ card.label }}</p>
          <p class="stat-value">{{ formatCount(card.value) }}</p>
        </div>
      </div>
    </div>

    <div class="chart-row">
      <div class="chart-card">
        <h3 class="chart-title">近{{ trendDays }}天订单趋势</h3>
        <div class="chart-container">
          <div ref="orderChartRef" class="chart-canvas"></div>
          <div v-if="orderTrendState !== 'ready'" class="chart-placeholder">{{ trendStateText(orderTrendState) }}</div>
        </div>
      </div>
      <div class="chart-card">
        <h3 class="chart-title">近{{ trendDays }}天营收趋势</h3>
        <div class="chart-container">
          <div ref="revenueChartRef" class="chart-canvas"></div>
          <div v-if="revenueTrendState !== 'ready'" class="chart-placeholder">{{ trendStateText(revenueTrendState) }}</div>
        </div>
      </div>
    </div>

    <div class="chart-row">
      <div class="chart-card">
        <h3 class="chart-title">近{{ trendDays }}天订单状态分布</h3>
        <div class="chart-container">
          <div ref="statusChartRef" class="chart-canvas"></div>
          <div v-if="statusState === 'ready'" class="status-total">
            <strong>{{ formatCount(statusTotal) }}</strong>
            <span>订单总数</span>
          </div>
          <div v-if="statusState !== 'ready'" class="chart-placeholder">{{ trendStateText(statusState) }}</div>
        </div>
      </div>
      <div class="chart-card">
        <h3 class="chart-title">近{{ trendDays }}天热销商品 Top 5</h3>
        <div class="chart-container">
          <div ref="topProductsChartRef" class="chart-canvas"></div>
          <div v-if="topProductsState !== 'ready'" class="chart-placeholder">{{ trendStateText(topProductsState) }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { Goods, List, User, ShoppingCart, Tickets } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { dashboardApi } from '@/api/dashboard'

const statCards = ref([
  { label: '商品总数', value: '-', icon: 'Goods',        bg: '#e8f4ff', color: '#409eff' },
  { label: '订单总数', value: '-', icon: 'List',         bg: '#fff3e0', color: '#e6a23c' },
  { label: '用户总数', value: '-', icon: 'User',         bg: '#e8fff3', color: '#67c23a' },
  { label: '待发货订单', value: '-', icon: 'ShoppingCart', bg: '#fff0f0', color: '#f56c6c' },
  { label: '售后订单', value: '-', icon: 'Tickets',      bg: '#f3e8ff', color: '#a855f7' }
])

const orderChartRef = ref(null)
const revenueChartRef = ref(null)
const statusChartRef = ref(null)
const topProductsChartRef = ref(null)
let orderChart = null
let revenueChart = null
let statusChart = null
let topProductsChart = null
let chartObserver
const statusTotal = ref(0)
const countFormatter = new Intl.NumberFormat('zh-CN')
const formatCount = value => value == null || value === '-' ? '—' : countFormatter.format(value)
const trendDays = ref(365)
const orderTrendState = ref('loading')
const revenueTrendState = ref('loading')
const statusState = ref('loading')
const topProductsState = ref('loading')
const trendStateText = state => state === 'empty' ? '该时间范围暂无数据' : state === 'error' ? '趋势加载失败' : '加载中...'

const ORDER_STATUS_META = [
  { status: 1, name: '待付款', color: '#e6a23c' },
  { status: 2, name: '待发货', color: '#409eff' },
  { status: 3, name: '待收货', color: '#36cfc9' },
  { status: 4, name: '已完成', color: '#67c23a' },
  { status: 0, name: '已取消', color: '#c0c4cc' }
]

const initOrderChart = (data) => {
  if (!orderChartRef.value) return
  if (!orderChart) orderChart = echarts.init(orderChartRef.value)
  orderChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', top: 26, bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.map(item => String(item.date ?? '').slice(5)),
      axisLine: { lineStyle: { color: '#ddd' } },
      axisLabel: { color: '#666' }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#eee' } },
      axisLabel: { color: '#666' }
    },
    series: [{
      name: '订单数',
      type: 'line',
      smooth: true,
      data: data.map(item => item.orderCount),
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
        { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
      ])},
      lineStyle: { color: '#409eff', width: 2 },
      itemStyle: { color: '#409eff' }
    }]
  })
}

const initRevenueChart = (data) => {
  if (!revenueChartRef.value) return
  if (!revenueChart) revenueChart = echarts.init(revenueChartRef.value)
  revenueChart.setOption({
    tooltip: { trigger: 'axis', formatter: '{b}<br/>营收: ¥{c}' },
    grid: { left: '3%', right: '4%', top: 26, bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.map(item => String(item.date ?? '').slice(5)),
      axisLine: { lineStyle: { color: '#ddd' } },
      axisLabel: { color: '#666' }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#eee' } },
      axisLabel: { color: '#666', formatter: '¥{value}' }
    },
    series: [{
      name: '营收',
      type: 'line',
      smooth: true,
      data: data.map(item => item.revenue),
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
        { offset: 1, color: 'rgba(103, 194, 58, 0.05)' }
      ])},
      lineStyle: { color: '#67c23a', width: 2 },
      itemStyle: { color: '#67c23a' }
    }]
  })
}

const initStatusChart = (data) => {
  const countMap = new Map(data.map(item => [Number(item.status), Number(item.orderCount ?? 0)]))
  const chartData = ORDER_STATUS_META
    .map(meta => ({
      name: meta.name,
      value: countMap.get(meta.status) ?? 0,
      itemStyle: { color: meta.color }
    }))
    .filter(item => item.value > 0)
  if (!statusChartRef.value || !chartData.length) return false
  if (!statusChart) statusChart = echarts.init(statusChartRef.value)
  statusTotal.value = chartData.reduce((sum, item) => sum + item.value, 0)
  statusChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}：{c} 单（{d}%）' },
    legend: {
      type: 'scroll',
      left: 'center',
      width: '95%',
      bottom: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 14,
      textStyle: { color: '#666', fontSize: 12 }
    },
    series: [{
      name: '订单状态',
      type: 'pie',
      radius: ['50%', '70%'],
      center: ['50%', '44%'],
      avoidLabelOverlap: true,
      itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 4 },
      label: { show: false },
      labelLine: { show: false },
      emphasis: { scale: true, scaleSize: 4 },
      data: chartData
    }]
  }, true)
  return true
}

const initTopProductsChart = (data) => {
  if (!topProductsChartRef.value) return
  if (!topProductsChart) topProductsChart = echarts.init(topProductsChartRef.value)
  const sorted = [...data]
    .sort((a, b) => Number(b.quantity ?? 0) - Number(a.quantity ?? 0))
    .slice(0, 5)
  topProductsChart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      confine: true,
      extraCssText: 'max-width: 240px; white-space: normal;',
      formatter: params => {
        const item = params[0]
        return `${echarts.format.encodeHTML(item.name)}<br/>销量：${formatCount(item.value)} 件`
      }
    },
    grid: { left: '3%', right: 92, top: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#eee' } },
      axisLabel: { color: '#666' }
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: sorted.map(item => item.productName ?? ''),
      axisLine: { lineStyle: { color: '#ddd' } },
      axisTick: { show: false },
      axisLabel: { color: '#666', width: 168, overflow: 'truncate' }
    },
    series: [{
      name: '销量',
      type: 'bar',
      barWidth: 14,
      data: sorted.map(item => Number(item.quantity ?? 0)),
      itemStyle: {
        borderRadius: [0, 7, 7, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#79bbff' },
          { offset: 1, color: '#409eff' }
        ])
      },
      label: { show: true, position: 'right', color: '#303133', fontSize: 12, formatter: ({ value }) => formatCount(value) },
      showBackground: true,
      backgroundStyle: { color: '#f5f7fa', borderRadius: [0, 7, 7, 0] }
    }]
  }, true)
}

const handleResize = () => {
  orderChart?.resize()
  revenueChart?.resize()
  statusChart?.resize()
  topProductsChart?.resize()
}

const loadTrends = async () => {
  const days = trendDays.value
  orderTrendState.value = 'loading'
  revenueTrendState.value = 'loading'
  statusState.value = 'loading'
  topProductsState.value = 'loading'
  const [orderResult, revenueResult, statusResult, topProductsResult] = await Promise.allSettled([
    dashboardApi.getOrderTrend(days),
    dashboardApi.getRevenueTrend(days),
    dashboardApi.getOrderStatusStats(days),
    dashboardApi.getTopProducts(days)
  ])
  if (days !== trendDays.value) return
  if (orderResult.status === 'fulfilled') {
    const data = orderResult.value.data ?? []
    if (data.length) {
      initOrderChart(data)
      orderTrendState.value = 'ready'
    } else {
      orderChart?.dispose()
      orderChart = null
      orderTrendState.value = 'empty'
    }
  } else {
    orderTrendState.value = 'error'
  }
  if (revenueResult.status === 'fulfilled') {
    const data = revenueResult.value.data ?? []
    if (data.length) {
      initRevenueChart(data)
      revenueTrendState.value = 'ready'
    } else {
      revenueChart?.dispose()
      revenueChart = null
      revenueTrendState.value = 'empty'
    }
  } else {
    revenueTrendState.value = 'error'
  }
  if (statusResult.status === 'fulfilled') {
    const data = statusResult.value.data ?? []
    if (data.length && initStatusChart(data)) {
      statusState.value = 'ready'
    } else {
      statusChart?.dispose()
      statusChart = null
      statusState.value = 'empty'
    }
  } else {
    statusState.value = 'error'
  }
  if (topProductsResult.status === 'fulfilled') {
    const data = topProductsResult.value.data ?? []
    if (data.length) {
      initTopProductsChart(data)
      topProductsState.value = 'ready'
    } else {
      topProductsChart?.dispose()
      topProductsChart = null
      topProductsState.value = 'empty'
    }
  } else {
    topProductsState.value = 'error'
  }
}

onMounted(() => {
  dashboardApi.getStats().then(statsRes => {
    const d = statsRes.data
    statCards.value[0].value = d.totalProducts
    statCards.value[1].value = d.totalOrders
    statCards.value[2].value = d.totalUsers
    statCards.value[3].value = d.pendingDelivery
    statCards.value[4].value = d.refundingOrders
  }).catch(() => {})
  loadTrends()
  chartObserver = new ResizeObserver(handleResize)
  for (const target of [orderChartRef, revenueChartRef, statusChartRef, topProductsChartRef]) {
    chartObserver.observe(target.value)
  }
})

onUnmounted(() => {
  chartObserver?.disconnect()
  orderChart?.dispose()
  revenueChart?.dispose()
  statusChart?.dispose()
  topProductsChart?.dispose()
})
</script>

<style scoped>
.dashboard-heading { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.page-title { font-size: 20px; color: #303133; margin: 0; }
.trend-range { width: 120px; }

.stat-row { display: flex; gap: 12px; }

.stat-card {
  flex: 1;
  background: #fff; border-radius: 10px;
  padding: 14px 16px; display: flex; align-items: center; gap: 12px;
  border: 1px solid #f0f0f0;
}
.stat-icon {
  width: 40px; height: 40px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.stat-label { font-size: 12px; color: #909399; margin: 0 0 2px; }
.stat-value { font-variant-numeric: tabular-nums; font-size: 20px; font-weight: 700; color: #303133; margin: 0; }

.chart-row { display: flex; gap: 16px; margin-top: 20px; }
.chart-card {
  flex: 1;
  min-width: 0;
  background: #fff;
  border-radius: 10px;
  border: 1px solid #f0f0f0;
  padding: 16px;
}
.chart-title { font-size: 15px; color: #303133; margin: 0 0 12px; font-weight: 600; }
.chart-container { height: 280px; position: relative; }
.chart-canvas { width: 100%; height: 100%; }
.status-total {
  position: absolute;
  top: 44%; left: 50%;
  transform: translate(-50%, -50%);
  display: grid;
  gap: 4px;
  text-align: center;
  white-space: nowrap;
  pointer-events: none;
  font-variant-numeric: tabular-nums;
}
.status-total strong { font-size: 22px; color: #303133; }
.status-total span { font-size: 12px; color: #606266; }
.chart-placeholder { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #909399; background: #fff; font-size: 14px; }
</style>
