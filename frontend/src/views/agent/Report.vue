<template>
  <div class="report-page">
    <van-nav-bar title="评测报告" left-arrow @click-left="goBack" fixed z-index="1000" />

    <div v-if="report" class="report-content">
      <!-- 总分卡片 -->
      <div class="score-card" :class="report.totalScore >= 95 ? 'gold-card' : (report.totalScore >= 90 ? 'gold-card-no-anim' : '')">
        <div class="score-main">
          <van-circle
            v-model:current-rate="scoreRate"
            :rate="report.totalScore"
            :speed="100"
            :stroke-width="12"
            size="160px"
            :color="report.totalScore >= 90 ? '#FFD700' : '#ffd700'"
            :layer-color="report.totalScore >= 90 ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.3)'"
            clockwise
          >
            <div class="score-content">
              <span class="score-value">{{ report.totalScore }}</span>
              <span class="score-label">分</span>
            </div>
          </van-circle>
        </div>
        <div class="score-level">
          {{ getScoreLevel(report.totalScore) }}
        </div>
        <div class="score-subtitle">
          {{ report.scenarioName }} - {{ report.customerTypeName }}
        </div>
      </div>

      <!-- 能力维度图 -->
      <div class="radar-card">
        <div class="card-title">能力维度分析</div>
        <!-- 维度分数列表 - 改为横向进度条形式 -->
        <div class="dimension-list">
          <div class="dim-item" v-for="item in dimensions" :key="item.key">
            <div class="dim-header">
              <span class="dim-name">{{ item.name }}</span>
              <span class="dim-score" :style="{color: getScoreColor(report[item.key])}">
                {{ report[item.key] || 0 }}分
              </span>
            </div>
            <div class="dim-progress">
              <div
                class="dim-progress-bar"
                :style="{
                  width: (report[item.key] || 0) + '%',
                  backgroundColor: getScoreColor(report[item.key])
                }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 最适合的客户类型 -->
      <div class="best-customer-card" v-if="report.bestCustomerType">
        <div class="card-title">最适合的客户类型</div>
        <div class="best-customer-tag">
          <van-icon name="star" color="#ff976a" />
          <span>{{ report.bestCustomerType }}</span>
        </div>
        <p class="best-desc">根据您的陪练表现分析，您更适合与这类客户沟通</p>
      </div>

      <!-- 优势与劣势 -->
      <div class="analysis-card" v-if="report.strengths && report.strengths.length > 0">
        <div class="card-title">优势分析</div>
        <div class="tag-list">
          <van-tag type="success" size="large" v-for="(item, index) in report.strengths" :key="index">
            {{ item }}
          </van-tag>
        </div>
      </div>

      <div class="analysis-card" v-if="report.weaknesses && report.weaknesses.length > 0">
        <div class="card-title">待提升</div>
        <div class="tag-list">
          <van-tag type="warning" size="large" v-for="(item, index) in report.weaknesses" :key="index">
            {{ item }}
          </van-tag>
        </div>
      </div>

      <!-- 改进建议 -->
      <div class="suggest-card">
        <div class="card-title">改进建议</div>
        <div class="suggest-list">
          <div class="suggest-item" v-for="(item, index) in report.suggestions" :key="index">
            <div class="suggest-num">{{ index + 1 }}</div>
            <div class="suggest-content">{{ item }}</div>
          </div>
        </div>
      </div>

      <!-- 对话回溯 -->
      <div class="conversation-card">
        <div class="card-title">
          对话回溯
          <span class="conversation-count">({{ report.messages?.length || 0 }}轮对话)</span>
        </div>
        <div class="conversation-list">
          <div
            v-for="(msg, index) in report.messages"
            :key="index"
            class="conversation-item"
            :class="msg.role"
          >
            <div class="msg-header">
              <van-icon v-if="msg.role === 'assistant'" name="manager-o" size="16" />
              <van-icon v-else name="user-circle-o" size="16" />
              <span class="msg-role">{{ msg.role === 'assistant' ? '客户' : '我' }}</span>
              <span class="msg-round">第{{ Math.ceil((index + 1) / 2) }}轮</span>
            </div>
            <div class="msg-content">{{ msg.content }}</div>
            <!-- 专家点评 - 只显示在用户消息上 -->
            <div v-if="msg.role === 'user'" :class="['expert-review', !getMessageReview(Math.ceil((index + 1) / 2)) ? 'no-review' : '']">
              <div class="review-header">
                <van-icon name="chart-trending-o" size="14" />
                <span>专家点评</span>
              </div>
              <div class="review-content">
                {{ getMessageReview(Math.ceil((index + 1) / 2)) || '暂无点评' }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="action-btns">
        <van-button type="primary" block round @click="shareReport">
          <van-icon name="share-o" />
          分享报告
        </van-button>
        <van-button plain type="primary" block round @click="practiceAgain" class="mt-12">
          再次练习
        </van-button>
      </div>
    </div>

    <van-loading v-else type="spinner" class="loading" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'
import { getEvaluationReport } from '@/api'

const router = useRouter()
const route = useRoute()

const report = ref(null)
const scoreRate = ref(0)

const dimensions = [
  { key: 'speechScore', name: '话术合规性' },
  { key: 'productScore', name: '产品准确性' },
  { key: 'communicationScore', name: '沟通流畅度' },
  { key: 'objectionScore', name: '异议处理' },
  { key: 'demandScore', name: '需求挖掘' },
  { key: 'promotionScore', name: '销售推进' }
]

// 获取评测报告
const loadReport = async () => {
  try {
    const res = await getEvaluationReport(route.query.id)
    report.value = res.data
  } catch (error) {
    console.error(error)
    showToast('加载失败')
  }
}

// 返回
const goBack = () => {
  router.replace('/agent/home')
}

// 获取分数等级
const getScoreLevel = (score) => {
  if (score >= 95) return '卓越'
  if (score >= 90) return '优秀'
  if (score >= 80) return '良好'
  if (score >= 60) return '及格'
  return '需提升'
}

// 获取某轮对话的专家点评
const getMessageReview = (round) => {
  if (!report.value?.messageReviews) return null
  const review = report.value.messageReviews.find(r => r.round === round)
  return review ? review.comment : null
}

// 获取分数颜色
const getScoreColor = (score) => {
  if (!score && score !== 0) return '#ccc'
  if (score >= 90) return '#FFD700'
  if (score >= 80) return '#07c160'
  if (score >= 60) return '#ff976a'
  return '#ee0a24'
}

// 分享报告
const shareReport = () => {
  showToast('截图分享功能开发中')
}

// 再次练习
const practiceAgain = () => {
  router.replace('/agent/practice')
}

onMounted(() => {
  loadReport()
})
</script>

<style scoped>
/* 主题色 */
:root {
  --primary-color: #FF9500;
  --primary-light: #FFB84D;
  --primary-dark: #E68500;
  --secondary-color: #FFCC00;
  --bg-color: #FFF9F0;
  --card-bg: #FFFFFF;
  --text-primary: #333333;
  --text-secondary: #666666;
  --text-tertiary: #999999;
  --border-radius: 12px;
  --border-radius-lg: 16px;
}

.report-page {
  min-height: 100vh;
  background: var(--bg-color);
  padding-bottom: 24px;
  padding-top: 46px;
}

.report-content {
  padding: 20px;
}

/* 总分卡片 - 橙色渐变 */
.score-card {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 50%, #FFCC00 100%);
  border-radius: var(--border-radius-lg);
  padding: 32px 24px;
  text-align: center;
  margin-bottom: 20px;
  box-shadow: 0 8px 24px rgba(255, 149, 0, 0.25);
  position: relative;
  overflow: hidden;
}

.score-card::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 60%);
  pointer-events: none;
}

