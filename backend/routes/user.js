// 用户路由 - SQLite版本
const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const db = require('../config/db')
const { success, fail } = require('../utils')
const { verifyToken } = require('../middleware/auth')
const { openai, AI_CONFIG } = require('../config/openai')

// 去除思考过程内容
function removeThinkingContent(text) {
  if (!text) return text
  let result = text
  // 去除各种格式的思考标签
  result = result.replace(/<思考>[\s\S]*?<\/思考>/gi, '')
  result = result.replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
  result = result.replace(/<think>[\s\S]*?<\/think>/gi, '')
  result = result.replace(/<anthropic>[\s\S]*?<\/anthropic>/gi, '')
  result = result.replace(/\n{3,}/g, '\n\n').trim()
  return result
}

// 获取用户信息
router.get('/info', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id

    const user = db.prepare(
      'SELECT id, phone, name, employee_id, role, status, last_login_time, create_time FROM sys_user WHERE id = ?'
    ).get(userId)

    if (!user) {
      return res.json(fail('用户不存在'))
    }

    res.json(success(user))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 修改密码
router.post('/updatePassword', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { oldPassword, newPassword } = req.body

    if (!oldPassword || !newPassword) {
      return res.json(fail('参数不完整'))
    }

    // 获取用户
    const user = db.prepare('SELECT password FROM sys_user WHERE id = ?').get(userId)

    if (!user) {
      return res.json(fail('用户不存在'))
    }

    // 验证旧密码
    const isMatch = await bcrypt.compare(oldPassword, user.password)
    if (!isMatch) {
      return res.json(fail('原密码错误'))
    }

    // 更新密码
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    db.prepare('UPDATE sys_user SET password = ? WHERE id = ?').run(hashedPassword, userId)

    res.json(success(null, '修改成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('修改失败'))
  }
})

// 获取评测历史记录
router.get('/evaluationHistory', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { page = 1, pageSize = 10 } = req.query

    const offset = (parseInt(page) - 1) * parseInt(pageSize)

    const records = db.prepare(
      `SELECT id, scenario_name, customer_type_name, total_score as score, create_time
       FROM evaluation_record
       WHERE user_id = ?
       ORDER BY create_time DESC
       LIMIT ? OFFSET ?`
    ).all(userId, parseInt(pageSize), offset)

    const formattedRecords = records.map(row => ({
      id: row.id,
      scenarioName: row.scenario_name,
      customerTypeName: row.customer_type_name,
      score: row.score,
      createTime: row.create_time
    }))

    res.json(success({ records: formattedRecords }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 获取成长分析数据（每次重新分析）
router.get('/growthAnalysis', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id

    // 获取全量历史数据
    const allRecords = db.prepare(
      `SELECT id, scenario_name, customer_type_name, total_score, speech_score, product_score,
              communication_score, objection_score, create_time
       FROM evaluation_record
       WHERE user_id = ?
       ORDER BY create_time DESC`
    ).all(userId)

    if (allRecords.length === 0) {
      return res.json(fail('暂无评测数据，无法进行分析'))
    }

    // 获取近期数据（最近7天）
    const recentDate = new Date()
    recentDate.setDate(recentDate.getDate() - 7)
    const recentRecords = allRecords.filter(r => new Date(r.create_time) >= recentDate)

    // 获取最近30条记录用于详细分析
    const recentLimitRecords = allRecords.slice(0, 30)

    // 构建分析数据
    const allScores = allRecords.map(r => r.total_score)
    const recentScores = recentRecords.map(r => r.total_score)

    // 计算各项能力平均值
    const calcAvg = (records, field) => {
      if (records.length === 0) return 0
      const sum = records.reduce((acc, r) => acc + (r[field] || 0), 0)
      return Math.round(sum / records.length * 10) / 10
    }

    const avgScores = {
      speech: calcAvg(allRecords, 'speech_score'),
      product: calcAvg(allRecords, 'product_score'),
      communication: calcAvg(allRecords, 'communication_score'),
      objection: calcAvg(allRecords, 'objection_score')
    }

    // 客户类型分布
    const customerTypeCount = {}
    allRecords.forEach(r => {
      const type = r.customer_type_name || '未知'
      customerTypeCount[type] = (customerTypeCount[type] || 0) + 1
    })
    const customerTypeDist = Object.entries(customerTypeCount)
      .map(([type, count]) => ({ type, count, percent: Math.round(count / allRecords.length * 100) }))
      .sort((a, b) => b.count - a.count)

    // 构建成长曲线数据（按月）
    const monthlyScores = {}
    allRecords.forEach(r => {
      const month = r.create_time.slice(0, 7)
      if (!monthlyScores[month]) {
        monthlyScores[month] = { total: 0, count: 0 }
      }
      monthlyScores[month].total += r.total_score
      monthlyScores[month].count += 1
    })
    const growthCurve = Object.entries(monthlyScores)
      .map(([month, data]) => ({
        month,
        avgScore: Math.round(data.total / data.count)
      }))
      .slice(-6)

    // 生成AI分析
    const analysisPrompt = `
你是专业的寿险代理人能力分析师。基于以下数据，请分析代理人的综合能力。

【全量数据统计】
- 总评测次数：${allRecords.length}
- 近期（7天内）评测次数：${recentRecords.length}
- 总体平均分：${Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)}
- 近期平均分：${recentRecords.length > 0 ? Math.round(recentScores.reduce((a, b) => a + b, 0) / recentRecords.length) : '无'}

【各项能力平均分】
- 话术合规性：${avgScores.speech}
- 产品准确性：${avgScores.product}
- 沟通流畅度：${avgScores.communication}
- 异议处理：${avgScores.objection}

【客户类型分布】
${customerTypeDist.map(c => `- ${c.type}: ${c.count}次 (${c.percent}%)`).join('\n')}

【成长曲线】
${growthCurve.map(g => `- ${g.month}: 平均${g.avgScore}分`).join('\n')}

请输出以下JSON格式的分析结果：
{
  "overallScore": 综合能力评分(0-100),
  "summary": "综合能力概述（50字以内）",
  "strengths": ["优势1", "优势2", "优势3"],
  "weaknesses": ["待提升1", "待提升2"],
  "customerPreference": "服务人群偏好分析结论",
  "abilityPreference": "能力特长分析结论",
  "growthTrend": "成长趋势分析结论",
  "deviationAnalysis": "能力偏离度分析（与行业平均水平的对比）",
  "suggestions": ["建议1", "建议2"]
}`

    let aiAnalysis = null
    try {
      const response = await openai.chat.completions.create({
        model: AI_CONFIG.model,
        messages: [{ role: 'user', content: analysisPrompt }],
        temperature: 0.3,
        max_tokens: 800,
        thinking: { effort: "none" }
      })
      const content = removeThinkingContent(response.choices[0].message.content)

      // 解析JSON
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        aiAnalysis = JSON.parse(jsonMatch[0])
      }
    } catch (e) {
      console.error('AI分析失败:', e.message)
    }

    // 如果AI分析失败，使用默认数据
    if (!aiAnalysis) {
      const overallAvg = Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
      aiAnalysis = {
        overallScore: overallAvg,
        summary: `您在寿险陪练中表现${overallAvg >= 80 ? '优秀' : overallAvg >= 60 ? '良好' : '有提升空间'}，共完成${allRecords.length}次评测。`,
        strengths: ['沟通态度积极', '产品知识掌握较好', '服务意识强'],
        weaknesses: ['需要加强需求挖掘', '销售推进可以更果断'],
        customerPreference: `您最常服务的客户类型是${customerTypeDist[0]?.type || '未知'}，占比${customerTypeDist[0]?.percent || 0}%`,
        abilityPreference: `您的话术合规性(${avgScores.speech}分)和产品准确性(${avgScores.product}分)表现较好`,
        growthTrend: growthCurve.length > 1 ? `您的能力呈${growthCurve[growthCurve.length-1].avgScore > growthCurve[0].avgScore ? '上升' : '稳定'}趋势` : '数据不足，无法判断趋势',
        deviationAnalysis: '基于现有数据，您在各维度的表现与行业平均水平相当',
        suggestions: ['建议继续加强异议处理能力的练习', '可以尝试服务不同类型的客户']
      }
    }

    // 保存分析结果（每次分析都创建新记录，保留历史）
    db.prepare(
      `INSERT INTO user_growth_analysis (user_id, analysis_date, analysis_result)
       VALUES (?, datetime('now'), ?)`
    ).run(userId, JSON.stringify(aiAnalysis))

    res.json(success({
      ...aiAnalysis,
      stats: {
        totalCount: allRecords.length,
        recentCount: recentRecords.length,
        avgScore: Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length),
        recentAvgScore: recentRecords.length > 0 ? Math.round(recentScores.reduce((a, b) => a + b, 0) / recentRecords.length) : null
      },
      customerTypeDistribution: customerTypeDist,
      growthCurve: growthCurve,
      abilityScores: avgScores,
      analysisDate: new Date().toISOString()
    }))
  } catch (error) {
    console.error('成长分析失败:', error)
    res.json(fail('分析失败'))
  }
})

