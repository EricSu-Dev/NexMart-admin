﻿﻿﻿﻿﻿﻿﻿﻿<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">商品管理</h2>
      <el-button type="primary" :icon="Plus" @click="openDialog()">新增商品</el-button>
    </div>

    <!-- 搜索栏 -->
    <el-card style="margin-bottom:16px">
      <el-form :model="query" inline>
        <el-form-item label="商品名称">
          <el-input v-model="query.keyword" placeholder="请输入关键字" clearable style="width:200px" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="query.categoryId" placeholder="全部分类" clearable style="width:140px">
            <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部状态" clearable style="width:120px">
            <el-option label="上架" :value="1" />
            <el-option label="下架" :value="0" />
            <el-option label="售空" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="价格区间">
          <el-input-number v-model="query.minPrice" :min="0" :precision="2" :step="1" style="width:120px" />
          <span class="range-sep">-</span>
          <el-input-number v-model="query.maxPrice" :min="0" :precision="2" :step="1" style="width:120px" />
        </el-form-item>
        <el-form-item label="排序">
          <div class="sort-buttons">
            <el-button 
              :type="query.sortBy === 'id' ? 'primary' : 'default'" 
              :icon="query.sortBy === 'id' ? (query.sortOrder === 'asc' ? 'ArrowUp' : 'ArrowDown') : ''"
              @click="toggleSort('id')"
            >ID</el-button>
            <el-button 
              :type="query.sortBy === 'price' ? 'primary' : 'default'" 
              :icon="query.sortBy === 'price' ? (query.sortOrder === 'asc' ? 'ArrowUp' : 'ArrowDown') : ''"
              @click="toggleSort('price')"
            >价格</el-button>
            <el-button 
              :type="query.sortBy === 'sales' ? 'primary' : 'default'" 
              :icon="query.sortBy === 'sales' ? (query.sortOrder === 'asc' ? 'ArrowUp' : 'ArrowDown') : ''"
              @click="toggleSort('sales')"
            >销量</el-button>
            <el-button 
              :type="query.sortBy === 'stock' ? 'primary' : 'default'" 
              :icon="query.sortBy === 'stock' ? (query.sortOrder === 'asc' ? 'ArrowUp' : 'ArrowDown') : ''"
              @click="toggleSort('stock')"
            >库存</el-button>
            <el-button 
              :type="query.sortBy === 'createdAt' ? 'primary' : 'default'" 
              :icon="query.sortBy === 'createdAt' ? (query.sortOrder === 'asc' ? 'ArrowUp' : 'ArrowDown') : ''"
              @click="toggleSort('createdAt')"
            >更新时间</el-button>
          </div>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card>
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="封面" width="80">
          <template #default="{ row }">
            <el-image
              :src="row.coverUrl" fit="cover"
              style="width:48px;height:48px;border-radius:4px"
            >
              <template #error><div class="img-err">无图</div></template>
            </el-image>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="商品名称" min-width="160" />
        <el-table-column label="优惠活动" width="125">
          <template #default="{ row }">
            <span v-if="row.promotionName">{{ row.promotionName }}</span>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column prop="categoryName" label="分类" width="100" />
        <el-table-column prop="price" label="价格" width="90">
          <template #default="{ row }">¥{{ row.price }}</template>
        </el-table-column>
        <el-table-column prop="discountedPrice" label="活动价" width="90">
          <template #default="{ row }">
            <span v-if="row.discountedPrice">¥{{ row.discountedPrice }}</span>
            <span v-else>无</span>
          </template>
        </el-table-column>
        <el-table-column prop="sales" label="销量" width="70" />
        <el-table-column prop="stock" label="库存" width="70" />
        <el-table-column label="状态" width="70">
          <template #default="{ row }">
            <el-tag v-if="row.status === 1" type="success" size="small">上架</el-tag>
            <el-tag v-else-if="row.status === 2" type="danger" size="small">售空</el-tag>
            <el-tag v-else type="info" size="small">下架</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 2 || (row.status === 0 && row.stock === 0)" text type="warning" size="small" @click="openStockDialog(row)">
              补充库存
            </el-button>
            <el-button v-else-if="row.status === 1 || row.status === 0" text type="warning" size="small" @click="handleToggleStatus(row)">
              {{ row.status === 1 ? '下架' : '上架' }}
            </el-button>
            <el-button text type="primary" size="small" @click="openDialog(row)">编辑</el-button>
            <el-button text type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.size"
          :total="pagination.total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="loadList"
        />
      </div>
    </el-card>

    <!-- 商品编辑弹窗 -->
    <el-dialog class="viewport-dialog" v-model="dialogVisible" :title="isEdit ? '编辑商品' : '新增商品'" width="720px" :close-on-click-modal="false">
      <el-alert v-if="saveError" :title="saveError" type="error" :closable="false" show-icon>
        <el-button link type="primary" :disabled="formLoading || submitting" @click="openDialog({ id: currentEditId })">重新读取商品详情</el-button>
      </el-alert>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px" v-loading="formLoading">
        <el-form-item label="商品名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入商品名称" />
        </el-form-item>

        <el-form-item label="所属分类" prop="categoryId">
          <el-select v-model="form.categoryId" placeholder="请选择分类" style="width:100%">
            <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id" />
          </el-select>
        </el-form-item>

        <el-form-item label="价格" prop="price">
          <el-input-number
            v-model="form.price" :min="0.01" :precision="2" :step="1"
            style="width:100%" placeholder="请输入价格"
          />
        </el-form-item>

        <el-form-item label="库存" prop="stock">
          <span v-if="hasSpecs" class="spec-stock-total">
            {{ specStockTotal }}<span class="spec-stock-hint">（由规格库存自动汇总）</span>
          </span>
          <el-input-number v-else v-model="form.stock" :min="0" :max="MAX_STOCK" :step="1" step-strictly style="width:100%" />
        </el-form-item>

        <el-form-item label="商品封面">
          <div class="upload-area">
            <el-image
              v-if="form.coverUrl"
              :src="form.coverUrl" fit="cover"
              style="width:120px;height:120px;border-radius:8px;border:1px solid #eee"
            />
            <el-upload
              :show-file-list="false"
              accept="image/*"
              :before-upload="handleUpload"
            >
              <el-button :loading="uploading" :icon="Upload">
                {{ form.coverUrl ? '重新上传' : '上传图片' }}
              </el-button>
            </el-upload>
          </div>
        </el-form-item>

        <el-form-item label="商品描述">
          <el-input
            v-model="form.description" type="textarea"
            :rows="4" placeholder="请输入商品描述"
          />
        </el-form-item>

        <el-form-item label="销售状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">按库存销售</el-radio>
            <el-radio :value="0">下架</el-radio>
          </el-radio-group>
          <el-tag class="stock-status" :type="effectiveStatus === 2 ? 'warning' : 'info'">
            保存后{{ statusLabels[effectiveStatus] }}
          </el-tag>
        </el-form-item>
        
        <el-form-item label="开启规格">
          <el-radio-group v-model="form.hasSpec">
            <el-radio :value="1">开启</el-radio>
            <el-radio :value="0">关闭</el-radio>
          </el-radio-group>
        </el-form-item>

        <div v-if="form.hasSpec === 1" class="spec-container">
          <div class="spec-header">
            <span>商品规格列表(名称/排序值/库存)</span>
            <el-button type="primary" link @click="addSpec">+ 添加规格</el-button>
          </div>
          <div v-for="(spec, index) in form.productSpecList" :key="spec.key" class="spec-item">
            <el-input v-model="spec.specName" placeholder="名称 (如: 黑色)" style="flex: 2" />
            <el-input-number v-model="spec.sort" :min="0" :max="127" :step="1" step-strictly style="width: 100px" aria-label="规格排序" />
            <el-input-number v-model="spec.stock" :min="0" :max="MAX_STOCK" :step="1" step-strictly style="width: 100px" aria-label="规格库存" />
            <el-button type="danger" link @click="removeSpec(index)">删除</el-button>
          </div>
          <p v-if="form.productSpecList.length === 0" class="spec-tip">点击上方按钮添加规格</p>
        </div>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">
            {{ isEdit ? '保存修改' : '提交' }}
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 修改库存弹窗 -->
    <el-dialog
      v-model="stockDialog.visible"
      title="修改库存"
      width="520px"
      :close-on-click-modal="false"
      :close-on-press-escape="!stockDialog.submitting"
      :show-close="!stockDialog.submitting"
      @close="handleStockDialogClose"
    >
      <el-alert v-if="stockDialog.error" :title="stockDialog.error" type="error" :closable="false" show-icon>
        <el-button link type="primary" :disabled="stockDialog.loading || stockDialog.submitting" @click="reloadStockDialog">
          重新读取商品详情
        </el-button>
      </el-alert>
      <div v-loading="stockDialog.loading">
        <el-form label-width="96px">
          <el-form-item label="商品名称">
            <span class="stock-product-name">{{ stockDialog.name }}</span>
          </el-form-item>
          <el-form-item label="当前库存">
            <span>{{ stockDialog.currentStock }}</span>
          </el-form-item>
          <template v-if="!stockDialog.loading && !stockDialog.error">
            <el-form-item v-if="stockDialog.hasSpec !== 1" label="修改后库存">
              <el-input-number
                v-model="stockDialog.stock"
                :min="0" :max="MAX_STOCK" :step="1" step-strictly
                style="width:200px"
              />
            </el-form-item>
            <template v-else>
              <el-form-item label="修改后库存">
                <el-table :data="stockDialog.specs" size="small" max-height="260" border>
                  <el-table-column prop="specName" label="规格名称" min-width="120" />
                  <el-table-column label="原库存" width="80">
                    <template #default="{ row }">{{ row.originalStock }}</template>
                  </el-table-column>
                  <el-table-column label="修改后库存" width="140">
                    <template #default="{ row }">
                      <el-input-number
                        v-model="row.stock"
                        :min="0" :max="MAX_STOCK" :step="1" step-strictly
                        size="small" style="width:110px"
                        :aria-label="row.specName + '库存'"
                      />
                    </template>
                  </el-table-column>
                </el-table>
              </el-form-item>
              <el-form-item label="总库存">
                <span class="spec-stock-total">
                  {{ stockSpecTotal }}<span class="spec-stock-hint">（由规格库存自动汇总）</span>
                </span>
              </el-form-item>
            </template>
          </template>
        </el-form>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button :disabled="stockDialog.submitting" @click="closeStockDialog">取消</el-button>
          <el-button
            type="primary"
            :loading="stockDialog.submitting"
            :disabled="stockDialog.loading || !!stockDialog.error"
            @click="handleStockSubmit"
          >
            保存
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, ArrowUp, ArrowDown, Upload } from '@element-plus/icons-vue'
import { productApi } from '@/api/product'
import { categoryApi } from '@/api/category'
import { uploadApi } from '@/api/upload'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const list = ref([])
const categories = ref([])
const pagination = ref({ current: 1, size: 10, total: 0 })
const query = ref({
  keyword: '',
  categoryId: null,
  status: null,
  minPrice: null,
  maxPrice: null,
  sortBy: 'id',
  sortOrder: 'asc'
})

