<template>
  <div class="growth-page">
    <van-nav-bar title="成长中心" left-arrow @click-left="goBack" />

    <!-- 缓存提示 -->
    <div class="cached-tip" v-if="analysisData && isCached">
      <van-icon name="clock-o" size="16" />
      <span>已缓存分析结果</span>
    </div>

    <!-- 从未分析过 - 展示突出明显的开始分析展示区 -->
    <div class="analyze-section first-time" v-if="!hasAnalyzed && !loading && !analysisData">
      <div class="analyze-icon">
        <van-icon name="chart-trending-o" size="64" color="#FF9500" />
      </div>
      <p class="analyze-title">开启您的成长之旅</p>
      <p class="analyze-desc">基于您的全量评测数据，AI将全面分析您的能力模型，助您快速提升销售技能</p>
      <van-button type="primary" round size="large" @click="startAnalysis" class="analyze-btn">
        开始分析
      </van-button>
    </div>

    <!-- 有历史分析结果，但当前无数据 -->
    <div class="analyze-section" v-else-if="hasAnalyzed && !loading && !analysisData">
      <div class="analyze-icon">
        <van-icon name="chart-trending-o" size="48" color="#FF9500" />
      </div>
      <p class="analyze-title">综合能力分析</p>
      <p class="analyze-desc">基于您的全量评测数据，AI将全面分析您的能力模型</p>
      <van-button type="primary" round size="large" @click="startAnalysis" class="analyze-btn">
        开始分析
      </van-button>
    </div>

    <!-- 加载中 -->
    <div class="loading-section" v-if="loading">
      <div class="loading-content">
        <van-loading type="spinner" size="48" color="#FF9500" />
        <p class="loading-text">AI正在分析中...</p>
        <p class="loading-tip">根据您的历史数据进行综合评估</p>
        <div class="progress-bar">
          <div class="progress" :style="{ width: progress + '%' }"></div>
        </div>
      </div>
    </div>

    <!-- 分析结果 -->
    <div class="result-section" v-if="analysisData && !loading">
      <!-- 重新分析/能力对比按钮 -->
      <div class="reanalyze-bar">
        <span class="analysis-time" v-if="analysisData.analysisDate">
          上次分析：{{ formatDate(analysisData.analysisDate) }}
        </span>
        <div class="action-btns">
          <van-button
            v-if="hasHistory"
            type="default"
            size="small"
            round
            @click="openCompare"
            class="compare-btn"
          >
            <van-icon name="chart-trending-o" size="14" />
            能力对比
          </van-button>
          <van-button type="primary" size="small" round @click="reAnalyze" class="reanalyze-btn">
            重新分析
          </van-button>
        </div>
      </div>

      <!-- 综合评分 -->
      <div class="score-card">
        <div class="score-circle">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" fill="none" stroke="#FFE4B3" stroke-width="8" />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="url(#scoreGradient)"
              stroke-width="8"
              stroke-linecap="round"
              :stroke-dasharray="circumference"
              :stroke-dashoffset="circumference - (analysisData.overallScore / 100) * circumference"
              transform="rotate(-90 50 50)"
            />
            <defs>
              <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#FF9500" />
                <stop offset="100%" stop-color="#FFB84D" />
              </linearGradient>
            </defs>
          </svg>
          <div class="score-value">
            <span class="number">{{ analysisData.overallScore }}</span>
            <span class="label">分</span>
          </div>
        </div>
        <p class="score-title">{{ analysisData.summary }}</p>
      </div>

      <!-- 基本统计 -->
      <div class="stats-card">
        <div class="stat-item" v-for="(item, index) in statsList" :key="index">
          <div class="stat-value">{{ item.value }}</div>
          <div class="stat-label">{{ item.label }}</div>
        </div>
      </div>

      <!-- 能力雷达图 -->
      <div class="ability-card">
        <div class="card-header">
          <span class="card-title">能力雷达</span>
        </div>
        <div class="ability-radar">
          <div class="radar-item" v-for="(item, index) in abilityList" :key="index">
            <div class="radar-bar">
              <div class="radar-fill" :style="{ width: (item.score / 100) * 100 + '%' }"></div>
            </div>
            <div class="radar-info">
              <span class="radar-label">{{ item.label }}</span>
              <span class="radar-score">{{ item.score }}分</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 优势与待提升 -->
      <div class="analysis-card">
        <div class="analysis-section">
          <div class="section-header strength">
            <van-icon name="star-o" size="18" color="#07C160" />
            <span>优势</span>
          </div>
          <div class="analysis-list">
            <div class="analysis-item" v-for="(item, index) in analysisData.strengths" :key="index">
              <span class="index">{{ index + 1 }}</span>
              <span class="text">{{ item }}</span>
            </div>
          </div>
        </div>
        <div class="analysis-section">
          <div class="section-header weakness">
            <van-icon name="flag-o" size="18" color="#EE0A24" />
            <span>待提升</span>
          </div>
          <div class="analysis-list">
            <div class="analysis-item" v-for="(item, index) in analysisData.weaknesses" :key="index">
              <span class="index">{{ index + 1 }}</span>
              <span class="text">{{ item }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 客户类型分布 -->
      <div class="distribution-card" v-if="customerTypeDist.length > 0">
        <div class="card-header">
          <span class="card-title">客户类型分布</span>
        </div>
        <div class="distribution-list">
          <div class="dist-item" v-for="(item, index) in customerTypeDist" :key="index">
            <div class="dist-left">
              <span class="dist-type">{{ item.type }}</span>
              <span class="dist-count">{{ item.count }}次</span>
            </div>
            <div class="dist-right">
              <div class="dist-bar">
                <div class="dist-fill" :style="{ width: item.percent + '%' }"></div>
              </div>
              <span class="dist-percent">{{ item.percent }}%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 成长曲线 -->
      <div class="growth-card" v-if="growthCurve.length > 1">
        <div class="card-header">
          <span class="card-title">成长曲线</span>
        </div>
        <div class="growth-chart">
          <div class="chart-point" v-for="(item, index) in growthCurve" :key="index">
            <div class="point-dot" :class="{ active: index === growthCurve.length - 1 }">
              <span class="point-value">{{ item.avgScore }}</span>
            </div>
            <span class="point-label">{{ item.month }}</span>
          </div>
        </div>
      </div>

      <!-- 详细建议 -->
      <div class="suggestions-card" v-if="analysisData.suggestions">
        <div class="card-header">
          <span class="card-title">提升建议</span>
        </div>
        <div class="suggestions-list">
          <div class="suggestion-item" v-for="(item, index) in analysisData.suggestions" :key="index">
            <van-icon name="bulb-o" size="16" color="#FF9500" />
            <span>{{ item }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 对比弹窗 -->
    <van-popup v-model:show="showCompare" position="bottom" round :style="{ height: '85%' }">
      <div class="compare-popup" v-if="compareData">
        <div class="compare-header">
          <span class="compare-title">能力对比</span>
          <van-icon name="cross" size="20" @click="closeCompare" />
        </div>
        <div class="compare-content">
          <!-- 对比总结 -->
          <div class="compare-summary">
            {{ compareData.summary }}
          </div>

          <!-- 综合评分对比 -->
          <div class="compare-card">
            <div class="card-header">
              <span class="card-title">综合评分</span>
            </div>
            <div class="compare-score-row">
              <div class="score-item">
                <div class="score-label">本次</div>
                <div class="score-value current">{{ compareData.current.overallScore }}</div>
              </div>
              <div class="score-arrow">
                <span :class="['diff-value', compareData.overallDiff > 0 ? 'up' : compareData.overallDiff < 0 ? 'down' : '']">
                  {{ compareData.overallDiff > 0 ? '+' : '' }}{{ compareData.overallDiff }}
                </span>
              </div>
              <div class="score-item">
                <div class="score-label">上次</div>
                <div class="score-value previous">{{ compareData.previous.overallScore }}</div>
              </div>
            </div>
          </div>

          <!-- 能力变化对比 -->
          <div class="compare-card">
            <div class="card-header">
              <span class="card-title">能力变化</span>
            </div>
            <div class="ability-compare-list">
              <div
                v-for="ability in compareData.abilityChanges"
                :key="ability.field"
                class="ability-compare-item"
              >
                <div class="ability-name">{{ formatAbilityName(ability.field) }}</div>
                <div class="ability-values">
                  <span class="current-value">{{ ability.current.toFixed(1) }}</span>
                  <span :class="['diff-badge', ability.trend]">
                    {{ ability.changeText }}
                  </span>
                  <span class="previous-value">{{ ability.previous.toFixed(1) }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 优势变化 -->
          <div class="compare-card" v-if="compareData.current.strengths?.length || compareData.previous.strengths?.length">
            <div class="card-header">
              <span class="card-title">优势对比</span>
            </div>
            <div class="strength-compare">
              <div class="compare-column">
                <div class="column-title">本次优势</div>
                <div class="column-list">
                  <div v-for="(s, i) in compareData.current.strengths" :key="i" class="strength-item">
                    {{ s }}
                  </div>
                </div>
              </div>
              <div class="compare-column">
                <div class="column-title">上次优势</div>
                <div class="column-list">
                  <div v-for="(s, i) in compareData.previous.strengths" :key="i" class="strength-item gray">
                    {{ s }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 建议 -->
          <div class="compare-card" v-if="compareData.current.suggestions?.length">
            <div class="card-header">
              <span class="card-title">提升建议</span>
            </div>
            <div class="suggestions-list">
              <div v-for="(s, i) in compareData.current.suggestions" :key="i" class="suggestion-item">
                <span>{{ s }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'
import { getGrowthAnalysis, getGrowthHistory, compareGrowthAnalysis } from '@/api'

const router = useRouter()

const loading = ref(false)
const compareData = ref(null)
const showCompare = ref(false)
const hasAnalyzed = ref(false) // 是否曾经分析过
const hasHistory = ref(false) // 是否有历史记录用于对比

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')
  const hour = date.getHours().toString().padStart(2, '0')
  const minute = date.getMinutes().toString().padStart(2, '0')
  return `${month}月${day}日 ${hour}:${minute}`
}
const progress = ref(0)
const analysisData = ref(null)
const isCached = ref(false)

// 能力列表
const abilityList = computed(() => {
  if (!analysisData.value?.abilityScores) return []
  const scores = analysisData.value.abilityScores
  return [
    { label: '话术合规', score: scores.speech || 0 },
    { label: '产品准确', score: scores.product || 0 },
    { label: '沟通流畅', score: scores.communication || 0 },
    { label: '异议处理', score: scores.objection || 0 }
  ]
})

// 客户类型分布
const customerTypeDist = computed(() => {
  return analysisData.value?.customerTypeDistribution || []
})

// 成长曲线
const growthCurve = computed(() => {
  return analysisData.value?.growthCurve || []
})

// 统计列表
const statsList = computed(() => {
  if (!analysisData.value?.stats) return []
  const stats = analysisData.value.stats
  return [
    { label: '总评测', value: stats.totalCount || 0 },
    { label: '近期', value: stats.recentCount || 0 },
    { label: '平均分', value: stats.avgScore || 0 },
    { label: '近期均分', value: stats.recentAvgScore || '--' }
  ]
})

// 圆周长
const circumference = 2 * Math.PI * 45

// 返回
const goBack = () => {
  router.back()
}

// 开始分析
const startAnalysis = async () => {
  loading.value = true
  progress.value = 0

  // 模拟进度
  const progressTimer = setInterval(() => {
    if (progress.value < 90) {
      progress.value += Math.random() * 15
    }
  }, 500)

  try {
    // 先获取历史记录（用于对比）
    const historyRes = await getGrowthHistory({ limit: 2, offset: 0 })
    hasHistory.value = historyRes.code === 200 && historyRes.data?.list?.length > 1

    const res = await getGrowthAnalysis()
    progress.value = 100

    setTimeout(async () => {
      clearInterval(progressTimer)
      loading.value = false

      if (res.code === 200 && res.data) {
        analysisData.value = res.data
        isCached.value = res.data.isCached
        if (!res.data.overallScore && !res.data.stats) {
          showToast('暂无评测数据，请先进行陪练')
        } else if (hasHistory.value) {
          // 有历史记录，显示与上次的对比
          const currentId = historyRes.data.list[0].id
          const previousId = historyRes.data.list[1]?.id
          if (previousId) {
            const compareRes = await compareGrowthAnalysis({ currentId, previousId })
            if (compareRes.code === 200 && compareRes.data) {
              compareData.value = compareRes.data
              showCompare.value = true
            }
          }
        }
      } else {
        showToast(res.message || '分析失败')
      }
    }, 500)
  } catch (error) {
    clearInterval(progressTimer)
    loading.value = false
    console.error(error)
    showToast('获取失败')
  }
}

// 重新分析
const reAnalyze = () => {
  startAnalysis()
}

// 关闭对比弹窗
const closeCompare = () => {
  showCompare.value = false
  // 不清除 compareData，保留数据以便再次打开
}

// 打开能力对比弹窗
const openCompare = async () => {
  // 如果已有对比数据，直接打开
  if (compareData.value) {
    showCompare.value = true
    return
  }

  // 重新获取对比数据
  try {
    const historyRes = await getGrowthHistory({ limit: 2, offset: 0 })
    if (historyRes.code === 200 && historyRes.data?.list?.length > 1) {
      const currentId = historyRes.data.list[0].id
      const previousId = historyRes.data.list[1].id
      const compareRes = await compareGrowthAnalysis({ currentId, previousId })
      if (compareRes.code === 200 && compareRes.data) {
        compareData.value = compareRes.data
        showCompare.value = true
      } else {
        showToast('暂无对比数据')
      }
    } else {
      showToast('暂无历史数据用于对比')
    }
  } catch (error) {
    console.error('获取对比数据失败:', error)
    showToast('获取对比数据失败')
  }
}

// 格式化能力名称
const formatAbilityName = (key) => {
  const map = {
    speech: '话术合规',
    product: '产品准确',
    communication: '沟通流畅',
    objection: '异议处理'
  }
  return map[key] || key
}

// 自动加载数据 - 加载上次的分析结果
const loadData = async () => {
  loading.value = true
  try {
    // 先获取历史记录，检查是否曾经分析过，以及是否有足够数据进行对比
    const historyRes = await getGrowthHistory({ limit: 2, offset: 0 })
    if (historyRes.code === 200 && historyRes.data?.list?.length > 0) {
      // 曾经分析过，加载上次的分析结果
      hasAnalyzed.value = true
      analysisData.value = historyRes.data.list[0]
      isCached.value = historyRes.data.list[0]?.isCached || false
      // 有至少2条记录才能进行对比
      hasHistory.value = historyRes.data.list.length > 1
    } else {
      // 从未分析过
      hasAnalyzed.value = false
      hasHistory.value = false
      analysisData.value = null
    }
  } catch (error) {
    console.error(error)
    hasAnalyzed.value = false
    hasHistory.value = false
    analysisData.value = null
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.growth-page {
  min-height: 100vh;
  background: #FFF9F0;
  padding-bottom: 24px;
}

.limit-tip,
.cached-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px;
  font-size: 13px;
  color: #666;
}

.limit-tip {
  background: #FFF3E0;
  color: #E68500;
}

.cached-tip {
  background: #E8F5E9;
  color: #07C160;
}

/* 分析区域 */
.analyze-section {
  padding: 60px 20px;
  text-align: center;
}

/* 首次分析 - 突出样式 */
.analyze-section.first-time {
  padding: 40px 20px;
  background: linear-gradient(180deg, #FFF9F0 0%, #FFFFFF 100%);
  margin: 16px;
  border-radius: 20px;
  box-shadow: 0 4px 24px rgba(255, 149, 0, 0.12);
}

.analyze-section.first-time .analyze-icon {
  width: 120px;
  height: 120px;
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 24px;
  box-shadow: 0 8px 24px rgba(255, 149, 0, 0.2);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 8px 24px rgba(255, 149, 0, 0.2);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 12px 32px rgba(255, 149, 0, 0.3);
  }
}

.analyze-section.first-time .analyze-title {
  font-size: 24px;
  font-weight: 700;
  color: #333;
  margin-bottom: 12px;
}

.analyze-section.first-time .analyze-desc {
  font-size: 15px;
  color: #666;
  margin-bottom: 32px;
  padding: 0 20px;
  line-height: 1.6;
}

.analyze-section.first-time .analyze-btn {
  width: 240px;
  height: 56px;
  font-size: 18px;
  font-weight: 600;
}

.analyze-icon {
  width: 100px;
  height: 100px;
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 24px;
}

.analyze-title {
  font-size: 20px;
  font-weight: 700;
  color: #333;
  margin-bottom: 8px;
}

.analyze-desc {
  font-size: 14px;
  color: #999;
  margin-bottom: 32px;
  padding: 0 20px;
}

.analyze-btn {
  width: 200px;
  height: 48px;
  font-size: 16px;
}

/* 加载区域 */
.loading-section {
  padding: 60px 20px;
  text-align: center;
}

.loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.loading-text {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-top: 24px;
}

.loading-tip {
  font-size: 14px;
  color: #999;
  margin-top: 8px;
}

.progress-bar {
  width: 200px;
  height: 6px;
  background: #FFE4B3;
  border-radius: 3px;
  margin-top: 24px;
  overflow: hidden;
}

.progress {
  height: 100%;
  background: linear-gradient(90deg, #FF9500, #FFB84D);
  border-radius: 3px;
  transition: width 0.3s ease;
}

/* 结果区域 */
.result-section {
  padding: 0 16px;
}

/* 重新分析栏 */
.reanalyze-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  border-radius: 12px;
  padding: 12px 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.analysis-time {
  font-size: 13px;
  color: #999;
}

.action-btns {
  display: flex;
  gap: 8px;
}

.compare-btn {
  background: #FFF7E6 !important;
  border: 1px solid #FF9500 !important;
  color: #FF9500 !important;
}

.compare-btn .van-icon {
  margin-right: 4px;
}

.reanalyze-btn {
  padding: 0 16px;
  height: 32px;
  font-size: 13px;
}

/* 综合评分 */
.score-card {
  background: #fff;
  border-radius: 16px;
  padding: 24px;
  text-align: center;
  box-shadow: 0 4px 16px rgba(255, 149, 0, 0.08);
  margin-bottom: 12px;
}

.score-circle {
  width: 160px;
  height: 160px;
  margin: 0 auto 16px;
  position: relative;
}

.score-circle svg {
  width: 100%;
  height: 100%;
}

.score-value {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: baseline;
}

.score-value .number {
  font-size: 48px;
  font-weight: 700;
  color: #FF9500;
}

.score-value .label {
  font-size: 18px;
  color: #FF9500;
  margin-left: 4px;
}

.score-title {
  font-size: 15px;
  color: #666;
  line-height: 1.5;
}

/* 统计卡片 */
.stats-card {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}

.stats-card .stat-item {
  flex: 1;
  background: #fff;
  border-radius: 12px;
  padding: 16px 8px;
  text-align: center;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #FF9500;
}

.stat-label {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

/* 通用卡片 */
.ability-card,
.distribution-card,
.growth-card,
.suggestions-card {
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

/* 能力雷达 */
.ability-radar {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.radar-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.radar-bar {
  flex: 1;
  height: 8px;
  background: #FFE4B3;
  border-radius: 4px;
  overflow: hidden;
}

.radar-fill {
  height: 100%;
  background: linear-gradient(90deg, #FF9500, #FFB84D);
  border-radius: 4px;
  transition: width 0.5s ease;
}

.radar-info {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 100px;
}

.radar-label {
  font-size: 13px;
  color: #666;
}

.radar-score {
  font-size: 13px;
  font-weight: 600;
  color: #FF9500;
}

/* 优势与待提升 */
.analysis-card {
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.analysis-section {
  margin-bottom: 16px;
}

.analysis-section:last-child {
  margin-bottom: 0;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 15px;
  font-weight: 600;
}

.section-header.strength {
  color: #07C160;
}

.section-header.weakness {
  color: #EE0A24;
}

.analysis-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.analysis-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.analysis-item .index {
  width: 18px;
  height: 18px;
  background: #FFF3E0;
  color: #FF9500;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

.analysis-item .text {
  flex: 1;
}

/* 客户类型分布 */
.distribution-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dist-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dist-left {
  display: flex;
  flex-direction: column;
  min-width: 80px;
}

.dist-type {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.dist-count {
  font-size: 12px;
  color: #999;
}

.dist-right {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.dist-bar {
  flex: 1;
  height: 8px;
  background: #FFE4B3;
  border-radius: 4px;
  overflow: hidden;
}

.dist-fill {
  height: 100%;
  background: linear-gradient(90deg, #FF9500, #FFB84D);
  border-radius: 4px;
}

.dist-percent {
  font-size: 13px;
  color: #FF9500;
  font-weight: 600;
  min-width: 35px;
}

/* 成长曲线 */
.growth-chart {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: 20px 0;
  position: relative;
}

.growth-chart::before {
  content: '';
  position: absolute;
  left: 20px;
  right: 20px;
  top: 40px;
  height: 2px;
  background: #FFE4B3;
}

.chart-point {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 1;
}

.point-dot {
  width: 32px;
  height: 32px;
  background: #FFE4B3;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
}

.point-dot.active {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  box-shadow: 0 4px 12px rgba(255, 149, 0, 0.3);
}

.point-value {
  font-size: 12px;
  font-weight: 600;
  color: #FF9500;
}

.point-dot.active .point-value {
  color: #fff;
}

.point-label {
  font-size: 12px;
  color: #999;
}

/* 建议 */
.suggestions-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.suggestion-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.suggestion-item span {
  flex: 1;
}

/* 历史记录按钮组 */
.btn-group {
  display: flex;
  gap: 8px;
}

/* 对比弹窗 */
.compare-popup {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.compare-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #eee;
}

.compare-title {
  font-size: 17px;
  font-weight: 600;
  color: #333;
}

.compare-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.compare-summary {
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  border-radius: 12px;
  padding: 16px;
  font-size: 14px;
  color: #333;
  line-height: 1.6;
  margin-bottom: 16px;
}

.compare-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.compare-card .card-header {
  margin-bottom: 12px;
}

.compare-card .card-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.compare-score-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.score-item {
  text-align: center;
  min-width: 80px;
  flex: 1;
}

.score-item:first-child {
  text-align: left;
}

.score-item:last-child {
  text-align: right;
}

.score-item .score-label {
  font-size: 13px;
  color: #999;
  margin-bottom: 4px;
}

.score-item .score-value {
  font-size: 28px;
  font-weight: 700;
}

.score-item .score-value.current {
  color: #FF9500;
}

.score-item .score-value.previous {
  color: #999;
}

.score-arrow {
  flex: 0;
  padding: 0 8px;
}

.diff-value {
  font-size: 14px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 12px;
  background: #f5f5f5;
  color: #999;
  white-space: nowrap;
}

.diff-value.up {
  background: #E8F5E9;
  color: #07C160;
}

.diff-value.down {
  background: #FFEBEE;
  color: #EE0A24;
}

.ability-compare-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ability-compare-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ability-name {
  font-size: 14px;
  color: #333;
  width: 80px;
}

.ability-values {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  justify-content: flex-end;
}

.current-value {
  font-size: 16px;
  font-weight: 600;
  color: #FF9500;
  min-width: 40px;
  text-align: right;
}

.previous-value {
  font-size: 14px;
  color: #999;
  min-width: 40px;
}

.diff-badge {
  font-size: 13px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
  min-width: 50px;
  text-align: center;
}

.diff-badge.up {
  background: #E8F5E9;
  color: #07C160;
}

.diff-badge.down {
  background: #FFEBEE;
  color: #EE0A24;
}

.diff-badge.stable {
  background: #f5f5f5;
  color: #999;
}

.strength-compare {
  display: flex;
  gap: 16px;
}

.compare-column {
  flex: 1;
}

.column-title {
  font-size: 13px;
  color: #999;
  margin-bottom: 8px;
}

.column-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.strength-item {
  font-size: 13px;
  color: #333;
  padding: 8px;
  background: #E8F5E9;
  border-radius: 8px;
}

.strength-item.gray {
  background: #f5f5f5;
  color: #999;
}
</style>
