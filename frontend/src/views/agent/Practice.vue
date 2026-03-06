<template>
  <div class="practice-page">
    <!-- 智能加载弹窗 -->
    <van-dialog
      v-model:show="showSmartLoading"
      :show-confirm-button="false"
      :close-on-click-overlay="false"
      class="smart-loading-dialog"
    >
      <div class="smart-loading">
        <div class="loading-header">
          <van-icon name="bulb-o" size="24" color="#FF9500" />
          <span>AI 正在智能分析中...</span>
        </div>

        <!-- 加载进度 -->
        <div class="loading-progress">
          <div class="progress-bar">
            <div class="progress" :style="{ width: loadingProgress + '%' }"></div>
          </div>
          <span class="progress-text">{{ loadingProgress }}%</span>
        </div>

        <!-- 加载步骤 -->
        <div class="loading-steps">
          <div
            v-for="(step, index) in loadingSteps"
            :key="index"
            :class="['step-item', { active: step.done, current: index === currentLoadingStep }]"
          >
            <van-icon :name="step.done ? 'success' : 'clock-o'" size="14" />
            <span>{{ step.text }}</span>
          </div>
        </div>

        <!-- 客户信息展示 -->
        <div class="customer-preview" v-if="loadingCustomerInfo.name">
          <div class="preview-card">
            <div class="preview-label">虚拟客户档案</div>
            <div class="preview-content">
              <div class="preview-item">
                <span class="label">姓名：</span>
                <span class="value">{{ loadingCustomerInfo.name }}</span>
              </div>
              <div class="preview-item">
                <span class="label">年龄：</span>
                <span class="value">{{ loadingCustomerInfo.age }}</span>
              </div>
              <div class="preview-item">
                <span class="label">特征：</span>
                <span class="value">{{ loadingCustomerInfo.traits }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="loading-tip">
          正在为您的陪练生成个性化虚拟客户...
        </div>
      </div>
    </van-dialog>

    <!-- 顶部导航 -->
    <div class="page-header">
      <div class="back-btn" @click="goBack">
        <van-icon name="arrow-left" size="20" />
      </div>
      <h1 class="page-title">智能陪练</h1>
    </div>


    <!-- 主内容区域：所有步骤在一个页面 -->
    <div class="step-content">
      <div class="section-title">设置客户特征</div>
      <p class="section-desc">选择基础类型确定年龄和场景，可选调整性别和性格</p>

      <!-- 步骤1：选择基础类型 -->
      <div class="feature-section">
        <div class="step-label">1. 基础类型（确定年龄和场景）</div>
        <div class="customer-list">
          <div
            v-for="item in customerTypes"
            :key="item.id"
            class="customer-item"
            :class="{ selected: selectedCustomerType?.id === item.id }"
            @click="selectCustomerType(item)"
          >
            <p class="name">{{ item.name }}</p>
            <p class="age-tag">{{ getAgeRangeByType(item.id) }}</p>
            <div class="check-icon" v-if="selectedCustomerType?.id === item.id">
              <van-icon name="success" size="14" color="#fff" />
            </div>
          </div>
        </div>
      </div>

      <!-- 步骤2：选择场景（选择基础类型后显示） -->
      <div class="feature-section" v-if="selectedCustomerType">
        <div class="step-label">2. 场景</div>
        <div class="scenario-list">
          <div
            v-for="item in scenarios"
            :key="item.id"
            class="scenario-item"
            :class="{ selected: selectedScenario?.id === item.id, disabled: item.status !== 'enabled' }"
            @click="selectScenario(item)"
          >
            <div class="scenario-header">
              <p class="name">{{ item.name }}</p>
              <van-tag :type="item.status === 'enabled' ? 'success' : 'default'" round size="small">
                {{ item.status === 'enabled' ? '可用' : '维护中' }}
              </van-tag>
            </div>
            <p class="desc">{{ item.description }}</p>
            <div class="check-icon" v-if="selectedScenario?.id === item.id">
              <van-icon name="success" size="18" color="#fff" />
            </div>
          </div>
        </div>
      </div>

      <!-- 步骤3：性别与性格微调（选择场景后显示） -->
      <div class="feature-section" v-if="selectedScenario">
        <div class="step-label">3. 性别与性格微调（可选）</div>

        <!-- 性别选择 -->
        <div class="feature-group">
          <div class="feature-label">性别</div>
          <div class="feature-options">
            <div
              v-for="g in genderOptions"
              :key="g.value"
              class="feature-option"
              :class="{ selected: selectedGender === g.value }"
              @click="selectedGender = g.value"
            >
              {{ g.label }}
            </div>
          </div>
        </div>

        <!-- 性格类型选择 -->
        <div class="feature-group">
          <div class="feature-label">性格类型</div>
          <div class="feature-options">
            <div
              v-for="p in personalityOptions"
              :key="p.value"
              class="feature-option"
              :class="{ selected: selectedPersonality === p.value }"
              @click="selectedPersonality = p.value"
            >
              {{ p.label }}
            </div>
          </div>
        </div>
      </div>

      <!-- 开始陪练按钮 -->
      <div class="action-btns single" v-if="canStartPractice">
        <van-button type="primary" round size="large" :loading="loading" @click="startPractice">
          开始陪练
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showLoadingToast } from 'vant'
import { getCustomerTypes, getScenarios, getTraitOptions, initChat } from '@/api'