// 获取成长分析历史记录
router.get('/growthAnalysis/history', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id
    const limit = parseInt(req.query.limit) || 10
    const offset = parseInt(req.query.offset) || 0

    // 获取历史记录列表
    const records = db.prepare(
      `SELECT id, analysis_date, analysis_result, create_time
       FROM user_growth_analysis
       WHERE user_id = ?
       ORDER BY analysis_date DESC
       LIMIT ? OFFSET ?`
    ).all(userId, limit, offset)

    // 获取总数
    const total = db.prepare(
      `SELECT COUNT(*) as count FROM user_growth_analysis WHERE user_id = ?`
    ).get(userId)

    // 解析每个记录的分析结果
    const historyList = records.map(r => {
      const analysis = JSON.parse(r.analysis_result)
      return {
        id: r.id,
        analysisDate: r.analysis_date,
        overallScore: analysis.overallScore,
        summary: analysis.summary,
        stats: analysis.stats,
        abilityScores: analysis.abilityScores,
        strengths: analysis.strengths,
        weaknesses: analysis.weaknesses,
        suggestions: analysis.suggestions,
        createTime: r.create_time
      }
    })

    res.json(success({
      list: historyList,
      total: total.count,
      hasMore: offset + records.length < total.count
    }))
  } catch (error) {
    console.error('获取历史记录失败:', error)
    res.json(fail('获取历史记录失败'))
  }
})