/* 金色闪闪卡片 */
.score-card.gold-card {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 50%, #FFD700 100%);
  box-shadow: 0 8px 32px rgba(255, 215, 0, 0.4);
  animation: goldShine 2.5s ease-in-out infinite;
}

.score-card.gold-card::before {
  background: radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 60%);
}

.score-card.gold-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background:
    radial-gradient(circle at 20% 20%, rgba(255,255,255,0.4) 0%, transparent 8%),
    radial-gradient(circle at 80% 10%, rgba(255,255,255,0.3) 0%, transparent 6%),
    radial-gradient(circle at 60% 30%, rgba(255,255,255,0.2) 0%, transparent 5%),
    radial-gradient(circle at 30% 70%, rgba(255,255,255,0.3) 0%, transparent 7%),
    radial-gradient(circle at 70% 80%, rgba(255,255,255,0.25) 0%, transparent 6%);
  pointer-events: none;
  animation: sparkle 1.5s ease-in-out infinite alternate;
}

@keyframes goldShine {
  0%, 100% {
    box-shadow: 0 8px 32px rgba(255, 215, 0, 0.4);
  }
  50% {
    box-shadow: 0 8px 48px rgba(255, 215, 0, 0.6), 0 0 20px rgba(255, 215, 0, 0.3);
  }
}

