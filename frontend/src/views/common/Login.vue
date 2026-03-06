<template>
  <div class="login-container">
    <!-- 背景装饰 -->
    <div class="bg-decoration">
      <div class="circle circle-1"></div>
      <div class="circle circle-2"></div>
      <div class="circle circle-3"></div>
    </div>

    <div class="login-content">
      <!-- Logo区域 -->
      <div class="login-header">
        <div class="logo-wrapper">
          <div class="logo">
            <van-icon name="manager" size="56" color="#fff" />
          </div>
          <div class="logo-shine"></div>
        </div>
        <h1 class="app-title">寿险智能陪练</h1>
        <p class="app-desc">AI数字人 · 实战模拟 · 快速提升</p>
      </div>

      <!-- 登录表单 -->
      <div class="login-form">
        <!-- 登录类型切换 -->
        <div class="login-type-switch">
          <div
            class="type-item"
            :class="{ active: loginType === 'agent' }"
            @click="loginType = 'agent'"
          >
            <van-icon name="manager-o" size="18" />
            <span>代理人登录</span>
          </div>
          <div
            class="type-item"
            :class="{ active: loginType === 'admin' }"
            @click="loginType = 'admin'"
          >
            <van-icon name="setting-o" size="18" />
            <span>管理员登录</span>
          </div>
        </div>

        <div class="form-card">
          <van-form @submit="handleLogin">
            <van-cell-group inset>
              <van-field
                v-model="phone"
                name="phone"
                placeholder="请输入手机号"
                :rules="[{ required: true, message: '请输入手机号' }]"
                class="custom-field"
              >
                <template #left-icon>
                  <div class="field-icon">
                    <van-icon name="phone-o" size="18" />
                  </div>
                </template>
              </van-field>

              <van-field
                v-model="password"
                type="password"
                name="password"
                placeholder="请输入密码"
                :rules="[{ required: true, message: '请输入密码' }]"
                class="custom-field"
              >
                <template #left-icon>
                  <div class="field-icon">
                    <van-icon name="envelop-o" size="18" />
                  </div>
                </template>
              </van-field>
            </van-cell-group>

            <div class="login-btn">
              <van-button round block type="primary" native-type="submit" :loading="loading" size="large">
                {{ loginType === 'admin' ? '管理员登录' : '立即登录' }}
              </van-button>
            </div>
          </van-form>
        </div>

        <!-- 底部说明 -->
        <p class="login-tip">首次登录将自动注册账号</p>
      </div>
    </div>

    <!-- 首次登录绑定工号弹窗 -->
    <van-dialog
      v-model:show="showBindDialog"
      title="绑定工号"
      show-cancel-button
      :before-close="handleBindClose"
      class="custom-dialog"
    >
      <van-form @submit="handleBind">
        <van-cell-group inset>
          <van-field
            v-model="employeeId"
            name="employeeId"
            placeholder="请输入员工工号"
            :rules="[{ required: true, message: '请输入员工工号' }]"
          >
            <template #left-icon>
              <van-icon name="user-o" />
            </template>
          </van-field>
        </van-cell-group>
      </van-form>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { loginWithPassword, bindEmployeeId } from '@/api'

const router = useRouter()

const phone = ref('')
const password = ref('')
const employeeId = ref('')
const loading = ref(false)
const showBindDialog = ref(false)
const loginType = ref('agent') // 'agent' 或 'admin'

