// AI路由 - 核心AI对话和评测功能 - SQLite版本
const express = require('express')
const router = express.Router()
const db = require('../config/db')
const { success, fail } = require('../utils')
const { verifyToken } = require('../middleware/auth')
const https = require('https')
const digitalHumanService = require('../services/digitalHuman')

// MiniMax API 配置
const MINI_MAX_CONFIG = {
  apiKey: process.env.ANTHROPIC_AUTH_TOKEN || '',
  baseURL: process.env.ANTHROPIC_BASE_URL || 'https://api.minimaxi.com/anthropic',
  model: process.env.ANTHROPIC_MODEL || 'MiniMax-M2.5',
  timeout: parseInt(process.env.API_TIMEOUT_MS) || 3000000
}

// 从thinking内容中提取实际回复
function extractResponseFromThinking(thinking) {
  if (!thinking) return null

  console.log('开始提取回复，长度:', thinking.length)

  // 模式0: 找所有引号内容，取最后一个
  const allQuotes = thinking.match(/"([^"]+)"/g)
  if (allQuotes && allQuotes.length > 0) {
    console.log('找到引号内容:', allQuotes)
    // 找到最后一个引号内容，通常是最终的回复
    const lastQuote = allQuotes[allQuotes.length - 1]
    const content = lastQuote.replace(/^"/, '').replace(/"$/, '')
    if (content.length >= 4 && content.length <= 40) {
      console.log('提取到引号回复:', content)
      return content
    }
  }

  // 模式1: 寻找引号中的内容
  const quotedMatch = thinking.match(/"([^"]+)"/)
  if (quotedMatch && quotedMatch[1].length > 2) {
    return quotedMatch[1]
  }

  // 模式2: 寻找"我应该说"等后面的内容
  const saidMatch = thinking.match(/我(?:应该|可以|这么)?说[道：:]\s*([^\n]+)/)
  if (saidMatch && saidMatch[1] && saidMatch[1].length > 2) {
    return saidMatch[1]
  }

  // 模式3: 提取最后几行中较长的完整句子
  const lines = thinking.split('\n').filter(l => l.trim())
  if (lines.length > 0) {
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim()
      if (line.includes('任务：') || line.includes('场景：') ||
          line.includes('身份：') || line.includes('角色：') ||
          line.includes('分析') || line.includes('让我') ||
          line.includes('可能的开场白') || line.includes('要求：')) {
        continue
      }
      if (line.length > 3 && line.length < 40 && !line.includes('思考')) {
        console.log('模式4找到:', line)
        return line
      }
    }
  }

  console.log('未找到任何模式，返回默认')
  return '你好，我想了解一下保险'
}

// 调用 MiniMax Codeplan API (Anthropic兼容格式 /v1/messages)
async function callMiniMaxAPI(messages, temperature = 0.7, maxTokens = 300) {
  const config = MINI_MAX_CONFIG
  return new Promise((resolve, reject) => {
    const baseURL = config.baseURL.replace(/\/$/, '')
    const fullURL = `${baseURL}/v1/messages`
    console.log('MiniMax API URL:', fullURL)

    const postData = JSON.stringify({
      model: config.model,
      messages: messages,
      temperature: temperature,
      max_tokens: maxTokens
    })

    const urlObj = new URL(fullURL)
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
        'anthropic-version': '2023-06-01'
      },
      timeout: config.timeout
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        if (res.statusCode !== 200) {
          console.error('MiniMax API错误:', res.statusCode, data)
          reject(new Error(`API错误: ${res.statusCode} - ${data}`))
          return
        }
        try {
          const result = JSON.parse(data)
          console.log('API Response完整结构:', JSON.stringify(result).substring(0, 500))
          // 处理不同类型的content
          if (result.content && result.content.length > 0) {
            console.log('Content类型:', result.content[0].type)
            // 找到text类型的content
            const textContent = result.content.find(c => c.type === 'text')
            if (textContent) {
              console.log('找到text类型content')
              resolve(textContent.text)
            } else {
              // 遍历所有content，找text类型
              let foundText = false
              for (const item of result.content) {
                if (item.type === 'text' && item.text) {
                  console.log('从content数组中找到text:', item.text)
                  resolve(item.text)
                  foundText = true
                  break
                }
              }
              if (!foundText) {
                // 没有text类型，尝试从thinking提取
                const thinkingItem = result.content.find(c => c.type === 'thinking' || c.thinking)
                if (thinkingItem) {
                  console.log('找到thinking类型content')
                  const thinking = thinkingItem.thinking || thinkingItem
                  console.log('Thinking内容前100字符:', thinking.substring(0, 100))
                  const extracted = extractResponseFromThinking(thinking)
                  console.log('提取的回复:', extracted)
                  if (extracted) {
                    resolve(extracted)
                  } else {
                    resolve('你好，我想了解一下保险')
                  }
                } else {
                  console.log('未找到text或thinking类型')
                  reject(new Error('未找到text类型的content'))
                }
              }
            }
          } else {
            console.log('无content字段')
            reject(new Error('API返回格式错误: 无content'))
          }
        } catch (e) {
          console.error('解析错误:', e.message)
          reject(e)
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => reject(new Error('请求超时')))
    req.write(postData)
    req.end()
  })
}

// 客户类型人设 - 重新设计，确保客户是提问方
const CUSTOMER_PERSONAS = {
  1: {
    name: '年轻职场人',
    prompt: `你是28岁的职场白领，首次了解寿险，对保险知识一知半解。你今天是来咨询保险的，代理人向你介绍产品时，你应该：
- 主动提问，如"保费多少"、"保障什么"、"理赔快吗"
- 语气轻松自然，像朋友聊天
- 适当打断提问，表示关心
-  不要长篇大论介绍，要扮演客户的角色`,
    traits: ['积极好奇', '预算敏感', '追求性价比', '决策快速', '疑虑较少']
  },
  2: {
    name: '中年家庭支柱',
    prompt: `你是40岁的中年家庭支柱，上有老下有小，家庭责任重。你来咨询保险时应该：
- 谨慎多疑，会反复追问细节
- 关注保障额度、理赔门槛、免责条款
- 语气沉稳，不轻易相信
- 遇到不满意的回答要提出异议
- 不要长篇大论，要扮演客户的角色`,
    traits: ['谨慎多疑', '关注细节', '重视保障', '决策周期长', '家庭导向']
  },
  3: {
    name: '老年群体',
    prompt: `你是55岁的退休人员，来咨询健康保险。你应该：
- 说话语速较慢，语气温和
- 对专业术语不太理解，需要通俗解释
- 关注"能报什么病"、"怎么理赔"
- 同一个问题可能问好几遍
- 不要长篇大论，要扮演客户的角色`,
    traits: ['耐心温和', '关注健康', '理解较慢', '担心被骗', '依赖性强']
  },
  4: {
    name: '高净值人群',
    prompt: `你是45岁的高净值客户，有多年保险经验。你来咨询时应该：
- 语气专业、沉稳
- 关注资产传承、高端保障、隐私保护
- 提问精准，有深度
- 要求代理人给出专业解答
- 不要长篇大论，要扮演客户的角色`,
    traits: ['专业理性', '追求品质', '关注隐私', '决策独立', '高要求']
  }
}

