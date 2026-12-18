<template>
  <el-tag :type="availability.type" size="small">{{ availability.label }}</el-tag>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ product: { type: Object, required: true } })
const availability = computed(() => {
  if (props.product.status === 0) return { label: '下架', type: 'info' }
  if (props.product.status === 2) return { label: '售空', type: 'danger' }
  if (props.product.status !== 1 || !Number.isFinite(props.product.stock) || props.product.stock < 0) {
    return { label: '状态待确认', type: 'warning' }
  }
  return props.product.stock === 0
    ? { label: '售空（库存为0）', type: 'danger' }
    : { label: '上架有货', type: 'success' }
})
</script>
