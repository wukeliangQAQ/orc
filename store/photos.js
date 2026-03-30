import { defineStore } from 'pinia'
import { getStorage, setStorage } from '@/utils/storage'

const STORAGE_KEY = 'saved_photos'

export const usePhotosStore = defineStore('photos', {
  state: () => ({
    photos: [],      // 照片列表 [{id, path, tempPath, time, watermarkData, templateId}]
    isLoading: false,
  }),
  
  getters: {
    /**
     * 按日期分组的照片
     */
    photosByDate: (state) => {
      const groups = {}
      state.photos.forEach(photo => {
        const date = new Date(photo.time)
        const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
        if (!groups[key]) groups[key] = []
        groups[key].push(photo)
      })
      // 按日期倒序
      return Object.entries(groups)
        .sort((a, b) => b[0] > a[0] ? 1 : -1)
        .map(([date, photos]) => ({ date, photos }))
    },
    
    /**
     * 最近一张照片
     */
    latestPhoto: (state) => state.photos.length > 0 ? state.photos[0] : null,
    
    /**
     * 照片总数
     */
    totalCount: (state) => state.photos.length
  },
  
  actions: {
    /**
     * 初始化：从本地存储加载照片列表
     */
    init() {
      const saved = getStorage(STORAGE_KEY)
      if (saved && Array.isArray(saved)) {
        this.photos = saved
      }
    },
    
    /**
     * 添加照片记录
     * @param {object} photoInfo - { path, tempPath, watermarkData, templateId }
     */
    addPhoto(photoInfo) {
      const photo = {
        id: `photo_${Date.now()}`,
        time: new Date().toISOString(),
        ...photoInfo
      }
      this.photos.unshift(photo)
      this._persist()
      return photo
    },
    
    /**
     * 删除照片
     * @param {string} photoId
     */
    deletePhoto(photoId) {
      this.photos = this.photos.filter(p => p.id !== photoId)
      this._persist()
    },
    
    /**
     * 批量删除
     * @param {string[]} photoIds
     */
    deletePhotos(photoIds) {
      const idSet = new Set(photoIds)
      this.photos = this.photos.filter(p => !idSet.has(p.id))
      this._persist()
    },
    
    /**
     * 清空所有记录
     */
    clearAll() {
      this.photos = []
      this._persist()
    },
    
    /**
     * 持久化
     */
    _persist() {
      setStorage(STORAGE_KEY, this.photos)
    }
  }
})
