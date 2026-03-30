import { defineStore } from 'pinia'
import { getStorage, setStorage } from '@/utils/storage'

const STORAGE_KEY = 'app_settings'

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    // 拍照设置
    shutterSound: true,           // 快门声
    saveOriginal: false,          // 保存原图
    savePath: '水印相机',         // 保存路径
    orientationCorrect: true,     // 照片方向校正
    logoWatermark: true,          // 右下角 Logo 水印
    photoResolution: '1080x1920', // 照片分辨率
    // 位置显示级别
    locationLevel: 'district',   // province / city / district / street
    // 水印字体
    watermarkFontSize: 24,        // px
    watermarkColor: '#FFFFFF',    // 水印文字颜色
    watermarkBgColor: 'rgba(0,0,0,0.4)', // 水印背景色
    // 用户信息
    userName: '用户',
    userAvatar: '',
    userId: '',
    // 其他
    privacyAccepted: false,
    firstLaunch: true,
  }),
  
  getters: {
    resolutionOptions: () => [
      { label: '标准 (1080×1920)', value: '1080x1920' },
      { label: '高清 (1440×2560)', value: '1440x2560' },
      { label: '超清 (1800×2400)', value: '1800x2400' },
    ],
    locationLevelOptions: () => [
      { label: '省级', value: 'province' },
      { label: '市级', value: 'city' },
      { label: '区县级', value: 'district' },
      { label: '街道级', value: 'street' },
    ]
  },
  
  actions: {
    /**
     * 初始化：从本地存储读取设置
     */
    init() {
      const saved = getStorage(STORAGE_KEY)
      if (saved) {
        Object.assign(this.$state, saved)
      }
    },
    
    /**
     * 更新单个设置项
     */
    updateSetting(key, value) {
      if (key in this.$state) {
        this.$state[key] = value
        this._persist()
      }
    },
    
    /**
     * 批量更新设置
     */
    updateSettings(settings) {
      Object.assign(this.$state, settings)
      this._persist()
    },
    
    /**
     * 持久化到本地存储
     */
    _persist() {
      setStorage(STORAGE_KEY, this.$state)
    },
    
    /**
     * 重置所有设置
     */
    resetSettings() {
      this.$reset()
      this._persist()
    }
  }
})
