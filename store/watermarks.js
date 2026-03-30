import { defineStore } from 'pinia'
import { getStorage, setStorage } from '@/utils/storage'

const STORAGE_KEY = 'watermark_templates'

// 预置水印模板
const DEFAULT_TEMPLATES = [
  {
    id: 'tpl_classic',
    name: '经典时间地点',
    icon: '📍',
    category: 'basic',
    isPreset: true,
    fields: [
      { key: 'location', label: '地点', type: 'location', required: true, value: '' },
      { key: 'time', label: '时间', type: 'datetime', required: true, value: '' },
      { key: 'remark', label: '备注', type: 'text', required: false, value: '' },
    ],
    style: {
      position: 'bottom-left',   // top-left / top-right / bottom-left / bottom-right / center
      fontSize: 24,
      color: '#FFFFFF',
      bgColor: 'rgba(0,0,0,0.45)',
      padding: 16,
      lineHeight: 1.6,
      showLogo: false,
      logoPosition: 'right',
    }
  },
  {
    id: 'tpl_attendance',
    name: '考勤打卡',
    icon: '✅',
    category: 'work',
    isPreset: true,
    fields: [
      { key: 'userName', label: '姓名', type: 'text', required: true, value: '' },
      { key: 'company', label: '公司/部门', type: 'text', required: false, value: '' },
      { key: 'checkType', label: '打卡类型', type: 'select', required: true, value: '上班打卡',
        options: ['上班打卡', '下班打卡', '外出打卡', '拜访客户'] },
      { key: 'location', label: '打卡地点', type: 'location', required: true, value: '' },
      { key: 'time', label: '打卡时间', type: 'datetime', required: true, value: '' },
    ],
    style: {
      position: 'bottom-left',
      fontSize: 26,
      color: '#FFFFFF',
      bgColor: 'rgba(42,109,255,0.7)',
      padding: 20,
      lineHeight: 1.7,
      showLogo: true,
      logoText: '考勤',
    }
  },
  {
    id: 'tpl_engineering',
    name: '工程记录',
    icon: '🏗️',
    category: 'work',
    isPreset: true,
    fields: [
      { key: 'projectName', label: '项目名称', type: 'text', required: true, value: '' },
      { key: 'workContent', label: '施工内容', type: 'text', required: false, value: '' },
      { key: 'location', label: '施工地点', type: 'location', required: true, value: '' },
      { key: 'time', label: '记录时间', type: 'datetime', required: true, value: '' },
      { key: 'weather', label: '天气', type: 'text', required: false, value: '' },
      { key: 'recorder', label: '记录人', type: 'text', required: false, value: '' },
    ],
    style: {
      position: 'bottom-left',
      fontSize: 24,
      color: '#FFFFFF',
      bgColor: 'rgba(0,0,0,0.6)',
      padding: 18,
      lineHeight: 1.65,
      showLogo: false,
    }
  },
  {
    id: 'tpl_property',
    name: '物业巡查',
    icon: '🏢',
    category: 'work',
    isPreset: true,
    fields: [
      { key: 'patrolArea', label: '巡查区域', type: 'text', required: true, value: '' },
      { key: 'patrolContent', label: '巡查内容', type: 'text', required: false, value: '' },
      { key: 'patrolResult', label: '巡查结果', type: 'select', required: true, value: '正常',
        options: ['正常', '异常需处理', '已处理完毕'] },
      { key: 'patroller', label: '巡查人', type: 'text', required: false, value: '' },
      { key: 'location', label: '位置', type: 'location', required: true, value: '' },
      { key: 'time', label: '巡查时间', type: 'datetime', required: true, value: '' },
    ],
    style: {
      position: 'bottom-left',
      fontSize: 24,
      color: '#FFFFFF',
      bgColor: 'rgba(16,185,129,0.65)',
      padding: 18,
      lineHeight: 1.65,
      showLogo: false,
    }
  },
  {
    id: 'tpl_simple',
    name: '简约水印',
    icon: '🌟',
    category: 'basic',
    isPreset: true,
    fields: [
      { key: 'location', label: '地点', type: 'location', required: false, value: '' },
      { key: 'time', label: '时间', type: 'datetime', required: true, value: '' },
    ],
    style: {
      position: 'bottom-right',
      fontSize: 22,
      color: 'rgba(255,255,255,0.9)',
      bgColor: 'transparent',
      padding: 16,
      lineHeight: 1.5,
      showLogo: false,
    }
  },
  {
    id: 'tpl_delivery',
    name: '快递签收',
    icon: '📦',
    category: 'life',
    isPreset: true,
    fields: [
      { key: 'expressNo', label: '快递单号', type: 'text', required: false, value: '' },
      { key: 'deliveryCompany', label: '快递公司', type: 'text', required: false, value: '' },
      { key: 'signResult', label: '签收结果', type: 'select', required: true, value: '本人签收',
        options: ['本人签收', '代为签收', '门卫/前台签收'] },
      { key: 'location', label: '签收地址', type: 'location', required: true, value: '' },
      { key: 'time', label: '签收时间', type: 'datetime', required: true, value: '' },
    ],
    style: {
      position: 'bottom-left',
      fontSize: 24,
      color: '#FFFFFF',
      bgColor: 'rgba(255,167,38,0.75)',
      padding: 18,
      lineHeight: 1.65,
      showLogo: false,
    }
  }
]

