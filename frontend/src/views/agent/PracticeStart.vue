<template>
  <div class="practice-start">
    <van-nav-bar
      :title="scenarioName"
      left-arrow
      @click-left="handleExit"
    />

    <!-- 语音播放区域 -->
    <div class="video-area">
      <!-- 隐藏的音频播放器，用于播放TTS语音 -->
      <div style="display: none;">
        <DigitalHumanPlayer
          ref="digitalHumanPlayerRef"
          :audio="currentAudio"
          :audio-format="currentAudioFormat"
          :profile="digitalHumanProfile || customerInfo"
          :is-generating="isGeneratingDH"
          :is-speaking="isSpeaking"
          @ended="onDigitalHumanEnded"
          @error="onAudioError"
        />
      </div>

      <!-- 语音模式：上中下三段式布局 -->
      <template v-if="digitalHumanMode">
        <!-- 上面：客户信息展示 -->
        <div class="customer-info-bar">
          <div class="customer-avatar">
            <van-icon name="manager" size="32" color="#FF9500" />
          </div>
          <div class="customer-details">
            <span class="customer-name">{{ customerInfo.name }}</span>
            <span class="customer-age">{{ customerInfo.age }}</span>
          </div>
          <div class="customer-status" :class="{ speaking: isSpeaking }">
            {{ isSpeaking ? '正在说话...' : '等待中' }}
          </div>
        </div>

        <!-- 中间：对话文字显示 -->
        <div class="chat-area" ref="chatArea">
          <div class="chat-messages">
            <template v-for="(msg, index) in messages" :key="index">
              <!-- 用户消息 -->
              <div v-if="msg.role === 'user'" class="message user">
                <div class="avatar">
                  <van-icon name="user-circle-o" size="20" />
                </div>
                <div class="content">{{ msg.content }}</div>
              </div>

              <!-- 客户消息 -->
              <div v-if="msg.role === 'assistant'" class="message assistant">
                <div class="avatar">
                  <van-icon name="manager-o" size="20" />
                </div>
                <div class="content">{{ msg.content }}</div>
              </div>
            </template>
          </div>
        </div>

        <!-- 下方：语音通话模式 -->
        <div class="voice-input-area">
          <!-- 实时识别结果显示 -->
          <div v-if="showInterimText && interimText" class="interim-text-area">
            <span class="interim-label">你说的：</span>
            <span class="interim-content">{{ interimText }}</span>
          </div>

          <!-- 状态提示 -->
          <div class="voice-status-hint">
            <template v-if="voiceCallState === 'listening'">
              <span class="hint-text listening">正在说话...</span>
            </template>
            <template v-else-if="voiceCallState === 'speaking'">
              <span class="hint-text interrupting">正在识别...</span>
            </template>
            <template v-else-if="voiceCallState === 'sending'">
              <span class="hint-text sending">等待回复...</span>
            </template>
            <template v-else-if="voiceCallState === 'idle'">
              <span class="hint-text idle">按住说话，松开发送</span>
            </template>
          </div>

          <!-- 麦克风按钮（长按说话，松开发送） -->
          <div
            class="mic-btn"
            :class="{
              listening: voiceCallState === 'listening',
              speaking: voiceCallState === 'speaking',
              sending: voiceCallState === 'sending',
              idle: voiceCallState === 'idle',
              disabled: isFinished || isLoading || voiceCallState === 'sending'
            }"
            @mousedown.prevent="startVoiceInput"
            @mouseup.prevent="endVoiceInput"
            @mouseleave="endVoiceInput"
            @touchstart.prevent="startVoiceInput"
            @touchend.prevent="endVoiceInput"
            :disabled="isFinished || isLoading || voiceCallState === 'sending'"
          >
            <van-icon :name="getMicIcon()" size="32" />
          </div>
        </div>
      </template>

      <!-- 文字模式：使用原有布局 -->
      <template v-else>
        <!-- 客户信息展示 -->
        <div class="customer-info-bar">
          <div class="customer-avatar">
            <van-icon name="manager" size="32" color="#FF9500" />
          </div>
          <div class="customer-details">
            <span class="customer-name">{{ customerInfo.name }}</span>
            <span class="customer-age">{{ customerInfo.age }}</span>
          </div>
          <div class="customer-status" :class="{ speaking: isSpeaking }">
            {{ isSpeaking ? '正在说话...' : '等待中' }}
          </div>
        </div>

        <!-- 对话区域 -->
        <div class="chat-area" ref="chatArea">
          <div class="chat-messages">
            <template v-for="(msg, index) in messages" :key="index">
              <!-- 用户消息 -->
              <div v-if="msg.role === 'user'" class="message user">
                <div class="avatar">
                  <van-icon name="user-circle-o" size="20" />
                </div>
                <div class="content">{{ msg.content }}</div>
              </div>

              <!-- 客户消息 -->
              <div v-if="msg.role === 'assistant'" class="message assistant">
                <div class="avatar">
                  <van-icon name="manager-o" size="20" />
                </div>
                <div class="content">{{ msg.content }}</div>
              </div>
            </template>
          </div>
        </div>

        <!-- 输入区域 -->
        <div class="input-area">
          <div class="input-box">
            <van-field
              v-model="inputText"
              placeholder="请输入对话内容..."
              @keyup.enter="sendMessage"
              :disabled="isFinished"
              ref="inputField"
            >
              <template #button>
                <van-button
                  size="small"
                  type="primary"
                  :loading="isLoading"
                  @click="sendMessage"
                  :disabled="!inputText.trim() || isLoading || isFinished"
                >
                  发送
                </van-button>
              </template>
            </van-field>
          </div>

          <!-- 语音输入按钮（文字模式下不可用，已合并到语音模式） -->
          <div class="voice-btn" v-if="false">
            <van-button
              :disabled="isFinished"
              round
            />
          </div>
        </div>
      </template>
    </div>

    <!-- 底部操作按钮（仅文字模式显示） -->
    <div class="action-bar" v-if="!digitalHumanMode">
      <van-button
        v-if="!isFinished"
        type="default"
        size="small"
        @click="toggleDigitalHumanMode"
      >
        切换语音
      </van-button>
      <van-button
        v-if="!isFinished"
        type="danger"
        size="small"
        @click="finishPractice"
      >
        结束陪练
      </van-button>
      <van-button
        v-else
        type="primary"
        size="small"
        @click="viewReport"
      >
        查看报告
      </van-button>
    </div>

    <!-- 底部操作按钮（语音模式下简化） -->
    <div class="action-bar" v-else>
      <van-button
        v-if="!isFinished"
        type="default"
        size="small"
        @click="toggleDigitalHumanMode"
      >
        切换文字
      </van-button>
      <van-button
        v-if="!isFinished"
        type="danger"
        size="small"
        @click="finishPractice"
      >
        结束陪练
      </van-button>
      <van-button
        v-else
        type="primary"
        size="small"
        @click="viewReport"
      >
        查看报告
      </van-button>
    </div>

    <!-- 退出确认弹窗 -->
    <van-dialog
      v-model:show="showExitDialog"
      title="确认退出"
      message="退出后本次陪练将结束，是否确认退出？"
      show-cancel-button
      @confirm="confirmExit"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showLoadingToast } from 'vant'
