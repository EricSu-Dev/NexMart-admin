<template>
  <div class="home-section-container">
    <div class="page-header">
      <h2 class="page-title">首页模块管理</h2>
    </div>

    <div class="section-cards">
      <el-row :gutter="20">
        <el-col v-for="section in sections" :key="section.sectionType" :span="24" :xl="8" style="margin-bottom: 20px">
          <el-card class="section-card">
            <template #header>
              <div class="card-header">
                <span class="section-name">{{ getSectionName(section.sectionType) }}</span>
                <el-switch
                  v-model="section.status"
                  :active-value="1"
                  :inactive-value="0"
                  :disabled="configBusy(section.sectionType)"
                  @change="handleUpdateSection(section)"
                />
              </div>
            </template>

            <div class="section-config">
              <el-form label-width="80px" size="small">
                <el-form-item label="配置模式">
                  <el-radio-group v-model="section.autoMode" :disabled="configBusy(section.sectionType)" @change="handleUpdateSection(section)">
                    <el-radio :value="1">{{ getAutoModeLabel(section.sectionType) }}</el-radio>
                    <el-radio :value="0">手动</el-radio>
                  </el-radio-group>
                  <p v-if="section.sectionType === 3 && section.autoMode === 1" class="mode-description">
                    根据用户购物偏好自动推荐商品，暂无偏好数据时按销量推荐。
                  </p>
                </el-form-item>

                <el-form-item v-show="section.autoMode === 1" label="获取数量">
                  <el-input-number
                    v-model="section.autoLimit"
                    :min="1"
                    :max="50"
                    :step="1"
                    step-strictly
                    :disabled="configBusy(section.sectionType)"
                    @change="handleUpdateSection(section)"
                  />
                  <span class="tip">取前 {{ section.autoLimit }} 条商品</span>
                </el-form-item>
                <p v-if="saving.has(section.sectionType)" class="mode-description" role="status">正在保存或核对配置…</p>
                <div v-if="unconfirmed.has(section.sectionType)" class="config-recovery" role="status">
                  <span>显示上次确认的配置，请重新读取服务端配置。</span>
                  <el-button link type="primary" :disabled="saving.has(section.sectionType)" @click="reloadSection(section)">重新读取</el-button>
                </div>

                <div v-if="section.autoMode === 0" class="manual-items">
                  <div class="manual-header">
                    <span class="label">精选商品列表</span>
                    <el-button type="primary" size="small" :icon="Plus" :disabled="configBusy(section.sectionType)" @click="openProductSelector(section.sectionType)">添加商品</el-button>
                  </div>
                  
                  <el-table
                    :data="sectionItems[section.sectionType] || []"
                    :row-key="row => row.itemId"
                    border
                    stripe
                    size="small"
                    class="drag-table"
                    :class="'drag-table-' + section.sectionType"
                  >
                    <el-table-column width="40" align="center">
                      <template #default>
                        <el-icon class="drag-handler" style="cursor: move"><Rank /></el-icon>
                      </template>
                    </el-table-column>
                    <el-table-column label="图片" width="70">
                      <template #default="{ row }">
                        <ProductThumbnail :src="row.coverUrl" :alt="row.name" :size="40" />
                      </template>
                    </el-table-column>
                    <el-table-column prop="name" label="商品名称" show-overflow-tooltip />
                    <el-table-column label="销售状态" width="130">
                      <template #default="{ row }"><HomeProductStatus :product="row" /></template>
                    </el-table-column>
                    <el-table-column label="操作" width="60" align="center">
                      <template #default="{ row }">
                        <el-button type="danger" link :icon="Delete" :disabled="configBusy(section.sectionType)" @click="handleRemoveItem(section.sectionType, row.itemId)" />
                      </template>
                    </el-table-column>
                  </el-table>
                  <p class="drag-tip">提示：长按左侧图标可拖拽排序</p>
                  <p class="mode-description">不可售商品暂不在用户首页展示，恢复可售后按原顺序显示。</p>
                </div>
              </el-form>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 商品选择组件 -->
    <product-selector ref="selectorRef" show-home-status @select="handleAddItem" />
  </div>
</template>

<script setup>
import ProductThumbnail from '@/components/ProductThumbnail.vue'
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Delete, Rank } from '@element-plus/icons-vue'
import { homeSectionApi } from '@/api/homeSection'
import ProductSelector from '@/components/ProductSelector.vue'
import HomeProductStatus from '@/components/HomeProductStatus.vue'
import Sortable from 'sortablejs'

const sections = ref([])
const sectionItems = ref({})
const selectorRef = ref(null)
const currentType = ref(null)

const saving = ref(new Set())
const unconfirmed = ref(new Set())
const confirmed = new Map()
const configBusy = type => saving.value.has(type) || unconfirmed.value.has(type)
const getConfig = ({ autoMode, autoLimit, status }) => ({ autoMode, autoLimit, status })

const getSectionName = (type) => {
  return { 1: '热销商品', 2: '新品上市', 3: '为你推荐' }[type] || '未知模块'
}

