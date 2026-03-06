<template>
  <div class="digital-human-player" :class="{ speaking: isSpeaking }">
    <!-- 视频/动画显示区域 -->
    <div class="video-container">
      <!-- 视频播放模式 -->
      <video
        v-if="videoUrl && !isGenerating"
        ref="videoPlayer"
        class="human-video"
        :src="videoUrl"
        @play="onVideoPlay"
        @ended="onVideoEnded"
        @error="onVideoError"
        playsinline
        muted
        loop
      />

      <!-- 音频播放模式（无视频时） -->
      <div v-else-if="audio && !isGenerating" class="audio-mode">
        <div class="avatar-wrapper">
          <van-icon name="manager" size="48" color="#FF9500" />
          <div class="speaking-ring" v-if="isPlaying"></div>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="isGenerating" class="loading-state">
        <div class="avatar-wrapper">
          <van-icon name="manager" size="48" color="#FF9500" />
          <div class="generating-ring"></div>
        </div>
        <span class="loading-text">正在生成回复...</span>
      </div>

      <!-- 等待状态 -->
      <div v-if="!isSpeaking && !isGenerating && !videoUrl && !audio" class="idle-state">
        <div class="avatar-wrapper">
          <van-icon name="manager" size="48" color="#999" />
        </div>
        <span class="idle-text">等待回复</span>
      </div>
    </div>

    <!-- 底部信息栏 -->
    <div class="info-bar">
      <div class="human-info">
        <span class="name">{{ profile?.name || '数字人' }}</span>
        <span class="status" :class="{ playing: isPlaying }">
          {{ statusText }}
        </span>
      </div>

      <!-- 音频控制按钮 -->
      <div v-if="audio && !videoUrl" class="audio-controls">
        <van-button
          size="small"
          :icon="isPlaying ? 'pause-circle' : 'play-circle'"
          @click="toggleAudio"
          round
        >
          {{ isPlaying ? '暂停' : '播放' }}
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'

const props = defineProps({
  // 视频 URL
  videoUrl: {
    type: String,
    default: ''
  },
  // 音频 base64
  audio: {
    type: String,
    default: ''
  },
  // 音频格式
  audioFormat: {
    type: String,
    default: 'mp3'
  },
  // 数字人配置信息
  profile: {
    type: Object,
    default: () => null
  },
  // 是否正在生成中
  isGenerating: {
    type: Boolean,
    default: false
  },
  // 是否正在说话（播放中）
  isSpeaking: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['play', 'ended', 'error'])

// refs
const videoPlayer = ref(null)
const audioElement = ref(null)
const isPlaying = ref(false)

// 计算状态文本
const statusText = computed(() => {
  if (props.isGenerating) {
    return '生成中...'
  }
  if (props.isSpeaking) {
    return '正在说话...'
  }
  if (props.videoUrl) {
    return '已生成视频'
  }
  if (props.audio) {
    return isPlaying.value ? '播放中' : '有语音'
  }
  return '等待中'
})

// 切换音频播放
const toggleAudio = () => {
  if (isPlaying.value) {
    pauseAudio()
  } else {
    playAudio()
  }
}

// 播放音频
const playAudio = () => {
  console.log('[Audio] playAudio 被调用, audio:', props.audio ? `有(${props.audio.length}字符)` : '无')

  if (!props.audio) {
    console.log('[Audio] 没有音频数据，跳过播放')
    return
  }

  // 如果已经有音频元素，直接播放
  if (audioElement.value) {
    console.log('[Audio] 复用已有音频元素播放')
    audioElement.value.play()
    isPlaying.value = true
    return
  }

  // 创建新的音频元素
  try {
    // 判断是否为 base64
    if (props.audio.startsWith('data:') || props.audio.length > 1000) {
      // base64 音频
      console.log('[Audio] 使用 base64 音频播放')
      const audioBlob = base64ToBlob(props.audio, `audio/${props.audioFormat}`)
      if (!audioBlob) {
        console.error('[Audio] base64 转换失败，跳过播放')
        return
      }
      const audioUrl = URL.createObjectURL(audioBlob)
      audioElement.value = new Audio(audioUrl)
    } else {
      // URL 音频
      console.log('[Audio] 使用 URL 音频播放:', props.audio)
      audioElement.value = new Audio(props.audio)
    }

    audioElement.value.onplay = () => {
      isPlaying.value = true
    }

    audioElement.value.onended = () => {
      isPlaying.value = false
      emit('ended')
    }

    audioElement.value.onerror = (e) => {
      console.error('音频播放错误:', e)
      console.error('当前音频数据:', props.audio ? `有(${props.audio.length}字符)` : '无')
      isPlaying.value = false
      emit('error', e)
    }

    audioElement.value.play()
    isPlaying.value = true
  } catch (error) {
    console.error('创建音频失败:', error)
    emit('error', error)
  }
}

// 暂停音频
const pauseAudio = () => {
  if (audioElement.value) {
    audioElement.value.pause()
    isPlaying.value = false
  }
}

// 停止音频
const stopAudio = () => {
  if (audioElement.value) {
    audioElement.value.pause()
    audioElement.value.currentTime = 0
    isPlaying.value = false
  }
}

// base64 转 Blob
const base64ToBlob = (base64, mimeType) => {
  try {
    // 移除可能的 data:URL 前缀
    let base64Data = base64
    if (base64.includes(',')) {
      base64Data = base64.split(',')[1]
    }
    // 移除换行符和其他空白字符
    base64Data = base64Data.replace(/\s/g, '')

    const byteCharacters = atob(base64Data)
    const byteNumbers = new Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i)
    }
    const byteArray = new Uint8Array(byteNumbers)
    return new Blob([byteArray], { type: mimeType })
  } catch (error) {
    console.error('base64 转 Blob 失败:', error)
    return null
  }
}

