<template>
  <div class="product-thumbnail" :style="{ width: size + 'px', height: size + 'px' }">
    <img v-if="src && !failed" :src="src" :alt="alt" @error="failed = true" />
    <el-icon v-else role="img" aria-label="暂无图片" title="暂无图片"><Picture /></el-icon>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Picture } from '@element-plus/icons-vue'

const props = defineProps({
  src: String,
  alt: { type: String, default: '' },
  size: { type: Number, default: 48 }
})
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>

<style scoped>
.product-thumbnail {
  display: inline-grid;
  place-items: center;
  overflow: hidden;
  vertical-align: middle;
  border-radius: 4px;
  background: #f5f7fa;
  color: #909399;
}

.product-thumbnail img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