import { getAIReply, submitEvaluation, digitalHumanChat, getDigitalHumanConfig } from '@/api'
import DigitalHumanPlayer from '@/components/DigitalHumanPlayer.vue'

const router = useRouter()
const route = useRoute()

const customerTypeId = ref(route.query.customerTypeId)
const customerTypeName = ref(route.query.customerTypeName)
const scenarioId = ref(route.query.scenarioId)
const scenarioName = ref(route.query.scenarioName)

// 从路由参数获取初始对话和性格特征
const traits = ref([])
const ageRange = ref('') // 年龄范围
const gender = ref('') // 性别
const personality = ref('') // 性格类型

const messages = ref([
  {
    role: 'assistant',
    content: decodeURIComponent(route.query.initialMessage || '您好，请问有什么可以帮您的？')
  }
])

// 解析性格特征
if (route.query.traits) {
  try {
    traits.value = JSON.parse(decodeURIComponent(route.query.traits))
  } catch (e) {
    traits.value = []
  }
}

// 读取客户特征参数
if (route.query.ageRange) {
  ageRange.value = route.query.ageRange
}
if (route.query.gender) {
  gender.value = route.query.gender
}
if (route.query.personality) {
  personality.value = route.query.personality
}

// 解析开场白语音（从 sessionStorage 读取）
const initialAudio = ref(sessionStorage.getItem('initialAudio') || '')
const initialAudioFormat = ref(sessionStorage.getItem('initialAudioFormat') || 'mp3')
// 读取后清除 sessionStorage
sessionStorage.removeItem('initialAudio')
sessionStorage.removeItem('initialAudioFormat')

