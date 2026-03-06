<template>
  <div class="training-page">
    <van-nav-bar title="陪练数据中心" left-arrow @click-left="goBack" />

    <!-- 标签页 -->
    <van-tabs v-model:active="activeTab" @change="onTabChange">
      <van-tab title="数据大厅" name="dashboard" />
      <van-tab title="排名" name="rankings" />
      <van-tab title="代理人统计" name="agents" />
      <van-tab title="评测记录" name="evaluations" />
      <van-tab title="成长分析" name="growth" />
    </van-tabs>

    <!-- 数据大厅 -->
    <div class="tab-content" v-show="activeTab === 'dashboard'">
      <!-- 统计卡片 -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">{{ dashboardData.totalEval }}</div>
          <div class="stat-label">总评测次数</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ dashboardData.totalAgents }}</div>
          <div class="stat-label">代理人总数</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ dashboardData.activeAgents }}</div>
          <div class="stat-label">活跃代理人</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ dashboardData.avgScore }}</div>
          <div class="stat-label">平均得分</div>
        </div>
      </div>

      <!-- 近期数据 -->
      <div class="section-card">
        <div class="section-title">近期数据</div>
        <div class="stats-row">
          <div class="stat-item">
            <span class="value">{{ dashboardData.todayEval }}</span>
            <span class="label">今日评测</span>
          </div>
          <div class="stat-item">
            <span class="value">{{ dashboardData.weekEval }}</span>
            <span class="label">本周评测</span>
          </div>
        </div>
      </div>

      <!-- 能力分析 -->
      <div class="section-card">
        <div class="section-title">能力平均分</div>
        <div class="ability-list">
          <div class="ability-item">
            <span class="label">话术合规</span>
            <div class="progress-bar">
              <div class="progress" :style="{ width: dashboardData.abilityAvg?.speech + '%' }"></div>
            </div>
            <span class="value">{{ dashboardData.abilityAvg?.speech || 0 }}</span>
          </div>
          <div class="ability-item">
            <span class="label">产品准确</span>
            <div class="progress-bar">
              <div class="progress" :style="{ width: dashboardData.abilityAvg?.product + '%' }"></div>
            </div>
            <span class="value">{{ dashboardData.abilityAvg?.product || 0 }}</span>
          </div>
          <div class="ability-item">
            <span class="label">沟通流畅</span>
            <div class="progress-bar">
              <div class="progress" :style="{ width: dashboardData.abilityAvg?.communication + '%' }"></div>
            </div>
            <span class="value">{{ dashboardData.abilityAvg?.communication || 0 }}</span>
          </div>
          <div class="ability-item">
            <span class="label">异议处理</span>
            <div class="progress-bar">
              <div class="progress" :style="{ width: dashboardData.abilityAvg?.objection + '%' }"></div>
            </div>
            <span class="value">{{ dashboardData.abilityAvg?.objection || 0 }}</span>
          </div>
        </div>
      </div>

      <!-- 客户类型分布 -->
      <div class="section-card" v-if="dashboardData.customerDist?.length > 0">
        <div class="section-title">客户类型分布</div>
        <div class="dist-list">
          <div class="dist-item" v-for="item in dashboardData.customerDist" :key="item.type">
            <span class="type">{{ item.type }}</span>
            <span class="count">{{ item.count }}次</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 排名 -->
    <div class="tab-content" v-show="activeTab === 'rankings'">
      <!-- 陪练排名 -->
      <div class="section-card">
        <div class="section-title">
          <van-icon name="trophy-o" color="#FFD700" />
          陪练排名（按平均分）
        </div>
        <div class="ranking-list">
          <div class="ranking-item" v-for="item in rankings.scoreRanking" :key="item.id" @click="viewAgentStats(item.id)">
            <div class="rank-num" :class="{ 'top3': item.rank <= 3 }">{{ item.rank }}</div>
            <div class="rank-info">
              <div class="rank-name">{{ item.name }}</div>
              <div class="rank-meta">工号：{{ item.employee_id }} | 评测{{ item.evalCount }}次</div>
            </div>
            <div class="rank-score">{{ item.avgScore }}分</div>
          </div>
          <van-empty v-if="rankings.scoreRanking?.length === 0" description="暂无排名数据" />
        </div>
      </div>

      <!-- 进步排名 -->
      <div class="section-card">
        <div class="section-title">
          <van-icon name="chart-trending-o" color="#07C160" />
          进步排名（相比上次）
        </div>
        <div class="ranking-list">
          <div class="ranking-item" v-for="item in rankings.progressRanking" :key="item.id" @click="viewAgentStats(item.id)">
            <div class="rank-num" :class="{ 'top3': item.rank <= 3 }">{{ item.rank }}</div>
            <div class="rank-info">
              <div class="rank-name">{{ item.name }}</div>
              <div class="rank-meta">上次{{ item.previousScore }}分 → 本次{{ item.latestScore }}分</div>
            </div>
            <div class="rank-score" :class="item.progress > 0 ? 'up' : 'down'">
              {{ item.progress > 0 ? '+' : '' }}{{ item.progress }}分
            </div>
          </div>
          <van-empty v-if="rankings.progressRanking?.length === 0" description="暂无进步数据" />
        </div>
      </div>

      <!-- 各类客户最佳代理人 -->
      <div class="section-card">
        <div class="section-title">
          <van-icon name="star-o" color="#FF9500" />
          各类客户最佳代理人
        </div>
        <div class="best-list">
          <div class="best-item" v-for="item in rankings.customerBest" :key="item.customerType" @click="viewAgentStats(item.agentId)">
            <div class="best-customer">{{ item.customerType }}</div>
            <div class="best-agent">
              <span class="agent-name">{{ item.agentName }}</span>
              <span class="employee-id">{{ item.employeeId }}</span>
            </div>
            <div class="best-score">平均{{ item.avgScore }}分</div>
          </div>
          <van-empty v-if="rankings.customerBest?.length === 0" description="暂无数据" />
        </div>
      </div>
    </div>

    <!-- 代理人统计 -->
    <div class="tab-content" v-show="activeTab === 'agents'">
      <div class="filter-bar">
        <van-field v-model="agentFilterText" is-link readonly label="选择代理人" placeholder="请选择" @click="showAgentPicker3 = true" />
      </div>

      <van-loading v-if="agentStatsLoading" class="stats-loading" />

      <div v-else-if="agentStats.agent" class="agent-stats">
        <!-- 代理人信息 -->
        <div class="section-card">
          <div class="agent-header">
            <div class="agent-avatar">
              <van-icon name="user-o" size="32" />
            </div>
            <div class="agent-basic">
              <div class="name">{{ agentStats.agent.name }}</div>
              <div class="meta">工号：{{ agentStats.agent.employeeId }} | 注册于{{ formatDate(agentStats.agent.createTime) }}</div>
            </div>
          </div>
        </div>

        <!-- 整体统计 -->
        <div class="section-card">
          <div class="section-title">整体数据</div>
          <div class="stats-grid">
            <div class="stat-item">
              <div class="value primary">{{ agentStats.stats.totalEval }}</div>
              <div class="label">总评测次数</div>
            </div>
            <div class="stat-item">
              <div class="value primary">{{ agentStats.stats.avgScore }}</div>
              <div class="label">平均得分</div>
            </div>
            <div class="stat-item">
              <div class="value">{{ agentStats.stats.maxScore }}</div>
              <div class="label">最高分</div>
            </div>
            <div class="stat-item">
              <div class="value">{{ agentStats.stats.minScore }}</div>
              <div class="label">最低分</div>
            </div>
          </div>
        </div>

        <!-- 能力分析 -->
        <div class="section-card">
          <div class="section-title">能力分析</div>
          <div class="ability-list">
            <div class="ability-item">
              <span class="label">话术合规</span>
              <div class="progress-bar">
                <div class="progress" :style="{ width: agentStats.stats.abilityAvg?.speech + '%' }"></div>
              </div>
              <span class="value">{{ agentStats.stats.abilityAvg?.speech || 0 }}</span>
            </div>
            <div class="ability-item">
              <span class="label">产品准确</span>
              <div class="progress-bar">
                <div class="progress" :style="{ width: agentStats.stats.abilityAvg?.product + '%' }"></div>
              </div>
              <span class="value">{{ agentStats.stats.abilityAvg?.product || 0 }}</span>
            </div>
            <div class="ability-item">
              <span class="label">沟通流畅</span>
              <div class="progress-bar">
                <div class="progress" :style="{ width: agentStats.stats.abilityAvg?.communication + '%' }"></div>
              </div>
              <span class="value">{{ agentStats.stats.abilityAvg?.communication || 0 }}</span>
            </div>
            <div class="ability-item">
              <span class="label">异议处理</span>
              <div class="progress-bar">
                <div class="progress" :style="{ width: agentStats.stats.abilityAvg?.objection + '%' }"></div>
              </div>
              <span class="value">{{ agentStats.stats.abilityAvg?.objection || 0 }}</span>
            </div>
          </div>
        </div>

        <!-- 擅长客户类型 -->
        <div class="section-card">
          <div class="section-title">擅长客户类型</div>
          <div class="best-customer-tag">
            <van-icon name="star" color="#FF9500" />
            {{ agentStats.stats.bestCustomerType }}
          </div>
        </div>

        <!-- 客户类型分布 -->
        <div class="section-card" v-if="agentStats.stats.customerDist?.length > 0">
          <div class="section-title">客户类型分布</div>
          <div class="dist-list">
            <div class="dist-item" v-for="item in agentStats.stats.customerDist" :key="item.name">
              <span class="type">{{ item.name }}</span>
              <span class="count">{{ item.count }}次</span>
            </div>
          </div>
        </div>

        <!-- 成长趋势 -->
        <div class="section-card" v-if="agentStats.stats.growthTrend?.length > 0">
          <div class="section-title">成长趋势</div>
          <div class="growth-trend">
            <div class="trend-item" v-for="(item, idx) in agentStats.stats.growthTrend" :key="idx">
              <div class="trend-date">{{ formatDate(item.date) }}</div>
              <div class="trend-score">{{ item.score }}分</div>
            </div>
          </div>
        </div>

        <!-- 最近评测记录 -->
        <div class="section-card" v-if="agentStats.stats.recentEvals?.length > 0">
          <div class="section-title">最近评测</div>
          <div class="recent-list">
            <div class="recent-item" v-for="item in agentStats.stats.recentEvals" :key="item.id" @click="viewEvalDetail(item.id)">
              <div class="recent-info">
                <span class="scenario">{{ item.scenario_name }}</span>
                <span class="customer">{{ item.customer_type_name }}</span>
              </div>
              <div class="recent-score">{{ item.total_score }}分</div>
            </div>
          </div>
        </div>
      </div>

      <van-empty v-else-if="!agentStatsLoading" description="请选择代理人查看统计" />
    </div>

    <!-- 评测记录 -->
    <div class="tab-content" v-show="activeTab === 'evaluations'">
      <!-- 筛选 -->
      <div class="filter-bar">
        <van-field v-model="evalAgentText" is-link readonly label="代理人" placeholder="全部" @click="showAgentPicker = true" />
        <van-field v-model="evalCustomerTypeText" is-link readonly label="客户类型" placeholder="全部" @click="showCustomerTypePicker = true" />
      </div>

      <!-- 列表 -->
      <div class="list-container">
        <van-list :loading="evalLoading" :finished="evalFinished" finished-text="没有更多了" @load="loadEvaluations">
          <div class="eval-item" v-for="item in evalList" :key="item.id" @click="viewEvalDetail(item.id)">
            <div class="eval-header">
              <span class="agent-name">{{ item.agentName }}</span>
              <span class="eval-time">{{ formatTime(item.createTime) }}</span>
            </div>
            <div class="eval-body">
              <div class="scenario">{{ item.scenarioName }} - {{ item.customerTypeName }}</div>
              <div class="score-row">
                <span class="total-score">{{ item.totalScore }}分</span>
                <span class="sub-score">话术{{ item.speechScore }} 产品{{ item.productScore }} 沟通{{ item.communicationScore }} 异议{{ item.objectionScore }}</span>
              </div>
            </div>
          </div>
        </van-list>
        <van-empty v-if="!evalLoading && evalList.length === 0" description="暂无评测记录" />
      </div>
    </div>

    <!-- 成长分析 -->
    <div class="tab-content" v-show="activeTab === 'growth'">
      <!-- 筛选 -->
      <div class="filter-bar">
        <van-field v-model="growthAgentText" is-link readonly label="代理人" placeholder="全部" @click="showAgentPicker2 = true" />
      </div>

      <!-- 列表 -->
      <div class="list-container">
        <van-list :loading="growthLoading" :finished="growthFinished" finished-text="没有更多了" @load="loadGrowth">
          <div class="growth-item" v-for="item in growthList" :key="item.id" @click="viewGrowthDetail(item.id)">
            <div class="growth-header">
              <span class="agent-name">{{ item.agentName }}</span>
              <span class="eval-time">{{ formatDate(item.analysisDate) }}</span>
            </div>
            <div class="growth-body">
              <div class="score-circle" v-if="item.overallScore">
                <span class="score">{{ item.overallScore }}</span>
              </div>
              <div class="summary">{{ item.summary || '暂无分析' }}</div>
            </div>
          </div>
        </van-list>
        <van-empty v-if="!growthLoading && growthList.length === 0" description="暂无成长分析记录" />
      </div>
    </div>

    <!-- 代理人选择器 -->
    <van-popup v-model:show="showAgentPicker" position="bottom">
      <van-picker :columns="agentColumns" @confirm="onAgentConfirm" @cancel="showAgentPicker = false" />
    </van-popup>
    <van-popup v-model:show="showAgentPicker2" position="bottom">
      <van-picker :columns="agentColumns" @confirm="onAgentConfirm2" @cancel="showAgentPicker2 = false" />
    </van-popup>

    <!-- 客户类型选择器 -->
    <van-popup v-model:show="showCustomerTypePicker" position="bottom">
      <van-picker :columns="customerTypeColumns" @confirm="onCustomerTypeConfirm" @cancel="showCustomerTypePicker = false" />
    </van-popup>

    <!-- 代理人选择器3 -->
    <van-popup v-model:show="showAgentPicker3" position="bottom">
      <van-picker :columns="agentColumns" @confirm="onAgentConfirm3" @cancel="showAgentPicker3 = false" />
    </van-popup>

    <!-- 评测详情弹窗 -->
    <van-popup v-model:show="showEvalDetail" position="right" :style="{ width: '85%', height: '100%' }">
      <div class="detail-popup">
        <div class="detail-header">
          <van-icon name="arrow-left" size="20" @click="showEvalDetail = false" />
          <span class="title">评测详情</span>
        </div>
        <div class="detail-content" v-if="evalDetail">
          <div class="detail-section">
            <div class="section-title">基本信息</div>
            <div class="info-row">
              <span class="label">代理人：</span>
              <span class="value">{{ evalDetail.agentName }}</span>
            </div>
            <div class="info-row">
              <span class="label">工号：</span>
              <span class="value">{{ evalDetail.employeeId }}</span>
            </div>
            <div class="info-row">
              <span class="label">场景：</span>
              <span class="value">{{ evalDetail.scenarioName }}</span>
            </div>
            <div class="info-row">
              <span class="label">客户类型：</span>
              <span class="value">{{ evalDetail.customerTypeName }}</span>
            </div>
            <div class="info-row">
              <span class="label">评测时间：</span>
              <span class="value">{{ formatTime(evalDetail.createTime) }}</span>
            </div>
          </div>

          <div class="detail-section">
            <div class="section-title">评分</div>
            <div class="score-grid">
              <div class="score-item">
                <div class="score-value">{{ evalDetail.totalScore }}</div>
                <div class="score-label">总分</div>
              </div>
              <div class="score-item">
                <div class="score-value">{{ evalDetail.speechScore }}</div>
                <div class="score-label">话术合规</div>
              </div>
              <div class="score-item">
                <div class="score-value">{{ evalDetail.productScore }}</div>
                <div class="score-label">产品准确</div>
              </div>
              <div class="score-item">
                <div class="score-value">{{ evalDetail.communicationScore }}</div>
                <div class="score-label">沟通流畅</div>
              </div>
              <div class="score-item">
                <div class="score-value">{{ evalDetail.objectionScore }}</div>
                <div class="score-label">异议处理</div>
              </div>
            </div>
          </div>

          <div class="detail-section" v-if="evalDetail.suggestions">
            <div class="section-title">建议</div>
            <div class="suggestions">{{ evalDetail.suggestions }}</div>
          </div>

          <div class="detail-section" v-if="evalDetail.messages?.length > 0">
            <div class="section-title">对话记录</div>
            <div class="chat-list">
              <div v-for="(msg, idx) in evalDetail.messages" :key="idx" :class="['chat-item', msg.role]">
                <div class="chat-avatar">
                  <van-icon :name="msg.role === 'user' ? 'user-o' : 'service-o'" size="20" />
                </div>
                <div class="chat-content">
                  <div class="chat-role">{{ msg.role === 'user' ? '代理人' : '客户' }}</div>
                  <div class="chat-text">{{ msg.content }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </van-popup>

    <!-- 成长分析详情弹窗 -->
    <van-popup v-model:show="showGrowthDetail" position="right" :style="{ width: '85%', height: '100%' }">
      <div class="detail-popup">
        <div class="detail-header">
          <van-icon name="arrow-left" size="20" @click="showGrowthDetail = false" />
          <span class="title">成长分析详情</span>
        </div>
        <div class="detail-content" v-if="growthDetail">
          <div class="detail-section">
            <div class="section-title">基本信息</div>
            <div class="info-row">
              <span class="label">代理人：</span>
              <span class="value">{{ growthDetail.agentName }}</span>
            </div>
            <div class="info-row">
              <span class="label">工号：</span>
              <span class="value">{{ growthDetail.employeeId }}</span>
            </div>
            <div class="info-row">
              <span class="label">分析时间：</span>
              <span class="value">{{ formatDate(growthDetail.analysisDate) }}</span>
            </div>
          </div>

          <div class="detail-section" v-if="growthDetail.analysisResult">
            <div class="section-title">综合评分</div>
            <div class="big-score" v-if="growthDetail.analysisResult.overallScore">
              <span class="score">{{ growthDetail.analysisResult.overallScore }}</span>
              <span class="label">分</span>
            </div>
            <div class="summary" v-if="growthDetail.analysisResult.summary">
              {{ growthDetail.analysisResult.summary }}
            </div>
          </div>

          <div class="detail-section" v-if="growthDetail.analysisResult?.abilityScores">
            <div class="section-title">能力评分</div>
            <div class="ability-list">
              <div class="ability-item" v-for="(score, key) in growthDetail.analysisResult.abilityScores" :key="key">
                <span class="label">{{ formatAbility(key) }}</span>
                <span class="value">{{ score }}分</span>
              </div>
            </div>
          </div>

          <div class="detail-section" v-if="growthDetail.analysisResult?.strengths?.length">
            <div class="section-title">优势</div>
            <div class="list-item" v-for="(item, idx) in growthDetail.analysisResult.strengths" :key="idx">
              {{ idx + 1 }}. {{ item }}
            </div>
          </div>

          <div class="detail-section" v-if="growthDetail.analysisResult?.weaknesses?.length">
            <div class="section-title">待提升</div>
            <div class="list-item" v-for="(item, idx) in growthDetail.analysisResult.weaknesses" :key="idx">
              {{ idx + 1 }}. {{ item }}
            </div>
          </div>

          <div class="detail-section" v-if="growthDetail.analysisResult?.suggestions?.length">
            <div class="section-title">提升建议</div>
            <div class="list-item" v-for="(item, idx) in growthDetail.analysisResult.suggestions" :key="idx">
              {{ idx + 1 }}. {{ item }}
            </div>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast, closeToast } from 'vant'