const router = useRouter()

const customerTypes = ref([])
const scenarios = ref([])
const selectedCustomerType = ref(null)
const selectedScenario = ref(null)
const traitOptions = ref([])
const selectedTraits = ref([])
const loading = ref(false)

// 计算是否可以开始陪练
const canStartPractice = computed(() => {
  // 需要基础类型、场景、性别、性格都选中
  return selectedCustomerType.value && selectedScenario.value && selectedGender.value && selectedPersonality.value
})

// 客户特征选项（年龄由基础类型决定）
const genderOptions = [
  { label: '男', value: '男' },
  { label: '女', value: '女' }
]
const personalityOptions = [
  { label: '理性谨慎', value: '理性谨慎' },
  { label: '感性犹豫', value: '感性犹豫' },
  { label: '专业干练', value: '专业干练' },
  { label: '和蔼耐心', value: '和蔼耐心' },
  { label: '活泼直接', value: '活泼直接' }
]

// 选中的特征（年龄由基础类型决定，不再单独选择）
const selectedGender = ref('')
const selectedPersonality = ref('')

// 基础类型对应的年龄范围映射
const getAgeRangeByType = (typeId) => {
  const ageMap = {
    1: '25-35岁',
    2: '35-45岁',
    3: '50-60岁',
    4: '40-50岁'
  }
  return ageMap[typeId] || '30-40岁'
}

// 智能加载弹窗状态
const showSmartLoading = ref(false)
const loadingProgress = ref(0)
const currentLoadingStep = ref(0)
const loadingSteps = ref([
  { text: '分析客户画像', done: false },
  { text: '生成性格特征', done: false },
  { text: '构建对话模型', done: false },
  { text: '初始化场景', done: false }
])
const loadingCustomerInfo = ref({
  name: '',
  age: '',
  traits: ''
})

// 模拟客户名字
const customerNames = ['张先生', '李女士', '王先生', '刘女士', '陈先生', '赵女士', '周先生', '吴女士', '孙先生', '钱女士']

// 返回上一页
const goBack = () => {
  router.back()
}

// 获取客户类型渐变色 - 统一使用暖色系
const getCustomerGradient = (selectedId, itemId) => {
  if (selectedId === itemId) {
    return 'linear-gradient(135deg, #FF9500 0%, #FFB84D 100%)'
  }
  // 未选中时也使用暖色系，只是透明度低一些
  return 'linear-gradient(135deg, #FFB84D 0%, #FFCC00 100%)'
}

// 加载客户类型
const loadCustomerTypes = async () => {
  try {
    const res = await getCustomerTypes()
    customerTypes.value = res.data
  } catch (error) {
    console.error(error)
  }
}

// 选择客户类型
const selectCustomerType = (item) => {
  selectedCustomerType.value = item
  // 加载对应场景
  loadScenarios(item.id)
}

