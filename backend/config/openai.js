// 阿里云百炼 AI配置
const OpenAI = require('openai')

// AI服务配置 - 使用OpenAI SDK对接阿里云百炼Coding Plan
const openai = new OpenAI({
  apiKey: 'sk-sp-59f71cb0a40240cd948ca221b07061ca',
  baseURL: 'https://coding.dashscope.aliyuncs.com/v1'
})

const AI_CONFIG = {
  model: 'qwen3.5-plus'
}

module.exports = {
  openai,
  AI_CONFIG
}