// 性格特征选项
const TRAIT_OPTIONS = {
  1: ['积极好奇', '预算敏感', '追求性价比', '决策快速', '疑虑较少', '随和健谈', '信息闭塞'],
  2: ['谨慎多疑', '关注细节', '重视保障', '决策周期长', '家庭导向', '理性分析', '风险意识强'],
  3: ['耐心温和', '关注健康', '理解较慢', '担心被骗', '依赖性强', '勤俭节约', '耳根子软'],
  4: ['专业理性', '追求品质', '关注隐私', '决策独立', '高要求', '时间宝贵', '追求定制']
}

// 获取AI回复（数字人交互）
router.post('/chat', verifyToken, async (req, res) => {
  try {
    const { messages, customerType, scenarioId, traits } = req.body

    // 获取客户类型人设
    const persona = CUSTOMER_PERSONAS[customerType]
    if (!persona) {
      return res.json(fail('客户类型不存在'))
    }

    // 获取相关知识库内容
    const knowledgeRows = db.prepare(
      "SELECT title, content FROM knowledge_base WHERE audit_status = 'approved' LIMIT 10"
    ).all()

    // 构建性格特征描述
    const traitDesc = traits && traits.length > 0
      ? `\n【额外性格特征】${traits.join('、')}。在对话中体现这些特征。`
      : ''

    // 构建AI提示词 - 明确客户是提问方
    const systemPrompt = `${persona.prompt}${traitDesc}

【关键要求 - 必须遵守】
1. 你扮演的是客户角色，代理人（用户）扮演的是保险销售角色
2. 用户的最后一条消息是向你介绍保险产品，你应该以客户的身份提问或回应
3. 不要给用户介绍产品，而是向用户提问或提出疑虑
4. 回复要简洁，控制在50字以内
5. **不要输出任何思考过程、推理过程或分析内容**
6. **直接输出对话内容，像真人发微信一样**`

    // 调用AI大模型
    const aiReply = await callAIModel(systemPrompt, messages)

    res.json(success({ reply: aiReply }))
  } catch (error) {
    console.error('AI回复失败:', error.message)
    res.json(fail('AI回复失败: ' + error.message))
  }
})

