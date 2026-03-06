// 认证中间件
const jwt = require('jsonwebtoken')

const JWT_SECRET = process.env.JWT_SECRET || 'insu-teacher-secret-key'

// 验证Token
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader) {
    return res.status(401).json({ code: 401, message: '未授权' })
  }

  const token = authHeader.replace('Bearer ', '')

  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({ code: 401, message: 'Token已过期' })
  }
}

// 验证角色
function verifyRole(roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ code: 403, message: '权限不足' })
    }
    next()
  }
}

module.exports = {
  verifyToken,
  verifyRole
}