@keyframes sparkle {
  0% {
    opacity: 0.6;
  }
  100% {
    opacity: 1;
  }
}

/* 优秀金色卡片（不闪烁） */
.score-card.gold-card-no-anim {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 50%, #FFD700 100%);
  box-shadow: 0 8px 24px rgba(255, 215, 0, 0.3);
}

.score-card.gold-card-no-anim::before {
  background: radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 60%);
}

.score-card.gold-card-no-anim::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background:
    radial-gradient(circle at 20% 20%, rgba(255,255,255,0.25) 0%, transparent 8%),
    radial-gradient(circle at 80% 10%, rgba(255,255,255,0.2) 0%, transparent 6%),
    radial-gradient(circle at 60% 30%, rgba(255,255,255,0.15) 0%, transparent 5%);
  pointer-events: none;
}

/* 金色卡片内的文字样式 */
.score-card.gold-card .score-value,
.score-card.gold-card-no-anim .score-value {
  color: #5D4200;
  text-shadow: 0 2px 4px rgba(255,255,255,0.5);
}

.score-card.gold-card .score-label,
.score-card.gold-card-no-anim .score-label {
  color: #6B5000;
}

.score-card.gold-card .score-level,
.score-card.gold-card-no-anim .score-level {
  background: linear-gradient(135deg, #FFF8DC 0%, #FFE4B5 100%);
  color: #8B4513;
  text-shadow: none;
  box-shadow: 0 2px 8px rgba(139, 69, 19, 0.2);
}

.score-card.gold-card .score-subtitle,
.score-card.gold-card-no-anim .score-subtitle {
  color: #6B5000;
}

.score-main {
  display: flex;
  justify-content: center;
  align-items: center;
}

.score-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding-bottom: 10px;
}

.score-value {
  font-size: 56px;
  font-weight: 800;
  color: #fff;
  line-height: 1;
  text-shadow: 0 2px 8px rgba(0,0,0,0.15);
}

.score-label {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.9);
  margin-top: 4px;
  font-weight: 500;
}

.score-level {
  color: #fff;
  font-size: 28px;
  font-weight: 700;
  margin-top: 16px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.15);
  background: rgba(255,255,255,0.2);
  padding: 6px 20px;
  border-radius: 20px;
  display: inline-block;
}

.score-subtitle {
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  margin-top: 12px;
  font-weight: 500;
}

/* 通用卡片样式 */
.radar-card,
.best-customer-card,
.analysis-card,
.suggest-card,
.conversation-card {
  background: var(--card-bg);
  border-radius: var(--border-radius);
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  border: 1px solid rgba(255, 149, 0, 0.1);
}

/* 标题样式 */
.card-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid #FFF3E0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-title::before {
  content: '';
  width: 4px;
  height: 18px;
  background: linear-gradient(180deg, #FF9500 0%, #FFCC00 100%);
  border-radius: 2px;
}

/* 维度分数 */
.dimension-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.dim-item {
  width: 100%;
}

.dim-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.dim-name {
  font-size: 14px;
  color: var(--text-secondary);
  font-weight: 500;
}

.dim-score {
  font-size: 16px;
  font-weight: 700;
}

.dim-progress {
  height: 12px;
  background: #FFF3E0;
  border-radius: 6px;
  overflow: hidden;
}

