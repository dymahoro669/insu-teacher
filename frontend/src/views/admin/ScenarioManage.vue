<template>
  <div class="scenario-manage">
    <van-nav-bar title="场景管理" left-arrow @click-left="goBack" />

    <!-- 操作栏 -->
    <div class="action-bar">
      <van-button type="primary" size="small" @click="showAddDialog = true">
        <van-icon name="plus" /> 新增场景
      </van-button>
    </div>

    <!-- 场景列表 -->
    <div class="scenario-list">
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="loadData"
      >
        <div
          v-for="item in list"
          :key="item.id"
          class="scenario-item"
        >
          <div class="item-header">
            <p class="name">{{ item.name }}</p>
            <van-tag :type="item.status === 'enabled' ? 'success' : 'default'">
              {{ item.status === 'enabled' ? '已启用' : '已禁用' }}
            </van-tag>
          </div>
          <p class="desc">{{ item.description }}</p>
          <p class="customer-type">客户类型: {{ item.customerTypeName }}</p>
          <div class="item-actions">
            <van-button size="small" type="primary" plain @click="handleEdit(item)">编辑</van-button>
            <van-button
              size="small"
              :type="item.status === 'enabled' ? 'warning' : 'success'"
              plain
              @click="handleToggle(item)"
            >
              {{ item.status === 'enabled' ? '禁用' : '启用' }}
            </van-button>
            <van-button size="small" type="danger" plain @click="handleDelete(item)">删除</van-button>
          </div>
        </div>
      </van-list>
    </div>

    <!-- 新增/编辑弹窗 -->
    <van-popup v-model:show="showAddDialog" position="bottom" round>
      <div class="dialog-content">
        <div class="dialog-title">{{ isEdit ? '编辑场景' : '新增场景' }}</div>
        <van-form ref="formRef">
          <van-field
            v-model="form.name"
            label="场景名称"
            placeholder="请输入场景名称"
            :rules="[{ required: true, message: '请输入场景名称' }]"
          />
          <van-field
            v-model="form.description"
            label="场景描述"
            type="textarea"
            placeholder="请输入场景描述"
            rows="2"
          />
          <van-field
            v-model="form.customerTypeId"
            is-link
            readonly
            label="客户类型"
            placeholder="请选择客户类型"
            @click="showCustomerPicker = true"
          />
          <van-field
            v-model="form.dialogFlow"
            label="对话流程"
            type="textarea"
            placeholder="请输入对话流程JSON"
            rows="4"
          />
        </van-form>
        <div class="dialog-actions">
          <van-button @click="showAddDialog = false">取消</van-button>
          <van-button type="primary" @click="handleSave">保存</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 客户类型选择 -->
    <van-popup v-model:show="showCustomerPicker" position="bottom">
      <van-picker
        :columns="customerTypes"
        @confirm="onCustomerConfirm"
        @cancel="showCustomerPicker = false"
      />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import {
  adminGetScenarios,
  adminAddScenario,
  adminUpdateScenario,
  adminDeleteScenario,
  adminToggleScenario,
  getCustomerTypes
} from '@/api'

const router = useRouter()

const loading = ref(false)
const finished = ref(false)
const list = ref([])
const showAddDialog = ref(false)
const showCustomerPicker = ref(false)
const isEdit = ref(false)
const form = ref({
  id: '',
  name: '',
  description: '',
  customerTypeId: '',
  customerTypeName: '',
  dialogFlow: ''
})
const customerTypes = ref([])

// 返回
const goBack = () => router.back()

// 加载数据
const loadData = async () => {
  try {
    loading.value = true
    const res = await adminGetScenarios()
    list.value = res.data || []
    finished.value = true
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 加载客户类型
const loadCustomerTypes = async () => {
  try {
    const res = await getCustomerTypes()
    customerTypes.value = res.data.map(item => ({
      text: item.name,
      value: item.id
    }))
  } catch (error) {
    console.error(error)
  }
}

// 编辑
const handleEdit = (item) => {
  isEdit.value = true
  form.value = { ...item }
  showAddDialog.value = true
}

// 保存
const handleSave = async () => {
  try {
    if (isEdit.value) {
      await adminUpdateScenario(form.value)
      showToast('更新成功')
    } else {
      await adminAddScenario(form.value)
      showToast('添加成功')
    }
    showAddDialog.value = false
    loadData()
  } catch (error) {
    console.error(error)
  }
}

// 启用/禁用
const handleToggle = async (item) => {
  try {
    await showConfirmDialog({
      title: '确认',
      message: `确定要${item.status === 'enabled' ? '禁用' : '启用'}该场景吗？`
    })
    await adminToggleScenario(item.id, item.status === 'enabled' ? 'disabled' : 'enabled')
    showToast('操作成功')
    loadData()
  } catch (error) {
    // 用户取消
  }
}

// 删除
const handleDelete = async (item) => {
  try {
    await showConfirmDialog({
      title: '确认删除',
      message: '确定要删除该场景吗？'
    })
    await adminDeleteScenario(item.id)
    showToast('删除成功')
    loadData()
  } catch (error) {
    // 用户取消
  }
}

// 客户类型确认
const onCustomerConfirm = ({ selectedOptions }) => {
  form.value.customerTypeId = selectedOptions[0].value
  form.value.customerTypeName = selectedOptions[0].text
  showCustomerPicker.value = false
}

onMounted(() => {
  loadData()
  loadCustomerTypes()
})
</script>

<style scoped>
.scenario-manage {
  min-height: 100vh;
  background: #f5f5f5;
}

.action-bar {
  padding: 12px 16px;
  background: #fff;
}

.scenario-list {
  padding: 0 16px;
}

.scenario-item {
  background: #fff;
  border-radius: 8px;
  padding: 14px;
  margin-bottom: 12px;
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.item-header .name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.scenario-item .desc {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.customer-type {
  font-size: 12px;
  color: #999;
  margin-bottom: 12px;
}

.item-actions {
  display: flex;
  gap: 8px;
}

.dialog-content {
  padding: 20px;
}

.dialog-title {
  font-size: 18px;
  font-weight: 600;
  text-align: center;
  margin-bottom: 20px;
}

.dialog-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 20px;
}

.dialog-actions .van-button {
  flex: 1;
  margin: 0 8px;
}
</style>
