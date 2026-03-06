// SQLite数据库配置
const Database = require('better-sqlite3')
const path = require('path')

const dbPath = path.join(__dirname, '..', 'data', 'insu_teacher.db')
const db = new Database(dbPath)

// 启用外键约束
db.pragma('foreign_keys = ON')

// 初始化数据库表
function initDatabase() {
  db.exec(`
    -- 用户表
    CREATE TABLE IF NOT EXISTS sys_user (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT UNIQUE NOT NULL,
      password TEXT,
      name TEXT,
      employee_id TEXT UNIQUE,
      role TEXT CHECK(role IN ('admin', 'agent')) DEFAULT 'agent',
      status TEXT CHECK(status IN ('enabled', 'disabled')) DEFAULT 'enabled',
      last_login_time TEXT,
      create_time TEXT DEFAULT (datetime('now')),
      update_time TEXT DEFAULT (datetime('now'))
    );

    -- 客户类型表
    CREATE TABLE IF NOT EXISTS customer_type (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      description TEXT,
      icon TEXT,
      persona_prompt TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      status TEXT DEFAULT 'enabled',
      create_time TEXT DEFAULT (datetime('now')),
      update_time TEXT DEFAULT (datetime('now'))
    );

    -- 陪练场景表
    CREATE TABLE IF NOT EXISTS practice_scenario (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      customer_type_id INTEGER,
      customer_type_name TEXT,
      dialog_flow TEXT,
      digital_human_config TEXT,
      status TEXT DEFAULT 'enabled',
      audit_status TEXT DEFAULT 'pending',
      sort_order INTEGER DEFAULT 0,
      create_time TEXT DEFAULT (datetime('now')),
      update_time TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (customer_type_id) REFERENCES customer_type(id)
    );

    -- 知识库表
    CREATE TABLE IF NOT EXISTS knowledge_base (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      keywords TEXT,
      status TEXT DEFAULT 'enabled',
      audit_status TEXT DEFAULT 'pending',
      create_time TEXT DEFAULT (datetime('now')),
      update_time TEXT DEFAULT (datetime('now'))
    );

    -- 评测记录表
    CREATE TABLE IF NOT EXISTS evaluation_record (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      scenario_id INTEGER NOT NULL,
      scenario_name TEXT,
      customer_type_id INTEGER,
      customer_type_name TEXT,
      messages TEXT NOT NULL,
      total_score INTEGER DEFAULT 0,
      speech_score INTEGER DEFAULT 0,
      product_score INTEGER DEFAULT 0,
      communication_score INTEGER DEFAULT 0,
      objection_score INTEGER DEFAULT 0,
      suggestions TEXT,
      create_time TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES sys_user(id),
      FOREIGN KEY (scenario_id) REFERENCES practice_scenario(id)
    );

    -- 验证码表
    CREATE TABLE IF NOT EXISTS sms_code (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      code TEXT NOT NULL,
      type TEXT DEFAULT 'login',
      expire_time TEXT NOT NULL,
      create_time TEXT DEFAULT (datetime('now'))
    );

    -- 成长分析表
    CREATE TABLE IF NOT EXISTS user_growth_analysis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      analysis_date TEXT NOT NULL,
      analysis_result TEXT NOT NULL,
      create_time TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES sys_user(id)
    );

    -- 系统配置表
    CREATE TABLE IF NOT EXISTS system_config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      config_key TEXT UNIQUE NOT NULL,
      config_value TEXT,
      description TEXT,
      category TEXT DEFAULT 'general',
      create_time TEXT DEFAULT (datetime('now')),
      update_time TEXT DEFAULT (datetime('now'))
    );
  `)

  // 初始化数据
  initData()
}