// 对比两次分析结果
router.get('/growthAnalysis/compare', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id
    const { currentId, previousId } = req.query

    if (!currentId || !previousId) {
      return res.json(fail('缺少对比参数'))
    }

    // 获取当前分析记录
    const currentRecord = db.prepare(
      `SELECT * FROM user_growth_analysis WHERE id = ? AND user_id = ?`
    ).get(currentId, userId)

    // 获取上次分析记录
    const previousRecord = db.prepare(
      `SELECT * FROM user_growth_analysis WHERE id = ? AND user_id = ?`
    ).get(previousId, userId)

    if (!currentRecord || !previousRecord) {
      return res.json(fail('找不到对应的分析记录'))
    }

    const current = JSON.parse(currentRecord.analysis_result)
    const previous = JSON.parse(previousRecord.analysis_result)

    // 计算各项能力的变化
    const compareAbility = (currentScore, previousScore, fieldName) => {
      const diff = currentScore - previousScore
      let trend = 'stable'
      if (diff > 2) trend = 'up'
      else if (diff < -2) trend = 'down'

      return {
        field: fieldName,
        current: currentScore,
        previous: previousScore,
        diff: diff,
        trend: trend,
        changeText: diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)
      }
    }

    // 计算综合评分变化
    const overallDiff = current.overallScore - previous.overallScore

    // 对比四项能力
    const abilityChanges = [
      compareAbility(current.abilityScores?.speech || current.overallScore * 0.9,
                     previous.abilityScores?.speech || previous.overallScore * 0.9, 'speech'),
      compareAbility(current.abilityScores?.product || current.overallScore * 0.85,
                     previous.abilityScores?.product || previous.overallScore * 0.85, 'product'),
      compareAbility(current.abilityScores?.communication || current.overallScore * 0.8,
                     previous.abilityScores?.communication || previous.overallScore * 0.8, 'communication'),
      compareAbility(current.abilityScores?.objection || current.overallScore * 0.75,
                     previous.abilityScores?.objection || previous.overallScore * 0.75, 'objection')
    ]

    // 对比统计数据
    const statsChanges = {
      totalCount: {
        current: current.stats?.totalCount || 0,
        previous: previous.stats?.totalCount || 0,
        diff: (current.stats?.totalCount || 0) - (previous.stats?.totalCount || 0)
      },
      avgScore: {
        current: current.stats?.avgScore || 0,
        previous: previous.stats?.avgScore || 0,
        diff: (current.stats?.avgScore || 0) - (previous.stats?.avgScore || 0)
      }
    }

    // 生成对比总结
    const improvements = abilityChanges.filter(a => a.trend === 'up').map(a => a.field)
    const declines = abilityChanges.filter(a => a.trend === 'down').map(a => a.field)

    let summary = ''
    if (overallDiff > 5) {
      summary = `相比上次分析，您的综合能力提升了 ${overallDiff} 分，整体表现有明显进步！`
    } else if (overallDiff < -5) {
      summary = `相比上次分析，您的综合能力下降了 ${Math.abs(overallDiff)} 分，建议加强练习。`
    } else {
      summary = '相比上次分析，您的综合能力保持稳定。'
    }

    if (improvements.length > 0) {
      summary += ` 在${improvements.join('、')}方面有明显提升。`
    }
    if (declines.length > 0) {
      summary += ` 需要关注${declines.join('、')}方面的能力。`
    }

    res.json(success({
      current: {
        id: currentRecord.id,
        analysisDate: currentRecord.analysis_date,
        overallScore: current.overallScore,
        summary: current.summary,
        strengths: current.strengths,
        weaknesses: current.weaknesses,
        abilityScores: current.abilityScores,
        suggestions: current.suggestions
      },
      previous: {
        id: previousRecord.id,
        analysisDate: previousRecord.analysis_date,
        overallScore: previous.overallScore,
        summary: previous.summary,
        strengths: previous.strengths,
        weaknesses: previous.weaknesses,
        abilityScores: previous.abilityScores,
        suggestions: previous.suggestions
      },
      overallDiff: overallDiff,
      abilityChanges: abilityChanges,
      statsChanges: statsChanges,
      summary: summary
    }))
  } catch (error) {
    console.error('对比分析失败:', error)
    res.json(fail('对比分析失败'))
  }
})

module.exports = router
