// 管理员路由 - SQLite版本
const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const db = require('../config/db')
const { success, fail } = require('../utils')
const { verifyToken, verifyRole } = require('../middleware/auth')

// 场景管理 - 列表
router.get('/scenario/list', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM practice_scenario ORDER BY sort_order DESC').all()

    const list = rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      customerTypeId: row.customer_type_id,
      customerTypeName: row.customer_type_name,
      status: row.status,
      auditStatus: row.audit_status,
      sortOrder: row.sort_order
    }))

    res.json(success(list))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 场景管理 - 新增
router.post('/scenario/add', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { name, description, customerTypeId, customerTypeName, dialogFlow, status = 'disabled' } = req.body

    if (!name || !customerTypeId) {
      return res.json(fail('参数不完整'))
    }

    db.prepare(
      `INSERT INTO practice_scenario (name, description, customer_type_id, customer_type_name, dialog_flow, status, audit_status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`
    ).run(name, description, customerTypeId, customerTypeName, JSON.stringify(dialogFlow), status)

    res.json(success(null, '添加成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('添加失败'))
  }
})

// 场景管理 - 更新
router.post('/scenario/update', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id, name, description, customerTypeId, customerTypeName, dialogFlow } = req.body

    db.prepare(
      `UPDATE practice_scenario
       SET name = ?, description = ?, customer_type_id = ?, customer_type_name = ?, dialog_flow = ?
       WHERE id = ?`
    ).run(name, description, customerTypeId, customerTypeName, JSON.stringify(dialogFlow), id)

    res.json(success(null, '更新成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('更新失败'))
  }
})

// 场景管理 - 删除
router.post('/scenario/delete', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id } = req.body
    db.prepare('DELETE FROM practice_scenario WHERE id = ?').run(id)
    res.json(success(null, '删除成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('删除失败'))
  }
})

// 场景管理 - 审核
router.post('/scenario/audit', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id, status } = req.body
    db.prepare('UPDATE practice_scenario SET audit_status = ?, status = ? WHERE id = ?').run(status, status === 'approved' ? 'enabled' : 'disabled', id)
    res.json(success(null, '审核成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('审核失败'))
  }
})

// 场景管理 - 启用/禁用
router.post('/scenario/toggle', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id, status } = req.body
    db.prepare('UPDATE practice_scenario SET status = ? WHERE id = ?').run(status, id)
    res.json(success(null, '操作成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('操作失败'))
  }
})

// 知识库管理 - 列表
router.get('/knowledge/list', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM knowledge_base ORDER BY create_time DESC').all()
    const list = rows.map(row => ({
      id: row.id,
      title: row.title,
      content: row.content,
      category: row.category,
      keywords: row.keywords,
      status: row.status,
      auditStatus: row.audit_status,
      createTime: row.create_time
    }))
    res.json(success(list))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 知识库管理 - 新增
router.post('/knowledge/add', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { title, content, category, keywords } = req.body
    if (!title || !content || !category) return res.json(fail('参数不完整'))
    db.prepare(`INSERT INTO knowledge_base (title, content, category, keywords, status, audit_status) VALUES (?, ?, ?, ?, 'enabled', 'approved')`).run(title, content, category, keywords)
    res.json(success(null, '添加成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('添加失败'))
  }
})

// 知识库管理 - 更新
router.post('/knowledge/update', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id, title, content, category, keywords } = req.body
    db.prepare('UPDATE knowledge_base SET title = ?, content = ?, category = ?, keywords = ? WHERE id = ?').run(title, content, category, keywords, id)
    res.json(success(null, '更新成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('更新失败'))
  }
})

// 知识库管理 - 删除
router.post('/knowledge/delete', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id } = req.body
    db.prepare('DELETE FROM knowledge_base WHERE id = ?').run(id)
    res.json(success(null, '删除成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('删除失败'))
  }
})

// 知识库管理 - 审核
router.post('/knowledge/audit', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id, status } = req.body
    db.prepare('UPDATE knowledge_base SET audit_status = ? WHERE id = ?').run(status, id)
    res.json(success(null, '审核成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('审核失败'))
  }
})

