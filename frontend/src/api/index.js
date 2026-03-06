import { request } from '@/utils/request'

// ==================== 登录相关 ====================

// 发送验证码
export function sendSmsCode(phone) {
  return request({
    url: '/auth/sendCode',
    method: 'POST',
    data: { phone }
  })
}

// 密码登录
export function loginWithPassword(phone, password) {
  return request({
    url: '/auth/login',
    method: 'POST',
    data: { phone, password }
  })
}

// 绑定工号（首次登录）
export function bindEmployeeId(phone, employeeId) {
  return request({
    url: '/auth/bindEmployeeId',
    method: 'POST',
    data: { phone, employeeId }
  })
}

// 获取用户信息
export function getUserInfo() {
  return request({
    url: '/user/info',
    method: 'GET'
  })
}

// 修改密码
export function updatePassword(oldPassword, newPassword) {
  return request({
    url: '/user/updatePassword',
    method: 'POST',
    data: { oldPassword, newPassword }
  })
}

// ==================== 客户类型 ====================

// 获取客户类型列表
export function getCustomerTypes() {
  return request({
    url: '/customer/types',
    method: 'GET'
  })
}

// ==================== 陪练场景 ====================

// 获取陪练场景列表
export function getScenarios(customerTypeId) {
  return request({
    url: '/scenario/list',
    method: 'GET',
    params: { customerTypeId }
  })
}

// 获取场景详情
export function getScenarioDetail(id) {
  return request({
    url: `/scenario/${id}`,
    method: 'GET'
  })
}

// ==================== 知识库 ====================

// 获取知识库内容
export function getKnowledgeList(params) {
  return request({
    url: '/knowledge/list',
    method: 'GET',
    params
  })
}

// 获取知识库详情
export function getKnowledgeDetail(id) {
  return request({
    url: `/knowledge/${id}`,
    method: 'GET'
  })
}

// ==================== AI对话 ====================

// 获取AI回复（数字人交互）
export function getAIReply(messages, customerType, scenarioId, traits) {
  return request({
    url: '/ai/chat',
    method: 'POST',
    data: { messages, customerType, scenarioId, traits }
  })
}

// 获取性格特征选项
export function getTraitOptions(customerType) {
  return request({
    url: `/ai/traits/${customerType}`,
    method: 'GET'
  })
}

// 初始化对话 - 生成开场白
export function initChat(customerType, scenarioId, traits, ageRange, gender, personality) {
  return request({
    url: '/ai/initChat',
    method: 'POST',
    data: { customerType, scenarioId, traits, ageRange, gender, personality }
  })
}

// 评估用户回答（专家手把手模式）
export function evaluateUserAnswer(userMessage, customerType, scenarioId, conversationHistory) {
  return request({
    url: '/ai/evaluateAnswer',
    method: 'POST',
    data: { userMessage, customerType, scenarioId, conversationHistory }
  })
}

// ==================== 数字人相关 ====================

// 数字人对话（获取 AI 回复并生成语音/视频）
export function digitalHumanChat(messages, customerType, scenarioId, traits, enableVideo = true) {
  return request({
    url: '/ai/digitalHuman/chat',
    method: 'POST',
    data: { messages, customerType, scenarioId, traits, enableVideo }
  })
}

// 获取 TTS 语音
export function getTTS(text, customerType, ageRange, gender, personality) {
  return request({
    url: '/ai/digitalHuman/tts',
    method: 'POST',
    data: { text, customerType, ageRange, gender, personality }
  })
}

// 获取 Lip Sync 视频
export function getLipSyncVideo(text, customerType, audio) {
  return request({
    url: '/ai/digitalHuman/video',
    method: 'POST',
    data: { text, customerType, audio }
  })
}

// 获取数字人配置信息
export function getDigitalHumanConfig(customerType) {
  return request({
    url: `/ai/digitalHuman/config/${customerType}`,
    method: 'GET'
  })
}

// 获取所有数字人形象列表
export function getDigitalHumanProfiles() {
  return request({
    url: '/ai/digitalHuman/profiles',
    method: 'GET'
  })
}

// ==================== 评测 ====================

// 提交评测
export function submitEvaluation(messages, scenarioId, customerType) {
  return request({
    url: '/ai/evaluate',
    method: 'POST',
    data: { messages, scenarioId, customerType }
  })
}

// 获取评测报告
export function getEvaluationReport(id) {
  return request({
    url: `/ai/evaluation/${id}`,
    method: 'GET'
  })
}

// 获取历史评测记录
export function getEvaluationHistory() {
  return request({
    url: '/user/evaluationHistory',
    method: 'GET'
  })
}

