<template>
  <div class="admin-home">
    <van-nav-bar title="管理后台" />

    <!-- 欢迎 -->
    <div class="header">
      <div class="welcome">
        <div class="avatar">
          <van-icon name="manager-o" size="32" />
        </div>
        <div class="info">
          <p class="title">欢迎，{{ userName || '管理员' }}</p>
          <p class="sub">{{ currentTime }}好！祝您工作愉快</p>
        </div>
      </div>
    </div>

    <!-- 功能菜单 -->
    <div class="menu-list">
      <div class="menu-item" @click="goTraining">
        <div class="menu-icon purple">
          <van-icon name="chart-trending-o" size="24" />
        </div>
        <div class="menu-info">
          <p class="name">陪练数据中心</p>
          <p class="desc">数据统计与排名分析</p>
        </div>
        <van-icon name="arrow" color="#999" />
      </div>

      <div class="menu-item" @click="goScenario">
        <div class="menu-icon blue">
          <van-icon name="setting-o" size="24" />
        </div>
        <div class="menu-info">
          <p class="name">场景管理</p>
          <p class="desc">配置陪练场景</p>
        </div>
        <van-icon name="arrow" color="#999" />
      </div>

      <div class="menu-item" @click="goKnowledge">
        <div class="menu-icon green">
          <van-icon name="book-o" size="24" />
        </div>
        <div class="menu-info">
          <p class="name">知识库管理</p>
          <p class="desc">维护知识库内容</p>
        </div>
        <van-icon name="arrow" color="#999" />
      </div>

      <div class="menu-item" @click="goAgents">
        <div class="menu-icon orange">
          <van-icon name="user-o" size="24" />
        </div>
        <div class="menu-info">
          <p class="name">代理人管理</p>
          <p class="desc">管理代理人账号</p>
        </div>
        <van-icon name="arrow" color="#999" />
      </div>
    </div>

    <!-- 退出 -->
    <div class="logout-btn">
      <van-button type="danger" block round @click="handleLogout">
        退出登录
      </van-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog } from 'vant'

const router = useRouter()
const userName = ref('')
const currentTime = ref('')

// 获取当前时间和用户名
onMounted(() => {
  // 获取用户名
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  userName.value = user.name || user.phone?.slice(-4) ? `*${user.phone.slice(-4)}` : '管理员'

  // 获取问候时间
  const hour = new Date().getHours()
  if (hour < 6) currentTime.value = '凌晨'
  else if (hour < 9) currentTime.value = '早上'
  else if (hour < 12) currentTime.value = '上午'
  else if (hour < 14) currentTime.value = '中午'
  else if (hour < 18) currentTime.value = '下午'
  else currentTime.value = '晚上'
})

const goTraining = () => router.push('/admin/training')
const goScenario = () => router.push('/admin/scenario')
const goKnowledge = () => router.push('/admin/knowledge')
const goAgents = () => router.push('/admin/agents')

const handleLogout = async () => {
  try {
    await showConfirmDialog({ title: '确认退出', message: '确定要退出登录吗？' })
    localStorage.clear()
    router.replace('/login')
  } catch (e) {}
}
</script>

<style scoped>
.admin-home {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 50%, #FFCC00 100%);
  padding: 28px 20px;
  box-shadow: 0 4px 16px rgba(255, 149, 0, 0.3);
}

.welcome {
  display: flex;
  align-items: center;
  gap: 16px;
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  border: 2px solid rgba(255, 255, 255, 0.5);
}

.info .title {
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.info .sub {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  margin-top: 4px;
}

.menu-list {
  padding: 16px;
}

.menu-item {
  display: flex;
  align-items: center;
  background: #fff;
  padding: 16px;
  border-radius: 12px;
  margin-bottom: 12px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  transition: all 0.2s ease;
}

.menu-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}

.menu-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
}

.menu-icon.blue {
  background: linear-gradient(135deg, #e6f7ff 0%, #f0f9ff 100%);
  color: #1989fa;
}

.menu-icon.green {
  background: linear-gradient(135deg, #e6fffa 0%, #f0fffa 100%);
  color: #07c160;
}

.menu-icon.orange {
  background: linear-gradient(135deg, #fff7e6 0%, #fff9f0 100%);
  color: #FF9500;
}

.menu-icon.purple {
  background: linear-gradient(135deg, #f3e8ff 0%, #faf5ff 100%);
  color: #9333ea;
}

.menu-info {
  flex: 1;
}

.menu-info .name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.menu-info .desc {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.logout-btn {
  padding: 16px;
}
</style>