import {
  adminGetTrainingDashboard,
  adminGetEvaluationList,
  adminGetEvaluationDetail,
  adminGetGrowthList,
  adminGetGrowthDetail,
  adminGetTrainingAgents,
  adminGetTrainingCustomerTypes,
  adminGetTrainingRankings,
  adminGetTrainingAgentStats
} from '@/api'

const router = useRouter()

const activeTab = ref('dashboard')
const goBack = () => router.back()

// 数据大厅
const dashboardData = ref({
  totalEval: 0,
  totalAgents: 0,
  activeAgents: 0,
  avgScore: 0,
  todayEval: 0,
  weekEval: 0,
  customerDist: [],
  abilityAvg: {}
})

// 评测记录
const evalLoading = ref(false)
const evalFinished = ref(false)
const evalList = ref([])
const evalPage = ref(1)
const evalFilter = ref({ agentId: '', customerType: '' })
const showAgentPicker = ref(false)
const showCustomerTypePicker = ref(false)
const agents = ref([])
const customerTypes = ref([])
const showEvalDetail = ref(false)
const evalDetail = ref(null)

const agentColumns = computed(() => [
  { text: '全部', value: '' },
  ...agents.value.map(a => ({ text: a.name, value: a.id }))
])

const customerTypeColumns = computed(() => [
  { text: '全部', value: '' },
  ...customerTypes.value.map(c => ({ text: c.name, value: c.id }))
])