.dim-progress-bar {
  height: 100%;
  border-radius: 6px;
  transition: width 0.6s ease-out;
  background: linear-gradient(90deg, #FF9500 0%, #FFCC00 100%);
}

/* 最适合客户类型 */
.best-customer-tag {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  background: linear-gradient(135deg, #FFF7E6 0%, #FFE4B3 100%);
  color: #E68500;
  padding: 14px 24px;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
  box-shadow: 0 4px 12px rgba(255, 149, 0, 0.15);
  border: 1px solid rgba(255, 149, 0, 0.2);
}

.best-desc {
  font-size: 13px;
  color: var(--text-tertiary);
  line-height: 1.6;
}

/* 标签列表 */
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.tag-list .van-tag {
  margin: 2px;
  padding: 8px 14px;
  font-size: 13px;
  border-radius: 20px;
  border: none;
}

/* 分析卡片 */
.analysis-card {
  border-left: none;
  position: relative;
}

.analysis-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  border-radius: 4px 0 0 4px;
}

.analysis-card:first-of-type::before {
  background: linear-gradient(180deg, #07c160 0%, #04B45E 100%);
}

.analysis-card:last-of-type::before {
  background: linear-gradient(180deg, #FF9500 0%, #FFCC00 100%);
}

/* 建议列表 */
.suggest-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.suggest-item {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 14px;
  background: #FFFBF5;
  border-radius: 10px;
  border: 1px solid rgba(255, 149, 0, 0.1);
}

.suggest-num {
  width: 26px;
  height: 26px;
  background: linear-gradient(135deg, #FF9500 0%, #FFCC00 100%);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  flex-shrink: 0;
  box-shadow: 0 2px 6px rgba(255, 149, 0, 0.3);
}

.suggest-content {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.7;
  flex: 1;
}

/* 对话回溯 */
.conversation-card .card-title {
  justify-content: space-between;
}

.conversation-count {
  font-size: 13px;
  font-weight: 400;
  color: var(--text-tertiary);
}

.conversation-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 420px;
  overflow-y: auto;
  padding-right: 4px;
}

.conversation-item {
  padding: 16px;
  border-radius: 12px;
  background: #FFFBF5;
  border: 1px solid rgba(255, 149, 0, 0.1);
  transition: all 0.2s ease;
}

.conversation-item:hover {
  box-shadow: 0 4px 12px rgba(255, 149, 0, 0.1);
}

.conversation-item.user {
  background: linear-gradient(135deg, #FFF7E6 0%, #FFEDD5 100%);
  border-left: 4px solid #FF9500;
}

.conversation-item.assistant {
  background: linear-gradient(135deg, #F5F5F5 0%, #EBEBEB 100%);
  border-left: 4px solid #CCCCCC;
}

.msg-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.msg-role {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.msg-round {
  font-size: 11px;
  color: var(--text-tertiary);
  margin-left: auto;
  background: rgba(255,255,255,0.6);
  padding: 2px 8px;
  border-radius: 10px;
}

.msg-content {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.7;
  word-break: break-word;
}

/* 专家点评 */
.expert-review {
  margin-top: 14px;
  padding: 14px;
  background: linear-gradient(135deg, #FFF9E6 0%, #FFF3CC 100%);
  border-radius: 10px;
  border: 1px dashed rgba(255, 149, 0, 0.3);
}

.expert-review.no-review {
  background: #f5f5f5;
  border-color: #ddd;
}

.expert-review.no-review .review-header {
  color: #999;
}

.expert-review.no-review .review-content {
  color: #999;
  font-style: italic;
}

.review-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #E68500;
  margin-bottom: 8px;
}

.review-content {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.7;
  padding-left: 20px;
  border-left: 2px solid #FFCC00;
}

/* 操作按钮 */
.action-btns {
  margin-top: 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 8px;
}

.action-btns .van-button {
  height: 52px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 26px;
  letter-spacing: 1px;
}

.action-btns .van-button--primary {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  border: none;
  box-shadow: 0 4px 16px rgba(255, 149, 0, 0.3);
}

.action-btns .van-button--primary:active {
  background: linear-gradient(135deg, #E68500 0%, #FF9500 100%);
  box-shadow: 0 2px 8px rgba(255, 149, 0, 0.3);
  transform: translateY(1px);
}

.mt-12 {
  margin-top: 12px;
  background: #FFF9F0 !important;
  border: 2px solid #FF9500 !important;
  color: #FF9500 !important;
}

/* 加载状态 */
.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 300px;
}

/* 滚动条样式 */
.conversation-list::-webkit-scrollbar {
  width: 4px;
}

.conversation-list::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #FF9500 0%, #FFCC00 100%);
  border-radius: 2px;
}

.conversation-list::-webkit-scrollbar-track {
  background: #FFF3E0;
  border-radius: 2px;
}
</style>
