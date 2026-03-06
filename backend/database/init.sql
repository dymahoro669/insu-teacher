-- 寿险智能陪练系统数据库脚本
-- 数据库名: insu_teacher
-- 创建时间: 2026-02-26

-- 创建数据库
CREATE DATABASE IF NOT EXISTS insu_teacher DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE insu_teacher;

-- ==================== 用户表 ====================
CREATE TABLE IF NOT EXISTS `sys_user` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `phone` VARCHAR(20) NOT NULL COMMENT '手机号',
  `password` VARCHAR(100) DEFAULT NULL COMMENT '密码(加密存储)',
  `name` VARCHAR(50) DEFAULT NULL COMMENT '姓名',
  `employee_id` VARCHAR(50) DEFAULT NULL COMMENT '员工工号',
  `role` ENUM('admin', 'agent') NOT NULL DEFAULT 'agent' COMMENT '角色: admin-管理员, agent-代理人',
  `status` ENUM('enabled', 'disabled') NOT NULL DEFAULT 'enabled' COMMENT '状态: enabled-启用, disabled-禁用',
  `last_login_time` DATETIME DEFAULT NULL COMMENT '最后登录时间',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_phone` (`phone`),
  UNIQUE KEY `uk_employee_id` (`employee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- ==================== 客户类型表 ====================
CREATE TABLE IF NOT EXISTS `customer_type` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '客户类型ID',
  `name` VARCHAR(50) NOT NULL COMMENT '类型名称',
  `code` VARCHAR(20) NOT NULL COMMENT '类型编码',
  `description` TEXT COMMENT '类型描述',
  `icon` VARCHAR(50) DEFAULT NULL COMMENT '图标',
  `persona_prompt` TEXT NOT NULL COMMENT '人设提示词',
  `sort_order` INT DEFAULT 0 COMMENT '排序',
  `status` ENUM('enabled', 'disabled') NOT NULL DEFAULT 'enabled' COMMENT '状态',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='客户类型表';