// 代理人管理 - 列表
router.get('/agent/list', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const rows = db.prepare(`SELECT u.id, u.phone, u.name, u.employee_id, u.status, COUNT(e.id) as practiceCount, AVG(e.total_score) as avgScore FROM sys_user u LEFT JOIN evaluation_record e ON u.id = e.user_id WHERE u.role = 'agent' GROUP BY u.id ORDER BY u.create_time DESC`).all()
    const list = rows.map(row => ({
      id: row.id,
      phone: row.phone,
      name: row.name,
      employeeId: row.employee_id,
      status: row.status,
      practiceCount: row.practiceCount || 0,
      avgScore: row.avgScore ? Math.round(row.avgScore) : null
    }))
    res.json(success(list))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 代理人管理 - 新增
router.post('/agent/add', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { name, phone, employeeId } = req.body
    if (!name || !phone || !employeeId) return res.json(fail('参数不完整'))
    const existingPhone = db.prepare('SELECT id FROM sys_user WHERE phone = ?').get(phone)
    if (existingPhone) return res.json(fail('该手机号已注册'))
    const existingId = db.prepare('SELECT id FROM sys_user WHERE employee_id = ?').get(employeeId)
    if (existingId) return res.json(fail('该工号已存在'))
    const defaultPassword = await bcrypt.hash('123456', 10)
    db.prepare(`INSERT INTO sys_user (name, phone, employee_id, role, password, status) VALUES (?, ?, ?, 'agent', ?, 'enabled')`).run(name, phone, employeeId, defaultPassword)
    res.json(success(null, '添加成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('添加失败'))
  }
})

// 代理人管理 - 启用/禁用
router.post('/agent/toggle', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id, status } = req.body
    db.prepare('UPDATE sys_user SET status = ? WHERE id = ?').run(status, id)
    res.json(success(null, '操作成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('操作失败'))
  }
})

