<template>
  <!-- 水印编辑面板 -->
  <view class="watermark-editor" :class="{ expanded: isExpanded }">
    <!-- 展开/收起手柄 -->
    <view class="handle" @click="toggleExpand">
      <view class="handle-bar"></view>
      <text class="handle-label">{{ isExpanded ? '收起水印编辑' : '编辑水印' }}</text>
      <text class="handle-arrow">{{ isExpanded ? '↓' : '↑' }}</text>
    </view>
    
    <!-- 字段编辑区 -->
    <scroll-view v-if="isExpanded" class="fields-scroll" scroll-y>
      <view class="fields-list">
        <view
          v-for="field in currentTemplate?.fields"
          :key="field.key"
          class="field-item"
        >
          <text class="field-label">{{ field.label }}</text>
          
          <!-- 位置类型 -->
          <view v-if="field.type === 'location'" class="field-location" @click="selectLocation(field)">
            <text class="field-value location-val">
              {{ watermarkData[field.key] || '点击选择位置' }}
            </text>
            <text class="field-arrow">›</text>
          </view>
          
          <!-- 日期时间类型 -->
          <view v-else-if="field.type === 'datetime'" class="field-datetime">
            <text class="field-value">{{ watermarkData[field.key] || currentTime }}</text>
            <view class="time-actions">
              <text class="time-action" @click="useCurrentTime(field)">当前时间</text>
            </view>
          </view>
          
          <!-- 下拉选择类型 -->
          <picker
            v-else-if="field.type === 'select'"
            mode="selector"
            :range="field.options"
            :value="getSelectIndex(field)"
            @change="onSelectChange($event, field)"
          >
            <view class="field-select">
              <text class="field-value">{{ watermarkData[field.key] || field.options[0] }}</text>
              <text class="field-arrow">›</text>
            </view>
          </picker>
          
          <!-- 普通文本类型 -->
          <view v-else class="field-input-wrap">
            <input
              class="field-input"
              :placeholder="'请输入' + field.label"
              :value="watermarkData[field.key] || ''"
              @input="onFieldInput($event, field)"
              @blur="onFieldBlur($event, field)"
            />
          </view>
        </view>
      </view>
      
      <!-- 水印位置选择 -->
      <view class="position-selector">
        <text class="section-title">水印位置</text>
        <view class="position-grid">
          <view
            v-for="pos in positionOptions"
            :key="pos.value"
            class="position-btn"
            :class="{ active: currentPosition === pos.value }"
            @click="setPosition(pos.value)"
          >
            <text class="pos-icon">{{ pos.icon }}</text>
            <text class="pos-label">{{ pos.label }}</text>
          </view>
        </view>
      </view>
      
      <!-- 底部安全区 -->
      <view class="safe-bottom-padding"></view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useWatermarksStore } from '@/store/watermarks'
import { formatDateTime } from '@/utils/canvas'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['update:modelValue', 'change', 'locationSelect'])

const watermarksStore = useWatermarksStore()
const isExpanded = ref(true)
const currentTime = ref(formatDateTime(new Date()))

// 每秒更新时间
let timeTimer = setInterval(() => {
  currentTime.value = formatDateTime(new Date())
}, 1000)

import { onUnmounted } from 'vue'
onUnmounted(() => clearInterval(timeTimer))

const currentTemplate = computed(() => watermarksStore.activeTemplate)
const watermarkData = computed(() => props.modelValue)
const currentPosition = computed(() => currentTemplate.value?.style?.position || 'bottom-left')

const positionOptions = [
  { value: 'top-left', label: '左上', icon: '↖' },
  { value: 'top-right', label: '右上', icon: '↗' },
  { value: 'bottom-left', label: '左下', icon: '↙' },
  { value: 'bottom-right', label: '右下', icon: '↘' },
  { value: 'center', label: '居中', icon: '⊙' },
]

function toggleExpand() {
  isExpanded.value = !isExpanded.value
}

function onFieldInput(e, field) {
  const value = e.detail.value
  emit('update:modelValue', { ...props.modelValue, [field.key]: value })
  emit('change', { key: field.key, value })
}

