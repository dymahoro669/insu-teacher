<template>
  <div class="knowledge-manage">
    <van-nav-bar title="知识库管理" left-arrow @click-left="goBack" />

    <!-- 操作栏 -->
    <div class="action-bar">
      <van-button type="primary" size="small" @click="showAddDialog = true">
        <van-icon name="plus" /> 新增知识
      </van-button>
    </div>

    <!-- 知识库列表 -->
    <div class="knowledge-list">
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="loadData"
      >
        <div
          v-for="item in list"
          :key="item.id"
          class="knowledge-item"
        >
          <div class="item-header">
            <p class="title">{{ item.title }}</p>
            <van-tag :type="getStatusType(item.status)">
              {{ getStatusText(item.status) }}
            </van-tag>
          </div>
          <p class="content">{{ item.content }}</p>
          <p class="category">分类: {{ getCategoryText(item.category) }}</p>
          <div class="item-actions">
            <van-button size="small" type="primary" plain @click="handleEdit(item)">编辑</van-button>
            <van-button
              v-if="item.status === 'pending'"
              size="small"
              type="success"
              plain
              @click="handleAudit(item, 'approved')"
            >
              审核通过
            </van-button>
            <van-button
              v-if="item.status === 'pending'"
              size="small"
              type="danger"
              plain
              @click="handleAudit(item, 'rejected')"
            >
              审核拒绝
            </van-button>
            <van-button size="small" type="danger" plain @click="handleDelete(item)">删除</van-button>
          </div>
        </div>
      </van-list>
    </div>

    <!-- 新增/编辑弹窗 -->
    <van-popup v-model:show="showAddDialog" position="bottom" round>
      <div class="dialog-content">
        <div class="dialog-title">{{ isEdit ? '编辑知识' : '新增知识' }}</div>
        <van-form>
          <van-field
            v-model="form.title"
            label="标题"
            placeholder="请输入标题"
            :rules="[{ required: true, message: '请输入标题' }]"
          />
          <van-field
            v-model="form.category"
            is-link
            readonly
            label="分类"
            placeholder="请选择分类"
            @click="showCategoryPicker = true"
          />

          <van-field
            v-model="form.content"
            label="内容"
            type="textarea"
            placeholder="请输入知识内容"
            rows="4"
            :rules="[{ required: true, message: '请输入内容' }]"
          />
        </van-form>
        <div class="dialog-actions">
          <van-button @click="showAddDialog = false">取消</van-button>
          <van-button type="primary" @click="handleSave">保存</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 分类选择 -->
    <van-popup v-model:show="showCategoryPicker" position="bottom">
      <van-picker
        :columns="categories"
        @confirm="onCategoryConfirm"
        @cancel="showCategoryPicker = false"
      />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import {
  adminGetKnowledgeList,
  adminAddKnowledge,
  adminUpdateKnowledge,
  adminDeleteKnowledge,
  adminAuditKnowledge
} from '@/api'

const router = useRouter()

const loading = ref(false)
const finished = ref(false)
const list = ref([])
const showAddDialog = ref(false)
const showCategoryPicker = ref(false)
const isEdit = ref(false)
const form = ref({
  id: '',
  title: '',
  category: '',
  content: ''
})

const categories = [
  { text: '产品知识', value: 'product' },
  { text: '话术技巧', value: 'speech' },
  { text: '常见问题', value: 'faq' },
  { text: '案例分析', value: 'case' },
  { text: '合规知识', value: 'compliance' }
]

// 返回
const goBack = () => router.back()

// 加载数据
const loadData = async () => {
  try {
    loading.value = true
    const res = await adminGetKnowledgeList()
    list.value = res.data || []
    finished.value = true
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 获取状态类型
const getStatusType = (status) => {
  const map = { approved: 'success', pending: 'warning', rejected: 'danger' }
  return map[status] || 'default'
}

// 获取分类文本
const getCategoryText = (category) => {
  const map = { product: '产品知识', speech: '话术技巧', faq: '常见问题', case: '案例分析', compliance: '合规知识' }
  return map[category] || category
}

// 获取状态文本
const getStatusText = (status) => {
  const map = { approved: '已通过', pending: '待审核', rejected: '已拒绝' }
  return map[status] || '未知'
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
      await adminUpdateKnowledge(form.value)
      showToast('更新成功')
    } else {
      await adminAddKnowledge(form.value)
      showToast('添加成功')
    }
    showAddDialog.value = false
    loadData()
  } catch (error) {
    console.error(error)
  }
}

// 审核
const handleAudit = async (item, status) => {
  try {
    await showConfirmDialog({
      title: '确认审核',
      message: `确定要${status === 'approved' ? '通过' : '拒绝'}该知识吗？`
    })
    await adminAuditKnowledge(item.id, status)
    showToast('审核成功')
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
      message: '确定要删除该知识吗？'
    })
    await adminDeleteKnowledge(item.id)
    showToast('删除成功')
    loadData()
  } catch (error) {
    // 用户取消
  }
}

// 分类确认
const onCategoryConfirm = ({ selectedOptions }) => {
  form.value.category = selectedOptions[0].text
  showCategoryPicker.value = false
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.knowledge-manage {
  min-height: 100vh;
  background: #f5f5f5;
}

.action-bar {
  padding: 12px 16px;
  background: #fff;
}

.knowledge-list {
  padding: 0 16px;
}

.knowledge-item {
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

.item-header .title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.knowledge-item .content {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.category {
  font-size: 12px;
  color: #999;
  margin-bottom: 12px;
}

.item-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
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
