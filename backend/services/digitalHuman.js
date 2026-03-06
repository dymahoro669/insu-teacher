// TTS 语音服务模块 - Qwen3-TTS-Instruct-Flash-Realtime (WebSocket)
const WebSocket = require('ws')

// TTS 配置
const TTS_CONFIG = {
  apiKey: process.env.TTS_API_KEY || '',
  model: 'qwen3-tts-instruct-flash-realtime',
  timeout: parseInt(process.env.API_TIMEOUT_MS) || 30000
}

// 音色配置 - 按客户类型ID（保留兼容）
const VOICE_PROFILES = {
  // 年轻职场人 - 女声
  1: {
    name: '年轻职场人',
    voiceId: 'Cherry',
    description: '28岁，职场形象'
  },
  // 中年家庭支柱 - 男声
  2: {
    name: '中年家庭支柱',
    voiceId: 'Ethan',
    description: '40岁，成熟稳重'
  },
  // 老年群体 - 女声
  3: {
    name: '老年群体',
    voiceId: 'Serena',
    description: '55岁，和蔼可亲'
  },
  // 高净值人群 - 男声
  4: {
    name: '高净值人群',
    voiceId: 'Ethan',
    description: '45岁，精英形象'
  }
}

// 可用的音色列表（阿里云TTS支持）
const AVAILABLE_VOICES = {
  // 女声
  'Cherry': { name: 'Cherry', gender: 'female', age: 'young', style: 'active' },
  'Claire': { name: 'Claire', gender: 'female', age: 'middle', style: 'professional' },
  'Serena': { name: 'Serena', gender: 'female', age: 'elderly', style: 'gentle' },
  // 男声
  'Alex': { name: 'Alex', gender: 'male', age: 'young', style: 'active' },
  'Ethan': { name: 'Ethan', gender: 'male', age: 'middle', style: 'professional' },
  'Daniel': { name: 'Daniel', gender: 'male', age: 'elderly', style: 'gentle' }
}

// 根据客户特征获取匹配的voiceId
function getVoiceIdByFeatures(ageRange, gender, personality) {
  // 性别优先：女性选择女声，男性选择男声
  // 年龄其次：年轻人选择活泼风格，中年人选择专业风格，老年人选择温和风格
  // 性格微调：理性/专业 -> 专业风格；感性/犹豫 -> 活泼风格；和蔼/耐心 -> 温和风格

  let targetGender = gender === '女' ? 'female' : 'male'
  let targetAge = 'middle' // 默认中年
  let targetStyle = 'professional' // 默认专业

  // 年龄范围映射
  if (ageRange === '25-35岁' || ageRange === '25-35') {
    targetAge = 'young'
  } else if (ageRange === '35-45岁' || ageRange === '35-45') {
    targetAge = 'middle'
  } else if (ageRange === '45-55岁' || ageRange === '45-55') {
    targetAge = 'middle'
  } else if (ageRange === '55岁以上' || ageRange === '55+') {
    targetAge = 'elderly'
  }

  // 性格类型映射到风格
  if (personality === '理性谨慎' || personality === '专业干练') {
    targetStyle = 'professional'
  } else if (personality === '感性犹豫' || personality === '活泼直接') {
    targetStyle = 'active'
  } else if (personality === '和蔼耐心') {
    targetStyle = 'gentle'
  }

  // 查找匹配的音色
  // 优先：年龄匹配 > 性别匹配 > 风格匹配
  let bestMatch = null

  for (const [voiceId, voiceInfo] of Object.entries(AVAILABLE_VOICES)) {
    if (voiceInfo.gender !== targetGender) continue

    // 评分
    let score = 0
    if (voiceInfo.age === targetAge) score += 2
    if (voiceInfo.style === targetStyle) score += 1

    if (!bestMatch || score > bestMatch.score) {
      bestMatch = { voiceId, score }
    }
  }

  // 如果没有完美匹配，使用默认
  if (!bestMatch) {
    return targetGender === 'female' ? 'Claire' : 'Ethan'
  }

  return bestMatch.voiceId
}

// 根据客户特征生成persona prompt
function generatePersonaPrompt(ageRange, gender, personality, basePrompt = '') {
  const genderText = gender === '女' ? '女性' : '男性'
  const ageText = ageRange || '中年'
  const personalityText = personality || '理性'

  let voiceStyle = ''
  if (personality === '理性谨慎' || personality === '专业干练') {
    voiceStyle = '说话专业、干练、简洁，逻辑性强'
  } else if (personality === '感性犹豫' || personality === '活泼直接') {
    voiceStyle = '说话活泼、直接，有时会犹豫一下'
  } else if (personality === '和蔼耐心') {
    voiceStyle = '说话温和、有耐心，不急不躁'
  }

  const additionalPrompt = `
你是一位${ageText}的${genderText}客户，性格${personalityText}。
${voiceStyle}
请根据这些特征调整你的说话方式和沟通风格。
`

  return additionalPrompt + (basePrompt || '')
}

// 获取音色配置（兼容旧版）
function getVoiceProfile(customerType) {
  return VOICE_PROFILES[customerType] || VOICE_PROFILES[1]
}