function onFieldBlur(e, field) {
  const value = e.detail.value
  emit('update:modelValue', { ...props.modelValue, [field.key]: value })
  emit('change', { key: field.key, value })
}

function selectLocation(field) {
  emit('locationSelect', field)
}

function useCurrentTime(field) {
  const now = formatDateTime(new Date())
  emit('update:modelValue', { ...props.modelValue, [field.key]: now })
  emit('change', { key: field.key, value: now })
}

function getSelectIndex(field) {
  const val = watermarkData.value[field.key]
  const idx = (field.options || []).indexOf(val)
  return idx >= 0 ? idx : 0
}

function onSelectChange(e, field) {
  const idx = e.detail.value
  const value = field.options[idx]
  emit('update:modelValue', { ...props.modelValue, [field.key]: value })
  emit('change', { key: field.key, value })
}

function setPosition(position) {
  emit('change', { key: '_position', value: position })
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.watermark-editor {
  background: $card-bg;
  border-radius: 28rpx 28rpx 0 0;
  box-shadow: 0 -8rpx 32rpx rgba(0, 0, 0, 0.1);
  
  .handle {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20rpx 30rpx;
    gap: 16rpx;
    cursor: pointer;
    
    .handle-bar {
      width: 60rpx;
      height: 8rpx;
      border-radius: 4rpx;
      background: $border-color;
      margin-right: 8rpx;
    }
    
    .handle-label {
      font-size: 28rpx;
      color: $text-secondary;
      font-weight: 500;
    }
    
    .handle-arrow {
      font-size: 24rpx;
      color: $text-hint;
    }
  }
  
  .fields-scroll {
    max-height: 560rpx;
    
    .fields-list {
      padding: 0 30rpx;
    }
    
    .field-item {
      padding: 24rpx 0;
      border-bottom: 1rpx solid $border-color;
      
      &:last-child {
        border-bottom: none;
      }
      
      .field-label {
        display: block;
        font-size: 24rpx;
        color: $text-hint;
        margin-bottom: 12rpx;
        font-weight: 500;
      }
      
      .field-value {
        font-size: 28rpx;
        color: $text-primary;
      }
      
      .field-location,
      .field-select {
        display: flex;
        align-items: center;
        justify-content: space-between;
        
        .location-val {
          color: $primary-color;
          flex: 1;
        }
        
        .field-arrow {
          font-size: 32rpx;
          color: $text-hint;
        }
      }
      
      .field-datetime {
        display: flex;
        align-items: center;
        justify-content: space-between;
        
        .time-actions {
          .time-action {
            font-size: 24rpx;
            color: $primary-color;
            background: rgba(42, 109, 255, 0.1);
            padding: 8rpx 16rpx;
            border-radius: 20rpx;
          }
        }
      }
      
      .field-input-wrap {
        .field-input {
          width: 100%;
          height: 64rpx;
          background: $bg-color;
          border-radius: 12rpx;
          padding: 0 20rpx;
          font-size: 28rpx;
          color: $text-primary;
          border: 1rpx solid $border-color;
        }
      }
    }
  }
  
  .position-selector {
    padding: 24rpx 30rpx;
    border-top: 1rpx solid $border-color;
    
    .section-title {
      font-size: 24rpx;
      color: $text-hint;
      font-weight: 500;
      margin-bottom: 20rpx;
      display: block;
    }
    
    .position-grid {
      display: flex;
      gap: 16rpx;
      
      .position-btn {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8rpx;
        padding: 16rpx 8rpx;
        border-radius: 12rpx;
        border: 2rpx solid $border-color;
        transition: all 0.2s ease;
        
        &.active {
          border-color: $primary-color;
          background: rgba(42, 109, 255, 0.06);
        }
        
        .pos-icon {
          font-size: 32rpx;
          color: $text-secondary;
        }
        
        .pos-label {
          font-size: 20rpx;
          color: $text-hint;
        }
        
        &.active .pos-icon,
        &.active .pos-label {
          color: $primary-color;
        }
      }
    }
  }
  
  .safe-bottom-padding {
    height: constant(safe-area-inset-bottom);
    height: env(safe-area-inset-bottom);
    min-height: 20rpx;
  }
}
</style>
