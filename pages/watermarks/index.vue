<template>
  <view class="watermarks-page">
    <NavBar title="水印模板" bg-color="#FFFFFF">
      <template #right>
        <text class="nav-action" @click="showCustomEditor = true">+ 自定义</text>
      </template>
    </NavBar>

    <!-- 分类 Tab -->
    <view class="category-tabs">
      <scroll-view scroll-x class="tabs-scroll">
        <view class="tabs-list">
          <view
            v-for="cat in categories"
            :key="cat.key"
            class="tab-item"
            :class="{ active: currentCategory === cat.key }"
            @click="currentCategory = cat.key"
          >
            <text class="tab-text">{{ cat.label }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 模板网格 -->
    <scroll-view class="templates-scroll" scroll-y>
      <view class="templates-grid">
        <view
          v-for="tpl in filteredTemplates"
          :key="tpl.id"
          class="template-card"
          :class="{ selected: activeTemplateId === tpl.id }"
          @click="selectTemplate(tpl)"
          @longpress="onLongPress(tpl)"
        >
          <!-- 选中标记 -->
          <view v-if="activeTemplateId === tpl.id" class="selected-badge">
            <text class="selected-check">✓</text>
          </view>

          <!-- 预览区域 -->
          <view class="tpl-preview">
            <view class="preview-bg">
              <!-- 模拟照片背景 -->
              <view class="mock-photo"></view>
              <!-- 水印预览 -->
              <view class="wm-preview-overlay" :class="'pos-' + tpl.style.position">
                <view class="wm-preview-box" :style="getWmBgStyle(tpl)">
                  <view v-for="field in tpl.fields.slice(0, 3)" :key="field.key" class="wm-preview-line">
                    <text class="wm-preview-text" :style="getWmTextStyle(tpl)">
                      {{ field.label }}：示例内容
                    </text>
                  </view>
                </view>
              </view>
            </view>
          </view>

          <!-- 模板信息 -->
          <view class="tpl-info">
            <view class="tpl-icon-name">
              <text class="tpl-icon">{{ tpl.icon }}</text>
              <text class="tpl-name">{{ tpl.name }}</text>
            </view>
            <view class="tpl-fields-count">
              <text class="fields-text">{{ tpl.fields.length }} 个字段</text>
            </view>
          </view>

          <!-- 非预置标签 -->
          <view v-if="!tpl.isPreset" class="custom-tag">
            <text class="custom-tag-text">自定义</text>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="filteredTemplates.length === 0" class="empty-state">
        <text class="empty-icon">📋</text>
        <text class="empty-text">暂无该分类模板</text>
      </view>

      <view class="bottom-padding"></view>
    </scroll-view>

    <!-- 操作弹框 (长按) -->
    <view v-if="showActionSheet" class="modal-overlay" @click="showActionSheet = false">
      <view class="action-sheet" @click.stop>
        <view class="action-sheet-title">
          <text>{{ selectedTpl?.name }}</text>
        </view>
        <view class="action-item" @click="doSelectTemplate">
          <text class="action-text">使用此模板</text>
        </view>
        <view class="action-item danger" v-if="!selectedTpl?.isPreset" @click="doDeleteTemplate">
          <text class="action-text danger">删除模板</text>
        </view>
        <view class="action-cancel" @click="showActionSheet = false">
          <text class="cancel-text">取消</text>
        </view>
      </view>
    </view>

    <!-- 自定义水印编辑弹框 -->
    <view v-if="showCustomEditor" class="modal-overlay" @click.self="showCustomEditor = false">
      <view class="custom-editor">
        <view class="editor-header">
          <text class="editor-title">新建自定义水印</text>
          <text class="editor-close" @click="showCustomEditor = false">✕</text>
        </view>

        <scroll-view class="editor-scroll" scroll-y>
          <view class="editor-form">
            <view class="form-item">
              <text class="form-label">模板名称</text>
              <input
                class="form-input"
                v-model="customForm.name"
                placeholder="请输入模板名称"
                maxlength="20"
              />
            </view>

            <view class="form-item">
              <text class="form-label">选择图标</text>
              <view class="icon-grid">
                <text
                  v-for="icon in iconOptions"
                  :key="icon"
                  class="icon-option"
                  :class="{ active: customForm.icon === icon }"
                  @click="customForm.icon = icon"
                >{{ icon }}</text>
              </view>
            </view>

            <view class="form-item">
              <text class="form-label">添加字段</text>
              <view v-for="(field, idx) in customForm.fields" :key="idx" class="custom-field-item">
                <input
                  class="field-name-input"
                  v-model="field.label"
                  :placeholder="'字段' + (idx + 1) + '名称'"
                />
                <view class="remove-field" @click="removeField(idx)">
                  <text>✕</text>
                </view>
              </view>
              <view class="add-field-btn" @click="addField">
                <text>+ 添加字段</text>
              </view>
            </view>

            <view class="form-item">
              <text class="form-label">水印位置</text>
              <picker
                mode="selector"
                :range="positionLabels"
                :value="customForm.positionIdx"
                @change="customForm.positionIdx = $event.detail.value"
              >
                <view class="form-select">
                  <text>{{ positionLabels[customForm.positionIdx] }}</text>
                  <text>›</text>
                </view>
              </picker>
            </view>

            <view class="form-item">
              <text class="form-label">水印颜色</text>
              <view class="color-options">
                <view
                  v-for="color in colorOptions"
                  :key="color.bg"
                  class="color-item"
                  :class="{ active: customForm.bgColor === color.bg }"
                  :style="{ background: color.bg }"
                  @click="customForm.bgColor = color.bg; customForm.textColor = color.text"
                >
                  <text v-if="customForm.bgColor === color.bg" class="color-check" :style="{ color: color.text }">✓</text>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>

        <view class="editor-footer">
          <view class="btn-cancel" @click="showCustomEditor = false">取消</view>
          <view class="btn-save" @click="saveCustomTemplate">保存</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { useWatermarksStore } from '@/store/watermarks'
import NavBar from '@/components/common/NavBar.vue'

const watermarksStore = useWatermarksStore()

const currentCategory = ref('all')
const showActionSheet = ref(false)
const showCustomEditor = ref(false)
const selectedTpl = ref(null)

const categories = computed(() => watermarksStore.categories)
const activeTemplateId = computed(() => watermarksStore.activeTemplateId)

const filteredTemplates = computed(() => {
  if (currentCategory.value === 'all') return watermarksStore.templates
  return watermarksStore.templates.filter(t => t.category === currentCategory.value)
})

// ---- 模板操作 ----
function selectTemplate(tpl) {
  watermarksStore.setActiveTemplate(tpl.id)
  uni.showToast({ title: `已切换到「${tpl.name}」`, icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}

function onLongPress(tpl) {
  selectedTpl.value = tpl
  showActionSheet.value = true
}

function doSelectTemplate() {
  if (selectedTpl.value) selectTemplate(selectedTpl.value)
  showActionSheet.value = false
}

function doDeleteTemplate() {
  if (!selectedTpl.value) return
  uni.showModal({
    title: '确认删除',
    content: `确定删除模板「${selectedTpl.value.name}」吗？`,
    success: (res) => {
      if (res.confirm) {
        watermarksStore.deleteTemplate(selectedTpl.value.id)
        uni.showToast({ title: '已删除', icon: 'success' })
      }
    }
  })
  showActionSheet.value = false
}

// ---- 水印样式 ----
function getWmBgStyle(tpl) {
  const s = tpl.style || {}
  return `background: ${s.bgColor || 'rgba(0,0,0,0.45)'}; padding: 6rpx 10rpx;`
}

function getWmTextStyle(tpl) {
  const s = tpl.style || {}
  return `color: ${s.color || '#FFFFFF'}; font-size: 16rpx;`
}

// ---- 自定义模板 ----
const positionKeys = ['bottom-left', 'bottom-right', 'top-left', 'top-right', 'center']
const positionLabels = ['左下角', '右下角', '左上角', '右上角', '居中']
const iconOptions = ['📍', '✅', '🏗️', '🏢', '📦', '📸', '🌟', '🔑', '📋', '🚗', '🌿', '💼']
const colorOptions = [
  { bg: 'rgba(0,0,0,0.45)', text: '#FFFFFF' },
  { bg: 'rgba(42,109,255,0.7)', text: '#FFFFFF' },
  { bg: 'rgba(16,185,129,0.65)', text: '#FFFFFF' },
  { bg: 'rgba(255,167,38,0.75)', text: '#FFFFFF' },
  { bg: 'rgba(239,68,68,0.65)', text: '#FFFFFF' },
  { bg: 'rgba(255,255,255,0.85)', text: '#1F2937' },
]

const customForm = reactive({
  name: '',
  icon: '📍',
  fields: [{ label: '地点', key: 'location', type: 'location' }, { label: '时间', key: 'time', type: 'datetime' }],
  positionIdx: 0,
  bgColor: 'rgba(0,0,0,0.45)',
  textColor: '#FFFFFF',
})

function addField() {
  customForm.fields.push({ label: '', key: `field_${Date.now()}`, type: 'text' })
}

function removeField(idx) {
  customForm.fields.splice(idx, 1)
}

function saveCustomTemplate() {
  if (!customForm.name.trim()) {
    uni.showToast({ title: '请输入模板名称', icon: 'none' })
    return
  }
  if (customForm.fields.length === 0) {
    uni.showToast({ title: '至少需要一个字段', icon: 'none' })
    return
  }
  const tpl = {
    name: customForm.name,
    icon: customForm.icon,
    fields: customForm.fields.map(f => ({
      key: f.key || `field_${Date.now()}`,
      label: f.label || '未命名',
      type: f.type || 'text',
      required: false,
      value: ''
    })),
    style: {
      position: positionKeys[customForm.positionIdx],
      fontSize: 24,
      color: customForm.textColor,
      bgColor: customForm.bgColor,
      padding: 16,
      lineHeight: 1.6,
    }
  }
  const id = watermarksStore.addCustomTemplate(tpl)
  showCustomEditor.value = false
  uni.showToast({ title: '创建成功', icon: 'success' })
  // 重置表单
  Object.assign(customForm, { name: '', icon: '📍', fields: [], positionIdx: 0 })
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.watermarks-page {
  min-height: 100vh;
  background: $bg-color;
}

.nav-action {
  font-size: 28rpx;
  color: $primary-color;
  font-weight: 600;
}

/* ---- 分类 Tab ---- */
.category-tabs {
  background: $card-bg;
  border-bottom: 1rpx solid $border-color;
  
  .tabs-scroll { white-space: nowrap; }
  
  .tabs-list {
    display: flex;
    padding: 0 24rpx;
    gap: 8rpx;
    height: 88rpx;
    align-items: center;
  }
  
  .tab-item {
    padding: 12rpx 28rpx;
    border-radius: 30rpx;
    transition: all 0.2s ease;
    
    .tab-text {
      font-size: 28rpx;
      color: $text-secondary;
      font-weight: 500;
    }
    
    &.active {
      background: $primary-color;
      
      .tab-text { color: white; }
    }
  }
}

/* ---- 模板网格 ---- */
.templates-scroll {
  height: calc(100vh - 220rpx);
}

.templates-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24rpx;
  padding: 24rpx;
}

.template-card {
  background: $card-bg;
  border-radius: $radius-lg;
  overflow: hidden;
  box-shadow: $shadow;
  border: 3rpx solid transparent;
  transition: all 0.25s $ease-spring;
  position: relative;
  
  &.selected {
    border-color: $primary-color;
    box-shadow: 0 8rpx 24rpx rgba(42, 109, 255, 0.2);
  }
  
  &:active {
    transform: scale(0.97);
  }
  
  .selected-badge {
    position: absolute;
    top: 12rpx;
    right: 12rpx;
    z-index: 5;
    width: 44rpx;
    height: 44rpx;
    border-radius: 50%;
    background: $primary-color;
    display: flex;
    align-items: center;
    justify-content: center;
    
    .selected-check {
      color: white;
      font-size: 24rpx;
      font-weight: 700;
    }
  }
}

/* ---- 模板预览区 ---- */
.tpl-preview {
  height: 200rpx;
  
  .preview-bg {
    width: 100%;
    height: 100%;
    position: relative;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    
    .mock-photo {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        160deg,
        rgba(100,150,255,0.5) 0%,
        rgba(50,80,180,0.5) 60%,
        rgba(20,40,120,0.8) 100%
      );
    }
    
    .wm-preview-overlay {
      position: absolute;
      margin: 10rpx;
      
      &.pos-bottom-left   { bottom: 0; left: 0; }
      &.pos-bottom-right  { bottom: 0; right: 0; }
      &.pos-top-left      { top: 0; left: 0; }
      &.pos-top-right     { top: 0; right: 0; }
      &.pos-center        {
        top: 50%; left: 50%;
        transform: translate(-50%, -50%);
      }
      
      .wm-preview-box {
        border-radius: 6rpx;
        
        .wm-preview-line {
          .wm-preview-text {
            display: block;
            line-height: 1.6;
          }
        }
      }
    }
  }
}

/* ---- 模板信息 ---- */
.tpl-info {
  padding: 16rpx 20rpx;
  
  .tpl-icon-name {
    display: flex;
    align-items: center;
    gap: 10rpx;
    margin-bottom: 6rpx;
    
    .tpl-icon { font-size: 32rpx; }
    
    .tpl-name {
      font-size: 28rpx;
      font-weight: 600;
      color: $text-primary;
      flex: 1;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  }
  
  .tpl-fields-count {
    .fields-text {
      font-size: 22rpx;
      color: $text-hint;
    }
  }
}

/* ---- 自定义标签 ---- */
.custom-tag {
  position: absolute;
  top: 12rpx;
  left: 12rpx;
  background: $secondary-color;
  border-radius: 10rpx;
  padding: 4rpx 12rpx;
  
  .custom-tag-text {
    font-size: 18rpx;
    color: white;
    font-weight: 600;
  }
}

/* ---- Action Sheet ---- */
.action-sheet {
  width: 100%;
  background: $card-bg;
  border-radius: 28rpx 28rpx 0 0;
  overflow: hidden;
  
  .action-sheet-title {
    padding: 30rpx;
    border-bottom: 1rpx solid $border-color;
    text-align: center;
    font-size: 28rpx;
    color: $text-secondary;
  }
  
  .action-item {
    padding: 36rpx 30rpx;
    border-bottom: 1rpx solid $border-color;
    text-align: center;
    
    .action-text {
      font-size: 32rpx;
      color: $text-primary;
      
      &.danger { color: $error-color; }
    }
  }
  
  .action-cancel {
    padding: 36rpx 30rpx;
    text-align: center;
    margin-top: 12rpx;
    
    .cancel-text {
      font-size: 32rpx;
      color: $text-secondary;
      font-weight: 500;
    }
  }
}

/* ---- 自定义编辑器 ---- */
.custom-editor {
  width: 100%;
  max-height: 85vh;
  background: $card-bg;
  border-radius: 28rpx 28rpx 0 0;
  display: flex;
  flex-direction: column;
  
  .editor-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 32rpx 30rpx 24rpx;
    border-bottom: 1rpx solid $border-color;
    
    .editor-title {
      font-size: 32rpx;
      font-weight: 700;
      color: $text-primary;
    }
    
    .editor-close {
      font-size: 32rpx;
      color: $text-hint;
      padding: 8rpx;
    }
  }
  
  .editor-scroll {
    flex: 1;
    
    .editor-form {
      padding: 24rpx 30rpx;
      
      .form-item {
        margin-bottom: 32rpx;
        
        .form-label {
          display: block;
          font-size: 26rpx;
          color: $text-secondary;
          font-weight: 500;
          margin-bottom: 16rpx;
        }
        
        .form-input {
          width: 100%;
          height: 80rpx;
          border: 1rpx solid $border-color;
          border-radius: $radius-md;
          padding: 0 24rpx;
          font-size: 28rpx;
          color: $text-primary;
          background: $bg-color;
        }
        
        .form-select {
          display: flex;
          justify-content: space-between;
          align-items: center;
          height: 80rpx;
          border: 1rpx solid $border-color;
          border-radius: $radius-md;
          padding: 0 24rpx;
          background: $bg-color;
          font-size: 28rpx;
          color: $text-primary;
        }
      }
    }
  }
  
  .icon-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    
    .icon-option {
      width: 72rpx;
      height: 72rpx;
      border-radius: 12rpx;
      border: 2rpx solid $border-color;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 36rpx;
      transition: all 0.2s ease;
      
      &.active {
        border-color: $primary-color;
        background: rgba(42, 109, 255, 0.1);
      }
    }
  }
  
  .custom-field-item {
    display: flex;
    align-items: center;
    gap: 16rpx;
    margin-bottom: 16rpx;
    
    .field-name-input {
      flex: 1;
      height: 72rpx;
      border: 1rpx solid $border-color;
      border-radius: $radius-md;
      padding: 0 20rpx;
      font-size: 28rpx;
      background: $bg-color;
    }
    
    .remove-field {
      width: 56rpx;
      height: 56rpx;
      border-radius: 50%;
      background: rgba(239, 68, 68, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      color: $error-color;
      font-size: 24rpx;
    }
  }
  
  .add-field-btn {
    height: 72rpx;
    border: 2rpx dashed $border-color;
    border-radius: $radius-md;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28rpx;
    color: $primary-color;
  }
  
  .color-options {
    display: flex;
    gap: 20rpx;
    flex-wrap: wrap;
    
    .color-item {
      width: 72rpx;
      height: 72rpx;
      border-radius: 12rpx;
      border: 3rpx solid transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
      
      &.active {
        border-color: $text-primary;
        transform: scale(1.1);
      }
      
      .color-check {
        font-size: 32rpx;
        font-weight: 700;
      }
    }
  }
  
  .editor-footer {
    display: flex;
    gap: 24rpx;
    padding: 24rpx 30rpx;
    border-top: 1rpx solid $border-color;
    padding-bottom: calc(24rpx + constant(safe-area-inset-bottom));
    padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
    
    .btn-cancel {
      flex: 1;
      height: 88rpx;
      border-radius: $radius-full;
      border: 1rpx solid $border-color;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 30rpx;
      color: $text-secondary;
    }
    
    .btn-save {
      flex: 2;
      height: 88rpx;
      border-radius: $radius-full;
      background: $primary-color;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 30rpx;
      color: white;
      font-weight: 600;
      box-shadow: 0 8rpx 20rpx $primary-shadow;
    }
  }
}

.bottom-padding {
  height: 40rpx;
}
</style>
