<template>
  <view class="filter-bar">
    <scroll-view class="filters-scroll" scroll-x>
      <view class="filters-list">
        <view
          v-for="filter in filters"
          :key="filter.value"
          class="filter-item"
          :class="{ active: currentFilter === filter.value }"
          @click="selectFilter(filter)"
        >
          <!-- 滤镜预览缩略图 -->
          <view class="filter-preview" :style="getFilterStyle(filter.value)">
            <image
              v-if="previewSrc"
              :src="previewSrc"
              mode="aspectFill"
              class="preview-image"
              :style="getFilterStyle(filter.value)"
            />
            <view v-else class="preview-placeholder" :style="getFilterBg(filter.value)"></view>
          </view>
          <!-- 滤镜名称 -->
          <text class="filter-name">{{ filter.label }}</text>
          <!-- 选中指示器 -->
          <view v-if="currentFilter === filter.value" class="selected-dot"></view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: 'normal'
  },
  previewSrc: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

const currentFilter = ref(props.modelValue)

const filters = [
  { label: '原图', value: 'normal' },
  { label: '暖色', value: 'warm' },
  { label: '冷色', value: 'cool' },
  { label: '复古', value: 'vintage' },
  { label: '黑白', value: 'gray' },
  { label: '鲜艳', value: 'vivid' },
]

function selectFilter(filter) {
  currentFilter.value = filter.value
  emit('update:modelValue', filter.value)
  emit('change', filter.value)
}

function getFilterStyle(filterType) {
  switch (filterType) {
    case 'warm':
      return 'filter: sepia(0.3) saturate(1.4) hue-rotate(-15deg)'
    case 'cool':
      return 'filter: saturate(1.1) hue-rotate(15deg) brightness(1.05)'
    case 'vintage':
      return 'filter: sepia(0.5) contrast(1.1) brightness(0.95)'
    case 'gray':
      return 'filter: grayscale(1)'
    case 'vivid':
      return 'filter: saturate(1.6) contrast(1.1)'
    default:
      return ''
  }
}

function getFilterBg(filterType) {
  const bgs = {
    normal: 'background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
    warm: 'background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    cool: 'background: linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
    vintage: 'background: linear-gradient(135deg, #d4a96a 0%, #8b6b3d 100%)',
    gray: 'background: linear-gradient(135deg, #e0e0e0 0%, #9e9e9e 100%)',
    vivid: 'background: linear-gradient(135deg, #f857a6 0%, #ff5858 100%)',
  }
  return bgs[filterType] || bgs.normal
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.filter-bar {
  height: 160rpx;
  background: $card-bg;
  border-top: 1rpx solid $border-color;
  
  .filters-scroll {
    height: 100%;
    white-space: nowrap;
  }
  
  .filters-list {
    display: flex;
    align-items: center;
    padding: 20rpx 24rpx;
    gap: 24rpx;
    height: 100%;
  }
  
  .filter-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
    position: relative;
    cursor: pointer;
    
    .filter-preview {
      width: 88rpx;
      height: 88rpx;
      border-radius: 12rpx;
      overflow: hidden;
      border: 3rpx solid transparent;
      transition: all 0.2s ease;
      
      .preview-image {
        width: 100%;
        height: 100%;
      }
      
      .preview-placeholder {
        width: 100%;
        height: 100%;
      }
    }
    
    &.active .filter-preview {
      border-color: $primary-color;
      box-shadow: 0 0 0 4rpx rgba(42, 109, 255, 0.2);
    }
    
    .filter-name {
      font-size: 20rpx;
      color: $text-hint;
      transition: color 0.2s ease;
    }
    
    &.active .filter-name {
      color: $primary-color;
      font-weight: 600;
    }
    
    .selected-dot {
      position: absolute;
      top: 6rpx;
      right: 6rpx;
      width: 16rpx;
      height: 16rpx;
      border-radius: 50%;
      background: $primary-color;
      border: 2rpx solid white;
    }
  }
}
</style>