// 获取成长分析
export function getGrowthAnalysis() {
  return request({
    url: '/user/growthAnalysis',
    method: 'GET'
  })
}

// 获取成长分析历史记录
export function getGrowthHistory(params) {
  return request({
    url: '/user/growthAnalysis/history',
    method: 'GET',
    params
  })
}

// 对比两次分析结果
export function compareGrowthAnalysis(params) {
  return request({
    url: '/user/growthAnalysis/compare',
    method: 'GET',
    params
  })
}

// ==================== 管理员 - 场景管理 ====================

// 获取场景列表（管理员）
export function adminGetScenarios(params) {
  return request({
    url: '/admin/scenario/list',
    method: 'GET',
    params
  })
}

// 新增场景
export function adminAddScenario(data) {
  return request({
    url: '/admin/scenario/add',
    method: 'POST',
    data
  })
}

// 编辑场景
export function adminUpdateScenario(data) {
  return request({
    url: '/admin/scenario/update',
    method: 'POST',
    data
  })
}

// 删除场景
export function adminDeleteScenario(id) {
  return request({
    url: '/admin/scenario/delete',
    method: 'POST',
    data: { id }
  })
}

// 审核场景
export function adminAuditScenario(id, status) {
  return request({
    url: '/admin/scenario/audit',
    method: 'POST',
    data: { id, status }
  })
}

// 启用/禁用场景
export function adminToggleScenario(id, status) {
  return request({
    url: '/admin/scenario/toggle',
    method: 'POST',
    data: { id, status }
  })
}

// ==================== 管理员 - 知识库管理 ====================

// 获取知识库列表（管理员）
export function adminGetKnowledgeList(params) {
  return request({
    url: '/admin/knowledge/list',
    method: 'GET',
    params
  })
}

// 新增知识库
export function adminAddKnowledge(data) {
  return request({
    url: '/admin/knowledge/add',
    method: 'POST',
    data
  })
}

// 编辑知识库
export function adminUpdateKnowledge(data) {
  return request({
    url: '/admin/knowledge/update',
    method: 'POST',
    data
  })
}

// 删除知识库
export function adminDeleteKnowledge(id) {
  return request({
    url: '/admin/knowledge/delete',
    method: 'POST',
    data: { id }
  })
}

// 审核知识库
export function adminAuditKnowledge(id, status) {
  return request({
    url: '/admin/knowledge/audit',
    method: 'POST',
    data: { id, status }
  })
}

// ==================== 管理员 - 代理人管理 ====================

// 获取代理人列表
export function adminGetAgents(params) {
  return request({
    url: '/admin/agent/list',
    method: 'GET',
    params
  })
}

// 新增代理人
export function adminAddAgent(data) {
  return request({
    url: '/admin/agent/add',
    method: 'POST',
    data
  })
}

// 禁用/启用代理人
export function adminToggleAgent(id, status) {
  return request({
    url: '/admin/agent/toggle',
    method: 'POST',
    data: { id, status }
  })
}

// 获取代理人陪练数据
export function adminGetAgentStats(id) {
  return request({
    url: `/admin/agent/stats/${id}`,
    method: 'GET'
  })
}

// ==================== 管理员 - 陪练管理 ====================

// 获取数据大厅统计
export function adminGetTrainingDashboard() {
  return request({
    url: '/admin/training/dashboard',
    method: 'GET'
  })
}

// 获取评测记录列表
export function adminGetEvaluationList(params) {
  return request({
    url: '/admin/training/evaluations',
    method: 'GET',
    params
  })
}

// 获取评测记录详情
export function adminGetEvaluationDetail(id) {
  return request({
    url: `/admin/training/evaluation/${id}`,
    method: 'GET'
  })
}

// 获取成长分析记录列表
export function adminGetGrowthList(params) {
  return request({
    url: '/admin/training/growth',
    method: 'GET',
    params
  })
}

// 获取成长分析详情
export function adminGetGrowthDetail(id) {
  return request({
    url: `/admin/training/growth/${id}`,
    method: 'GET'
  })
}

// 获取代理人下拉列表
export function adminGetTrainingAgents() {
  return request({
    url: '/admin/training/agents',
    method: 'GET'
  })
}

// 获取客户类型下拉列表
export function adminGetTrainingCustomerTypes() {
  return request({
    url: '/admin/training/customerTypes',
    method: 'GET'
  })
}

// 陪练管理 - 排名数据
export function adminGetTrainingRankings(type) {
  return request({
    url: '/admin/training/rankings',
    method: 'GET',
    params: { type }
  })
}

// 陪练管理 - 代理人统计
export function adminGetTrainingAgentStats(agentId) {
  return request({
    url: '/admin/training/agentStats',
    method: 'GET',
    params: { agentId }
  })
}