// 解析数字人配置（从 sessionStorage 读取）
const digitalHumanProfile = ref(null)
const storedProfile = sessionStorage.getItem('digitalHumanProfile')
if (storedProfile) {
  try {
    digitalHumanProfile.value = JSON.parse(storedProfile)
  } catch (e) {
    digitalHumanProfile.value = null
  }
  sessionStorage.removeItem('digitalHumanProfile')
}

// 客户信息展示
const customerInfo = computed(() => {
  // 根据客户类型生成虚拟客户信息
  const customerTypeInfo = {
    1: { name: '年轻职场人', age: '28岁' },
    2: { name: '中年家庭支柱', age: '40岁' },
    3: { name: '老年群体', age: '60岁' },
    4: { name: '高净值人群', age: '45岁' }
  }
  const info = customerTypeInfo[customerTypeId.value] || { name: customerTypeName.value || '客户', age: '35岁' }

  return {
    name: info.name,
    age: info.age,
    traits: traits.value || []
  }
})

const inputText = ref('')
const isLoading = ref(false)
const isSpeaking = ref(false)
const isRecording = ref(false)
const isPaused = ref(false)
const isFinished = ref(false)
const showExitDialog = ref(false)
const chatArea = ref(null)
const digitalHumanPlayerRef = ref(null) // 数字人播放器引用
const inputField = ref(null)
let evaluationId = ref('')

// 语音相关状态
const digitalHumanMode = ref(true) // 语音模式开关
const currentAudio = ref('') // 当前音频
const currentVideoUrl = ref('') // 当前视频URL
const currentAudioFormat = ref('mp3') // 音频格式
const isGeneratingDH = ref(false) // 是否正在生成语音内容

// 语音通话模式状态
// idle - 空闲（客户说话中或等待）
// listening - 监听中（等待代理人说话）
// speaking - 代理人说话中（正在识别）
// sending - 发送中（等待AI回复）
const voiceCallState = ref('idle')
const interimText = ref('') // 流式识别的临时文字
const showInterimText = ref(false) // 是否显示临时文字
let recognition = null // 语音识别实例
let isListening = false // 是否正在聆听
let recognizedFinalText = '' // 已识别完成的文字（待手动发送）

// 保持输入框焦点
const keepInputFocus = () => {
  nextTick(() => {
    if (inputField.value) {
      const input = inputField.value.$el.querySelector('input')
      if (input) {
        input.focus()
      }
    }
  })
}

// 发送消息
const sendMessage = async () => {
  if (!inputText.value.trim() || isLoading.value || isFinished.value) return

  // 停止聆听（客户即将回复）
  stopListening()
  voiceCallState.value = 'sending'

  const userMessageContent = inputText.value.trim()

  const userMsg = {
    role: 'user',
    content: userMessageContent
  }
  messages.value.push(userMsg)
  inputText.value = ''
  keepInputFocus()

  await nextTick()
  scrollToBottom()

  isLoading.value = true
  isSpeaking.value = true
  isGeneratingDH.value = true

  // 清空实时识别文字
  interimText.value = ''
  showInterimText.value = false

  // 重置语音内容
  currentAudio.value = ''
  currentVideoUrl.value = ''

  try {
    let res

    if (digitalHumanMode.value) {
      // 使用语音 API - 传递客户特征参数
      res = await digitalHumanChat(
        messages.value,
        customerTypeId.value,
        scenarioId.value,
        traits.value,
        true,
        ageRange.value,
        gender.value,
        personality.value
      )

      // 保存语音相关内容
      console.log('[PracticeStart] API 返回:', res.data)
      if (res.data.audio) {
        console.log('[PracticeStart] 设置 audio:', res.data.audio.length)
        currentAudio.value = res.data.audio
        currentAudioFormat.value = res.data.audioFormat || 'mp3'
      } else if (res.data.audioPending) {
        // 性能优化：后台获取语音
        console.log('[PracticeStart] 后台获取语音中...')
        // 先显示文字，语音在后台获取
        fetchAudioInBackground(res.data.reply)
      } else {
        console.log('[PracticeStart] 无 audio 数据')
      }
      if (res.data.videoUrl) {
        currentVideoUrl.value = res.data.videoUrl
      }
      if (res.data.digitalHumanProfile) {
        digitalHumanProfile.value = res.data.digitalHumanProfile
      }
    } else {
      // 使用普通 AI API
      res = await getAIReply(
        messages.value,
        customerTypeId.value,
        scenarioId.value,
        traits.value
      )
    }

    const assistantMsg = {
      role: 'assistant',
      content: res.data.reply
    }
    messages.value.push(assistantMsg)

    // 如果有音频或视频，开始播放
    if (currentAudio.value || currentVideoUrl.value) {
      // 等待 DOM 更新后自动播放
      await nextTick()
      // 标记正在播放（让音频组件播放）
      isSpeaking.value = true
    }

    await nextTick()
    scrollToBottom()
  } catch (error) {
    console.error(error)
    showToast('AI回复失败，请重试')
  } finally {
    isLoading.value = false
    isGeneratingDH.value = false
  }
}

