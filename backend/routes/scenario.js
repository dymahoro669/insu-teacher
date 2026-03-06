// 场景路由 - SQLite版本
const express = require('express')
const router = express.Router()
const db = require('../config/db')
const { success, fail } = require('../utils')
const { verifyToken } = require('../middleware/auth')

// 获取场景列表
router.get('/list', verifyToken, async (req, res) => {
  try {
    const { customerTypeId } = req.query

    let sql = 'SELECT * FROM practice_scenario WHERE status = ? AND audit_status = ?'
    let params = ['enabled', 'approved']

    if (customerTypeId) {
      sql += ' AND customer_type_id = ?'
      params.push(customerTypeId)
    }

    sql += ' ORDER BY sort_order'

    const rows = db.prepare(sql).all(...params)

    const scenarios = rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      customerTypeId: row.customer_type_id,
      customerTypeName: row.customer_type_name,
      status: row.status,
      dialogFlow: row.dialog_flow
    }))

    res.json(success(scenarios))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 获取场景详情
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params

    const row = db.prepare('SELECT * FROM practice_scenario WHERE id = ?').get(id)

    if (!row) {
      return res.json(fail('场景不存在'))
    }

    res.json(success({
      id: row.id,
      name: row.name,
      description: row.description,
      customerTypeId: row.customer_type_id,
      customerTypeName: row.customer_type_name,
      dialogFlow: row.dialog_flow,
      digitalHumanConfig: row.digital_human_config
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

module.exports = router