// 弹窗相关
const dialogVisible = ref(false)
const formRef = ref()
const formLoading = ref(false)
const submitting = ref(false)
const uploading = ref(false)
const currentEditId = ref(null)
const stockSnapshot = ref(null)
const saveError = ref('')

const createStockDialog = () => ({
  visible: false,
  loading: false,
  submitting: false,
  error: '',
  productId: null,
  name: '',
  hasSpec: 0,
  currentStock: 0,
  stock: 0,
  specs: [],
  detail: null,
  originalStock: null,
  originalSpecStocks: []
})
const stockDialog = ref(createStockDialog())
let stockRequestSeq = 0

const isEdit = computed(() => !!currentEditId.value)
const MAX_STOCK = 2_147_483_647
const statusLabels = { 0: '下架', 1: '上架', 2: '售空' }
const isValidStock = value => Number.isInteger(value) && value >= 0 && value <= MAX_STOCK

const form = ref({
  name: '', categoryId: null, price: null,
  stock: 0, coverUrl: '', description: '', status: 1,
  hasSpec: 0, productSpecList: []
})
const hasSpecs = computed(() => form.value.hasSpec === 1)
const specStockTotal = computed(() => form.value.productSpecList.reduce((total, spec) => total + (spec.stock ?? 0), 0))
const stockSpecTotal = computed(() => stockDialog.value.specs.reduce((total, spec) => total + (Number.isInteger(spec.stock) ? spec.stock : 0), 0))
const effectiveStock = computed(() => hasSpecs.value ? specStockTotal.value : form.value.stock)
const effectiveStatus = computed(() => form.value.status === 0 ? 0 : effectiveStock.value > 0 ? 1 : 2)

