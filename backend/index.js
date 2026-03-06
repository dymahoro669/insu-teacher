// 入口文件
require('dotenv').config()
const express = require('express')
const cors = require('cors')
const bodyParser = require('body-parser')

// 引入日志模块
const logger = require('./utils/logger')

// 重定向 console 到日志文件
const originalLog = console.log
const originalError = console.error
console.log = (...args) => {
  originalLog.apply(console, args)
  logger.info(args.join(' '))
}
console.error = (...args) => {
  originalError.apply(console, args)
  logger.error(args.join(' '))
}

const authRouter = require('./routes/auth')
const userRouter = require('./routes/user')
const customerRouter = require('./routes/customer')
const scenarioRouter = require('./routes/scenario')
const knowledgeRouter = require('./routes/knowledge')
const aiRouter = require('./routes/ai')
const adminRouter = require('./routes/admin')

const app = express()
const PORT = process.env.PORT || 8080

// 中间件
app.use(cors())
app.use(bodyParser.json())
app.use(bodyParser.urlencoded({ extended: true }))

// 静态文件
app.use(express.static('../frontend/dist'))

// 路由
app.use('/api/auth', authRouter)
app.use('/api/user', userRouter)
app.use('/api/customer', customerRouter)
app.use('/api/scenario', scenarioRouter)
app.use('/api/knowledge', knowledgeRouter)
app.use('/api/ai', aiRouter)
app.use('/api/admin', adminRouter)

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 错误处理
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ code: 500, message: '服务器内部错误' })
})

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`)
})

module.exports = app
