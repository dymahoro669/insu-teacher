// 工具函数

// 生成随机验证码
function generateCode(length = 6) {
  let code = ''
  for (let i = 0; i < length; i++) {
    code += Math.floor(Math.random() * 10)
  }
  return code
}

// 生成UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

// 格式化日期
function formatDate(date) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const seconds = String(d.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// 成功响应
function success(data = null, message = 'success') {
  return {
    code: 200,
    message,
    data
  }
}

// 失败响应
function fail(message = 'fail', code = 400) {
  return {
    code,
    message
  }
}

// 验证手机号
function isValidPhone(phone) {
  return /^1[3-9]\d{9}$/.test(phone)
}

module.exports = {
  generateCode,
  generateUUID,
  formatDate,
  success,
  fail,
  isValidPhone
}