// 成长分析
const growthLoading = ref(false)
const growthFinished = ref(false)
const growthList = ref([])
const growthPage = ref(1)
const growthFilter = ref({ agentId: '' })
const showAgentPicker2 = ref(false)
const showGrowthDetail = ref(false)
const growthDetail = ref(null)

// 排名数据
const rankings = ref({
  scoreRanking: [],
  progressRanking: [],
  customerBest: []
})

// 代理人统计
const agentStatsLoading = ref(false)
const agentStats = ref({
  agent: null,
  stats: {
    totalEval: 0,
    avgScore: 0,
    maxScore: 0,
    minScore: 0,
    abilityAvg: {},
    customerDist: [],
    scenarioDist: [],
    bestCustomerType: '',
    recentEvals: [],
    growthTrend: []
  }
})
const agentFilter = ref({ agentId: '' })
const showAgentPicker3 = ref(false)

// 计算选中代理人的显示文本
const agentFilterText = computed(() => {
  if (!agentFilter.value.agentId) return ''
  const agent = agents.value.find(a => a.id === agentFilter.value.agentId)
  return agent?.name || ''
})

// 评测记录 - 代理人显示文本
const evalAgentText = computed(() => {
  if (!evalFilter.value.agentId) return '全部'
  const agent = agents.value.find(a => a.id === evalFilter.value.agentId)
  return agent?.name || '全部'
})

