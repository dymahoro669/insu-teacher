<template>
  <div class="agents-manage">
    <van-nav-bar title="代理人管理" left-arrow @click-left="goBack" />

    <!-- 操作栏 -->
    <div class="action-bar">
      <van-button type="primary" size="small" @click="showAddDialog = true">
        <van-icon name="plus" /> 新增代理人
      </van-button>
    </div>

    <!-- 代理人列表 -->
    <div class="agent-list">
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="loadData"
      >
        <div
          v-for="item in list"
          :key="item.id"
          class="agent-item"
        >
          <van-icon name="manager-o" size="40" color="#1989fa" />
          <div class="agent-info">
            <p class="name">{{ item.name }}</p>
            <p class="phone">{{ item.phone }}</p>
            <p class="employee-id">工号: {{ item.employeeId }}</p>
          </div>
          <div class="agent-stats">
            <p>陪练 {{ item.practiceCount || 0 }} 次</p>
            <p>平均分 {{ item.avgScore || '--' }}</p>
          </div>
          <div class="item-actions">
            <van-tag :type="item.status === 'enabled' ? 'success' : 'danger'">
              {{ item.status === 'enabled' ? '正常' : '禁用' }}
            </van-tag>
            <van-button
              size="small"
              :type="item.status === 'enabled' ? 'warning' : 'success'"
              plain
              @click="handleToggle(item)"
            >
              {{ item.status === 'enabled' ? '禁用' : '启用' }}
            </van-button>
          </div>
        </div>
      </van-list>
    </div>

    <!-- 新增弹窗 -->
    <van-popup v-model:show="showAddDialog" position="bottom" round>
      <div class="dialog-content">
        <div class="dialog-title">新增代理人</div>
        <van-form>
          <van-field
            v-model="form.name"
            label="姓名"
            placeholder="请输入姓名"
            :rules="[{ required: true, message: '请输入姓名' }]"
          />
          <van-field
            v-model="form.phone"
            label="手机号"
            placeholder="请输入手机号"
            :rules="[{ required: true, message: '请输入手机号' }]"
          />
          <van-field
            v-model="form.employeeId"
            label="工号"
            placeholder="请输入工号"
            :rules="[{ required: true, message: '请输入工号' }]"
          />
        </van-form>
        <div class="dialog-actions">
          <van-button @click="showAddDialog = false">取消</van-button>
          <van-button type="primary" @click="handleSave">保存</van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import {
  adminGetAgents,
  adminAddAgent,
  adminToggleAgent
} from '@/api'

const router = useRouter()

const loading = ref(false)
const finished = ref(false)
const list = ref([])
const showAddDialog = ref(false)
const form = ref({
  name: '',
  phone: '',
  employeeId: ''
})

// 返回
const goBack = () => router.back()

// 加载数据
const loadData = async () => {
  try {
    loading.value = true
    const res = await adminGetAgents()
    list.value = res.data || []
    finished.value = true
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 保存
const handleSave = async () => {
  try {
    await adminAddAgent(form.value)
    showToast('添加成功')
    showAddDialog.value = false
    form.value = { name: '', phone: '', employeeId: '' }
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
      message: `确定要${item.status === 'enabled' ? '禁用' : '启用'}该代理人吗？`
    })
    await adminToggleAgent(
      item.id,
      item.status === 'enabled' ? 'disabled' : 'enabled'
    )
    showToast('操作成功')
    loadData()
  } catch (error) {
    // 用户取消
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.agents-manage {
  min-height: 100vh;
  background: #f5f5f5;
}

.action-bar {
  padding: 12px 16px;
  background: #fff;
}

.agent-list {
  padding: 0 16px;
}

.agent-item {
  background: #fff;
  border-radius: 8px;
  padding: 14px;
  margin-bottom: 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.agent-info {
  flex: 1;
  min-width: 120px;
}

.agent-info .name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.agent-info .phone {
  font-size: 14px;
  color: #666;
  margin-top: 4px;
}

.agent-info .employee-id {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}

.agent-stats {
  font-size: 12px;
  color: #999;
}

.item-actions {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  padding-top: 12px;
  border-top: 1px solid #f5f5f5;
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
