<template>
  <div class="history-page">
    <van-nav-bar title="历史记录" left-arrow @click-left="goBack" />

    <div class="history-content">
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="loadHistory"
      >
        <div class="history-list">
          <div
            v-for="item in historyList"
            :key="item.id"
            class="history-item"
            @click="viewReport(item.id)"
          >
            <div class="history-left">
              <div class="history-icon">
                <van-icon name="chart-trending-o" size="20" color="#FF9500" />
              </div>
              <div class="history-info">
                <div class="tags">
                  <span class="tag customer-tag">{{ item.customerTypeName }}</span>
                  <span class="tag scenario-tag">{{ item.scenarioName }}</span>
                </div>
                <p class="time">{{ item.createTime }}</p>
              </div>
            </div>
            <div class="history-right">
              <span class="score-badge" :class="getScoreClass(item.score)">{{ item.score }}分</span>
              <van-icon name="arrow" size="14" color="#ccc" />
            </div>
          </div>
        </div>
      </van-list>

      <!-- 空状态 -->
      <div class="empty-state" v-if="!loading && historyList.length === 0">
        <div class="empty-icon">
          <van-icon name="orders-o" size="48" color="#FFB84D" />
        </div>
        <p class="empty-text">暂无历史记录</p>
        <p class="empty-tip">开始您的第一次智能陪练吧</p>
        <van-button type="primary" round size="small" @click="goPractice" class="start-btn">
          立即开始
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getEvaluationHistory } from '@/api'

const router = useRouter()

const historyList = ref([])
const loading = ref(false)
const finished = ref(false)

// 加载历史记录
const loadHistory = async () => {
  try {
    loading.value = true
    const res = await getEvaluationHistory()
    historyList.value = res.data.records || []
    finished.value = true
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

// 查看报告
const viewReport = (id) => {
  router.push(`/agent/report?id=${id}`)
}

// 返回
const goBack = () => {
  router.back()
}

// 去陪练
const goPractice = () => {
  router.push('/agent/practice')
}

// 分数样式
const getScoreClass = (score) => {
  if (score >= 90) return 'score-high'
  if (score >= 60) return 'score-mid'
  return 'score-low'
}

onMounted(() => {
  loadHistory()
})
</script>

<style scoped>
.history-page {
  min-height: 100vh;
  background: #FFF9F0;
}

.history-content {
  padding: 20px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 16px;
  border-radius: 12px;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(255, 149, 0, 0.08);
  transition: all 0.2s ease;
}

.history-item:active {
  transform: scale(0.98);
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.04);
}

.history-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.history-icon {
  width: 44px;
  height: 44px;
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.history-info {
  flex: 1;
}

.history-info .tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 4px;
}

.history-info .tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
}

.history-info .customer-tag {
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  color: #E68500;
}

.history-info .scenario-tag {
  background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%);
  color: #07C160;
}

.history-info .time {
  font-size: 12px;
  color: #999;
}

.history-right {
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
  padding: 60px 20px;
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