// 根据模块类型返回自动模式的标签
const getAutoModeLabel = (type) => {
  const labels = {
    1: '自动 (销量前N)',
    2: '自动（按创建时间）',
    3: '自动（个性化推荐）'
  }
  return labels[type] || '自动 (Top N)'
}

const loadData = async () => {
  try {
    const res = await homeSectionApi.getSections()
    sections.value = res.data
    // 加载每个模块的商品列表
    for (const section of sections.value) {
      confirmed.set(section.sectionType, getConfig(section))
      if (section.autoMode === 0) {
        loadSectionItems(section.sectionType)
      }
    }
  } catch (err) {
    ElMessage.error('加载配置失败')
  }
}

const loadSectionItems = async (type) => {
  try {
    const res = await homeSectionApi.getSectionItems(type)
    sectionItems.value[type] = res.data
    // 初始化拖拽
    nextTick(() => {
      initDraggable(type)
    })
  } catch (err) {}
}

const readSavedSection = async (section) => {
  const type = section.sectionType
  try {
    const { data } = await homeSectionApi.getSections()
    const saved = data.find(item => item.sectionType === type)
    if (!saved) throw new Error('模块不存在')
    const config = getConfig(saved)
    confirmed.set(type, config)
    Object.assign(section, config)
    unconfirmed.value.delete(type)
    if (section.autoMode === 0) loadSectionItems(type)
  } catch {
    Object.assign(section, confirmed.get(type))
    unconfirmed.value.add(type)
  }
}

const reloadSection = async section => {
  const type = section.sectionType
  if (saving.value.has(type)) return
  saving.value.add(type)
  try {
    await readSavedSection(section)
  } finally {
    saving.value.delete(type)
  }
}

const handleUpdateSection = async (section) => {
  const type = section.sectionType
  if (configBusy(type)) return
  if (!Number.isInteger(section.autoLimit) || section.autoLimit < 1 || section.autoLimit > 50) {
    Object.assign(section, confirmed.get(type))
    ElMessage.warning('获取数量须为 1 到 50 的整数')
    return
  }
  const config = getConfig(section)
  saving.value.add(type)
  try {
    await homeSectionApi.updateSection(type, config)
    confirmed.set(type, config)
    ElMessage.success('配置已更新')
    if (section.autoMode === 0) {
      loadSectionItems(type)
    }
  } catch {
    await readSavedSection(section)
  } finally {
    saving.value.delete(type)
  }
}

const openProductSelector = (type) => {
  currentType.value = type
  selectorRef.value.open()
}

const handleAddItem = async (product) => {
  const type = currentType.value
  if (configBusy(type)) return
  try {
    await homeSectionApi.addItem(type, product.id)
    ElMessage.success('添加成功')
    loadSectionItems(type)
  } catch (err) {
    ElMessage.error('商品已存在或添加失败')
  }
}

const handleRemoveItem = async (type, itemId) => {
  if (configBusy(type)) return
  try {
    await homeSectionApi.removeItem(type, itemId)
    ElMessage.success('已移除')
    loadSectionItems(type)
  } catch (err) {
    ElMessage.error('删除失败')
  }
}

const initDraggable = (type) => {
  const el = document.querySelector(`.drag-table-${type} tbody`)
  if (!el) return
  
  // 销毁旧的实例（如果存在）
  if (el._sortable) el._sortable.destroy()

  el._sortable = Sortable.create(el, {
    handle: '.drag-handler',
    animation: 200,
    onMove: () => !configBusy(type),
    onEnd: async (evt) => {
      if (evt.oldIndex === evt.newIndex) return
      const items = sectionItems.value[type]
      // Let Vue move the keyed rows from the original DOM order.
      evt.item.remove()
      el.insertBefore(evt.item, el.children[evt.oldIndex] || null)
      if (configBusy(type)) return
      const currRow = items.splice(evt.oldIndex, 1)[0]
      items.splice(evt.newIndex, 0, currRow)
      
      // 构建排序数据
      const sortData = items.map((item, index) => ({
        id: item.itemId,
        sort: index + 1
      }))
      
      try {
        await homeSectionApi.updateSort(type, sortData)
        ElMessage.success('排序已保存')
      } catch (err) {
        ElMessage.error('排序更新失败')
        loadSectionItems(type) // 恢复列表
      }
    }
  })
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.page-header { margin-bottom: 20px; }
.page-title { font-size: 20px; color: #303133; margin: 0; }

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-name {
  font-weight: bold;
  font-size: 16px;
}

.tip {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
.mode-description { margin: 0; color: #606266; font-size: 12px; line-height: 1.55; }
.mode-description[role="status"], .config-recovery { margin: 8px 0; }
.config-recovery { color: #96550b; font-size: 13px; }

.manual-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 15px 0 10px;
}
.manual-header .label {
  font-size: 14px;
  color: #606266;
}

.drag-table {
  margin-top: 10px;
}

.drag-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
}

.selector-filter {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