// 后台获取语音（性能优化）
const fetchAudioInBackground = async (text) => {
  try {
    console.log('[PracticeStart] 开始后台获取语音')
    const res = await getTTS(
      text,
      customerTypeId.value,
      ageRange.value,
      gender.value,
      personality.value
    )
    if (res.data?.audio) {
      console.log('[PracticeStart] 后台获取语音成功:', res.data.audio.length)
      currentAudio.value = res.data.audio
      currentAudioFormat.value = res.data.format || 'mp3'
      // 自动播放
      isSpeaking.value = true
    }
  } catch (error) {
    console.error('[PracticeStart] 后台获取语音失败:', error)
  }
}

// ==================== 语音通话模式核心逻辑 ====================

// 获取麦克风图标
const getMicIcon = () => {
  if (voiceCallState.value === 'listening') {
    return 'microphone'
  } else if (voiceCallState.value === 'speaking') {
    return 'volume'
  } else {
    return 'microphone'
  }
}

// 检查识别结果是否是回声（与客户最近的消息相似）
const isEcho = (text) => {
  // 获取最近一条客户的消息
  const lastClientMessage = messages.value
    .filter(m => m.role === 'assistant')
    .pop()

  if (!lastClientMessage || !lastClientMessage.content) {
    return false
  }

  const clientText = lastClientMessage.content
  const recognizedText = text.trim()

  // 简单相似度检查：识别结果是否包含在客户消息中
  // 或者客户消息是否包含识别结果（长度超过一半）
  if (clientText.includes(recognizedText) && recognizedText.length > 3) {
    console.log('[语音] 检测到回声:', recognizedText)
    return true
  }

  if (recognizedText.includes(clientText) && clientText.length > recognizedText.length * 0.5) {
    console.log('[语音] 检测到回声:', recognizedText)
    return true
  }

  return false
}

// 启动语音识别（持续聆听）
// force: 是否强制启动（用于打断客户）
const startListening = (force = false) => {
  // 状态检查 - 如果不是强制启动，且客户正在说话，则不允许
  if (!force && isSpeaking.value) {
    console.log('[语音] 客户正在说话，禁止启动麦克风')
    return
  }

  if (isListening || voiceCallState.value === 'sending' || isLoading.value || isFinished.value) {
    return
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) {
    showToast('您的浏览器不支持语音识别')
    return
  }

  // 停止之前的识别
  if (recognition) {
    try { recognition.stop() } catch (e) {}
    recognition = null
  }

  // 重置识别状态
  interimText.value = ''
  showInterimText.value = false

  // 创建新的识别实例
  recognition = new SpeechRecognition()
  recognition.continuous = true
  recognition.interimResults = true
  recognition.lang = 'zh-CN'

  recognition.onstart = () => {
    isListening = true
    voiceCallState.value = 'listening'
    console.log('[语音] 开始聆听')
  }

  // 处理识别结果
  recognition.onresult = (event) => {
    // 如果客户正在说话，忽略识别结果（防止回声）
    if (isSpeaking.value) {
      console.log('[语音] 客户正在说话，忽略识别结果')
      return
    }

    let interim = ''
    let final = ''

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      if (result.isFinal) {
        final += result[0].transcript
      } else {
        interim += result[0].transcript
      }
    }

    // 临时结果 - 实时显示
    if (interim) {
      // 也检查临时结果是否是回声
      if (isEcho(interim)) {
        console.log('[语音] 临时结果疑似回声，忽略')
        return
      }
      interimText.value = interim
      showInterimText.value = true
      voiceCallState.value = 'speaking'
    }

    // 最终结果 - 累加文字，等待用户手动发送
    if (final && final.trim()) {
      // 检查是否是回声
      if (isEcho(final)) {
        console.log('[语音] 检测到回声，忽略识别结果')
        // 清空临时显示
        interimText.value = ''
        showInterimText.value = false
        return
      }
      const trimmedFinal = final.trim()
      // 避免重复追加（检查是否已经包含这段内容）
      if (!recognizedFinalText.includes(trimmedFinal)) {
        console.log('[语音] 识别完成，追加文字:', trimmedFinal)
        recognizedFinalText += trimmedFinal
        interimText.value = recognizedFinalText
        showInterimText.value = true
        // 保持 speaking 状态，提示用户可以发送
        voiceCallState.value = 'speaking'
      }
    }
  }

  recognition.onerror = (event) => {
    console.error('[语音] 识别错误:', event.error)
    isListening = false

    if (event.error === 'not-allowed') {
      showToast('请允许麦克风权限')
      voiceCallState.value = 'idle'
    } else if (event.error === 'aborted') {
      // 用户主动停止，不做处理
      console.log('[语音] 用户主动停止识别')
    }
    // 不自动重试，等待用户再次按住开始
  }

  recognition.onend = () => {
    console.log('[语音] 聆听结束')
    isListening = false

    // 不自动重启聆听，等待用户再次按住开始
    // 用户体验：按住说话 -> 松开发送 -> 等待用户再次按住
  }

  try {
    recognition.start()
  } catch (e) {
    console.error('[语音] 启动失败:', e)
  }
}

