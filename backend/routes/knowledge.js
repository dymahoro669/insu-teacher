// 知识库路由 - SQLite版本
const express = require('express')
const router = express.Router()
const db = require('../config/db')
const { success, fail } = require('../utils')
const { verifyToken } = require('../middleware/auth')

// 获取知识库列表
router.get('/list', verifyToken, async (req, res) => {
  try {
    const { category, status = 'approved' } = req.query

    let sql = 'SELECT * FROM knowledge_base WHERE audit_status = ?'
    const params = [status]

    if (category) {
      sql += ' AND category = ?'
      params.push(category)
    }

    sql += ' ORDER BY create_time DESC'

    const rows = db.prepare(sql).all(...params)

    const list = rows.map(row => ({
      id: row.id,
      title: row.title,
      content: row.content,
      category: row.category,
      keywords: row.keywords,
      status: row.status,
      createTime: row.create_time
    }))

    res.json(success(list))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

// 获取知识库详情
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params

    const row = db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(id)

    if (!row) {
      return res.json(fail('知识不存在'))
    }

    res.json(success({
      id: row.id,
      title: row.title,
      content: row.content,
      category: row.category,
      keywords: row.keywords
    }))
  } catch (error) {
    console.error(error)
    res.json(fail('获取失败'))
  }
})

module.exports = router