// 登录
const handleLogin = async () => {
  if (!phone.value || !password.value) {
    showToast('请填写完整信息')
    return
  }

  // 管理员登录验证
  if (loginType.value === 'admin') {
    if (phone.value !== '13800000000') {
      showToast('管理员账号不正确')
      return
    }
  }

  loading.value = true
  try {
    const res = await loginWithPassword(phone.value, password.value)

    // 验证登录类型与账号角色是否匹配
    if (loginType.value === 'admin' && res.data.role !== 'admin') {
      showToast('请选择正确的登录类型')
      return
    }
    if (loginType.value === 'agent' && res.data.role === 'admin') {
      showToast('请选择管理员登录')
      return
    }

    localStorage.setItem('token', res.data.token)
    localStorage.setItem('role', res.data.role)
    localStorage.setItem('userId', res.data.userId)
    localStorage.setItem('phone', phone.value)

    // 判断是否需要绑定工号（管理员不需要绑定）
    if (res.data.needBindEmployeeId && res.data.role !== 'admin') {
      showBindDialog.value = true
    } else {
      redirectByRole(res.data.role)
    }
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 绑定工号
const handleBind = async () => {
  if (!employeeId.value) {
    showToast('请输入员工工号')
    return
  }

  try {
    await bindEmployeeId(phone.value, employeeId.value)
    showToast('绑定成功')
    showBindDialog.value = false
    redirectByRole(localStorage.getItem('role'))
  } catch (error) {
    console.error(error)
  }
}

// 绑定弹窗关闭
const handleBindClose = (action) => {
  if (action === 'cancel') {
    // 清除登录状态
    localStorage.clear()
    showBindDialog.value = false
  }
  return true
}

// 根据角色跳转
const redirectByRole = (role) => {
  if (role === 'admin') {
    router.replace('/admin/home')
  } else {
    router.replace('/agent/home')
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 50%, #FFCC00 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 40px 24px;
  position: relative;
  overflow: hidden;
}

/* 背景装饰 */
.bg-decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
  pointer-events: none;
}

.circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
}

.circle-1 {
  width: 300px;
  height: 300px;
  top: -100px;
  right: -80px;
  animation: float 8s ease-in-out infinite;
}

.circle-2 {
  width: 150px;
  height: 150px;
  bottom: 20%;
  left: -50px;
  animation: float 6s ease-in-out infinite reverse;
}

.circle-3 {
  width: 80px;
  height: 80px;
  bottom: 10%;
  right: 10%;
  animation: float 5s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-20px) rotate(10deg); }
}

.login-content {
  position: relative;
  z-index: 1;
}

/* Logo区域 */
.login-header {
  text-align: center;
  margin-bottom: 40px;
}

.logo-wrapper {
  position: relative;
  display: inline-block;
  margin-bottom: 20px;
}

.logo {
  width: 100px;
  height: 100px;
  background: linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%);
  border-radius: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(10px);
  border: 2px solid rgba(255,255,255,0.3);
  box-shadow: 0 8px 32px rgba(0,0,0,0.15);
}

.logo-shine {
  position: absolute;
  top: -5px;
  left: -5px;
  right: -5px;
  bottom: -5px;
  border-radius: 30px;
  background: linear-gradient(135deg, rgba(255,255,255,0.4) 0%, transparent 50%, rgba(255,255,255,0.1) 100%);
  animation: shine 3s ease-in-out infinite;
}

@keyframes shine {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

.app-title {
  color: #fff;
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 8px rgba(0,0,0,0.15);
}

.app-desc {
  color: rgba(255, 255, 255, 0.9);
  font-size: 15px;
  font-weight: 500;
}

/* 登录表单 */
.login-form {
  position: relative;
}

/* 登录类型切换 */
.login-type-switch {
  display: flex;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  padding: 4px;
  margin-bottom: 16px;
}

.type-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.type-item.active {
  background: #fff;
  color: #FF9500;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.form-card {
  background: #fff;
  border-radius: 24px;
  padding: 32px 24px;
  box-shadow: 0 8px 40px rgba(0,0,0,0.15);
}

.login-btn {
  margin-top: 32px;
}

.login-btn .van-button {
  height: 52px;
  font-size: 17px;
  font-weight: 600;
  border-radius: 26px;
  letter-spacing: 2px;
}

.field-icon {
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #FF9500;
}

.login-tip {
  text-align: center;
  color: rgba(255,255,255,0.8);
  font-size: 13px;
  margin-top: 20px;
}

/* 自定义对话框 */
:deep(.custom-dialog) {
  border-radius: 20px;
}

:deep(.custom-dialog .van-dialog__header) {
  font-weight: 600;
  color: #333;
}
</style>