function initData() {
  // 检查是否已有数据
  const userCount = db.prepare('SELECT COUNT(*) as count FROM sys_user').get()
  if (userCount.count > 0) return

  // 初始化客户类型
  const customerTypes = [
    {
      name: '年轻职场人',
      code: 'young_worker',
      description: '25-35岁，首次了解寿险，注重性价比，疑问多、顾虑少，语气轻松',
      icon: 'smile-o',
      persona_prompt: '你是28岁的职场白领，首次了解寿险，对保险知识一知半解，核心关注保费高低、保障范围、理赔便捷性，说话语气轻松自然，会主动提出基础疑问（如"保费每月多少""理赔需要什么材料"），不刻意刁难，愿意倾听代理人讲解，偶尔会打断提问，贴合年轻职场人的沟通习惯。',
      sort_order: 1
    },
    {
      name: '中年家庭支柱',
      code: 'family_pillar',
      description: '35-45岁，有家庭责任，注重保障实用性，谨慎多疑，关注细节',
      icon: 'user-o',
      persona_prompt: '你是40岁的中年家庭支柱，上有老下有小，有基础保险认知，核心关注保障额度、理赔门槛、条款细节，说话语气沉稳，谨慎多疑，会反复追问关键信息（如"免责条款有哪些""生病住院都能赔吗"），会提出异议，需要代理人耐心解答、打消顾虑，不轻易被说服。',
      sort_order: 2
    },
    {
      name: '老年群体',
      code: 'elderly',
      description: '50-60岁，关注健康保障，理解能力稍弱，语速慢，需反复讲解',
      icon: 'friends-o',
      persona_prompt: '你是55岁的退休人员，核心关注健康保障、医疗险相关，对专业术语理解较慢，说话语速稍慢、语气温和，会要求代理人反复讲解关键内容（如"这个保障能报什么病""怎么申请理赔"），提问直白，不绕弯子，需要代理人耐心、通俗易懂地沟通，避免使用复杂术语。',
      sort_order: 3
    },
    {
      name: '高净值人群',
      code: 'high_net_worth',
      description: '40-50岁，有保险基础，关注资产传承、高端保障，注重专业度',
      icon: 'vipcard-o',
      persona_prompt: '你是45岁的高净值人群，有多年保险配置经验，了解基础寿险知识，核心关注资产传承、高端保障服务、隐私保护，说话语气专业、沉稳，提问精准（如"保额如何分配""高端医疗有哪些增值服务"），注重代理人的专业度和沟通逻辑，会提出专业异议，要求代理人给出专业、有针对性的解答。',
      sort_order: 4
    }
  ]

  const insertCustomerType = db.prepare(`
    INSERT INTO customer_type (name, code, description, icon, persona_prompt, sort_order)
    VALUES (@name, @code, @description, @icon, @persona_prompt, @sort_order)
  `)

  for (const ct of customerTypes) {
    insertCustomerType.run(ct)
  }

  // 初始化管理员账号 (密码: admin123，使用bcrypt加密)
  const bcrypt = require('bcryptjs')
  const adminPassword = bcrypt.hashSync('admin123', 10)
  db.prepare(`
    INSERT INTO sys_user (phone, password, name, role, status)
    VALUES (?, ?, ?, ?, ?)
  `).run('13800000000', adminPassword, '系统管理员', 'admin', 'enabled')

  // 初始化代理人测试账号 (密码: 123456)
  const agentPassword = bcrypt.hashSync('123456', 10)
  db.prepare(`
    INSERT INTO sys_user (phone, password, name, employee_id, role, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('13800000001', agentPassword, '张三', 'A001', 'agent', 'enabled')

  // 初始化默认场景 - 为所有4类客户添加场景
  const scenarios = [
    // 年轻职场人 (customer_type_id: 1)
    { name: '首次拜访', description: '模拟与客户的首次见面沟通，了解客户基本需求', customer_type_id: 1, customer_type_name: '年轻职场人' },
    { name: '需求分析', description: '深入了解客户的保险需求和经济状况', customer_type_id: 1, customer_type_name: '年轻职场人' },
    { name: '产品介绍', description: '向客户介绍寿险产品特点和保障内容', customer_type_id: 1, customer_type_name: '年轻职场人' },
    { name: '异议处理', description: '处理客户提出的疑虑和反对意见', customer_type_id: 1, customer_type_name: '年轻职场人' },
    { name: '促成签单', description: '把握时机，推动客户完成投保', customer_type_id: 1, customer_type_name: '年轻职场人' },
    // 中年家庭支柱 (customer_type_id: 2)
    { name: '首次拜访', description: '模拟与中年客户的首次见面，建立信任', customer_type_id: 2, customer_type_name: '中年家庭支柱' },
    { name: '需求分析', description: '深入了解家庭保障需求，评估保额', customer_type_id: 2, customer_type_name: '中年家庭支柱' },
    { name: '产品对比', description: '对比不同产品方案，分析利弊', customer_type_id: 2, customer_type_name: '中年家庭支柱' },
    { name: '条款详解', description: '详细讲解保险条款，解答疑惑', customer_type_id: 2, customer_type_name: '中年家庭支柱' },
    { name: '促成签单', description: '消除顾虑，推动签单', customer_type_id: 2, customer_type_name: '中年家庭支柱' },
    // 老年群体 (customer_type_id: 3)
    { name: '首次拜访', description: '与老年客户建立沟通，耐心倾听', customer_type_id: 3, customer_type_name: '老年群体' },
    { name: '需求了解', description: '了解健康保障需求，关注医疗险', customer_type_id: 3, customer_type_name: '老年群体' },
    { name: '产品讲解', description: '用通俗语言讲解保险责任', customer_type_id: 3, customer_type_name: '老年群体' },
    { name: '理赔说明', description: '详细说明理赔流程和注意事项', customer_type_id: 3, customer_type_name: '老年群体' },
    { name: '促成签单', description: '解答疑虑，完成投保', customer_type_id: 3, customer_type_name: '老年群体' },
    // 高净值人群 (customer_type_id: 4)
    { name: '首次拜访', description: '展现专业形象，建立高端服务体验', customer_type_id: 4, customer_type_name: '高净值人群' },
    { name: '需求挖掘', description: '了解资产传承和高端保障需求', customer_type_id: 4, customer_type_name: '高净值人群' },
    { name: '方案定制', description: '提供个性化财富规划方案', customer_type_id: 4, customer_type_name: '高净值人群' },
    { name: '高端服务', description: '介绍高端医疗和VIP服务', customer_type_id: 4, customer_type_name: '高净值人群' },
    { name: '资产传承', description: '讲解保险在资产传承中的作用', customer_type_id: 4, customer_type_name: '高净值人群' }
  ]

  const insertScenario = db.prepare(`
    INSERT INTO practice_scenario (name, description, customer_type_id, customer_type_name, status, audit_status)
    VALUES (@name, @description, @customer_type_id, @customer_type_name, 'enabled', 'approved')
  `)

  for (const s of scenarios) {
    insertScenario.run(s)
  }

  // 初始化知识库
  const knowledgeItems = [
    { title: '寿险基础知识', content: '人寿保险是以人的生命为保险标的，以被保险人的生存或死亡为保险金给付条件的人身保险。主要分为定期寿险、终身寿险、两全保险等。', category: 'product' },
    { title: '定期寿险特点', content: '定期寿险是指在保险合同约定的期间内，如果被保险人死亡或全残，则保险公司按照约定的保险金额给付保险金。特点：保费低、保障高、灵活性强，适合家庭经济支柱。', category: 'product' },
    { title: '终身寿险特点', content: '终身寿险提供终身保障，无论被保险人何时身故，保险公司都会给付保险金。特点：保障终身、现金价值、可作为遗产规划工具。', category: 'product' },
    { title: '标准开场白', content: '您好，我是XX保险的XXX，很高兴认识您。今天主要是想跟您聊聊保险方面的事情，看看有什么可以帮到您的。', category: 'speech' },
    { title: '需求挖掘话术', content: '在您之前了解的保险中，您最关注的是哪方面呢？是保障额度、理赔服务还是保费预算？方便跟我说说您的想法吗？', category: 'speech' },
    { title: '常见问题解答-保费', content: '保费是根据您的年龄、健康状况、保障需求等因素来确定的。我们会根据您的实际情况为您量身定制方案，确保性价比最优。', category: 'faq' },
    { title: '常见问题解答-理赔', content: '理赔是我们非常重要的服务。一般情况下，您只需要提供相关材料，我们会在规定时间内完成审核和打款。现在很多产品还支持闪赔服务。', category: 'faq' }
  ]

  const insertKnowledge = db.prepare(`
    INSERT INTO knowledge_base (title, content, category, status, audit_status)
    VALUES (@title, @content, @category, 'enabled', 'approved')
  `)

  for (const k of knowledgeItems) {
    insertKnowledge.run(k)
  }

  // 初始化系统配置（如果不存在）
  const configCount = db.prepare('SELECT COUNT(*) as count FROM system_config').get()
  if (configCount.count === 0) {
    const defaultConfigs = [
      { config_key: 'llm_provider', config_value: 'minimax', description: '通用大模型提供商', category: 'ai' },
      { config_key: 'llm_api_key', config_value: '', description: '通用大模型 API Key', category: 'ai' },
      { config_key: 'llm_model', config_value: 'MiniMax-M2.5', description: '通用大模型名称', category: 'ai' },
      { config_key: 'llm_base_url', config_value: 'https://api.minimaxi.com/anthropic', description: '通用大模型 API 地址', category: 'ai' },
      { config_key: 'tts_provider', config_value: 'qwen', description: 'TTS 语音合成提供商', category: 'tts' },
      { config_key: 'tts_api_key', config_value: '', description: 'TTS API Key', category: 'tts' },
      { config_key: 'tts_model', config_value: 'qwen3-tts-instruct-flash-realtime', description: 'TTS 模型名称', category: 'tts' }
    ]

    const insertConfig = db.prepare(`
      INSERT INTO system_config (config_key, config_value, description, category)
      VALUES (@config_key, @config_value, @description, @category)
    `)

    for (const c of defaultConfigs) {
      insertConfig.run(c)
    }
  }

  console.log('数据库初始化完成')
}

// 初始化数据库
initDatabase()

module.exports = db