// 视频事件处理
const onVideoPlay = () => {
  emit('play')
}

const onVideoEnded = () => {
  emit('ended')
}

const onVideoError = (e) => {
  console.error('视频播放错误:', e)
  emit('error', e)
}

// 播放视频
const playVideo = () => {
  if (videoPlayer.value) {
    videoPlayer.value.play()
  }
}

// 暂停视频
const pauseVideo = () => {
  if (videoPlayer.value) {
    videoPlayer.value.pause()
  }
}

// 监听 props 变化
watch(() => props.isGenerating, (newVal) => {
  console.log('[Audio] isGenerating 变化:', newVal)
  if (newVal) {
    stopAudio()
  }
})

watch(() => props.audio, (newVal) => {
  console.log('[Audio] audio 变化:', newVal ? `有音频 (${newVal.length} 字符)` : '无音频')
  if (newVal) {
    // 先停止并释放旧的音频元素
    if (audioElement.value) {
      audioElement.value.pause()
      audioElement.value.src = ''
      audioElement.value = null
    }
    isPlaying.value = false
    // 自动播放新音频
    nextTick(() => {
      playAudio()
    })
  }
})

// 组件挂载时也打印一下 props
onMounted(() => {
  console.log('[Audio] 组件挂载, audio:', props.audio ? `有 (${props.audio.length})` : '无')
})

// 组件卸载时清理
onUnmounted(() => {
  stopAudio()
  if (audioElement.value) {
    audioElement.value = null
  }
})

// 暴露方法供父组件调用
defineExpose({
  playAudio,
  pauseAudio,
  stopAudio,
  playVideo,
  pauseVideo
})
</script>

<style scoped>
.digital-human-player {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 50%, #FFCC00 100%);
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.digital-human-player.speaking {
  box-shadow: 0 12px 40px rgba(255, 149, 0, 0.3);
}

.video-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  min-height: 120px;
}

.human-video {
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: transparent;
}

.audio-mode,
.loading-state,
.idle-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.avatar-wrapper {
  position: relative;
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-wrapper .van-icon {
  background: rgba(255, 255, 255, 0.9);
  border-radius: 50%;
  padding: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.speaking-ring,
.generating-ring {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 3px solid #FF9500;
}

.speaking-ring {
  animation: pulse 1s infinite;
}

.generating-ring {
  border-color: rgba(255, 149, 0, 0.5);
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  100% {
    transform: scale(1.5);
    opacity: 0;
  }
}

.loading-text,
.idle-text {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  font-weight: 500;
}

.idle-state .avatar-wrapper .van-icon {
  background: rgba(255, 255, 255, 0.6);
}

.idle-text {
  color: rgba(255, 255, 255, 0.7);
}

.info-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.95);
}

.human-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.human-info .name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.human-info .status {
  font-size: 12px;
  color: #999;
}

.human-info .status.playing {
  color: #FF9500;
}

.audio-controls .van-button {
  background: linear-gradient(135deg, #FF9500 0%, #FFB84D 100%);
  border: none;
  color: #fff;
}
</style>