// 代理人管理 - 统计数据
router.get('/agent/stats/:id', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params
    const stats = db.prepare(`SELECT COUNT(*) as totalCount, AVG(total_score) as avgScore, MAX(total_score) as bestScore FROM evaluation_record WHERE user_id = ?`).get(id)
    res.json(success({ totalCount: stats.totalCount || 0, avgScore: stats.avgScore ? Math.round(stats.avgScore) : null, bestScore: stats.bestScore || null }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// ============================================
// 陪练管理 - 数据大厅
// ============================================

// 陪练管理 - 数据大厅统计
router.get('/training/dashboard', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    // 总评测次数
    const totalEval = db.prepare('SELECT COUNT(*) as count FROM evaluation_record').get()
    // 总代理人数量
    const totalAgents = db.prepare("SELECT COUNT(*) as count FROM sys_user WHERE role = 'agent' AND status = 'enabled'").get()
    // 活跃代理人（30天内有评测）
    const activeAgents = db.prepare("SELECT COUNT(DISTINCT user_id) as count FROM evaluation_record WHERE create_time >= datetime('now', '-30 days')").get()
    // 平均分
    const avgScore = db.prepare('SELECT AVG(total_score) as avg FROM evaluation_record').get()
    // 今日评测数
    const todayEval = db.prepare("SELECT COUNT(*) as count FROM evaluation_record WHERE date(create_time) = date('now')").get()
    // 本周评测数
    const weekEval = db.prepare("SELECT COUNT(*) as count FROM evaluation_record WHERE create_time >= datetime('now', '-7 days')").get()
    // 客户类型分布
    const customerDist = db.prepare('SELECT customer_type_name as type, COUNT(*) as count FROM evaluation_record GROUP BY customer_type_id').all()
    // 近7天评测趋势
    const trendData = db.prepare(`
      SELECT date(create_time) as date, COUNT(*) as count
      FROM evaluation_record
      WHERE create_time >= datetime('now', '-6 days')
      GROUP BY date(create_time)
      ORDER BY date ASC
    `).all()
    // 各能力平均分
    const abilityAvg = db.prepare(`
      SELECT
        AVG(speech_score) as speech,
        AVG(product_score) as product,
        AVG(communication_score) as communication,
        AVG(objection_score) as objection
      FROM evaluation_record
    `).get()

    res.json(success({
      totalEval: totalEval.count || 0,
      totalAgents: totalAgents.count || 0,
      activeAgents: activeAgents.count || 0,
      avgScore: avgScore.avg ? Math.round(avgScore.avg) : 0,
      todayEval: todayEval.count || 0,
      weekEval: weekEval.count || 0,
      customerDist: customerDist || [],
      trendData: trendData || [],
      abilityAvg: {
        speech: abilityAvg.speech ? Math.round(abilityAvg.speech) : 0,
        product: abilityAvg.product ? Math.round(abilityAvg.product) : 0,
        communication: abilityAvg.communication ? Math.round(abilityAvg.communication) : 0,
        objection: abilityAvg.objection ? Math.round(abilityAvg.objection) : 0
      }
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 陪练管理 - 评测记录列表
router.get('/training/evaluations', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { page = 1, pageSize = 10, agentId, customerType, startDate, endDate, keyword } = req.query
    const offset = (page - 1) * pageSize

    let whereClause = '1=1'
    const params = []

    if (agentId) {
      whereClause += ' AND e.user_id = ?'
      params.push(agentId)
    }
    if (customerType) {
      whereClause += ' AND e.customer_type_id = ?'
      params.push(customerType)
    }
    if (startDate) {
      whereClause += ' AND e.create_time >= ?'
      params.push(startDate)
    }
    if (endDate) {
      whereClause += ' AND e.create_time <= ?'
      params.push(endDate + ' 23:59:59')
    }
    if (keyword) {
      whereClause += ' AND (u.name LIKE ? OR u.employee_id LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    // 获取总数
    const total = db.prepare(`
      SELECT COUNT(*) as count FROM evaluation_record e
      LEFT JOIN sys_user u ON e.user_id = u.id
      WHERE ${whereClause}
    `).get(...params)

    // 获取列表
    const rows = db.prepare(`
      SELECT e.*, u.name as agentName, u.employee_id as employeeId
      FROM evaluation_record e
      LEFT JOIN sys_user u ON e.user_id = u.id
      WHERE ${whereClause}
      ORDER BY e.create_time DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(pageSize), parseInt(offset))

    const list = rows.map(row => ({
      id: row.id,
      agentId: row.user_id,
      agentName: row.agentName,
      employeeId: row.employeeId,
      scenarioId: row.scenario_id,
      scenarioName: row.scenario_name,
      customerTypeId: row.customer_type_id,
      customerTypeName: row.customer_type_name,
      totalScore: row.total_score,
      speechScore: row.speech_score,
      productScore: row.product_score,
      communicationScore: row.communication_score,
      objectionScore: row.objection_score,
      createTime: row.create_time
    }))

    res.json(success({
      total: total.count,
      list
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 陪练管理 - 评测详情
router.get('/training/evaluation/:id', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params

    const row = db.prepare(`
      SELECT e.*, u.name as agentName, u.employee_id as employeeId, u.phone as agentPhone
      FROM evaluation_record e
      LEFT JOIN sys_user u ON e.user_id = u.id
      WHERE e.id = ?
    `).get(id)

    if (!row) {
      return res.json(fail('记录不存在'))
    }

    // 解析对话消息
    let messages = []
    try {
      messages = JSON.parse(row.messages || '[]')
    } catch (e) {
      messages = []
    }

    res.json(success({
      id: row.id,
      agentId: row.user_id,
      agentName: row.agentName,
      employeeId: row.employeeId,
      agentPhone: row.agentPhone,
      scenarioId: row.scenario_id,
      scenarioName: row.scenario_name,
      customerTypeId: row.customer_type_id,
      customerTypeName: row.customer_type_name,
      totalScore: row.total_score,
      speechScore: row.speech_score,
      productScore: row.product_score,
      communicationScore: row.communication_score,
      objectionScore: row.objection_score,
      suggestions: row.suggestions,
      messages,
      createTime: row.create_time
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 陪练管理 - 成长分析记录列表
router.get('/training/growth', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { page = 1, pageSize = 10, agentId } = req.query
    const offset = (page - 1) * pageSize

    let whereClause = '1=1'
    const params = []

    if (agentId) {
      whereClause += ' AND g.user_id = ?'
      params.push(agentId)
    }

    // 获取总数
    const total = db.prepare(`
      SELECT COUNT(*) as count FROM user_growth_analysis g
      LEFT JOIN sys_user u ON g.user_id = u.id
      WHERE ${whereClause}
    `).get(...params)

    // 获取列表
    const rows = db.prepare(`
      SELECT g.*, u.name as agentName, u.employee_id as employeeId
      FROM user_growth_analysis g
      LEFT JOIN sys_user u ON g.user_id = u.id
      WHERE ${whereClause}
      ORDER BY g.analysis_date DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(pageSize), parseInt(offset))

    const list = rows.map(row => {
      let analysisResult = {}
      try {
        analysisResult = JSON.parse(row.analysis_result || '{}')
      } catch (e) {
        analysisResult = {}
      }
      return {
        id: row.id,
        agentId: row.user_id,
        agentName: row.agentName,
        employeeId: row.employeeId,
        analysisDate: row.analysis_date,
        overallScore: analysisResult.overallScore,
        summary: analysisResult.summary,
        createTime: row.create_time
      }
    })

    res.json(success({
      total: total.count,
      list
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 陪练管理 - 成长分析详情
router.get('/training/growth/:id', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params

    const row = db.prepare(`
      SELECT g.*, u.name as agentName, u.employee_id as employeeId
      FROM user_growth_analysis g
      LEFT JOIN sys_user u ON g.user_id = u.id
      WHERE g.id = ?
    `).get(id)

    if (!row) {
      return res.json(fail('记录不存在'))
    }

    let analysisResult = {}
    try {
      analysisResult = JSON.parse(row.analysis_result || '{}')
    } catch (e) {
      analysisResult = {}
    }

    res.json(success({
      id: row.id,
      agentId: row.user_id,
      agentName: row.agentName,
      employeeId: row.employeeId,
      analysisDate: row.analysis_date,
      analysisResult,
      createTime: row.create_time
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 陪练管理 - 代理人下拉列表
router.get('/training/agents', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const rows = db.prepare("SELECT id, name, employee_id FROM sys_user WHERE role = 'agent' AND status = 'enabled' ORDER BY name ASC").all()
    res.json(success(rows.map(row => ({ id: row.id, name: row.name, employeeId: row.employee_id }))))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 陪练管理 - 客户类型下拉列表
router.get('/training/customerTypes', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const rows = db.prepare('SELECT id, name FROM customer_type ORDER BY id ASC').all()
    res.json(success(rows.map(row => ({ id: row.id, name: row.name }))))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 陪练管理 - 排名数据
router.get('/training/rankings', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { type = 'score' } = req.query // score: 评分排名, progress: 进步排名, customer: 客户类型最佳

    // 1. 评分排名 - 按平均分排名
    const scoreRanking = db.prepare(`
      SELECT u.id, u.name, u.employee_id,
        COUNT(e.id) as evalCount,
        ROUND(AVG(e.total_score), 1) as avgScore,
        MAX(e.total_score) as maxScore
      FROM sys_user u
      LEFT JOIN evaluation_record e ON u.id = e.user_id
      WHERE u.role = 'agent' AND u.status = 'enabled'
      GROUP BY u.id
      HAVING evalCount > 0
      ORDER BY avgScore DESC
      LIMIT 10
    `).all()

    // 2. 进步排名 - 对比最近两次分析的平均分变化
    const progressRanking = db.prepare(`
      SELECT u.id, u.name, u.employee_id,
        g1.analysis_date as latestDate,
        g1.analysis_result as latestResult,
        g2.analysis_result as previousResult,
        (
          CAST(json_extract(g1.analysis_result, '$.overallScore') AS INTEGER) -
          CAST(json_extract(g2.analysis_result, '$.overallScore') AS INTEGER)
        ) as progress
      FROM sys_user u
      INNER JOIN user_growth_analysis g1 ON u.id = g1.user_id
      INNER JOIN (
        SELECT user_id, MAX(analysis_date) as prevDate
        FROM user_growth_analysis
        WHERE analysis_date < (SELECT MAX(analysis_date) FROM user_growth_analysis)
        GROUP BY user_id
      ) g2_prev ON g1.user_id = g2_prev.user_id
      INNER JOIN user_growth_analysis g2 ON g1.user_id = g2.user_id AND g2.analysis_date = g2_prev.prevDate
      WHERE u.role = 'agent' AND u.status = 'enabled'
      ORDER BY progress DESC
      LIMIT 10
    `).all()

    // 3. 各类客户最佳代理人
    const customerTypeBest = db.prepare(`
      SELECT ct.name as customerType, ct.id as customerTypeId,
        u.id as agentId, u.name as agentName, u.employee_id,
        COUNT(e.id) as evalCount,
        ROUND(AVG(e.total_score), 1) as avgScore
      FROM customer_type ct
      INNER JOIN evaluation_record e ON ct.id = e.customer_type_id
      INNER JOIN sys_user u ON e.user_id = u.id
      WHERE u.role = 'agent' AND u.status = 'enabled'
      GROUP BY ct.id, u.id
      HAVING evalCount >= 1
      ORDER BY ct.id, avgScore DESC
    `).all()

    // 处理各类客户最佳 - 取每类客户得分最高的代理人
    const customerBestMap = {}
    for (const row of customerTypeBest) {
      if (!customerBestMap[row.customerType]) {
        customerBestMap[row.customerType] = {
          customerType: row.customerType,
          customerTypeId: row.customerTypeId,
          agentId: row.agentId,
          agentName: row.agentName,
          employeeId: row.employeeId,
          avgScore: row.avgScore,
          evalCount: row.evalCount
        }
      }
    }

    res.json(success({
      scoreRanking: scoreRanking.map((r, i) => ({ rank: i + 1, ...r })),
      progressRanking: progressRanking.map((r, i) => {
        let latestScore = 0
        let previousScore = 0
        try {
          latestScore = JSON.parse(r.latestResult || '{}').overallScore || 0
          previousScore = JSON.parse(r.previousResult || '{}').overallScore || 0
        } catch (e) {}
        return {
          rank: i + 1,
          id: r.id,
          name: r.name,
          employeeId: r.employee_id,
          latestScore,
          previousScore,
          progress: latestScore - previousScore
        }
      }).filter(r => r.progress !== 0 || r.latestScore > 0),
      customerBest: Object.values(customerBestMap)
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取排名失败'))
  }
})

// 陪练管理 - 代理人统计
router.get('/training/agentStats', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { agentId } = req.query
    if (!agentId) {
      return res.json(fail('缺少代理人ID'))
    }

    // 获取代理人基本信息
    const agent = db.prepare('SELECT id, name, phone, employee_id, create_time FROM sys_user WHERE id = ?').get(agentId)

    // 获取评测统计
    const evalStats = db.prepare(`
      SELECT
        COUNT(*) as totalEval,
        ROUND(AVG(total_score), 1) as avgScore,
        MAX(total_score) as maxScore,
        MIN(total_score) as minScore
      FROM evaluation_record
      WHERE user_id = ?
    `).get(agentId)

    // 获取各项能力平均分
    const abilityStats = db.prepare(`
      SELECT
    ROUND(AVG(speech_score), 1) as speech,
    ROUND(AVG(product_score), 1) as product,
    ROUND(AVG(communication_score), 1) as communication,
    ROUND(AVG(objection_score), 1) as objection
  FROM evaluation_record
  WHERE user_id = ?
    `).get(agentId)

    // 获取客户类型分布
    const customerDist = db.prepare(`
      SELECT ct.name, COUNT(e.id) as count
      FROM evaluation_record e
      JOIN customer_type ct ON e.customer_type_id = ct.id
      WHERE e.user_id = ?
      GROUP BY e.customer_type_id
      ORDER BY count DESC
    `).all(agentId)

    // 获取场景分布
    const scenarioDist = db.prepare(`
      SELECT scenario_name as name, COUNT(*) as count
      FROM evaluation_record
      WHERE user_id = ?
      GROUP BY scenario_id
      ORDER BY count DESC
    `).all(agentId)

    // 获取最近评测记录
    const recentEvals = db.prepare(`
      SELECT id, scenario_name, customer_type_name, total_score,
        speech_score, product_score, communication_score, objection_score,
        create_time
      FROM evaluation_record
      WHERE user_id = ?
      ORDER BY create_time DESC
      LIMIT 10
    `).all(agentId)

    // 获取成长分析历史
    const growthHistory = db.prepare(`
      SELECT id, analysis_date, analysis_result
      FROM user_growth_analysis
      WHERE user_id = ?
      ORDER BY analysis_date DESC
      LIMIT 10
    `).all(agentId)

    // 处理成长历史，提取分数趋势
    const growthTrend = growthHistory.map(g => {
      try {
        const result = JSON.parse(g.analysis_result || '{}')
        return {
          id: g.id,
          date: g.analysis_date,
          score: result.overallScore || 0,
          abilityScores: result.abilityScores || {}
        }
      } catch (e) {
        return { id: g.id, date: g.analysis_date, score: 0, abilityScores: {} }
      }
    })

    // 获取擅长客户类型（得分最高的客户类型）
    const bestCustomerType = customerDist.length > 0 ? customerDist[0] : null

    res.json(success({
      agent: {
        id: agent?.id,
        name: agent?.name,
        phone: agent?.phone,
        employeeId: agent?.employee_id,
        createTime: agent?.create_time
      },
      stats: {
        totalEval: evalStats?.totalEval || 0,
        avgScore: evalStats?.avgScore || 0,
        maxScore: evalStats?.maxScore || 0,
        minScore: evalStats?.minScore || 0,
        abilityAvg: abilityStats || { speech: 0, product: 0, communication: 0, objection: 0 },
        customerDist: customerDist || [],
        scenarioDist: scenarioDist || [],
        bestCustomerType: bestCustomerType?.name || '暂无',
        recentEvals: recentEvals || [],
        growthTrend: growthTrend || []
      }
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取统计失败'))
  }
})

module.exports = router