// 加载场景列表
const loadScenarios = async (customerTypeId) => {
  try {
    const res = await getScenarios(customerTypeId)
    scenarios.value = res.data || []
  } catch (error) {
    console.error(error)
  }
}

// 加载性格特征选项
const loadTraitOptions = async (customerTypeId) => {
  try {
    const res = await getTraitOptions(customerTypeId)
    traitOptions.value = res.data || []
  } catch (error) {
    console.error(error)
  }
}

// 切换性格特征
const toggleTrait = (trait) => {
  const index = selectedTraits.value.indexOf(trait)
  if (index > -1) {
    selectedTraits.value.splice(index, 1)
  } else {
    if (selectedTraits.value.length >= 3) {
      showToast('最多选择3个特征')
      return
    }
    selectedTraits.value.push(trait)
  }
}

// 选择场景
const selectScenario = (item) => {
  if (item.status !== 'enabled') {
    showToast('该场景暂时不可用')
    return
  }
  selectedScenario.value = item
}

// 开始陪练
const startPractice = async () => {
  loading.value = true

  // 初始化智能加载弹窗
  showSmartLoading.value = true
  loadingProgress.value = 0
  currentLoadingStep.value = 0
  loadingSteps.value = [
    { text: '分析客户画像', done: false },
    { text: '生成性格特征', done: false },
    { text: '构建对话模型', done: false },
    { text: '初始化场景', done: false }
  ]
  loadingCustomerInfo.value = { name: '', age: '', traits: '' }

  // 模拟智能加载过程
  const simulateLoading = async () => {
    // 步骤1: 分析客户画像 (0-25%)
    await sleep(400)
    loadingProgress.value = 15
    loadingSteps.value[0].done = true
    currentLoadingStep.value = 1

    // 随机生成客户信息
    const randomName = customerNames[Math.floor(Math.random() * customerNames.length)]
    // 年龄由基础类型决定
    const ageRange = getAgeRangeByType(selectedCustomerType.value?.id) || '30-40岁'
    loadingCustomerInfo.value.name = randomName
    loadingCustomerInfo.value.age = ageRange

    await sleep(400)
    loadingProgress.value = 25

    // 步骤2: 生成性格特征 (25-50%)
    await sleep(400)
    loadingProgress.value = 35
    loadingSteps.value[1].done = true
    currentLoadingStep.value = 2

    // 显示性格特征
    const traitsText = selectedTraits.value?.slice(0, 2).join('、') || '谨慎多疑'
    loadingCustomerInfo.value.traits = traitsText

    await sleep(400)
    loadingProgress.value = 50

    // 步骤3: 构建对话模型 (50-75%)
    await sleep(400)
    loadingProgress.value = 65
    loadingSteps.value[2].done = true
    currentLoadingStep.value = 3

    await sleep(400)
    loadingProgress.value = 75

    // 步骤4: 初始化场景 (75-100%)
    await sleep(400)
    loadingProgress.value = 90
    loadingSteps.value[3].done = true

    await sleep(300)
    loadingProgress.value = 100
  }

  try {
    console.log('开始调用initChat API...')
    console.log('selectedCustomerType:', selectedCustomerType.value)
    console.log('selectedScenario:', selectedScenario.value)

    // 启动模拟加载动画
    const loadingPromise = simulateLoading()

    // 调用实际API - 年龄由基础类型决定
    const ageFromType = getAgeRangeByType(selectedCustomerType.value?.id)
    const res = await initChat(
      selectedCustomerType.value?.id || 1,
      selectedScenario.value.id,
      selectedTraits.value,
      ageFromType,
      selectedGender.value,
      selectedPersonality.value
    )

    // 等待加载动画完成
    await loadingPromise

    console.log('API返回结果:', res)
    console.log('res.data:', res.data)
    console.log('initialMessage:', res.data?.initialMessage?.content)

    showSmartLoading.value = false

    if (!res.data?.initialMessage?.content) {
      showToast('初始化失败：没有获取到开场白')
      return
    }

    // 将音频数据存储到 sessionStorage（避免 URL 长度限制）
    if (res.data.audio) {
      sessionStorage.setItem('initialAudio', res.data.audio)
      sessionStorage.setItem('initialAudioFormat', res.data.audioFormat || 'mp3')
      if (res.data.digitalHumanProfile) {
        sessionStorage.setItem('digitalHumanProfile', JSON.stringify(res.data.digitalHumanProfile))
      }
    }

    router.push({
      path: '/agent/practice/start',
      query: {
        customerTypeId: selectedCustomerType.value?.id || 1,
        customerTypeName: selectedCustomerType.value?.name || '虚拟客户',
        scenarioId: selectedScenario.value.id,
        scenarioName: selectedScenario.value.name,
        initialMessage: encodeURIComponent(res.data.initialMessage.content),
        traits: encodeURIComponent(JSON.stringify(res.data.traits || [])),
        ageRange: ageFromType,
        gender: selectedGender.value,
        personality: selectedPersonality.value
      }
    })
  } catch (error) {
    console.error('初始化失败:', error)
    showSmartLoading.value = false
    showToast('初始化失败，请重试: ' + (error.message || ''))
  } finally {
    loading.value = false
  }
}