// 评测记录 - 客户类型显示文本
const evalCustomerTypeText = computed(() => {
  if (!evalFilter.value.customerType) return '全部'
  const type = customerTypes.value.find(c => c.id === evalFilter.value.customerType)
  return type?.name || '全部'
})

// 成长分析 - 代理人显示文本
const growthAgentText = computed(() => {
  if (!growthFilter.value.agentId) return '全部'
  const agent = agents.value.find(a => a.id === growthFilter.value.agentId)
  return agent?.name || '全部'
})

// 格式化时间
const formatTime = (time) => {
  if (!time) return ''
  const d = new Date(time)
  return `${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`
}

const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`
}

const formatAbility = (key) => {
  const map = { speech: '话术合规', product: '产品准确', communication: '沟通流畅', objection: '异议处理' }
  return map[key] || key
}

// 加载数据大厅
const loadDashboard = async () => {
  try {
    const res = await adminGetTrainingDashboard()
    if (res.code === 200 && res.data) {
      dashboardData.value = res.data
    }
  } catch (error) {
    console.error(error)
  }
}

// 加载评测记录
const loadEvaluations = async () => {
  if (evalLoading.value) return
  evalLoading.value = true
  try {
    const res = await adminGetEvaluationList({
      page: evalPage.value,
      pageSize: 10,
      agentId: evalFilter.value.agentId || undefined,
      customerType: evalFilter.value.customerType || undefined
    })
    if (res.code === 200 && res.data) {
      evalList.value = [...evalList.value, ...res.data.list]
      evalPage.value++
      if (res.data.list.length < 10 || evalList.value.length >= res.data.total) {
        evalFinished.value = true
      }
    }
  } catch (error) {
    console.error(error)
  } finally {
    evalLoading.value = false
  }
}

const searchEvaluations = () => {
  evalList.value = []
  evalPage.value = 1
  evalFinished.value = false
  loadEvaluations()
}

const resetEvalFilter = () => {
  evalFilter.value = { agentId: '', customerType: '' }
  searchEvaluations()
}

const viewEvalDetail = async (id) => {
  showLoadingToast({ message: '加载中...', forbidClick: true })
  try {
    const res = await adminGetEvaluationDetail(id)
    if (res.code === 200 && res.data) {
      evalDetail.value = res.data
      showEvalDetail.value = true
    }
  } catch (error) {
    console.error(error)
  } finally {
    closeToast()
  }
}

const onAgentConfirm = ({ selectedOptions }) => {
  evalFilter.value.agentId = selectedOptions[0]?.value || ''
  showAgentPicker.value = false
  searchEvaluations() // 选择即查询
}

const onCustomerTypeConfirm = ({ selectedOptions }) => {
  evalFilter.value.customerType = selectedOptions[0]?.value || ''
  showCustomerTypePicker.value = false
  searchEvaluations() // 选择即查询
}

// 加载成长分析
const loadGrowth = async () => {
  if (growthLoading.value) return
  growthLoading.value = true
  try {
    const res = await adminGetGrowthList({
      page: growthPage.value,
      pageSize: 10,
      agentId: growthFilter.value.agentId || undefined
    })
    if (res.code === 200 && res.data) {
      growthList.value = [...growthList.value, ...res.data.list]
      growthPage.value++
      if (res.data.list.length < 10 || growthList.value.length >= res.data.total) {
        growthFinished.value = true
      }
    }
  } catch (error) {
    console.error(error)
  } finally {
    growthLoading.value = false
  }
}

const searchGrowth = () => {
  growthList.value = []
  growthPage.value = 1
  growthFinished.value = false
  loadGrowth()
}

const resetGrowthFilter = () => {
  growthFilter.value = { agentId: '' }
  searchGrowth()
}

const viewGrowthDetail = async (id) => {
  showLoadingToast({ message: '加载中...', forbidClick: true })
  try {
    const res = await adminGetGrowthDetail(id)
    if (res.code === 200 && res.data) {
      growthDetail.value = res.data
      showGrowthDetail.value = true
    }
  } catch (error) {
    console.error(error)
  } finally {
    closeToast()
  }
}

const onAgentConfirm2 = ({ selectedOptions }) => {
  growthFilter.value.agentId = selectedOptions[0]?.value || ''
  showAgentPicker2.value = false
  searchGrowth() // 选择即查询
}

// 加载下拉选项
const loadOptions = async () => {
  try {
    const [agentRes, typeRes] = await Promise.all([
      adminGetTrainingAgents(),
      adminGetTrainingCustomerTypes()
    ])
    if (agentRes.code === 200) agents.value = agentRes.data || []
    if (typeRes.code === 200) customerTypes.value = typeRes.data || []
  } catch (error) {
    console.error(error)
  }
}

const onTabChange = (name) => {
  if (name === 'rankings' && rankings.value.scoreRanking.length === 0) {
    loadRankings()
  } else if (name === 'evaluations' && evalList.value.length === 0) {
    loadEvaluations()
  } else if (name === 'growth' && growthList.value.length === 0) {
    loadGrowth()
  }
}

// 加载排名数据
const loadRankings = async () => {
  try {
    const res = await adminGetTrainingRankings()
    if (res.code === 200 && res.data) {
      rankings.value = res.data
    }
  } catch (error) {
    console.error(error)
  }
}

// 加载代理人统计
const loadAgentStats = async (agentId) => {
  agentStatsLoading.value = true
  try {
    const res = await adminGetTrainingAgentStats(agentId)
    if (res.code === 200 && res.data) {
      agentStats.value = res.data
    }
  } catch (error) {
    console.error(error)
  } finally {
    agentStatsLoading.value = false
  }
}

const searchAgentStats = () => {
  if (agentFilter.value.agentId) {
    loadAgentStats(agentFilter.value.agentId)
  }
}

const viewAgentStats = (agentId) => {
  agentFilter.value.agentId = agentId
  activeTab.value = 'agents'
  loadAgentStats(agentId)
}

const onAgentConfirm3 = ({ selectedOptions }) => {
  agentFilter.value.agentId = selectedOptions[0]?.value || ''
  showAgentPicker3.value = false
  if (agentFilter.value.agentId) {
    loadAgentStats(agentFilter.value.agentId) // 选择即查询
  }
}

onMounted(() => {
  loadDashboard()
  loadOptions()
})
</script>

<style scoped>
.training-page {
  min-height: 100vh;
  background: #f5f5f5;
}

.tab-content {
  padding: 12px;
}

/* 统计卡片 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}

.stat-card {
  background: #fff;
  border-radius: 8px;
  padding: 12px 8px;
  text-align: center;
}

.stat-card .stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #9333ea;
}

.stat-card .stat-label {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

/* 区块卡片 */
.section-card {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
}

.stats-row {
  display: flex;
  gap: 24px;
}

.stat-item {
  display: flex;
  flex-direction: column;
}

.stat-item .value {
  font-size: 24px;
  font-weight: 700;
  color: #333;
}

.stat-item .label {
  font-size: 12px;
  color: #999;
}

/* 能力列表 */
.ability-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ability-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ability-item .label {
  font-size: 13px;
  color: #666;
  width: 70px;
}

.ability-item .progress-bar {
  flex: 1;
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.ability-item .progress {
  height: 100%;
  background: linear-gradient(90deg, #9333ea, #a855f7);
  border-radius: 4px;
}

.ability-item .value {
  font-size: 13px;
  font-weight: 600;
  color: #9333ea;
  width: 30px;
  text-align: right;
}

/* 分布列表 */
.dist-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dist-item {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f5f5f5;
  padding: 6px 12px;
  border-radius: 16px;
}

.dist-item .type {
  font-size: 13px;
  color: #333;
}

.dist-item .count {
  font-size: 12px;
  color: #999;
}

/* 筛选栏 */
.filter-bar {
  background: #fff;
  padding: 12px;
  margin-bottom: 12px;
  border-radius: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.filter-bar .van-field {
  flex: 1;
  min-width: 120px;
  padding: 0;
}

/* 列表 */
.list-container {
  min-height: 300px;
}

.eval-item, .growth-item {
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 8px;
  cursor: pointer;
}

.eval-header, .growth-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.agent-name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.eval-time {
  font-size: 12px;
  color: #999;
}

.eval-body .scenario {
  font-size: 13px;
  color: #666;
  margin-bottom: 4px;
}

.score-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.total-score {
  font-size: 16px;
  font-weight: 700;
  color: #9333ea;
}

.sub-score {
  font-size: 11px;
  color: #999;
}

.growth-body {
  display: flex;
  align-items: center;
  gap: 12px;
}

.score-circle {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #9333ea, #a855f7);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.score-circle .score {
  color: #fff;
  font-size: 14px;
  font-weight: 700;
}

.summary {
  flex: 1;
  font-size: 13px;
  color: #666;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 详情弹窗 */
.detail-popup {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #eee;
}

.detail-header .title {
  font-size: 16px;
  font-weight: 600;
}

.detail-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.detail-section {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
}

.detail-section .section-title {
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.info-row {
  display: flex;
  font-size: 14px;
  margin-bottom: 8px;
}

.info-row .label {
  color: #999;
  width: 80px;
}

.info-row .value {
  color: #333;
  flex: 1;
}

.score-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.score-item {
  text-align: center;
  padding: 12px;
  background: #f9f9f9;
  border-radius: 8px;
}

.score-item .score-value {
  font-size: 24px;
  font-weight: 700;
  color: #9333ea;
}

.score-item .score-label {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.suggestions {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
}

.big-score {
  text-align: center;
  padding: 20px;
}

.big-score .score {
  font-size: 48px;
  font-weight: 700;
  color: #9333ea;
}

.big-score .label {
  font-size: 18px;
  color: #9333ea;
  margin-left: 4px;
}

.summary {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  text-align: center;
  margin-top: 12px;
}

.list-item {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  padding: 6px 0;
}

.chat-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chat-item {
  display: flex;
  gap: 8px;
}

.chat-item.user {
  flex-direction: row-reverse;
}

.chat-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.chat-item.ai .chat-avatar {
  background: #e8f5e9;
}

.chat-content {
  max: calc(100% - 40px);
}

.chat-role {
  font-size: 11px;
  color: #999;
  margin-bottom: 2px;
}

.chat-text {
  font-size: 13px;
  color: #333;
  background: #f5f5f5;
  padding: 8px 12px;
  border-radius: 8px;
  line-height: 1.5;
}

.chat-item.user .chat-text {
  background: #e8f0fe;
}

/* 排名列表 */
.ranking-list {
  display: flex;
  flex-direction: column;
}

.ranking-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
}

.ranking-item:hover .rank-name {
  color: #FF9500;
}

.rank-num {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  color: #666;
  margin-right: 12px;
}

.rank-num.top3 {
  background: linear-gradient(135deg, #FFD700, #FFA500);
  color: #fff;
}

.rank-info {
  flex: 1;
}

.rank-name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.rank-meta {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}

.rank-score {
  font-size: 18px;
  font-weight: 700;
  color: #FF9500;
}

.rank-score.up {
  color: #07C160;
}

.rank-score.down {
  color: #EE0A24;
}

/* 最佳列表 */
.best-list {
  display: flex;
  flex-direction: column;
}

.best-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
}

.best-item:hover .agent-name {
  color: #FF9500;
}

.best-customer {
  width: 90px;
  font-size: 13px;
  color: #666;
  background: #f5f5f5;
  padding: 4px 8px;
  border-radius: 4px;
  text-align: center;
}

.best-agent {
  flex: 1;
  padding: 0 12px;
}

.best-agent .agent-name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  display: block;
}

.best-agent .employee-id {
  font-size: 12px;
  color: #999;
}

.best-score {
  font-size: 14px;
  font-weight: 600;
  color: #FF9500;
}

/* 代理人统计 */
.agent-stats {
  padding-bottom: 20px;
}

.agent-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.agent-avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #FF9500, #FFB84D);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.agent-basic .name {
  font-size: 18px;
  font-weight: 700;
  color: #333;
}

.agent-basic .meta {
  font-size: 13px;
  color: #999;
  margin-top: 4px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.stats-grid .stat-item {
  text-align: center;
  padding: 16px;
  background: #f9f9f9;
  border-radius: 8px;
}

.stats-grid .value {
  font-size: 24px;
  font-weight: 700;
  color: #333;
}

.stats-grid .value.primary {
  color: #FF9500;
}

.stats-grid .label {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.ability-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ability-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ability-item .label {
  font-size: 13px;
  color: #666;
  width: 70px;
}

.ability-item .progress-bar {
  flex: 1;
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.ability-item .progress {
  height: 100%;
  background: linear-gradient(90deg, #FF9500, #FFB84D);
  border-radius: 4px;
}

.ability-item .value {
  font-size: 13px;
  font-weight: 600;
  color: #FF9500;
  width: 30px;
  text-align: right;
}

.best-customer-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #FFF7E6, #FFE4B3);
  color: #FF9500;
  padding: 12px 20px;
  border-radius: 24px;
  font-size: 16px;
  font-weight: 600;
}

.dist-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dist-item {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f5f5f5;
  padding: 6px 12px;
  border-radius: 16px;
}

.dist-item .type {
  font-size: 13px;
  color: #333;
}

.dist-item .count {
  font-size: 12px;
  color: #999;
}

.growth-trend {
  display: flex;
  overflow-x: auto;
  gap: 16px;
  padding-bottom: 8px;
}

.trend-item {
  text-align: center;
  flex-shrink: 0;
}

.trend-date {
  font-size: 12px;
  color: #999;
}

.trend-score {
  font-size: 18px;
  font-weight: 700;
  color: #FF9500;
  margin-top: 4px;
}

.recent-list {
  display: flex;
  flex-direction: column;
}

.recent-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
}

.recent-item:hover .scenario {
  color: #FF9500;
}

.recent-info .scenario {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  display: block;
}

.recent-info .customer {
  font-size: 12px;
  color: #999;
}

.recent-score {
  font-size: 16px;
  font-weight: 700;
  color: #FF9500;
}
</style>