// 调用 Qwen3-TTS Realtime API (WebSocket)
async function callTTSAPI(text, voiceId = 'Cherry') {
  return new Promise((resolve, reject) => {
    const config = TTS_CONFIG
    const apiKey = config.apiKey

    // 构建 WebSocket URL - 使用实时 TTS 的正确端点
    const wsUrl = `wss://dashscope.aliyuncs.com/api-ws/v1/realtime?model=${config.model}`

    console.log('连接 TTS WebSocket:', wsUrl)

    const ws = new WebSocket(wsUrl, {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })

    let audioData = []
    let isConnected = false
    let isClosed = false

    const cleanup = () => {
      if (!isClosed) {
        isClosed = true
        if (ws.readyState === WebSocket.OPEN) {
          ws.close()
        }
      }
    }

    ws.on('open', () => {
      console.log('WebSocket 连接成功')
      isConnected = true
      const eventId = Date.now().toString()

      // 发送会话配置
      const sessionEvent = {
        type: 'session.update',
        event_id: eventId,
        session: {
          mode: 'server_commit',
          voice: voiceId,
          response_format: 'mp3',
          sample_rate: 16000
        }
      }
      ws.send(JSON.stringify(sessionEvent))
      console.log('发送 session.update')

      // 发送文本 - 确保文本完整且有内容
      const textEvent = {
        type: 'input_text_buffer.append',
        event_id: eventId,
        text: text + '。'
      }
      ws.send(JSON.stringify(textEvent))
      console.log('发送文本:', text.substring(0, 20))

      // 等待后结束会话
      setTimeout(() => {
        const finishEvent = {
          type: 'session.finish',
          event_id: (Date.now() + 1).toString()
        }
        ws.send(JSON.stringify(finishEvent))
        console.log('发送 session.finish')
      }, 1000)
    })

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString())
        const eventType = message.type

        console.log('收到事件:', eventType)

        // 检查错误
        if (eventType === 'error') {
          console.error('TTS 错误:', message.error)
          reject(new Error(message.error?.message || 'TTS 合成失败'))
          cleanup()
          return
        }

        // 处理音频数据
        if (eventType === 'response.audio.delta' && message.delta) {
          const audioChunk = Buffer.from(message.delta, 'base64')
          audioData.push(audioChunk)
          console.log('收到音频片段:', audioChunk.length, 'bytes')
        }

        // 检查完成状态
        if (eventType === 'session.finished') {
          console.log('会话结束')
          cleanup()
        }
      } catch (e) {
        console.error('解析消息失败:', e.message)
      }
    })

    ws.on('error', (error) => {
      console.error('WebSocket 错误:', error.message)
      reject(error)
    })

    ws.on('close', () => {
      console.log('WebSocket 关闭')
      if (audioData.length > 0) {
        const combinedAudio = Buffer.concat(audioData)
        console.log('音频合并完成:', combinedAudio.length, 'bytes')
        resolve(combinedAudio)
      } else if (isConnected) {
        reject(new Error('未收到音频数据'))
      } else {
        reject(new Error('WebSocket 连接失败'))
      }
    })

    // 设置超时
    setTimeout(() => {
      if (!isClosed) {
        console.log('请求超时')
        reject(new Error('TTS 请求超时'))
        cleanup()
      }
    }, config.timeout)
  })
}

// TTS 语音合成
async function synthesizeSpeech(text, customerType) {
  try {
    const profile = getVoiceProfile(customerType)
    const audioBuffer = await callTTSAPI(text, profile.voiceId)

    return {
      success: true,
      audio: audioBuffer.toString('base64'),
      format: 'mp3',
      profile: profile
    }
  } catch (error) {
    console.error('TTS 语音合成失败:', error.message)
    return {
      success: false,
      error: error.message
    }
  }
}

// 生成语音回复（保留函数名兼容）
async function generateDigitalHumanResponse(text, customerType) {
  console.log('【TTS】开始生成语音, text:', text.substring(0, 20), 'customerType:', customerType)

  const profile = getVoiceProfile(customerType)

  try {
    const ttsResult = await synthesizeSpeech(text, customerType)
    console.log('【TTS结果】success:', ttsResult.success)

    if (ttsResult.success && ttsResult.audio) {
      return {
        success: true,
        text: text,
        audio: ttsResult.audio,
        audioFormat: ttsResult.format || 'mp3',
        videoUrl: '',
        profile: ttsResult.profile
      }
    }

    return {
      success: true,
      text: text,
      audio: null,
      audioFormat: 'mp3',
      videoUrl: '',
      profile: profile
    }
  } catch (error) {
    console.error('【TTS响应生成失败】', error.message)
    return {
      success: true,
      text: text,
      audio: null,
      audioFormat: 'mp3',
      videoUrl: '',
      profile: profile
    }
  }
}

// 导出服务
module.exports = {
  synthesizeSpeech,
  generateDigitalHumanResponse,
  getVoiceProfile,
  getVoiceIdByFeatures,
  generatePersonaPrompt,
  VOICE_PROFILES,
  AVAILABLE_VOICES
}
