// 日志工具 - 文件日志，支持大小轮转
const fs = require('fs')
const path = require('path')

const LOG_DIR = path.join(__dirname, 'logs')
const MAX_FILE_SIZE = 200 * 1024 * 1024 // 200MB
const LOG_FILE = path.join(LOG_DIR, 'app.log')

// 确保日志目录存在
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true })
}

// 检查并轮转日志文件
function rotateLogFileIfNeeded() {
  try {
    if (fs.existsSync(LOG_FILE)) {
      const stats = fs.statSync(LOG_FILE)
      if (stats.size >= MAX_FILE_SIZE) {
        // 重命名为带时间戳的备份文件
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
        const backupFile = path.join(LOG_DIR, `app-${timestamp}.log`)
        fs.renameSync(LOG_FILE, backupFile)
        console.log(`日志文件已轮转: ${backupFile}`)
      }
    }
  } catch (err) {
    console.error('日志轮转失败:', err)
  }
}

// 写入日志
function writeLog(level, message) {
  try {
    rotateLogFileIfNeeded()

    const timestamp = new Date().toISOString()
    const logLine = `[${timestamp}] [${level}] ${message}\n`

    fs.appendFileSync(LOG_FILE, logLine, 'utf8')
  } catch (err) {
    console.error('写入日志失败:', err)
  }
}

// 导出日志方法
module.exports = {
  info: (msg) => writeLog('INFO', msg),
  error: (msg) => writeLog('ERROR', msg),
  warn: (msg) => writeLog('WARN', msg),
  debug: (msg) => writeLog('DEBUG', msg)
}