export const useWatermarksStore = defineStore('watermarks', {
  state: () => ({
    templates: [],            // 所有模板列表
    activeTemplateId: 'tpl_classic',  // 当前选中模板 ID
    currentWatermarkData: {}, // 当前水印的字段值
    currentLocation: {        // 当前定位
      name: '',
      address: '',
      lat: 0,
      lng: 0
    }
  }),
  
  getters: {
    /**
     * 获取当前激活模板
     */
    activeTemplate: (state) => {
      return state.templates.find(t => t.id === state.activeTemplateId) || state.templates[0]
    },
    
    /**
     * 获取模板分类列表
     */
    categories: () => [
      { key: 'all', label: '全部' },
      { key: 'basic', label: '基础' },
      { key: 'work', label: '工作' },
      { key: 'life', label: '生活' },
      { key: 'custom', label: '自定义' },
    ],
    
    /**
     * 自定义模板
     */
    customTemplates: (state) => state.templates.filter(t => !t.isPreset),
  },
  
  actions: {
    /**
     * 初始化：加载模板
     */
    init() {
      const saved = getStorage(STORAGE_KEY)
      if (saved && saved.templates && saved.templates.length > 0) {
        // 合并预置模板（防止版本升级时预置模板丢失）
        const customTpls = saved.templates.filter(t => !t.isPreset)
        this.templates = [...DEFAULT_TEMPLATES, ...customTpls]
        this.activeTemplateId = saved.activeTemplateId || 'tpl_classic'
        this.currentWatermarkData = saved.currentWatermarkData || {}
      } else {
        this.templates = [...DEFAULT_TEMPLATES]
      }
    },
    
    /**
     * 切换当前模板
     */
    setActiveTemplate(templateId) {
      this.activeTemplateId = templateId
      this._persist()
    },
    
    /**
     * 更新当前水印字段值
     */
    updateWatermarkField(key, value) {
      this.currentWatermarkData = {
        ...this.currentWatermarkData,
        [key]: value
      }
      this._persist()
    },
    
    /**
     * 批量设置水印字段值
     */
    setWatermarkData(data) {
      this.currentWatermarkData = { ...this.currentWatermarkData, ...data }
      this._persist()
    },
    
    /**
     * 更新当前位置
     */
    setCurrentLocation(location) {
      this.currentLocation = location
      this.updateWatermarkField('location', location.name || location.address)
    },
    
    /**
     * 添加自定义模板
     */
    addCustomTemplate(template) {
      const id = `tpl_custom_${Date.now()}`
      const newTemplate = {
        ...template,
        id,
        isPreset: false,
        category: 'custom'
      }
      this.templates.push(newTemplate)
      this._persist()
      return id
    },
    
    /**
     * 删除自定义模板
     */
    deleteTemplate(templateId) {
      const tpl = this.templates.find(t => t.id === templateId)
      if (tpl && tpl.isPreset) {
        uni.showToast({ title: '预置模板不能删除', icon: 'none' })
        return false
      }
      this.templates = this.templates.filter(t => t.id !== templateId)
      if (this.activeTemplateId === templateId) {
        this.activeTemplateId = 'tpl_classic'
      }
      this._persist()
      return true
    },
    
    /**
     * 持久化
     */
    _persist() {
      setStorage(STORAGE_KEY, {
        templates: this.templates,
        activeTemplateId: this.activeTemplateId,
        currentWatermarkData: this.currentWatermarkData
      })
    }
  }
})