-- ==================== 陪练场景表 ====================
CREATE TABLE IF NOT EXISTS `practice_scenario` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '场景ID',
  `name` VARCHAR(100) NOT NULL COMMENT '场景名称',
  `description` TEXT COMMENT '场景描述',
  `customer_type_id` BIGINT NOT NULL COMMENT '客户类型ID',
  `customer_type_name` VARCHAR(50) DEFAULT NULL COMMENT '客户类型名称',
  `dialog_flow` JSON COMMENT '对话流程配置',
  `digital_human_config` JSON COMMENT '数字人配置',
  `status` ENUM('enabled', 'disabled') NOT NULL DEFAULT 'enabled' COMMENT '状态',
  `audit_status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending' COMMENT '审核状态',
  `sort_order` INT DEFAULT 0 COMMENT '排序',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_customer_type` (`customer_type_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='陪练场景表';

-- ==================== 知识库表 ====================
CREATE TABLE IF NOT EXISTS `knowledge_base` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '知识ID',
  `title` VARCHAR(200) NOT NULL COMMENT '标题',
  `content` TEXT NOT NULL COMMENT '内容',
  `category` VARCHAR(50) NOT NULL COMMENT '分类: product-产品知识, speech-话术规范, faq-常见问题, policy-政策法规',
  `keywords` VARCHAR(500) DEFAULT NULL COMMENT '关键词',
  `status` ENUM('enabled', 'disabled') NOT NULL DEFAULT 'enabled' COMMENT '状态',
  `audit_status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending' COMMENT '审核状态',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='知识库表';

-- ==================== 评测记录表 ====================
CREATE TABLE IF NOT EXISTS `evaluation_record` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '评测ID',
  `user_id` BIGINT NOT NULL COMMENT '用户ID',
  `scenario_id` BIGINT NOT NULL COMMENT '场景ID',
  `scenario_name` VARCHAR(100) DEFAULT NULL COMMENT '场景名称',
  `customer_type_id` BIGINT NOT NULL COMMENT '客户类型ID',
  `customer_type_name` VARCHAR(50) DEFAULT NULL COMMENT '客户类型名称',
  `messages` JSON NOT NULL COMMENT '对话记录',
  `total_score` INT DEFAULT 0 COMMENT '总分',
  `speech_score` INT DEFAULT 0 COMMENT '话术合规性得分',
  `product_score` INT DEFAULT 0 COMMENT '产品准确性得分',
  `communication_score` INT DEFAULT 0 COMMENT '沟通流畅度得分',
  `objection_score` INT DEFAULT 0 COMMENT '异议处理能力得分',
  `suggestions` TEXT COMMENT '改进建议(JSON数组)',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评测记录表';

-- ==================== 验证码表 ====================
CREATE TABLE IF NOT EXISTS `sms_code` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT 'ID',
  `phone` VARCHAR(20) NOT NULL COMMENT '手机号',
  `code` VARCHAR(10) NOT NULL COMMENT '验证码',
  `type` VARCHAR(20) DEFAULT 'login' COMMENT '验证码类型',
  `expire_time` DATETIME NOT NULL COMMENT '过期时间',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='验证码表';

-- ==================== 初始化数据 ====================

-- 初始化客户类型
INSERT INTO `customer_type` (`name`, `code`, `description`, `icon`, `persona_prompt`, `sort_order`, `status`) VALUES
('年轻职场人', 'young_worker', '25-35岁，首次了解寿险，注重性价比，疑问多、顾虑少，语气轻松', 'smile-o', '你是28岁的职场白领，首次了解寿险，对保险知识一知半解，核心关注保费高低、保障范围、理赔便捷性，说话语气轻松自然，会主动提出基础疑问（如"保费每月多少""理赔需要什么材料"），不刻意刁难，愿意倾听代理人讲解，偶尔会打断提问，贴合年轻职场人的沟通习惯。', 1, 'enabled'),
('中年家庭支柱', 'family_pillar', '35-45岁，有家庭责任，注重保障实用性，谨慎多疑，关注细节', 'user-o', '你是40岁的中年家庭支柱，上有老下有小，有基础保险认知，核心关注保障额度、理赔门槛、条款细节，说话语气沉稳，谨慎多疑，会反复追问关键信息（如"免责条款有哪些""生病住院都能赔吗"），会提出异议，需要代理人耐心解答、打消顾虑，不轻易被说服。', 2, 'enabled'),
('老年群体', 'elderly', '50-60岁，关注健康保障，理解能力稍弱，语速慢，需反复讲解', 'friends-o', '你是55岁的退休人员，核心关注健康保障、医疗险相关，对专业术语理解较慢，说话语速稍慢、语气温和，会要求代理人反复讲解关键内容（如"这个保障能报什么病""怎么申请理赔"），提问直白，不绕弯子，需要代理人耐心、通俗易懂地沟通，避免使用复杂术语。', 3, 'enabled'),
('高净值人群', 'high_net_worth', '40-50岁，有保险基础，关注资产传承、高端保障，注重专业度', 'vipcard-o', '你是45岁的高净值人群，有多年保险配置经验，了解基础寿险知识，核心关注资产传承、高端保障服务、隐私保护，说话语气专业、沉稳，提问精准（如"保额如何分配""高端医疗有哪些增值服务"），注重代理人的专业度和沟通逻辑，会提出专业异议，要求代理人给出专业、有针对性的解答。', 4, 'enabled');

-- 初始化管理员账号 (密码: admin123)
INSERT INTO `sys_user` (`phone`, `password`, `name`, `role`, `status`) VALUES
('13800000000', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iKTVKIUi', '系统管理员', 'admin', 'enabled');

-- 初始化默认场景
INSERT INTO `practice_scenario` (`name`, `description`, `customer_type_id`, `customer_type_name`, `status`, `audit_status`) VALUES
('首次拜访', '模拟与客户的首次见面沟通，了解客户基本需求', 1, '年轻职场人', 'enabled', 'approved'),
('需求分析', '深入了解客户的保险需求和经济状况', 1, '年轻职场人', 'enabled', 'approved'),
('产品介绍', '向客户介绍寿险产品特点和保障内容', 1, '年轻职场人', 'enabled', 'approved'),
('异议处理', '处理客户提出的疑虑和反对意见', 1, '年轻职场人', 'enabled', 'approved'),
('促成签单', '把握时机，推动客户完成投保', 1, '年轻职场人', 'enabled', 'approved');

-- 初始化知识库
INSERT INTO `knowledge_base` (`title`, `content`, `category`, `status`, `audit_status`) VALUES
('寿险基础知识', '人寿保险是以人的生命为保险标的，以被保险人的生存或死亡为保险金给付条件的人身保险。主要分为定期寿险、终身寿险、两全保险等。', 'product', 'enabled', 'approved'),
('定期寿险特点', '定期寿险是指在保险合同约定的期间内，如果被保险人死亡或全残，则保险公司按照约定的保险金额给付保险金。特点：保费低、保障高、灵活性强，适合家庭经济支柱。', 'product', 'enabled', 'approved'),
('终身寿险特点', '终身寿险提供终身保障，无论被保险人何时身故，保险公司都会给付保险金。特点：保障终身、现金价值、可作为遗产规划工具。', 'product', 'enabled', 'approved'),
('标准开场白', '您好，我是XX保险的XXX，很高兴认识您。今天主要是想跟您聊聊保险方面的事情，看看有什么可以帮到您的。', 'speech', 'enabled', 'approved'),
('需求挖掘话术', '在您之前了解的保险中，您最关注的是哪方面呢？是保障额度、理赔服务还是保费预算？方便跟我说说您的想法吗？', 'speech', 'enabled', 'approved'),
('常见问题解答-保费', '保费是根据您的年龄、健康状况、保障需求等因素来确定的。我们会根据您的实际情况为您量身定制方案，确保性价比最优。', 'faq', 'enabled', 'approved'),
('常见问题解答-理赔', '理赔是我们非常重要的服务。一般情况下，您只需要提供相关材料，我们会在规定时间内完成审核和打款。现在很多产品还支持闪赔服务。', 'faq', 'enabled', 'approved');

-- 评测提示词配置
INSERT INTO `knowledge_base` (`title`, `content`, `category`, `status`, `audit_status`) VALUES
('AI评测提示词', '你是专业的寿险代理人陪练评测师，负责对代理人与数字人（客户角色）的陪练对话进行客观打分（0-100分）。评分依据：1. 话术合规性（30分）：是否符合知识库中的寿险话术规范；2. 产品准确性（30分）：是否准确传递寿险相关知识，无错误表述；3. 沟通流畅度（20分）：对话逻辑清晰、无卡顿，语气贴合客户沟通场景；4. 异议处理能力（20分）：面对数字人（客户）提出的疑问，能否精准回应、有效解决。请基于提供的陪练对话记录和知识库内容，给出总分、各维度得分，以及1-2条简洁可落地的改进建议，语言简洁，不冗余，适配H5评测报告展示。', 'policy', 'enabled', 'approved');

-- 初始化代理人测试账号 (密码: 123456)
INSERT INTO `sys_user` (`phone`, `password`, `name`, `employee_id`, `role`, `status`) VALUES
('13800000001', '$2a$10$8jZ5pXqKhS3eNxEo5jVJzeTnY5W8P5wL6n7ZxqYqK9R8nK5hG3r6tS', '张三', 'A001', 'agent', 'enabled');
