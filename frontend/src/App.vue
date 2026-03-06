<template>
  <router-view />
</template>

<script setup>
</script>

<style>
/* ==================== 全局设计系统 ==================== */
:root {
  /* 主色调 - 暖橙色系 */
  --primary-color: #FF9500;
  --primary-light: #FFB84D;
  --primary-dark: #E68500;
  --primary-bg: #FFF3E0;

  /* 辅助色 */
  --secondary-color: #FFCC00;
  --success-color: #07C160;
  --warning-color: #FF976A;
  --danger-color: #EE0A24;

  /* 背景色 */
  --bg-color: #FFF9F0;
  --bg-card: #FFFFFF;
  --bg-gray: #F5F5F5;

  /* 文字颜色 */
  --text-primary: #333333;
  --text-secondary: #666666;
  --text-tertiary: #999999;
  --text-white: #FFFFFF;

  /* 边框和圆角 */
  --border-color: rgba(255, 149, 0, 0.15);
  --border-radius: 12px;
  --border-radius-lg: 16px;
  --border-radius-xl: 24px;

  /* 阴影 */
  --shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.06);
  --shadow-md: 0 4px 16px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 8px 24px rgba(255, 149, 0, 0.15);

  /* 间距 */
  --spacing-xs: 8px;
  --spacing-sm: 12px;
  --spacing-md: 16px;
  --spacing-lg: 20px;
  --spacing-xl: 24px;

  /* 字体 */
  --font-size-xs: 12px;
  --font-size-sm: 13px;
  --font-size-base: 14px;
  --font-size-md: 16px;
  --font-size-lg: 18px;
  --font-size-xl: 20px;
  --font-size-xxl: 24px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: var(--bg-color);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: var(--text-primary);
  line-height: 1.5;
}

#app {
  width: 100%;
  min-height: 100vh;
}

/* ==================== 通用组件样式覆盖 ==================== */

/* 导航栏 */
.van-nav-bar {
  background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-light) 100%) !important;
}

.van-nav-bar__title,
.van-nav-bar__left .van-icon {
  color: var(--text-white) !important;
}

/* 按钮 */
.van-button--primary {
  background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-light) 100%) !important;
  border: none !important;
  box-shadow: 0 4px 12px rgba(255, 149, 0, 0.3) !important;
}

.van-button--primary:active {
  transform: translateY(1px);
  box-shadow: 0 2px 6px rgba(255, 149, 0, 0.3) !important;
}

/* 输入框 */
.van-field__control {
  font-size: var(--font-size-base) !important;
}

.van-cell-group--inset {
  border-radius: var(--border-radius) !important;
}

/* 标签 */
.van-tag--success {
  background: linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%) !important;
  color: var(--success-color) !important;
  border: none !important;
}

.van-tag--warning {
  background: linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%) !important;
  color: var(--warning-color) !important;
  border: none !important;
}

/* 加载动画 */
.van-loading__spinner {
  color: var(--primary-color) !important;
}

/* 弹窗 */
.van-dialog__confirm {
  color: var(--primary-color) !important;
}

/* 通用卡片 */
.card {
  background: var(--bg-card);
  border-radius: var(--border-radius-lg);
  padding: var(--spacing-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
}

/* 通用标题 */
.section-title {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: var(--spacing-md);
  padding-left: var(--spacing-sm);
  border-left: 4px solid var(--primary-color);
}
</style>
