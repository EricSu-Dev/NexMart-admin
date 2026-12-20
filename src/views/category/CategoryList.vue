<template>
  <div class="category-page">
    <div class="page-header">
      <div class="title-group">
        <h2 class="page-title">分类管理</h2>
        <span class="title-count">共 {{ list.length }} 个分类</span>
      </div>
      <el-button type="primary" :icon="Plus" @click="openDialog()">新增分类</el-button>
    </div>

    <el-card class="category-card" shadow="never">
      <el-table
        :data="list"
        v-loading="loading"
        :row-key="row => row.id"
        class="drag-table"
        fit
      >
        <el-table-column width="44" align="center">
          <template #default>
            <el-icon class="drag-handler"><Rank /></el-icon>
          </template>
        </el-table-column>
        <el-table-column prop="id" label="ID" width="72" align="center" header-align="center">
          <template #default="{ row }">
            <span class="id-text">#{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column
          prop="name"
          label="分类名称"
          min-width="160"
          align="center"
          header-align="center"
        >
          <template #default="{ row }">
            <span class="name-text">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center" header-align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 1 ? 'success' : 'info'"
              size="small"
              round
              effect="light"
            >
              {{ row.status === 1 ? '显示' : '隐藏' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" header-align="center">
          <template #default="{ row }">
            <div class="op-btns">
              <el-button
                link
                :type="row.status === 1 ? 'warning' : 'success'"
                size="small"
                @click="handleToggleStatus(row)"
              >{{ row.status === 1 ? '隐藏' : '显示' }}</el-button>
              <span class="op-divider" />
              <el-button link type="primary" size="small" @click="openDialog(row)">编辑</el-button>
              <span class="op-divider" />
              <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <p class="drag-tip">
        <el-icon><Rank /></el-icon>
        长按左侧图标可拖拽排序，顺序即用户端分类展示顺序
      </p>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑分类' : '新增分类'" width="440px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">显示</el-radio>
            <el-radio :value="0">隐藏</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Rank } from '@element-plus/icons-vue'
import Sortable from 'sortablejs'
import { categoryApi } from '@/api/category'

const loading = ref(false)
const sorting = ref(false)
const submitting = ref(false)
const list = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()
const editId = ref(null)

const defaultForm = () => ({ name: '', sortOrder: 0, status: 1 })
const form = ref(defaultForm())

const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
}

const loadList = async () => {
  loading.value = true
  try {
    const res = await categoryApi.getList()
    list.value = res.data
    nextTick(initDraggable)
  } finally {
    loading.value = false
  }
}

const initDraggable = () => {
  const el = document.querySelector('.drag-table tbody')
  if (!el) return
  if (el._sortable) el._sortable.destroy()

  el._sortable = Sortable.create(el, {
    handle: '.drag-handler',
    animation: 200,
    onMove: () => !sorting.value && !loading.value,
    onEnd: async (evt) => {
      if (evt.oldIndex === evt.newIndex) return
      const items = list.value
      // Let Vue move the keyed rows from the original DOM order.
      evt.item.remove()
      el.insertBefore(evt.item, el.children[evt.oldIndex] || null)
      if (sorting.value) return
      const currRow = items.splice(evt.oldIndex, 1)[0]
      items.splice(evt.newIndex, 0, currRow)
      const sortData = items.map((item, index) => ({ id: item.id, sortOrder: index + 1 }))
      sorting.value = true
      try {
        await categoryApi.updateSort(sortData)
        items.forEach((item, index) => { item.sortOrder = index + 1 })
        ElMessage.success('排序已保存')
      } catch (err) {
        ElMessage.error('排序更新失败')
        loadList()
      } finally {
        sorting.value = false
      }
    }
  })
}

const openDialog = (row = null) => {
  isEdit.value = !!row
  editId.value = row?.id || null
  form.value = row ? { name: row.name, sortOrder: row.sortOrder, status: row.status } : defaultForm()
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

const handleSubmit = async () => {
  await formRef.value.validate()
  submitting.value = true
  try {
    if (isEdit.value) {
      await categoryApi.update(editId.value, form.value)
      ElMessage.success('修改成功')
    } else {
      await categoryApi.add(form.value)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    loadList()
  } finally {
    submitting.value = false
  }
}

const handleToggleStatus = async (row) => {
  const nextStatus = row.status === 1 ? 0 : 1
  const label = nextStatus === 1 ? '显示' : '隐藏'
  await ElMessageBox.confirm(`确定将分类「${row.name}」设为${label}？`, '提示', { type: 'warning' })
  await categoryApi.update(row.id, {
    name: row.name,
    sortOrder: row.sortOrder,
    status: nextStatus
  })
  ElMessage.success('状态已更新')
  loadList()
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm(`确定删除分类「${row.name}」？`, '提示', { type: 'warning' })
  await categoryApi.remove(row.id)
  ElMessage.success('删除成功')
  loadList()
}

onMounted(loadList)
</script>

<style scoped>
.category-page {
  max-width: 840px;
  margin: 0 auto;
}

.page-header {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 16px;
}

.page-header > .el-button {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
}

.title-group {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 10px;
}

.page-title {
  font-size: 20px;
  color: #303133;
  margin: 0;
}

.title-count {
  font-size: 13px;
  color: #909399;
}

.category-card {
  border-radius: 12px;
  border: 1px solid #ebeef5;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.category-card :deep(.el-card__body) {
  padding: 6px 14px 12px;
}

.drag-table {
  --el-table-border-color: #f0f2f5;
  --el-table-header-bg-color: #f7f8fa;
}

.drag-table :deep(th.el-table__cell) {
  background: #f7f8fa;
  color: #606266;
  font-weight: 600;
  font-size: 13px;
  height: 44px;
}

.drag-table :deep(td.el-table__cell) {
  padding: 10px 0;
}

/* 手柄列去掉单元格内边距，避免 24px 手柄超出内容宽度触发省略号 */
.drag-table :deep(th.el-table__cell:first-child .cell),
.drag-table :deep(td.el-table__cell:first-child .cell) {
  padding: 0;
  overflow: visible;
  text-overflow: clip;
}

.drag-table :deep(.el-table__row:hover > td.el-table__cell) {
  background: #f5f9ff;
}

.drag-handler {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  color: #b1b3b8;
  cursor: grab;
  transition: color 0.2s, background-color 0.2s;
  vertical-align: middle;
}

.drag-handler:hover {
  color: #409eff;
  background: #ecf5ff;
}

.id-text {
  color: #909399;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.name-text {
  color: #303133;
  font-weight: 500;
}

.op-btns {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.op-divider {
  width: 1px;
  height: 12px;
  background: #e4e7ed;
}

.drag-tip {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 10px 2px 0;
  font-size: 12px;
  color: #a8abb2;
}
</style>
