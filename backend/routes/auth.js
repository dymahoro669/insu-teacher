// 认证路由 - SQLite版本
const express = require('express')
const router = express.Router()
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const db = require('../config/db')
const { generateCode, success, fail, isValidPhone } = require('../utils')

const JWT_SECRET = process.env.JWT_SECRET || 'insu-teacher-secret-key'
const JWT_EXPIRE = '24h'

// 发送验证码
router.post('/sendCode', async (req, res) => {
  try {
    const { phone } = req.body

    if (!phone || !isValidPhone(phone)) {
      return res.json(fail('手机号格式不正确'))
    }

    // 生成6位验证码
    const code = generateCode(6)
    const expireTime = new Date(Date.now() + 5 * 60 * 1000).toISOString()

    // 查询或插入验证码
    const existing = db.prepare('SELECT * FROM sms_code WHERE phone = ?').get(phone)
    if (existing) {
      db.prepare('UPDATE sms_code SET code = ?, expire_time = ? WHERE phone = ?').run(code, expireTime, phone)
    } else {
      db.prepare('INSERT INTO sms_code (phone, code, type, expire_time) VALUES (?, ?, ?, ?)').run(phone, code, 'login', expireTime)
    }

    // 开发环境返回验证码
    if (process.env.NODE_ENV !== 'production') {
      console.log(`验证码: ${code}`)
    }

    res.json(success({ code: process.env.NODE_ENV === 'production' ? null : code }, '验证码已发送'))
  } catch (error) {
    console.error(error)
    res.json(fail('发送失败'))
  }
})

// 密码登录
router.post('/login', async (req, res) => {
  try {
    const { phone, password } = req.body

    if (!phone || !password) {
      return res.json(fail('请输入手机号和密码'))
    }

    // 查询用户
    const users = db.prepare('SELECT * FROM sys_user WHERE phone = ?').all(phone)

    if (users.length === 0) {
      return res.json(fail('用户不存在'))
    }

    const user = users[0]

    // 验证密码
    if (!user.password) {
      return res.json(fail('该账号未设置密码，请使用验证码登录'))
    }

    const passwordMatch = bcrypt.compareSync(password, user.password)
    if (!passwordMatch) {
      return res.json(fail('密码错误'))
    }

    // 检查用户状态
    if (user.status === 'disabled') {
      return res.json(fail('账号已被禁用'))
    }

    // 更新最后登录时间
    db.prepare("UPDATE sys_user SET last_login_time = datetime('now') WHERE id = ?").run(user.id)

    // 生成Token
    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRE }
    )

    res.json(success({
      token,
      userId: user.id,
      role: user.role,
      needBindEmployeeId: false
    }, '登录成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('登录失败'))
  }
})

// 绑定工号
router.post('/bindEmployeeId', async (req, res) => {
  try {
    const { phone, employeeId } = req.body

    if (!phone || !employeeId) {
      return res.json(fail('参数不完整'))
    }

    // 检查工号是否已存在
    const existingId = db.prepare('SELECT id FROM sys_user WHERE employee_id = ? AND phone != ?').get(employeeId, phone)
    if (existingId) {
      return res.json(fail('该工号已被绑定'))
    }

    // 更新用户工号
    db.prepare("UPDATE sys_user SET employee_id = ?, role = 'agent' WHERE phone = ?").run(employeeId, phone)

    // 获取用户信息
    const users = db.prepare('SELECT * FROM sys_user WHERE phone = ?').all(phone)
    const user = users[0]

    // 生成Token
    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRE }
    )

    res.json(success({
      token,
      userId: user.id,
      role: user.role,
      needBindEmployeeId: false
    }, '绑定成功'))
  } catch (error) {
    console.error(error)
    res.json(fail('绑定失败'))
  }
})

module.exports = router
