// 客户类型路由 - SQLite版本
const express = require('express')
const router = express.Router()
const db = require('../config/db')
const { success, fail } = require('../utils')

// 获取客户类型列表
router.get('/types', async (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT id, name, code, description, icon FROM customer_type WHERE status = ? ORDER BY sort_order'
    ).all('enabled')

    const customerTypes = rows.map(row => ({
      id: row.id,
      name: row.name,
      code: row.code,
      desc: row.description,
      icon: row.icon
    }))

    res.json(success(customerTypes))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

module.exports = router