// 辅助函数：延迟
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

onMounted(() => {
  loadCustomerTypes()
})
</script>

<style scoped>
/* 智能加载弹窗 */
.smart-loading-dialog :deep(.van-dialog) {
  background: linear-gradient(135deg, #FFF9F0 0%, #FFF5E6 100%);
  border-radius: 16px;
  overflow: hidden;
}

.smart-loading {
  padding: 24px 20px;
  text-align: center;
}

.loading-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 20px;
  color: #FF9500;
  font-size: 16px;
  font-weight: 600;
}

.loading-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.progress-bar {
  flex: 1;
  height: 8px;
  background: #FFE4B3;
  border-radius: 4px;
  overflow: hidden;
}

.progress-bar .progress {
  height: 100%;
  background: linear-gradient(90deg, #FF9500, #FFB84D);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 14px;
  font-weight: 600;
  color: #FF9500;
  min-width: 40px;
}

.loading-steps {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-bottom: 20px;
}

.loading-steps .step-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  background: #f5f5f5;
  border-radius: 16px;
  font-size: 12px;
  color: #999;
  transition: all 0.3s ease;
}

.loading-steps .step-item.active {
  background: #FFF7E6;
  color: #07C160;
}

.loading-steps .step-item.current {
  background: linear-gradient(135deg, #FFF7E6, #FFE4B3);
  color: #FF9500;
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.customer-preview {
  margin-bottom: 16px;
}

.preview-card {
  background: linear-gradient(135deg, #fff 0%, #FFF9F0 100%);
  border: 1px solid #FFE4B3;
  border-radius: 12px;
  padding: 16px;
}

.preview-label {
  font-size: 12px;
  color: #FF9500;
  font-weight: 600;
  margin-bottom: 12px;
  text-align: left;
}

.preview-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preview-item {
  display: flex;
  text-align: left;
}

.preview-item .label {
  font-size: 13px;
  color: #666;
  min-width: 50px;
}

.preview-item .value {
  font-size: 13px;
  color: #333;
  font-weight: 500;
}

.loading-tip {
  font-size: 12px;
  color: #999;
}

.practice-page {
  min-height: 100vh;
  background: #FFF9F0;
}

/* 顶部导航 */
.page-header {
  display: flex;
  align-items: center;
  padding: 16px;
  background: #FFF9F0;
  position: relative;
}

.back-btn {
  width: 36px;
  height: 36px;
  background: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  cursor: pointer;
}

.page-title {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  font-size: 17px;
  font-weight: 600;
  color: #333;
}

/* 步骤进度条 */
.steps-header {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  padding: 16px 20px 20px;
}

.steps {
  display: flex;
  align-items: center;
  justify-content: center;
}

.step-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 1;
}

.step-icon {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  color: rgba(255, 255, 255, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
  transition: all 0.3s;
}

.step-item.active .step-icon {
  background: #fff;
  color: #FF9500;
}

.step-item p {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.step-item.active p {
  color: #fff;
  font-weight: 600;
}

.step-line {
  flex: 1;
  height: 3px;
  background: rgba(255, 255, 255, 0.3);
  margin: 0 8px;
  max-width: 60px;
  transition: all 0.3s;
}

.step-line.active {
  background: #fff;
}

/* 步骤内容 */
.step-content {
  padding: 20px;
  margin-top: -8px;
  position: relative;
  z-index: 2;
}

/* 返回按钮 */
.back-to-type {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #666;
  font-size: 13px;
  cursor: pointer;
  margin-bottom: 16px;
  padding: 6px 12px;
  background: #f5f5f5;
  border-radius: 16px;
}

.back-to-type:hover {
  background: #eee;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  color: #333;
  margin-bottom: 20px;
  padding-left: 12px;
  border-left: 4px solid #FF9500;
}

/* 客户类型 */
.customer-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}

.customer-item {
  background: #fff;
  border-radius: 16px;
  padding: 24px 16px;
  text-align: center;
  position: relative;
  border: 2px solid transparent;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.customer-item.selected {
  border-color: #FF9500;
  background: linear-gradient(135deg, #FFF9F0 0%, #FFF3E0 100%);
}

.customer-item .customer-icon {
  width: 60px;
  height: 60px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 14px;
}

.customer-item .name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.customer-item .age-tag {
  font-size: 12px;
  color: #FF9500;
  background: #FFF7E6;
  padding: 2px 8px;
  border-radius: 10px;
  display: inline-block;
}

.customer-item .desc {
  font-size: 12px;
  color: #999;
}

.check-icon {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 24px;
  height: 24px;
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 场景列表 */
.scenario-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.scenario-item {
  background: #fff;
  border-radius: 14px;
  padding: 18px;
  position: relative;
  border: 2px solid transparent;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.scenario-item.selected {
  border-color: #FF9500;
  background: linear-gradient(135deg, #FFF9F0 0%, #FFF3E0 100%);
}

.scenario-item.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.scenario-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.scenario-header .name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.scenario-item .desc {
  font-size: 13px;
  color: #666;
  line-height: 1.5;
}

/* 性格特征 */
.section-desc {
  font-size: 13px;
  color: #999;
  margin-bottom: 16px;
}

/* 步骤区块 */
.feature-section {
  margin-bottom: 24px;
  padding: 16px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.step-label {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

/* 特征选择组 */
.feature-group {
  margin-bottom: 20px;
}

.feature-label {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
}

.feature-options {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.feature-option {
  padding: 10px 18px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 20px;
  font-size: 14px;
  color: #666;
  cursor: pointer;
  transition: all 0.3s;
}

.feature-option.selected {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  border-color: #FF9500;
  color: #fff;
  box-shadow: 0 4px 12px rgba(255, 149, 0, 0.25);
}

/* 小型客户类型卡片 */
.customer-item.small {
  padding: 12px 16px;
}

.customer-item.small .name {
  font-size: 13px;
  margin-bottom: 0;
}

.customer-item.small .customer-icon {
  width: 40px;
  height: 40px;
}

.customer-item.small .check-icon {
  width: 18px;
  height: 18px;
  top: 6px;
  right: 6px;
}

.trait-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 24px;
}

.trait-item {
  padding: 10px 20px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 24px;
  font-size: 14px;
  color: #666;
  cursor: pointer;
  transition: all 0.3s;
}

.trait-item.selected {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  border-color: #FF9500;
  color: #fff;
  box-shadow: 0 4px 12px rgba(255, 149, 0, 0.25);
}

/* 按钮 */
.next-btn {
  margin-top: 24px;
}

.action-btns {
  display: flex;
  gap: 14px;
  margin-top: 24px;
}

.action-btns.single {
  justify-content: center;
}

.action-btns.single .van-button {
  flex: none;
  width: 200px;
}

.action-btns .van-button {
  flex: 1;
  height: 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 24px;
}

/* 上一步按钮样式修复 */
.action-btns .van-button--plain {
  background: #fff !important;
  border: 2px solid #FF9500 !important;
  color: #FF9500 !important;
}
</style>