// 停止语音识别
const stopListening = () => {
  if (recognition) {
    try { recognition.stop() } catch (e) {}
    recognition = null
  }
  isListening = false
  console.log('[语音] 停止聆听，等待手动发送')
}

// 处理识别到的文字
const handleRecognizedText = async (text) => {
  // 清理已识别文字
  recognizedFinalText = ''

  // 停止识别
  stopListening()

  // 清理显示
  interimText.value = ''
  showInterimText.value = false

  // 设置发送状态
  voiceCallState.value = 'sending'

  // 发送消息
  inputText.value = text
  await sendMessage()
}

// 长按开始语音输入
const startVoiceInput = () => {
  console.log('[语音] 开始说话')

  // 训练结束或正在发送时不响应
  if (isFinished.value || isLoading.value || voiceCallState.value === 'sending') {
    return
  }

  // 打断客户说话
  if (isSpeaking.value) {
    isSpeaking.value = false
    currentAudio.value = ''
    if (digitalHumanPlayerRef.value) {
      digitalHumanPlayerRef.value.stopAudio()
    }
  }

  // 开始聆听
  startListening(true)
}

// 松开结束语音输入并发送
const endVoiceInput = () => {
  if (!isListening) return

  console.log('[语音] 松开说话，停止并发送')
  const text = interimText.value.trim() || recognizedFinalText
  if (text) {
    handleRecognizedText(text)
  } else {
    stopListening()
    voiceCallState.value = 'idle'
  }
}


// 暂停/继续（仅文字模式使用）
const togglePause = () => {
  isPaused.value = !isPaused.value
  if (isPaused.value) {
    showToast('已暂停')
  } else {
    showToast('继续')
  }
}

// 切换语音模式
const toggleDigitalHumanMode = () => {
  digitalHumanMode.value = !digitalHumanMode.value
  showToast(digitalHumanMode.value ? '已切换到语音模式' : '已切换到文字模式')
}

// 语音播放结束
const onDigitalHumanEnded = () => {
  isSpeaking.value = false

  // 客户说话结束后，不自动启动聆听
  // 用户需要手动点击麦克风按钮开始说话，这样可以避免回声问题
  if (!isFinished.value && !isLoading.value) {
    voiceCallState.value = 'idle'
  }
}

// 语音播放错误
const onAudioError = (error) => {
  console.error('[语音] 播放错误:', error)
  isSpeaking.value = false

  // 不自动启动聆听，等待用户手动点击
  if (!isFinished.value && !isLoading.value) {
    voiceCallState.value = 'idle'
  }
}

// 获取语音配置
const fetchDigitalHumanConfig = async () => {
  try {
    const res = await getDigitalHumanConfig(customerTypeId.value)
    if (res.data) {
      digitalHumanProfile.value = res.data
    }
  } catch (error) {
    console.error('获取语音配置失败:', error)
  }
}

// 退出确认
const handleExit = () => {
  if (!isFinished.value) {
    showExitDialog.value = true
  } else {
    router.back()
  }
}

const confirmExit = () => {
  if (!isFinished.value) {
    finishPractice(true)
  }
}

