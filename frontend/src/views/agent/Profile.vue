<template>
  <div class="profile-page">
    <van-nav-bar title="个人中心" left-arrow @click-left="goBack" />

    <!-- 用户信息 -->
    <div class="user-card">
      <div class="user-avatar">
        <van-icon name="manager-o" size="40" color="#FF9500" />
      </div>
      <div class="user-info">
        <p class="name">{{ userInfo.name || '代理人' }}</p>
        <p class="phone">{{ userInfo.phone || '' }}</p>
        <p class="employee-id">工号：{{ userInfo.employeeId || '--' }}</p>
      </div>
    </div>

    <!-- 基本信息 -->
    <div class="info-section">
      <van-cell-group inset>
        <van-cell title="姓名" :value="userInfo.name" />
        <van-cell title="手机号" :value="userInfo.phone" />
        <van-cell title="工号" :value="userInfo.employeeId" />
        <van-cell title="修改密码" is-link @click="showPasswordDialog = true" />
      </van-cell-group>
    </div>

    <!-- 退出登录 -->
    <div class="logout-btn">
      <van-button type="danger" block round @click="handleLogout">
        退出登录
      </van-button>
    </div>

    <!-- 修改密码弹窗 -->
    <van-dialog
      v-model:show="showPasswordDialog"
      title="修改密码"
      show-cancel-button
      @confirm="handleUpdatePassword"
    >
      <van-form ref="passwordForm">
        <van-field
          v-model="passwords.oldPassword"
          type="password"
          label="原密码"
          placeholder="请输入原密码"
          :rules="[{ required: true, message: '请输入原密码' }]"
        />
        <van-field
          v-model="passwords.newPassword"
          type="password"
          label="新密码"
          placeholder="请输入新密码"
          :rules="[{ required: true, message: '请输入新密码' }]"
        />
        <van-field
          v-model="passwords.confirmPassword"
          type="password"
          label="确认密码"
          placeholder="请再次输入新密码"
          :rules="[{ required: true, message: '请再次输入新密码' }]"
        />
      </van-form>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { getUserInfo, updatePassword } from '@/api'

const router = useRouter()
const route = useRoute()

const userInfo = ref({})
const loading = ref(false)
const showPasswordDialog = ref(false)
const passwords = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 加载用户信息
const loadUserInfo = async () => {
  try {
    const res = await getUserInfo()
    userInfo.value = res.data
  } catch (error) {
    console.error(error)
  }
}

// 返回
const goBack = () => {
  router.back()
}

// 修改密码
const handleUpdatePassword = async () => {
  if (!passwords.value.oldPassword || !passwords.value.newPassword) {
    showToast('请填写完整')
    return
  }
  if (passwords.value.newPassword !== passwords.value.confirmPassword) {
    showToast('两次密码输入不一致')
    return
  }

  try {
    await updatePassword(passwords.value.oldPassword, passwords.value.newPassword)
    showToast('修改成功')
    showPasswordDialog.value = false
    passwords.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
  } catch (error) {
    console.error(error)
  }
}

// 退出登录
const handleLogout = async () => {
  try {
    await showConfirmDialog({ title: '确认退出', message: '确定要退出登录吗？' })
    localStorage.clear()
    router.replace('/login')
  } catch (error) {
    // 用户取消
  }
}

onMounted(() => {
  loadUserInfo()
  if (route.query.tab === 'history') {
    activeTab.value = 'history'
  }
})
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background: #FFF9F0;
}

.user-card {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 50%, #FFCC00 100%);
  padding: 32px 16px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-avatar {
  width: 70px;
  height: 70px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(0,0,0,0.1);
}

.user-info .name {
  color: #fff;
  font-size: 22px;
  font-weight: 700;
}

.user-info .phone,
.user-info .employee-id {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  margin-top: 6px;
}

.tab-content {
  padding: 16px 0;
}

.history-list {
  padding: 0 16px;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 16px;
  border-radius: 12px;
  margin-bottom: 12px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
  border: 1px solid rgba(255, 149, 0, 0.08);
}

.history-info .scenario {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.history-info .time {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.score-high {
  background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%);
  color: #07C160;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
}

.score-mid {
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%);
  color: #FF9500;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
}

.score-low {
  background: linear-gradient(135deg, #FFEBEE 0%, #FFCDD2 100%);
  color: #EE0A24;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
}

.logout-btn {
  padding: 20px;
}

.logout-btn .van-button--danger {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  border: none;
}
</style>