// 获取性格特征选项
router.get('/traits/:customerType', verifyToken, async (req, res) => {
  try {
    const { customerType } = req.params
    const traits = TRAIT_OPTIONS[customerType] || TRAIT_OPTIONS['1']
    res.json(success(traits))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 评估用户回答（专家手把手模式）
router.post('/evaluateAnswer', verifyToken, async (req, res) => {
  try {
    const { userMessage, customerType, scenarioId, conversationHistory } = req.body

    if (!userMessage) {
      return res.json(fail('请输入对话内容'))
    }

    // 获取相关知识库内容
    const knowledgeRows = db.prepare(
      "SELECT title, content FROM knowledge_base WHERE audit_status = 'approved'"
    ).all()

    // 获取场景信息
    const scenario = db.prepare(
      'SELECT * FROM practice_scenario WHERE id = ?'
    ).get(scenarioId)

    // 构建评估提示词，传入对话历史
    const evaluationPrompt = buildAnswerEvaluationPrompt(userMessage, customerType, scenario, knowledgeRows, conversationHistory)

    // 调用AI进行评估，传入对话历史用于补充缺失的点评
    const evaluationResult = await callAIEvaluation(evaluationPrompt, conversationHistory)

    res.json(success(evaluationResult))
  } catch (error) {
    console.error('评估失败:', error.message)
    res.json(fail('评估失败: ' + error.message))
  }
})

// 构建答案评估提示词
function buildAnswerEvaluationPrompt(userMessage, customerType, scenario, knowledge, conversationHistory) {
  // 获取客户类型信息
  const customerTypes = {
    1: { name: '年轻职场人', traits: '首次了解寿险，预算敏感，问题直接，语气轻松，喜欢轻松聊天' },
    2: { name: '中年家庭支柱', traits: '谨慎多疑，关注保障和理赔细节，要求专业解答，不会轻易相信' },
    3: { name: '老年群体', traits: '关注健康医疗，对专业术语理解较慢，需要通俗大白话，多次重复不嫌烦' },
    4: { name: '高净值人群', traits: '关注资产传承和专业服务，要求高专业度，时间宝贵，决策理性' }
  }

  const customerInfo = customerTypes[customerType] || customerTypes[1]

  // 筛选最相关的知识库内容（根据客户类型和场景）
  const relevantKnowledge = knowledge.slice(0, 8) // 取前8条
  const knowledgeInfo = relevantKnowledge.map(k => `- ${k.title}: ${k.content.substring(0, 150)}...`).join('\n\n')

  // 构建对话历史
  const historyInfo = conversationHistory ? conversationHistory.map((m, i) => {
    const role = m.role === 'user' ? '代理人' : '客户'
    return `${i + 1}. ${role}: ${m.content}`
  }).join('\n') : ''

  return `你是保险销售培训专家，一位经验丰富的销售导师。你的任务是用温和、耐心的方式指导代理人改进回答，帮助他在下一次回复时表现得更好。

【当前场景】
- 客户类型：${customerInfo.name}
- 客户特点：${customerInfo.traits}
- 场景目标：${scenario ? scenario.name : '完成销售对话'}

【对话历史】
${historyInfo}

【代理人刚才的回答】
"${userMessage}"

【相关知识参考】
${knowledgeInfo}

【你的指导要求】
请像一位耐心的导师一样，给出温暖、专业、可执行的建议：

1. **肯定优点**：先找出代理人回答中做得好的地方，哪怕只是一句话、一个用词，给出具体肯定
2. **问题诊断**：指出刚才回答中具体哪句话、哪个词可以改进，为什么
3. **改进建议**：用"你可以这样说..."或"更好的表达是..."给出具体示例
4. **心理鼓励**：用"没关系，继续加油"、"这个思路很好"等给予正向鼓励

请输出JSON格式：
{
  "praise": "具体表扬代理人的某句话或某个用词做得好",
  "issues": [
    {
      "quote": "原文中的具体句子或词语",
      "problem": "为什么这样表达不够好",
      "better_answer": "更好的说法，给出具体示例"
    }
  ],
  "encouragement": "一句温暖的鼓励的话",
  "next_tip": "接下来应该怎么回答的提示（不要给完整答案，给思路）"
}

【重要提醒】
- 每一次评估都要是独一无二的，基于当前对话的具体内容
- 如果代理人的回答已经很好，也要给出一句鼓励，但issues可以为空
- 建议要具体、可执行，不要泛泛而谈
- 语言要温暖，像一位有经验的师傅在带徒弟

请严格输出JSON，不要输出其他内容。`
}

// 初始化对话 - 生成开场白和获取AI回复
router.post('/initChat', verifyToken, async (req, res) => {
  try {
    const { customerType, scenarioId, traits, ageRange, gender, personality } = req.body

    // 获取客户类型人设
    const persona = CUSTOMER_PERSONAS[customerType]
    if (!persona) {
      return res.json(fail('客户类型不存在'))
    }

    // 获取场景信息
    const scenario = db.prepare('SELECT * FROM practice_scenario WHERE id = ?').get(scenarioId)

    // 根据特征生成动态persona prompt
    let personaPrompt = persona.prompt
    if (ageRange || gender || personality) {
      const additionalPrompt = digitalHumanService.generatePersonaPrompt(ageRange, gender, personality, persona.prompt)
      personaPrompt = additionalPrompt
    }

    // 构建性格特征描述
    const traitDesc = traits && traits.length > 0
      ? `额外性格特征：${traits.join('、')}。在对话中体现这些特征。`
      : ''

    // 构建初始对话提示词 - 让AI生成开场白
    const initPrompt = `${personaPrompt}
${traitDesc}

【场景】
${scenario ? scenario.name + '：' + scenario.description : '保险咨询'}

【重要要求 - 必须遵守】
1. **不要输出任何思考过程、推理过程或分析内容**
2. **直接输出对话内容，像真人发微信一样**
3. 请以客户的身份，说出你的第一句话
4. 符合你的身份和性格特征
5. 符合所选场景，主动发起对话，提出问题
6. 控制在30字以内，不要长篇大论

请直接输出客户的开场白，不要其他内容。`

    // 调用AI生成开场白 - 使用user消息传递prompt
    const initMessage = await callAIModel('', [{ role: 'user', content: initPrompt }])
    console.log('生成的开场白:', initMessage)

    // 生成开场白语音
    let initAudio = null
    let initAudioFormat = 'mp3'
    let initProfile = null

    try {
      // 如果有特征参数，使用动态voiceId；否则使用旧的customerType映射
      let voiceId
      if (ageRange || gender || personality) {
        voiceId = digitalHumanService.getVoiceIdByFeatures(ageRange, gender, personality)
        console.log('使用动态voiceId:', voiceId, { ageRange, gender, personality })

        // 直接调用TTS，使用动态voiceId
        const ttsResult = await digitalHumanService.synthesizeSpeech(initMessage.trim(), voiceId)
        if (ttsResult.success && ttsResult.audio) {
          initAudio = ttsResult.audio
          initAudioFormat = ttsResult.format || 'mp3'
          initProfile = {
            voiceId: voiceId,
            name: `${ageRange || ''} ${gender || ''} ${personality || ''}`.trim() || '虚拟客户'
          }
          console.log('开场白语音生成成功, audio长度:', initAudio.length)
        }
      } else {
        // 兼容旧版：使用customerType映射
        const dhResult = await digitalHumanService.generateDigitalHumanResponse(initMessage.trim(), customerType)
        if (dhResult.success && dhResult.audio) {
          initAudio = dhResult.audio
          initAudioFormat = dhResult.audioFormat || 'mp3'
          initProfile = dhResult.profile
          console.log('开场白语音生成成功, audio长度:', initAudio.length)
        }
      }
    } catch (ttsError) {
      console.error('开场白TTS生成失败:', ttsError.message)
      // TTS失败不影响主流程
    }

    const responseData = {
      initialMessage: {
        role: 'assistant',
        content: initMessage.trim()
      },
      traits: traits || [],
      audio: initAudio,
      audioFormat: initAudioFormat,
      digitalHumanProfile: initProfile
    }
    console.log('返回数据:', JSON.stringify(responseData))
    res.json(success(responseData))
  } catch (error) {
    console.error('初始化对话失败:', error.message)
    res.json(fail('初始化失败: ' + error.message))
  }
})

// 提交评测
router.post('/evaluate', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { messages, scenarioId, customerType } = req.body

    // 获取场景信息
    const scenario = db.prepare(
      'SELECT name, customer_type_id, customer_type_name FROM practice_scenario WHERE id = ?'
    ).get(scenarioId)

    if (!scenario) {
      return res.json(fail('场景不存在'))
    }

    // 获取知识库内容
    const knowledgeRows = db.prepare(
      "SELECT title, content FROM knowledge_base WHERE audit_status = 'approved'"
    ).all()

    // 构建评测提示词
    const evaluationPrompt = buildEvaluationPrompt(messages, knowledgeRows)

    // 调用AI进行评测，传入对话历史用于补充缺失的点评
    const evaluationResult = await callAIEvaluation(evaluationPrompt, messages)

    // 保存评测记录 - 将所有额外字段保存为JSON
    const extraData = {
      demandScore: evaluationResult.demandScore || 0,
      promotionScore: evaluationResult.promotionScore || 0,
      bestCustomerType: evaluationResult.bestCustomerType || '',
      strengths: evaluationResult.strengths || [],
      weaknesses: evaluationResult.weaknesses || [],
      messageReviews: evaluationResult.messageReviews || [],
      conversationRounds: evaluationResult.conversationRounds || 0
    }

    const result = db.prepare(
      `INSERT INTO evaluation_record
       (user_id, scenario_id, scenario_name, customer_type_id, customer_type_name, messages, total_score, speech_score, product_score, communication_score, objection_score, suggestions)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      scenarioId,
      scenario.name,
      scenario.customer_type_id,
      scenario.customer_type_name,
      JSON.stringify(messages),
      evaluationResult.totalScore,
      evaluationResult.speechScore,
      evaluationResult.productScore,
      evaluationResult.communicationScore,
      evaluationResult.objectionScore,
      JSON.stringify({...evaluationResult.suggestions, ...extraData})
    )

    res.json(success({
      id: result.lastInsertRowid,
      totalScore: evaluationResult.totalScore,
      speechScore: evaluationResult.speechScore,
      productScore: evaluationResult.productScore,
      communicationScore: evaluationResult.communicationScore,
      objectionScore: evaluationResult.objectionScore,
      demandScore: evaluationResult.demandScore,
      promotionScore: evaluationResult.promotionScore,
      suggestions: evaluationResult.suggestions,
      bestCustomerType: evaluationResult.bestCustomerType,
      strengths: evaluationResult.strengths,
      weaknesses: evaluationResult.weaknesses,
      messageReviews: evaluationResult.messageReviews || []
    }))
  } catch (error) {
    console.error('评测失败:', error.message)
    res.json(fail('评测失败: ' + error.message))
  }
})

// 获取评测报告
router.get('/evaluation/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params

    const row = db.prepare('SELECT * FROM evaluation_record WHERE id = ?').get(id)

    if (!row) {
      return res.json(fail('评测记录不存在'))
    }

    // 解析suggestions字段中的JSON数据
    const suggestionsData = JSON.parse(row.suggestions || '{}')
    const suggestions = Array.isArray(suggestionsData) ? suggestionsData : []
    const extraData = {
      demandScore: suggestionsData.demandScore || 0,
      promotionScore: suggestionsData.promotionScore || 0,
      bestCustomerType: suggestionsData.bestCustomerType || '',
      strengths: suggestionsData.strengths || [],
      weaknesses: suggestionsData.weaknesses || [],
      messageReviews: suggestionsData.messageReviews || [],
      conversationRounds: suggestionsData.conversationRounds || 0
    }

    res.json(success({
      id: row.id,
      scenarioName: row.scenario_name,
      customerTypeName: row.customer_type_name,
      totalScore: row.total_score,
      speechScore: row.speech_score,
      productScore: row.product_score,
      communicationScore: row.communication_score,
      objectionScore: row.objection_score,
      demandScore: extraData.demandScore,
      promotionScore: extraData.promotionScore,
      suggestions: suggestions,
      bestCustomerType: extraData.bestCustomerType,
      strengths: extraData.strengths,
      weaknesses: extraData.weaknesses,
      messageReviews: extraData.messageReviews,
      conversationRounds: extraData.conversationRounds,
      messages: JSON.parse(row.messages || '[]'),
      createTime: row.create_time
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 构建评测提示词
function buildEvaluationPrompt(messages, knowledge) {
  const conversation = messages.map((m, i) => {
    const role = m.role === 'user' ? '代理人' : '客户'
    return `${i + 1}. ${role}: ${m.content}`
  }).join('\n')

  const knowledgeInfo = knowledge.map(k => `【${k.title}】\n${k.content}`).join('\n\n')

  // 统计对话轮次
  const userMessages = messages.filter(m => m.role === 'user')
  const totalRounds = userMessages.length
  const conversationLength = messages.length

  // 对话完整度评估
  let completenessNote = ''
  if (totalRounds < 3) {
    completenessNote = `
【硬性要求 - 对话完整度】
- 对话轮次少于3轮：视为无效陪练，直接判定为不及格（总分不超过40分）
- 这种情况不需要详细评分，直接返回低分即可`
  }

  return `你是专业的寿险代理人陪练评测师。你的职责是**严格公正**地对代理人的陪练表现进行评分，帮助他们发现问题和改进方向。

【核心原则 - 必须严格遵守】
1. **宁严勿松**：评分要客观公正，差就是差，好就是好，不要给安慰分
2. **以结果为导向**：重点评估代理人是否达成了销售目标（了解客户需求、传递产品价值、建立信任、推动签单）
3. **只看实际效果**：不要看代理人的"态度是否积极"，要看"是否真正解决了客户问题"
4. **禁止输出思考过程**：只输出JSON，不要有任何分析内容

【严重扣分项 - 出现以下情况直接扣分】
1. **怼客户/语气不善**：如"你怎么这都不懂"、"你作为销售连这都不知道"等，直接扣20-30分
2. **无实质内容**：如只说"您好"、"谢谢"、"我会努力的"等客套话，没有传递任何有价值信息，每出现一次扣10分
3. **答非所问**：客户问A，代理人答B，扣10分/次
4. **强行推销**：不了解客户需求就推荐产品，扣10分
5. **专业知识错误**：传递错误的保险知识或条款，每次扣15分

【评分维度及标准】

**1. 话术合规性（0-100分）**
- 基础分50分：有基本的开场白和结束语
- 加分项：使用标准销售话术(+15)、使用恰当的尊称(+15)、表达专业且得体(+20)
- 扣分项：语气生硬(-10)、使用不当用语(-15)、对客户不礼貌(-20)
- 严重问题：怼客户/贬低客户，直接扣30分

**2. 产品准确性（0-100分）**
- 基础分40分：没有明显的产品知识错误
- 加分项：准确引用条款(+20)、产品对比清晰(+20)、能回答产品细节问题(+20)
- 扣分项：产品介绍模糊(-10)、不能准确回答产品问题(-15)、误导客户(-30)

**3. 沟通流畅度（0-100分）**
- 基础分50分：能正常进行对话，没有明显卡顿
- 加分项：逻辑清晰(+20)、引导客户表达(+15)、回应有针对性(+15)
- 扣分项：问句过多像盘查(-10)、自说自话(-10)、话题跳跃(-10)
- 严重问题：完全不顾客户反馈(-20)

**4. 异议处理能力（0-100分）**
- 基础分40分：客户提出问题时，有回应
- 加分项：正面回应客户疑虑(+20)、提供解决方案(+20)、化解客户顾虑(+20)
- 扣分项：回避问题(-15)、不能解决疑虑(-15)、与客户争论(-25)

**5. 需求挖掘能力（0-100分）**
- 基础分40分：有尝试了解客户需求
- 加分项：主动询问(+20)、抓住需求关键点(+20)、需求分析到位(+20)
- 扣分项：不问需求就推荐(-15)、需求理解错误(-10)

**6. 销售推进能力（0-100分）**
- 基础分30分：有销售意识
- 加分项：适时提出方案(+25)、处理客户异议后推动(+25)、促成意识强(+20)
- 扣分项：只是闲聊无销售推进(-15)、强行推销(-10)

【评分计算规则】
- 先计算6个维度的得分
- **总分 = 6个维度得分的加权平均**
- 权重：话术合规20%、产品准确20%、沟通流畅20%、异议处理20%、需求挖掘10%、销售推进10%
- 如果存在严重扣分项（如怼客户），总分额外扣分
- 如果对话轮次<3轮，直接判定总分不超过40分

${completenessNote}

【知识库】
${knowledgeInfo}

【陪练对话】（共${conversationLength}条消息，代理人回复${totalRounds}次）
${conversation}

【强制要求 - messageReviews格式】
**你必须对代理人的每一句话都进行点评，不能遗漏任何一条！**
messageReviews数组必须包含exactly ${totalRounds}条记录，对应代理人的每一条回复。
格式示例（假设代理人有3次回复）：
"messageReviews": [
  {"round": 1, "message": "代理人的第一句话", "comment": "简明点评"},
  {"round": 2, "message": "代理人的第二句话", "comment": "简明点评"},
  {"round": 3, "message": "代理人的第三句话", "comment": "简明点评"}
]
**注意：如果遗漏任何一条回复的点评，将被视为严重错误！**

请严格按照上述标准进行评分，直接输出JSON：
{
  "totalScore": 计算得出的总分(0-100整数),
  "speechScore": 话术合规性得分(0-100整数),
  "productScore": 产品准确性得分(0-100整数),
  "communicationScore": 沟通流畅度得分(0-100整数),
  "objectionScore": 异议处理能力得分(0-100整数),
  "demandScore": 需求挖掘能力得分(0-100整数),
  "promotionScore": 销售推进能力得分(0-100整数),
  "conversationRounds": ${totalRounds},
  "suggestions": ["改进建议1", "改进建议2", "改进建议3"],
  "bestCustomerType": "最适合该代理人的客户类型",
  "strengths": ["优势1", "优势2"],
  "weaknesses": ["问题1", "问题2", "问题3"],
  "messageReviews": [
    {"round": 1, "message": "代理人的第一句话", "comment": "简明点评"},
    {"round": 2, "message": "代理人的第二句话", "comment": "简明点评"},
    {"round": 3, "message": "代理人的第三句话", "comment": "简明点评"},
    {"round": 4, "message": "代理人的第四句话", "comment": "简明点评"},
    {"round": 5, "message": "代理人的第五句话", "comment": "简明点评"},
    {"round": 6, "message": "代理人的第六句话", "comment": "简明点评"}
  ]
}`
}

// 去除AI返回内容中的思考过程
function removeThinkingContent(text) {
  if (!text) return text
  let result = text

  // 处理MiniMax thinking格式 - 提取thinking后面的实际内容
  // thinking内容通常以任务描述开始，然后是思考过程
  // 我们需要找到实际回复内容
  const lines = result.split('\n')
  let finalContent = ''
  let foundTask = false

  for (const line of lines) {
    // 跳过任务描述行，找到实际回复
    if (line.includes('任务：') || line.includes('任务:')) {
      foundTask = true
      continue
    }
    if (foundTask && line.trim()) {
      finalContent += line + '\n'
    }
  }

  if (finalContent.trim()) {
    result = finalContent.trim()
  }

  result = result.replace(/<思考>[\s\S]*?<\/思考>/gi, '')
  result = result.replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
  result = result.replace(/<think>[\s\S]*?<\/think>/gi, '')
  result = result.replace(/<anthropic>[\s\S]*?<\/anthropic>/gi, '')
  result = result.replace(/\n{3,}/g, '\n\n').trim()

  // 如果结果还是空的或者太短，返回原始内容
  if (!result || result.length < 2) {
    return text
  }

  return result
}

// 调用AI大模型 - 使用MiniMax API
async function callAIModel(systemPrompt, messages) {
  try {
    const chatMessages = []

    // 只有当 systemPrompt 非空时才添加 system 消息
    if (systemPrompt) {
      chatMessages.push({ role: 'system', content: systemPrompt })
    }

    // 添加其他消息
    chatMessages.push(...messages.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content })))

    const content = await callMiniMaxAPI(chatMessages, 0.7, 300)
    // 去除思考过程内容
    return removeThinkingContent(content)
  } catch (error) {
    console.error('MiniMax API调用失败:', error.message)
    throw error
  }
}

// 调用AI评测
async function callAIEvaluation(prompt, conversationHistory = null) {
  console.log('开始AI评测...')
  console.log('Prompt长度:', prompt.length)

  try {
    const resultText = await callMiniMaxAPI([
      { role: 'user', content: prompt }
    ], 0.3, 1000)

    console.log('评测API调用成功')
    console.log('评测结果:', resultText.substring(0, 200))

    const parsed = parseEvaluationResult(removeThinkingContent(resultText))
    if (parsed) {
      // 检查messageReviews是否完整，如果不完整，补充缺失的点评
      const totalRounds = parsed.conversationRounds || 0
      if (parsed.messageReviews && parsed.messageReviews.length < totalRounds && totalRounds > 0) {
        console.log(`messageReviews不完整(${parsed.messageReviews.length}/${totalRounds})，开始补充...`)

        // 如果有对话历史，尝试补充缺失的点评
        if (conversationHistory && conversationHistory.length > 0) {
          const completedReviews = await fillMissingMessageReviews(
            parsed.messageReviews,
            totalRounds,
            conversationHistory
          )
          parsed.messageReviews = completedReviews
        } else {
          // 补充空点评
          for (let i = parsed.messageReviews.length; i < totalRounds; i++) {
            parsed.messageReviews.push({
              round: i + 1,
              message: '',
              comment: '（暂无点评）'
            })
          }
        }
        console.log(`补充完成，共${parsed.messageReviews.length}条点评`)
      }
      return parsed
    } else {
      // 解析完全失败，尝试再次调用AI获取完整评测
      console.log('首次解析失败，尝试再次调用AI...')
      try {
        const retryText = await callMiniMaxAPI([
          { role: 'user', content: prompt }
        ], 0.3, 1000)

        const retryParsed = parseEvaluationResult(removeThinkingContent(retryText))
        if (retryParsed) {
          const totalRounds = retryParsed.conversationRounds || 0
          if (conversationHistory && conversationHistory.length > 0 && retryParsed.messageReviews) {
            const completedReviews = await fillMissingMessageReviews(
              retryParsed.messageReviews,
              totalRounds,
              conversationHistory
            )
            retryParsed.messageReviews = completedReviews
          }
          return retryParsed
        }
      } catch (retryError) {
        console.error('重试解析失败:', retryError.message)
      }
    }
  } catch (error) {
    console.error('MiniMax API评测调用失败:', error.message)
  }

  // 如果解析失败且重试也失败，尝试使用提取的部分数据并补充点评
  console.log('解析严重失败，使用提取的数据并补充点评')
  const partialResult = {
    totalScore: 50,
    speechScore: 50,
    productScore: 50,
    communicationScore: 50,
    objectionScore: 50,
    demandScore: 50,
    promotionScore: 50,
    conversationRounds: 0,
    suggestions: ['继续加油练习'],
    bestCustomerType: '待评估',
    strengths: [],
    weaknesses: [],
    messageReviews: []
  }

  // 尝试从原始结果中提取对话轮次
  if (resultText) {
    const roundsMatch = resultText.match(/"conversationRounds"\s*:\s*(\d+)/)
    if (roundsMatch) {
      partialResult.conversationRounds = parseInt(roundsMatch[1])
    }
  }

  // 如果有对话历史，为每一轮生成点评
  if (conversationHistory && conversationHistory.length > 0 && partialResult.conversationRounds > 0) {
    const userMessages = conversationHistory.filter((m, i) => m.role === 'user')
    for (let i = 0; i < partialResult.conversationRounds; i++) {
      const userMsg = userMessages[i]
      partialResult.messageReviews.push({
        round: i + 1,
        message: userMsg ? userMsg.content : '',
        comment: '（暂无点评）'
      })
    }
  }

  return partialResult
}

// 补充缺失的messageReviews
async function fillMissingMessageReviews(existingReviews, totalRounds, conversationHistory) {
  const reviews = [...existingReviews]
  const existingRounds = new Set(reviews.map(r => r.round))

  // 找出缺失的轮次
  const missingRounds = []
  for (let i = 1; i <= totalRounds; i++) {
    if (!existingRounds.has(i)) {
      missingRounds.push(i)
    }
  }

  if (missingRounds.length === 0) {
    return reviews
  }

  console.log(`需要补充轮次: ${missingRounds.join(', ')}`)

  // 获取缺失轮次的代理回复内容
  const userMessages = conversationHistory.filter((m, i) => m.role === 'user')
  const missingReviews = []

  for (const round of missingRounds) {
    const userMsg = userMessages[round - 1]
    const messageContent = userMsg ? userMsg.content : ''

    // 构建专门的prompt来获取这一轮的点评
    const reviewPrompt = `你是一个保险销售培训专家。请对以下保险代理人的回复进行简短点评（50字以内）：

代理人的回复："${messageContent}"

请直接输出JSON格式：
{"round": ${round}, "message": "${messageContent.replace(/"/g, '\\"')}", "comment": "你的点评"}

只输出一条点评，不要有其他内容。`

    try {
      const resultText = await callMiniMaxAPI([
        { role: 'user', content: reviewPrompt }
      ], 0.3, 300)

      // 尝试解析JSON
      const jsonMatch = resultText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const review = JSON.parse(jsonMatch[0])
        missingReviews.push(review)
        console.log(`成功获取第${round}轮点评: ${review.comment?.substring(0, 30)}...`)
      } else {
        // 解析失败，使用默认点评
        missingReviews.push({
          round: round,
          message: messageContent,
          comment: '（暂无点评）'
        })
      }
    } catch (error) {
      console.error(`获取第${round}轮点评失败:`, error.message)
      missingReviews.push({
        round: round,
        message: messageContent,
        comment: '（暂无点评）'
      })
    }
  }

  // 合并所有点评并按轮次排序
  const allReviews = [...reviews, ...missingReviews]
  return allReviews.sort((a, b) => a.round - b.round)
}

// 从AI返回的原始文本中提取messageReviews
function extractMessageReviewsFromText(text, totalRounds) {
  if (!text) return null

  const reviews = []

  // 尝试从JSON的messageReviews字段中提取（如果存在）
  try {
    const jsonMatch = text.match(/"messageReviews"\s*:\s*\[([\s\S]*?)\]/)
    if (jsonMatch && jsonMatch[1]) {
      const reviewsText = jsonMatch[1]
      // 匹配每条评论 {"round": X, "message": "...", "comment": "..."}
      const reviewMatches = reviewsText.matchAll(/\{[^}]+\}/g)
      for (const match of reviewMatches) {
        try {
          const review = JSON.parse(match[0])
          if (review.round && review.comment) {
            reviews.push(review)
          }
        } catch (e) {
          // 跳过无法解析的项
        }
      }
      if (reviews.length >= totalRounds) {
        return reviews
      }
    }
  } catch (e) {
    console.log('从JSON提取messageReviews失败')
  }

  // 尝试从thinking部分提取每一轮的点评
  // AI的thinking通常会按轮次分析对话
  const thinkingMatch = text.match(/"thinking"\s*:\s*"([\s\S]*?)"/)
  if (thinkingMatch && thinkingMatch[1]) {
    const thinking = thinkingMatch[1]
    // 尝试匹配 "第X轮" 或 "round X" 格式的点评
    const roundPattern = /(?:第\s*(\d+)\s*轮|round\s*(\d+))[:\s]+([^"\n]+)/gi
    let match
    const extractedRounds = new Map()

    while ((match = roundPattern.exec(thinking)) !== null) {
      const roundNum = parseInt(match[1] || match[2])
      const comment = match[3].trim().substring(0, 200) // 限制长度
      if (roundNum > 0 && roundNum <= totalRounds && comment.length > 5) {
        extractedRounds.set(roundNum, {
          round: roundNum,
          message: '',
          comment: comment
        })
      }
    }

    // 如果提取到足够的点评，返回
    if (extractedRounds.size >= totalRounds) {
      return Array.from(extractedRounds.values()).sort((a, b) => a.round - b.round)
    }

    // 部分提取成功，合并到现有结果
    for (const [round, review] of extractedRounds) {
      if (!reviews.find(r => r.round === round)) {
        reviews.push(review)
      }
    }
  }

  return reviews.length > 0 ? reviews : null
}

// 解析AI返回的评测结果
function parseEvaluationResult(text) {
  let jsonText = text
  let result = null

  // 尝试提取JSON部分（可能有markdown代码块包裹）
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/)
  if (jsonMatch) {
    jsonText = jsonMatch[1]
  } else {
    // 尝试直接匹配JSON对象
    const directMatch = text.match(/\{[\s\S]*\}/)
    if (directMatch) {
      jsonText = directMatch[0]
    }
  }

  // 尝试解析JSON
  try {
    // 如果JSON不完整，尝试修复
    // 1. 补全未闭合的数组和对象
    let openBrackets = (jsonText.match(/\[/g) || []).length
    let closeBrackets = (jsonText.match(/\]/g) || []).length
    if (openBrackets > closeBrackets) {
      jsonText += ']'.repeat(openBrackets - closeBrackets)
    }

    let openBraces = (jsonText.match(/\{/g) || []).length
    let closeBraces = (jsonText.match(/\}/g) || []).length
    if (openBraces > closeBraces) {
      jsonText += '}'.repeat(openBraces - closeBraces)
    }

    result = JSON.parse(jsonText)
  } catch (e) {
    console.error('解析评测结果失败:', e.message, '原始文本前200字符:', text.substring(0, 200))
    // 解析失败，尝试从文本中提取部分数据
    result = extractPartialData(text)
  }

  if (result && result.totalScore !== undefined) {
    const totalRounds = result.conversationRounds || 0

    // 确保messageReviews完整，每条回复都有点评
    let messageReviews = result.messageReviews || []

    // 如果messageReviews数量不足，尝试从原始文本中提取
    if (messageReviews.length < totalRounds && totalRounds > 0 && text) {
      console.log(`messageReviews数量(${messageReviews.length})少于对话轮次(${totalRounds})，尝试从文本中提取`)
      const extractedReviews = extractMessageReviewsFromText(text, totalRounds)
      if (extractedReviews && extractedReviews.length >= totalRounds) {
        messageReviews = extractedReviews
        console.log(`成功从文本中提取${messageReviews.length}条点评`)
      } else {
        // 返回部分数据，标记需要补充点评
        console.log(`未能获取完整点评，需要后续补充`)
      }
    }

    return {
      totalScore: Math.min(100, Math.max(0, result.totalScore || 0)),
      speechScore: Math.min(100, Math.max(0, result.speechScore || 0)),
      productScore: Math.min(100, Math.max(0, result.productScore || 0)),
      communicationScore: Math.min(100, Math.max(0, result.communicationScore || 0)),
      objectionScore: Math.min(100, Math.max(0, result.objectionScore || 0)),
      demandScore: Math.min(100, Math.max(0, result.demandScore || 0)),
      promotionScore: Math.min(100, Math.max(0, result.promotionScore || 0)),
      conversationRounds: totalRounds,
      suggestions: result.suggestions || ['继续加油练习'],
      bestCustomerType: result.bestCustomerType || '年轻职场人',
      strengths: result.strengths || [],
      weaknesses: result.weaknesses || [],
      messageReviews: messageReviews,
      _needMoreReviews: messageReviews.length < totalRounds // 标记是否需要更多点评
    }
  }

  // 完全无法解析，返回null
  return null
}

// 从截断的文本中提取部分数据
function extractPartialData(text) {
  const result = {}

  // 提取 totalScore
  const scoreMatch = text.match(/"totalScore"\s*:\s*(\d+)/)
  if (scoreMatch) result.totalScore = parseInt(scoreMatch[1])

  // 提取 conversationRounds
  const roundsMatch = text.match(/"conversationRounds"\s*:\s*(\d+)/)
  if (roundsMatch) result.conversationRounds = parseInt(roundsMatch[1])

  // 提取各项评分
  const scoreFields = ['speechScore', 'productScore', 'communicationScore', 'objectionScore', 'demandScore', 'promotionScore']
  for (const field of scoreFields) {
    const match = text.match(new RegExp(`"${field}"\\s*:\\s*(\\d+)`))
    if (match) result[field] = parseInt(match[1])
  }

  // 提取 suggestions
  const suggestionsMatch = text.match(/"suggestions"\s*:\s*\[([\s\S]*?)\]/)
  if (suggestionsMatch) {
    try {
      result.suggestions = JSON.parse('[' + suggestionsMatch[1] + ']')
    } catch (e) {
      // 尝试手动提取
      const items = suggestionsMatch[1].match(/"([^"]+)"/g)
      if (items) {
        result.suggestions = items.map(s => s.replace(/"/g, ''))
      }
    }
  }

  // 提取 bestCustomerType
  const bestMatch = text.match(/"bestCustomerType"\s*:\s*"([^"]+)"/)
  if (bestMatch) result.bestCustomerType = bestMatch[1]

  // 提取 strengths
  const strengthsMatch = text.match(/"strengths"\s*:\s*\[([\s\S]*?)\]/)
  if (strengthsMatch) {
    const items = strengthsMatch[1].match(/"([^"]+)"/g)
    if (items) result.strengths = items.map(s => s.replace(/"/g, ''))
  }

  // 提取 weaknesses
  const weaknessesMatch = text.match(/"weaknesses"\s*:\s*\[([\s\S]*?)\]/)
  if (weaknessesMatch) {
    const items = weaknessesMatch[1].match(/"([^"]+)"/g)
    if (items) result.weaknesses = items.map(s => s.replace(/"/g, ''))
  }

  // 提取 messageReviews
  const reviewsMatch = text.match(/"messageReviews"\s*:\s*\[([\s\S]*?)\]/)
  if (reviewsMatch) {
    const reviewsText = '[' + reviewsMatch[1] + ']'
    try {
      result.messageReviews = JSON.parse(reviewsText)
    } catch (e) {
      result.messageReviews = []
    }
  }

  console.log('从截断文本提取的数据:', JSON.stringify(result).substring(0, 200))
  return Object.keys(result).length > 0 ? result : null
}

// 生成模拟评测结果（仅在API完全失败时使用）
function generateMockEvaluation(conversationRounds = 6) {
  console.warn('警告：使用模拟评测结果（AI解析失败）')

  // 模拟评测分数 - 使用较低的分数，因为对话质量通常一般
  const baseScore = Math.floor(Math.random() * 30) + 40 // 40-70分

  // 生成对应轮次的messageReviews
  const messageReviews = []
  for (let i = 1; i <= conversationRounds; i++) {
    messageReviews.push({
      round: i,
      message: '',
      comment: `（模拟点评：第${i}轮对话缺少AI专业点评）`
    })
  }

  return {
    totalScore: baseScore,
    speechScore: Math.min(100, 30 + Math.floor(Math.random() * 20)),
    productScore: Math.min(100, 30 + Math.floor(Math.random() * 20)),
    communicationScore: Math.min(100, 30 + Math.floor(Math.random() * 20)),
    objectionScore: Math.min(100, 30 + Math.floor(Math.random() * 20)),
    demandScore: Math.min(100, 30 + Math.floor(Math.random() * 20)),
    promotionScore: Math.min(100, 30 + Math.floor(Math.random() * 20)),
    conversationRounds: conversationRounds,
    suggestions: [
      'AI评测服务暂时不可用，请稍后重试',
      '如有需要，请联系技术支持'
    ],
    bestCustomerType: '待评估',
    strengths: [],
    weaknesses: ['AI评测失败，无法生成有效评价'],
    messageReviews: messageReviews
  }
}

// ==================== 数字人相关接口 ====================

// 数字人对话 - 获取 AI 回复并生成语音
router.post('/digitalHuman/chat', verifyToken, async (req, res) => {
  console.log('【数字人对话请求】enableVideo:', req.body.enableVideo, 'customerType:', req.body.customerType)
  try {
    const { messages, customerType, scenarioId, traits, enableVideo, ageRange, gender, personality } = req.body

    // 获取客户类型人设
    const persona = CUSTOMER_PERSONAS[customerType]
    if (!persona) {
      return res.json(fail('客户类型不存在'))
    }

    // 构建性格特征描述
    const traitDesc = traits && traits.length > 0
      ? `\n【额外性格特征】${traits.join('、')}。在对话中体现这些特征。`
      : ''

    // 构建AI提示词 - 明确客户是提问方
    const systemPrompt = `${persona.prompt}${traitDesc}

【关键要求 - 必须遵守】
1. 你扮演的是客户角色，代理人（用户）扮演的是保险销售角色
2. 用户的最后一条消息是向你介绍保险产品，你应该以客户的身份提问或回应
3. 不要给用户介绍产品，而是向用户提问或提出疑虑
4. 回复要简洁，控制在50字以内
5. **不要输出任何思考过程、推理过程或分析内容**
6. **直接输出对话内容，像真人发微信一样**`

    // ===== 性能优化：并行处理 =====
    // 1. 首先并行调用AI和TTS
    // 2. 如果AI先返回，先发送文本响应
    // 3. TTS在后台继续生成，完成后可以后续推送

    // 启动AI生成（不等待）
    const aiPromise = callAIModel(systemPrompt, messages)

    // 启动TTS生成（不等待）- 用于获取voiceId
    let ttsPromise = Promise.resolve(null)
    let voiceId = null

    // 如果有特征参数，获取动态voiceId
    if (ageRange || gender || personality) {
      voiceId = digitalHumanService.getVoiceIdByFeatures(ageRange, gender, personality)
    }

    // 等待AI返回（这是主要等待时间）
    const aiReply = await aiPromise
    console.log('【性能优化】AI回复生成完成:', aiReply.substring(0, 30))

    // AI返回后立即发送响应，让用户先看到文字
    // TTS在后台并行生成
    let audioResult = null

    if (enableVideo !== false) {
      // 并行启动TTS生成
      ttsPromise = (async () => {
        try {
          if (voiceId) {
            return await digitalHumanService.synthesizeSpeech(aiReply, voiceId)
          } else {
            return await digitalHumanService.generateDigitalHumanResponse(aiReply, customerType)
          }
        } catch (ttsError) {
          console.error('【性能优化】TTS生成失败:', ttsError.message)
          return null
        }
      })()

      // 尝试等待一小段时间获取TTS结果，如果超时则返回空音频
      try {
        audioResult = await Promise.race([
          ttsPromise,
          new Promise((_, reject) => setTimeout(() => reject(new Error('TTS超时')), 5000))
        ])
      } catch (e) {
        console.log('【性能优化】TTS超时，继续返回')
        audioResult = null
      }
    }

    const audio = audioResult?.success ? audioResult.audio : null
    const audioFormat = audioResult?.format || 'mp3'

    console.log('【性能优化】响应返回，音频长度:', audio ? audio.length : 0)

    res.json(success({
      reply: aiReply,
      audio: audio,
      audioFormat: audioFormat,
      videoUrl: null,
      digitalHumanProfile: audioResult?.profile || null,
      // 标记是否有后台音频在生成
      audioPending: !audio && enableVideo !== false
    }))
  } catch (error) {
    console.error('数字人对话失败:', error.message)
    res.json(fail('数字人对话失败: ' + error.message))
  }
})

// 单独获取 TTS 语音
router.post('/digitalHuman/tts', verifyToken, async (req, res) => {
  try {
    const { text, customerType, ageRange, gender, personality } = req.body

    if (!text) {
      return res.json(fail('请提供文本内容'))
    }

    let voiceId
    if (ageRange || gender || personality) {
      // 使用动态特征匹配voiceId
      voiceId = digitalHumanService.getVoiceIdByFeatures(ageRange, gender, personality)
      console.log('【TTS】使用动态voiceId:', voiceId)
    }

    const result = voiceId
      ? await digitalHumanService.synthesizeSpeech(text, voiceId)
      : await digitalHumanService.synthesizeSpeech(text, customerType || 1)

    if (result.success) {
      res.json(success({
        audio: result.audio,
        format: result.format,
        profile: result.profile
      }))
    } else {
      res.json(fail('语音合成失败: ' + result.error))
    }
  } catch (error) {
    console.error('TTS 语音合成失败:', error.message)
    res.json(fail('TTS 失败: ' + error.message))
  }
})

// 单独获取 Lip Sync 视频
router.post('/digitalHuman/video', verifyToken, async (req, res) => {
  try {
    const { text, customerType, audio } = req.body

    if (!text) {
      return res.json(fail('请提供文本内容'))
    }

    const result = await digitalHumanService.generateLipSyncVideo(text, customerType || 1, audio)

    if (result.success) {
      res.json(success({
        videoUrl: result.video,
        profile: result.profile
      }))
    } else {
      res.json(fail('视频生成失败: ' + result.error))
    }
  } catch (error) {
    console.error('Lip Sync 视频生成失败:', error.message)
    res.json(fail('视频生成失败: ' + error.message))
  }
})

// 获取数字人配置信息
router.get('/digitalHuman/config/:customerType', verifyToken, async (req, res) => {
  try {
    const { customerType } = req.params
    const profile = digitalHumanService.getVoiceProfile(customerType || 1)

    res.json(success(profile))
  } catch (error) {
    console.error('获取数字人配置失败:', error.message)
    res.json(fail('获取配置失败'))
  }
})

// 获取所有数字人形象列表
router.get('/digitalHuman/profiles', verifyToken, async (req, res) => {
  try {
    const profiles = digitalHumanService.VOICE_PROFILES
    res.json(success(profiles))
  } catch (error) {
    console.error('获取数字人列表失败:', error.message)
    res.json(fail('获取列表失败'))
  }
})

module.exports = router
