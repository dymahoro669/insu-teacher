<template>
  <div class="agent-home">
    <!-- 顶部欢迎区域 -->
    <div class="header">
      <div class="header-bg"></div>
      <div class="header-content">
        <div class="user-info">
          <div class="avatar-wrapper">
            <van-icon name="manager-o" size="36" color="#FF9500" />
          </div>
          <div class="info">
            <p class="welcome">欢迎回来</p>
            <p class="name">{{ userInfo.name || '代理人' }}</p>
          </div>
        </div>
        <div class="setting-btn" @click="goProfile">
          <van-icon name="setting-o" size="22" color="#fff" />
        </div>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-card">
      <div class="stat-item" v-for="(item, index) in statsList" :key="index">
        <p class="stat-value">{{ item.value }}</p>
        <p class="stat-label">{{ item.label }}</p>
      </div>
    </div>

    <!-- 功能入口 -->
    <div class="func-section">
      <div class="section-header">
        <span class="title">功能入口</span>
      </div>
      <div class="func-grid">
        <div class="func-item" @click="goPractice">
          <div class="func-icon" style="background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);">
            <van-icon name="play-circle-o" size="28" color="#fff" />
          </div>
          <p class="func-name">智能陪练</p>
          <p class="func-desc">AI模拟真实场景</p>
        </div>
        <div class="func-item" @click="goHistory">
          <div class="func-icon" style="background: linear-gradient(135deg, #07C160 0%, #4ADE80 100%);">
            <van-icon name="orders-o" size="28" color="#fff" />
          </div>
          <p class="func-name">历史记录</p>
          <p class="func-desc">回顾学习历程</p>
        </div>
        <div class="func-item" @click="goGrowth">
          <div class="func-icon" style="background: linear-gradient(135deg, #5856D6 0%, #7A7AFF 100%);">
            <van-icon name="chart-trending-o" size="28" color="#fff" />
          </div>
          <p class="func-name">成长中心</p>
          <p class="func-desc">AI综合能力分析</p>
        </div>
      </div>
    </div>

    <!-- 最近陪练 -->
    <div class="recent-section" v-if="recentRecords.length > 0">
      <div class="section-header">
        <span class="title">最近陪练</span>
        <span class="more" @click="goHistory">查看全部</span>
      </div>
      <div class="record-list">
        <div
          class="record-item"
          v-for="item in recentRecords"
          :key="item.id"
          @click="viewReport(item.id)"
        >
          <div class="record-left">
            <div class="record-icon">
              <van-icon name="chart-trending-o" size="20" color="#FF9500" />
            </div>
            <div class="record-info">
              <div class="record-tags">
                <span class="tag customer-tag" v-if="item.customerTypeName">{{ item.customerTypeName }}</span>
                <span class="tag scenario-tag" v-if="item.scenarioName">{{ item.scenarioName }}</span>
              </div>
              <p class="record-time">{{ item.createTime }}</p>
            </div>
          </div>
          <div class="record-right">
            <span class="score-badge" :class="getScoreClass(item.score)">{{ item.score }}分</span>
            <van-icon name="arrow" size="14" color="#ccc" />
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-state" v-else>
      <div class="empty-icon">
        <van-icon name="chart-trending-o" size="48" color="#FFB84D" />
      </div>
      <p class="empty-text">暂无陪练记录</p>
      <p class="empty-tip">开始您的第一次智能陪练吧</p>
      <van-button type="primary" round size="small" @click="goPractice" class="start-btn">
        立即开始
      </van-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getUserInfo, getEvaluationHistory } from '@/api'

const router = useRouter()

const userInfo = ref({})
const recentRecords = ref([])

// 计算统计数据
const statsData = computed(() => {
  if (recentRecords.value.length > 0) {
    const scores = recentRecords.value.map(r => r.score).filter(s => s != null)
    if (scores.length > 0) {
      return {
        totalCount: scores.length,
        avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
        bestScore: Math.max(...scores)
      }
    }
  }
  return { totalCount: 0, avgScore: 0, bestScore: 0 }
})

// 统计数据列表
const statsList = computed(() => [
  { label: '陪练次数', value: statsData.value.totalCount || '--' },
  { label: '平均分数', value: statsData.value.avgScore || '--' },
  { label: '最高分数', value: statsData.value.bestScore || '--' }
])

