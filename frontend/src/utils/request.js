// API请求封装

import axios from 'axios'
import { showToast, showLoadingToast, closeToast } from 'vant'

const service = axios.create({
  baseURL: '/api',
  timeout: 120000
})

// 请求拦截器
service.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  error => {
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  response => {
    const res = response.data
    if (res.code === 200 || res.success) {
      return res
    } else {
      showToast(res.message || '请求失败')
      return Promise.reject(new Error(res.message || '请求失败'))
    }
  },
  error => {
    console.error('响应错误:', error)
    if (error.response) {
      if (error.response.status === 401) {
        showToast('登录已过期，请重新登录')
        localStorage.clear()
        window.location.href = '/login'
      } else {
        showToast(error.response.data?.message || '请求失败')
      }
    } else {
      showToast('网络错误')
    }
    return Promise.reject(error)
  }
)

export default service

// 通用请求方法
export function request(options) {
  return service(options)
}