const rules = {
  name:       [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择分类',     trigger: 'change' }],
  price:      [{ required: true, message: '请输入价格',     trigger: 'blur' }]
}

const loadList = async () => {
  loading.value = true
  try {
    const res = await productApi.getPage({
      current: pagination.value.current,
      size: pagination.value.size,
      keyword: query.value.keyword || undefined,
      categoryId: query.value.categoryId ?? undefined,
      status: query.value.status ?? undefined,
      minPrice: query.value.minPrice ?? undefined,
      maxPrice: query.value.maxPrice ?? undefined,
      sortBy: query.value.sortBy || undefined,
      sortOrder: query.value.sortOrder || undefined
    })
    list.value = res.data.records
    pagination.value.total = res.data.total
  } finally {
    loading.value = false
  }
}

const openDialog = async (row = null) => {
  if (formLoading.value || submitting.value) return
  stockSnapshot.value = null
  saveError.value = ''
  dialogVisible.value = false
  currentEditId.value = row ? row.id : null
  if (row) {
    formLoading.value = true
    try {
      // 调用商品详情接口获取完整信息，包括规格
      const res = await productApi.getDetail(row.id)
      const detail = res.data
      stockSnapshot.value = {
        originalStock: detail.originalStock ?? detail.stock,
        originalSpecStocks: detail.hasSpec === 1
          ? (detail.productSpecList || []).map(({ id, stock }) => ({ id, stock }))
          : []
      }
      form.value = {
        name: detail.name,
        categoryId: detail.categoryId,
        price: detail.price,
        stock: detail.stock,
        coverUrl: detail.coverUrl || '',
        description: detail.description || '',
        status: detail.status === 0 ? 0 : 1,
        hasSpec: detail.hasSpec || 0,
        productSpecList: (detail.productSpecList || []).map(({ id, specName, sort, stock }) => ({
          key: Symbol(), id, specName, sort, stock
        }))
      }
    } catch {
      return
    } finally {
      formLoading.value = false
    }
  } else {
    form.value = {
      name: '', categoryId: null, price: null,
      stock: 0, coverUrl: '', description: '', status: 1,
      hasSpec: 0, productSpecList: []
    }
  }
  dialogVisible.value = true
}

const openStockDialog = async (row) => {
  if (!row || stockDialog.value.loading || stockDialog.value.submitting) return
  const seq = ++stockRequestSeq
  stockDialog.value = {
    ...createStockDialog(),
    visible: true,
    loading: true,
    productId: row.id,
    name: row.name || ''
  }
  try {
    const res = await productApi.getDetail(row.id)
    if (seq !== stockRequestSeq || stockDialog.value.productId !== row.id) return
    const detail = res.data
    if (!detail) throw new Error('未读取到商品详情')
    const hasSpec = detail.hasSpec === 1
    const specs = hasSpec
      ? (detail.productSpecList || []).map(spec => ({
          id: spec.id,
          specName: spec.specName,
          sort: spec.sort ?? 0,
          originalStock: spec.stock ?? 0,
          stock: spec.stock ?? 0
        }))
      : []
    const currentStock = hasSpec
      ? specs.reduce((total, spec) => total + spec.stock, 0)
      : detail.stock
    stockDialog.value = {
      ...createStockDialog(),
      visible: true,
      productId: row.id,
      name: detail.name,
      hasSpec: hasSpec ? 1 : 0,
      currentStock,
      stock: currentStock,
      specs,
      detail,
      originalStock: detail.originalStock ?? detail.stock,
      originalSpecStocks: hasSpec
        ? specs.map(({ id, originalStock }) => ({ id, stock: originalStock }))
        : []
    }
  } catch (error) {
    if (seq !== stockRequestSeq) return
    stockDialog.value.loading = false
    stockDialog.value.error = error.response?.data?.msg || error.message || '读取商品详情失败，请重试'
  }
}

const reloadStockDialog = () => {
  const { productId, name, loading, submitting } = stockDialog.value
  if (productId == null || loading || submitting) return
  openStockDialog({ id: productId, name })
}

const closeStockDialog = () => {
  if (stockDialog.value.submitting) return
  stockRequestSeq++
  stockDialog.value.visible = false
}

const handleStockDialogClose = () => {
  stockRequestSeq++
}

const handleStockSubmit = async () => {
  const dialog = stockDialog.value
  if (dialog.loading || dialog.submitting || dialog.error || !dialog.detail) return
  const hasSpec = dialog.hasSpec === 1
  if (hasSpec) {
    if (!dialog.specs.length) {
      ElMessage.warning('该商品已开启规格，但没有可修改的规格')
      return
    }
    if (dialog.specs.some(spec => !isValidStock(spec.stock))) {
      ElMessage.warning('规格库存必须是有效的非负整数，且总库存不能超过允许范围')
      return
    }
    if (stockSpecTotal.value > MAX_STOCK) {
      ElMessage.warning('规格总库存超出允许范围')
      return
    }
  } else if (!isValidStock(dialog.stock)) {
    ElMessage.warning('商品库存必须是有效的非负整数，且不能超过允许范围')
    return
  }

  const detail = dialog.detail
  const payload = {
    name: detail.name,
    categoryId: detail.categoryId,
    price: detail.price,
    description: detail.description,
    coverUrl: detail.coverUrl,
    hasSpec: detail.hasSpec ?? 0,
    status: detail.status === 0 ? 0 : 1,
    stock: hasSpec ? stockSpecTotal.value : dialog.stock,
    originalStock: dialog.originalStock,
    originalSpecStocks: dialog.originalSpecStocks,
    productSpecList: hasSpec
      ? dialog.specs.map(spec => ({
          id: spec.id,
          specName: spec.specName,
          sort: spec.sort ?? 0,
          stock: spec.stock,
          originalStock: spec.originalStock
        }))
      : []
  }

  dialog.submitting = true
  dialog.error = ''
  try {
    await productApi.update(dialog.productId, payload)
    ElMessage.success('库存已更新')
    stockRequestSeq++
    stockDialog.value.visible = false
    loadList()
  } catch (error) {
    if (stockDialog.value.productId === dialog.productId) {
      dialog.error = error.response?.data?.msg || error.message || '库存保存失败，请重新读取商品详情后再试'
    }
  } finally {
    dialog.submitting = false
  }
}

const handleUpload = async (file) => {
  uploading.value = true
  try {
    const res = await uploadApi.image(file)
    form.value.coverUrl = res.data
    ElMessage.success('上传成功')
  } finally {
    uploading.value = false
  }
  return false
}

const addSpec = () => {
  form.value.productSpecList.push({ key: Symbol(), specName: '', sort: 0, stock: 0 })
}

const removeSpec = (index) => {
  form.value.productSpecList.splice(index, 1)
}

const handleSubmit = async () => {
  if (submitting.value || formLoading.value) return
  submitting.value = true
  try {
    if (!await formRef.value.validate().catch(() => false)) return

    const specs = hasSpecs.value ? form.value.productSpecList : []
    if (hasSpecs.value && !specs.length) {
      ElMessage.warning('开启规格后，至少需要添加一个规格')
      return
    }
    const names = new Map()
    for (const [index, spec] of specs.entries()) {
      const name = spec.specName?.trim()
      if (!name) {
        ElMessage.warning(`第 ${index + 1} 项规格名称不能为空`)
        return
      }
      const normalized = name.toLowerCase()
      if (names.has(normalized)) {
        ElMessage.warning(`第 ${names.get(normalized) + 1} 项与第 ${index + 1} 项规格名称重复：${name}`)
        return
      }
      names.set(normalized, index)
    }
    const invalidSort = specs.findIndex(spec => !Number.isInteger(spec.sort) || spec.sort < 0 || spec.sort > 127)
    if (invalidSort !== -1) {
      ElMessage.warning(`第 ${invalidSort + 1} 项规格排序须为 0～127 的整数`)
      return
    }
    if (!isValidStock(effectiveStock.value) || specs.some(spec => !isValidStock(spec.stock))) {
      ElMessage.warning('商品库存和规格库存必须是有效的非负整数，且总库存不能超过允许范围')
      return
    }

    const specOriginalStocks = new Map(
      (stockSnapshot.value?.originalSpecStocks || []).map(spec => [spec.id, spec.stock])
    )
    const payload = {
      ...form.value,
      ...(isEdit.value ? stockSnapshot.value : {}),
      stock: effectiveStock.value,
      status: effectiveStatus.value,
      productSpecList: specs.map(({ id, specName, sort, stock }) => ({
        ...(id == null ? {} : { id }),
        ...(id != null && specOriginalStocks.has(id) ? { originalStock: specOriginalStocks.get(id) } : {}),
        specName: specName.trim(),
        sort: sort ?? 0,
        stock
      }))
    }
    if (isEdit.value) {
      await productApi.update(currentEditId.value, payload)
      ElMessage.success('修改成功')
    } else {
      await productApi.add(payload)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    loadList()
  } catch (error) {
    if (isEdit.value) {
      saveError.value = error.response?.data?.msg || error.message || '商品保存失败，请重新读取详情后再编辑'
    }
  } finally {
    submitting.value = false
  }
}

const handleSearch = () => {
  if (query.value.minPrice != null && query.value.maxPrice != null
    && query.value.minPrice > query.value.maxPrice) {
    ElMessage.error('最低价不能大于最高价')
    return
  }
  pagination.value.current = 1
  loadList()
}

const resetQuery = () => {
  query.value = {
    keyword: '',
    categoryId: null,
    status: null,
    minPrice: null,
    maxPrice: null,
    sortBy: 'id',
    sortOrder: 'asc'
  }
  handleSearch()
}

const toggleSort = (sortBy) => {
  if (query.value.sortBy === sortBy) {
    query.value.sortOrder = query.value.sortOrder === 'asc' ? 'desc' : 'asc'
  } else {
    query.value.sortBy = sortBy
    query.value.sortOrder = 'desc'
  }
  handleSearch()
}

const handleToggleStatus = async (row) => {
  if (row.status !== 0 && row.status !== 1) return
  const nextStatus = row.status === 1 ? 0 : 1
  const label = nextStatus === 1 ? '上架' : '下架'
  await ElMessageBox.confirm(`确定将商品「${row.name}」设为${label}？`, '提示', { type: 'warning' })
  await productApi.updateStatus(row.id, nextStatus)
  ElMessage.success('状态已更新')
  loadList()
}

const handleDelete = async (row) => {
  await ElMessageBox.confirm(`确定删除商品「${row.name}」？`, '提示', { type: 'warning' })
  await productApi.remove(row.id)
  ElMessage.success('删除成功')
  loadList()
}

onMounted(async () => {
  const res = await categoryApi.getList()
  categories.value = res.data
  loadList()
  
  // 检测查询参数，如果有 action=add 则自动打开新增弹窗
  if (route.query.action === 'add') {
    openDialog()
    // 清除查询参数，避免刷新时重复打开
    router.replace({ path: '/product', query: {} })
  }
})
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.page-title { font-size: 20px; color: #303133; margin: 0; }
.pagination { display: flex; justify-content: flex-end; margin-top: 16px; }
.img-err { width:48px; height:48px; background:#f5f7fa; display:flex; align-items:center; justify-content:center; font-size:11px; color:#c0c4cc; border-radius:4px; }
.range-sep { margin: 0 6px; color: #909399; }
.sort-buttons { display: flex; gap: 8px; }
.sort-buttons .el-button { min-width: 60px; }

/* 弹窗样式 */
.upload-area { display: flex; align-items: flex-end; gap: 16px; }

.spec-container {
  margin-bottom: 24px;
  background: #f9fafc;
  padding: 16px;
  border-radius: 8px;
  margin-left: 90px;
}
.spec-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-weight: bold;
  font-size: 14px;
  color: #606266;
}
.spec-item {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}
.spec-tip {
  text-align: center;
  color: #909399;
  font-size: 13px;
  margin: 10px 0;
}

/* 表格单元格自动换行 */
:deep(.el-table .cell) {
  white-space: normal !important;
  line-height: 1.4;
  word-break: break-word;
}
.stock-status { margin-inline-start: 12px; }
.spec-stock-total { color: #303133; font-weight: 500; }
.spec-stock-hint { color: #909399; font-weight: 400; font-size: 12px; }
.stock-product-name { color: #303133; word-break: break-word; }
.stock-spec-table { width: 100%; }
</style>