// 获取用户信息
const loadUserInfo = async () => {
  try {
    const res = await getUserInfo()
    userInfo.value = res.data
  } catch (error) {
    console.error(error)
  }
}

// 获取历史记录
const loadHistory = async () => {
  try {
    const res = await getEvaluationHistory()
    recentRecords.value = (res.data.records || []).slice(0, 5)
  } catch (error) {
    console.error(error)
  }
}

// 跳转到陪练
const goPractice = () => {
  router.push('/agent/practice')
}

// 跳转到历史记录
const goHistory = () => {
  router.push('/agent/history')
}

// 跳转到成长中心
const goGrowth = () => {
  router.push('/agent/growth')
}

// 查看报告
const viewReport = (id) => {
  router.push(`/agent/report?id=${id}`)
}

// 跳转个人中心
const goProfile = () => {
  router.push('/agent/profile')
}

// 分数样式
const getScoreClass = (score) => {
  if (score >= 90) return 'score-high'
  if (score >= 60) return 'score-mid'
  return 'score-low'
}

onMounted(() => {
  loadUserInfo()
  loadHistory()
})
</script>

<style scoped>
.agent-home {
  min-height: 100vh;
  background: #FFF9F0;
  padding-top: 70px;
  padding-bottom: 24px;
}

/* 顶部区域 */
.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  height: 70px;
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
}

.header-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="90" cy="20" r="30" fill="rgba(255,255,255,0.1)"/></svg>');
  background-size: 200px;
}

.header-content {
  position: relative;
  padding: 12px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 70px;
  box-sizing: border-box;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 14px;
}

.avatar-wrapper {
  width: 56px;
  height: 56px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.info .welcome {
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
}

.info .name {
  color: #fff;
  font-size: 20px;
  font-weight: 700;
}

.setting-btn {
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 统计卡片 */
.stats-card {
  display: flex;
  gap: 1px;
  margin: 16px;
  position: relative;
  z-index: 0;
  background: rgba(255, 149, 0, 0.1);
  border-radius: 12px;
  overflow: hidden;
}

.stat-item {
  flex: 1;
  background: #fff;
  padding: 16px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #FF9500;
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

/* 功能入口 */
.func-section {
  padding: 20px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header .title {
  font-size: 18px;
  font-weight: 700;
  color: #333;
  padding-left: 10px;
  border-left: 4px solid #FF9500;
}

.section-header .more {
  font-size: 13px;
  color: #FF9500;
}

.func-grid {
  display: flex;
  gap: 16px;
}

.func-item {
  flex: 1;
  background: #fff;
  border-radius: 20px;
  padding: 24px 16px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 16px rgba(0,0,0,0.06);
  border: 1px solid rgba(255, 149, 0, 0.08);
}

.func-item:active {
  transform: scale(0.98);
}

.func-icon {
  width: 60px;
  height: 60px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 14px;
  box-shadow: 0 6px 16px rgba(255, 149, 0, 0.25);
}

.func-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.func-desc {
  font-size: 12px;
  color: #999;
}

/* 最近陪练 */
.recent-section {
  padding: 0 16px;
}

.record-list {
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0,0,0,0.06);
}

.record-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
  transition: background 0.2s;
}

.record-item:last-child {
  border-bottom: none;
}

.record-item:active {
  background: #fafafa;
}

.record-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.record-icon {
  width: 44px;
  height: 44px;
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.record-info .record-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 4px;
}

.record-info .tag {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 500;
}

.record-info .customer-tag {
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  color: #E68500;
}

.record-info .scenario-tag {
  background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%);
  color: #07C160;
}

.record-info .record-time {
  font-size: 12px;
  color: #999;
}

.record-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.score-badge {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
}

.score-high {
  background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%);
  color: #07C160;
}

.score-mid {
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%);
  color: #FF9500;
}

.score-low {
  background: linear-gradient(135deg, #FFEBEE 0%, #FFCDD2 100%);
  color: #EE0A24;
}

/* 空状态 */
.empty-state {
  padding: 40px 20px;
  text-align: center;
}

.empty-icon {
  width: 100px;
  height: 100px;
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
}

.empty-text {
  font-size: 17px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.empty-tip {
  font-size: 14px;
  color: #999;
  margin-bottom: 24px;
}

.start-btn {
  padding: 0 32px;
  height: 44px;
}
</style>