// 结束陪练
const finishPractice = async (isExit = false) => {
  // 如果没有进行任何对话，直接退出
  if (messages.value.length <= 1) {
    router.back()
    return
  }

  // 显示带进度的加载弹窗
  const toast = showLoadingToast({
    message: 'AI正在分析您的表现...\n请稍候',
    forbidClick: true,
    duration: 0
  })

  try {
    const res = await submitEvaluation(
      messages.value,
      scenarioId.value,
      customerTypeId.value
    )
    evaluationId.value = res.data.id
    isFinished.value = true
    toast.close()

    // 跳转到评分页面
    router.push({
      path: '/agent/report',
      query: { id: evaluationId.value }
    })
  } catch (error) {
    console.error(error)
    toast.close()
    showToast('评测失败，请重试')
  }
}

// 查看报告
const viewReport = () => {
  router.push({
    path: '/agent/report',
    query: { id: evaluationId.value }
  })
}

// 滚动到底部
const scrollToBottom = () => {
  if (chatArea.value) {
    chatArea.value.scrollTop = chatArea.value.scrollHeight
  }
}

// 自动滚动监听
watch(messages.value, () => {
  nextTick(() => scrollToBottom())
})

// 页面卸载提示
onMounted(() => {
  window.addEventListener('beforeunload', (e) => {
    if (!isFinished.value) {
      e.returnValue = '确定要离开吗？'
    }
  })

  // 获取语音配置
  fetchDigitalHumanConfig()

  // 语音模式初始化
  if (digitalHumanMode.value) {
    if (initialAudio.value) {
      // 有开场白语音 - 播放并等待结束后启动聆听
      console.log('[PracticeStart] 播放开场白语音')
      currentAudio.value = initialAudio.value
      currentAudioFormat.value = initialAudioFormat.value
      isSpeaking.value = true
      voiceCallState.value = 'idle'
    } else {
      // 没有开场白语音 - 直接启动聆听
      setTimeout(() => {
        if (!isFinished.value) {
          startListening()
        }
      }, 500)
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', () => {})
  // 停止语音识别
  if (recognition) {
    try { recognition.stop() } catch (e) {}
  }
})
</script>

<style scoped>
.practice-start {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #FFF9F0;
}

.video-area {
  position: relative;
  flex: 1;
  min-height: 0;
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 50%, #FFCC00 100%);
  display: flex;
  flex-direction: column;
  padding: 10px;
  box-sizing: border-box;
  overflow: hidden;
}

/* 语音模式：客户信息栏 */
.customer-info-bar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 10px;
  padding: 8px 12px;
  margin-bottom: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.customer-avatar {
  width: 44px;
  height: 44px;
  background: #FFF3E0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 10px;
}

.customer-details {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.customer-name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.customer-age {
  font-size: 12px;
  color: #FF9500;
  margin-top: 2px;
}

.customer-status {
  font-size: 12px;
  color: #999;
  padding: 4px 10px;
  background: #f5f5f5;
  border-radius: 12px;
}

.customer-status.speaking {
  color: #FF9500;
  background: #FFF3E0;
}

/* 语音模式：对话区域 */
.video-area .chat-area {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: #fff;
  border-radius: 8px;
  padding: 10px;
  margin-bottom: 4px;
}

/* 语音模式：语音通话输入区域 */
.voice-input-area {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12px 16px;
  background: linear-gradient(to top, rgba(255,255,255,0.3), transparent);
  border-radius: 0 0 12px 12px;
}

/* 实时识别文字显示 */
.interim-text-area {
  width: 100%;
  max-width: 280px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.interim-label {
  font-size: 12px;
  color: #FF9500;
  font-weight: 500;
  margin-right: 4px;
}

.interim-content {
  font-size: 14px;
  color: #333;
  line-height: 1.4;
}

/* 状态提示 */
.voice-status-hint {
  margin-bottom: 12px;
  min-height: 20px;
}

.hint-text {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 12px;
}

.hint-text.listening {
  color: #52c41a;
  background: rgba(82, 196, 26, 0.1);
}

.hint-text.interrupting {
  color: #FF9500;
  background: rgba(255, 149, 0, 0.1);
}

.hint-text.sending {
  color: #1890ff;
  background: rgba(24, 144, 255, 0.1);
}

.hint-text.idle {
  color: #999;
  background: rgba(153, 153, 153, 0.1);
}

/* 麦克风按钮 */
.mic-btn {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 16px rgba(255, 149, 0, 0.3);
}

.mic-btn.listening {
  background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
  animation: pulse-mic 2s infinite;
}

.mic-btn.speaking {
  background: linear-gradient(135deg, #1890ff 0%, #40a9ff 100%);
  animation: pulse-mic 0.5s infinite;
}

.mic-btn.sending {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
}

.mic-btn.idle {
  background: linear-gradient(135deg, #999 0%, #bbb 100%);
}

.mic-btn.disabled {
  background: #ccc;
  box-shadow: none;
  cursor: not-allowed;
}

.mic-btn .van-icon {
  color: #fff;
}

/* 语音按钮组 */
@keyframes pulse-mic {
  0%, 100% {
    box-shadow: 0 4px 16px rgba(255, 149, 0, 0.3);
  }
  50% {
    box-shadow: 0 4px 24px rgba(255, 149, 0, 0.5);
  }
}

/* 专家模式提示横幅 */
.expert-tips-banner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 16px 12px 16px;
  padding: 14px 18px;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  border-radius: 12px;
  border: 1px solid rgba(255, 215, 0, 0.3);
  overflow: hidden;
}

.tips-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(255, 165, 0, 0.4);
}

.tips-icon .van-icon {
  color: #fff;
}

.tips-content {
  flex: 1;
  z-index: 1;
}

.tips-title {
  font-size: 14px;
  font-weight: 700;
  color: #FFD700;
  margin-bottom: 2px;
  letter-spacing: 0.5px;
}

.tips-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.4;
}

.tips-glow {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 215, 0, 0.05) 50%, transparent 100%);
  animation: tipsShine 3s ease-in-out infinite;
}

@keyframes tipsShine {
  0%, 100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

.digital-human {
  text-align: center;
}

.human-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 12px 20px;
  display: flex;
  flex-direction: row;
  align-items: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease;
  max-width: 100%;
  gap: 12px;
}

.human-card.speaking {
  transform: scale(1.02);
  box-shadow: 0 12px 40px rgba(255, 149, 0, 0.3);
}

.human-left {
  flex-shrink: 0;
}

.avatar-wrapper {
  position: relative;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-wrapper .van-icon {
  background: #FFF3E0;
  border-radius: 50%;
  padding: 10px;
}

.human-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.human-basic {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  gap: 8px;
}

.human-basic .name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.human-basic .age {
  font-size: 12px;
  color: #FF9500;
  font-weight: 500;
}

.speaking-ring {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 3px solid #FF9500;
  animation: pulse 1s infinite;
}

@keyframes pulse {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  100% {
    transform: scale(1.4);
    opacity: 0;
  }
}

.human-right .traits {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.human-right .trait-tag {
  font-size: 10px;
  color: #666;
  background: #FFF7E6;
  padding: 2px 6px;
  border-radius: 8px;
  border: 1px solid #FFE4B3;
  white-space: nowrap;
}

.human-right .status {
  font-size: 11px;
  color: #999;
}

.human-card.speaking .human-right .status {
  color: #FF9500;
}

.human-placeholder {
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.human-placeholder .avatar-icon {
  width: 90px;
  height: 90px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
  border: 2px solid rgba(255, 255, 255, 0.5);
}

.human-placeholder p {
  margin-top: 8px;
  font-size: 15px;
  font-weight: 500;
}

.human-placeholder .sub {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  margin-top: 4px;
  font-size: 12px;
}

.wave-animation {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 4px;
}

.wave-animation span {
  width: 4px;
  height: 20px;
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  border-radius: 2px;
  animation: wave 1s ease-in-out infinite;
}

.wave-animation span:nth-child(2) {
  animation-delay: 0.2s;
}

.wave-animation span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes wave {
 0%, 100% { height: 10px; }
 50% { height: 25px; }
}

.chat-area {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  background: #fff;
}

.chat-messages {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.message {
  display: flex;
  gap: 8px;
  max-width: 80%;
}

.message.user {
  flex-direction: row-reverse;
  align-self: flex-end;
}

.message .avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.message.assistant .avatar {
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
}

.message.user .avatar {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
}

.message .content {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.5;
}

.message.user .content {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  color: #fff;
}

.message.assistant .content {
  background: #FFF9F0;
  color: #333;
}

.input-area {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #fff;
  border-top: 1px solid #eee;
}

.input-box {
  flex: 1;
}

.voice-btn .van-button {
  width: 40px;
  height: 40px;
  padding: 0;
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE4B3 100%);
  border: none;
}

.voice-btn .van-button .van-icon {
  color: #FF9500;
}

.action-bar {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding: 12px;
  background: #fff;
  border-top: 1px solid #f0f0f0;
}

.action-bar .van-button--default {
  background: #fff;
  border: 1px solid #FF9500;
  color: #FF9500;
}

.action-bar .van-button--danger {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  border: none;
}

/* 悬浮专家模式开关 - 宝石按钮 */
.expert-float-btn {
  position: fixed;
  right: 20px;
  bottom: 180px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #e8e8e8 0%, #d0d0d0 100%);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: all 0.3s ease;
  z-index: 100;
}

.expert-float-btn.active {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  box-shadow: 0 4px 20px rgba(255, 165, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.5);
  animation: gemShine 2s ease-in-out infinite;
}

.expert-float-btn:active {
  transform: scale(0.95);
}

.gem-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.expert-float-btn .gem-icon .van-icon {
  color: #999;
}

.expert-float-btn.active .gem-icon .van-icon {
  color: #fff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.gem-text {
  font-size: 10px;
  margin-top: 2px;
  color: #999;
  font-weight: 500;
}

.expert-float-btn.active .gem-text {
  color: #fff;
  font-weight: 600;
}

@keyframes gemShine {
  0%, 100% {
    box-shadow: 0 4px 20px rgba(255, 165, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.5);
  }
  50% {
    box-shadow: 0 4px 30px rgba(255, 215, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.5);
  }
}

/* 专家手把手反馈样式 */
.expert-feedback {
  align-self: flex-end;
  max-width: 85%;
  margin: 4px 0 12px 0;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  border-radius: 16px;
  padding: 16px;
  border: 1px solid rgba(255, 215, 0, 0.3);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.expert-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.expert-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: #fff;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.2);
}

.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #FFD700;
  margin-bottom: 10px;
}

/* 问题指出 */
.issues-section {
  margin-bottom: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.issue-item {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 12px;
  margin-bottom: 10px;
}

.issue-item:last-child {
  margin-bottom: 0;
}

.issue-quote,
.issue-problem,
.issue-suggestion {
  font-size: 12px;
  line-height: 1.6;
  margin-bottom: 6px;
}

.issue-quote:last-child,
.issue-problem:last-child,
.issue-suggestion:last-child {
  margin-bottom: 0;
}

.quote-label,
.problem-label,
.suggestion-label {
  font-weight: 600;
}

.quote-label {
  color: #98fb98;
}

.quote-text {
  color: #98fb98;
  font-style: italic;
}

.problem-label {
  color: #ff6b6b;
}

.problem-text {
  color: #ff6b6b;
}

.suggestion-label {
  color: #87ceeb;
}

.suggestion-text {
  color: #87ceeb;
}

/* 专业建议 */
.suggestions-section {
  margin-bottom: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.suggestions-content {
  font-size: 12px;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.05);
  padding: 12px;
  border-radius: 8px;
}

/* 参考知识 */
.reference-section {
  margin-bottom: 0;
}

.reference-item {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 10px;
  margin-bottom: 8px;
}

.reference-item:last-child {
  margin-bottom: 0;
}

.ref-title {
  font-size: 12px;
  font-weight: 600;
  color: #DDA0DD;
  margin-bottom: 4px;
}

.ref-content {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.5;
}

/* 表扬部分 */
.praise-section {
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.praise-title {
  color: #52c41a !important;
}

.praise-content {
  font-size: 13px;
  line-height: 1.6;
  color: #52c41a;
  background: rgba(82, 196, 26, 0.1);
  padding: 10px 12px;
  border-radius: 8px;
}

/* 问题部分 */
.issue-better {
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.5;
}

.better-label {
  font-weight: 600;
  color: #87ceeb;
}

.better-text {
  color: #87ceeb;
}

/* 下一步提示 */
.next-tip-section {
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.next-tip-content {
  font-size: 12px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.85);
  background: rgba(255, 165, 0, 0.1);
  padding: 10px 12px;
  border-radius: 8px;
  border-left: 3px solid #ffa500;
}

/* 鼓励部分 */
.encouragement-section {
  text-align: center;
}

.encouragement-content {
  display: inline-block;
  font-size: 13px;
  font-weight: 600;
  color: #FFD700;
  background: rgba(255, 215, 0, 0.15);
  padding: 8px 16px;
  border-radius: 20px;
}
</style>
