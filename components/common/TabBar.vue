<template>
  <view class="tabbar-wrap">
    <!-- 安全区域占位 -->
    <view class="tabbar-placeholder"></view>
    
    <!-- Tab 栏主体 -->
    <view class="tabbar">
      <view
        v-for="(item, index) in tabList"
        :key="item.path"
        class="tabbar-item"
        :class="{ active: currentTab === index }"
        @click="switchTab(item, index)"
      >
        <view class="tab-icon-wrap">
          <!-- 相机图标（中间的特殊按钮） -->
          <view v-if="item.isCamera" class="camera-btn">
            <text class="camera-icon">📷</text>
          </view>
          <!-- 普通图标 -->
          <view v-else class="tab-icon">
            <text class="icon-text">{{ item.icon }}</text>
          </view>
          <!-- 未读角标 -->
          <view v-if="item.badge" class="badge">{{ item.badge }}</view>
        </view>
        <text class="tab-label" v-if="!item.isCamera">{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  current: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['change'])

const currentTab = ref(props.current)

const tabList = [
  { label: '相册', icon: '🖼️', path: '/pages/album/index', isCamera: false },
  { label: '相机', icon: '📷', path: '/pages/camera/index', isCamera: true },
  { label: '我的', icon: '👤', path: '/pages/settings/index', isCamera: false },
]

watch(() => props.current, (val) => {
  currentTab.value = val
})

function switchTab(item, index) {
  if (currentTab.value === index) return
  currentTab.value = index
  emit('change', index)
  uni.switchTab({ url: item.path })
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.tabbar-wrap {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: $z-sticky;
}

.tabbar-placeholder {
  height: calc(120rpx + constant(safe-area-inset-bottom));
  height: calc(120rpx + env(safe-area-inset-bottom));
}

.tabbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 120rpx;
  background: $card-bg;
  border-top: 1rpx solid $border-color;
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.06);
  
  &-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    position: relative;
    transition: transform 0.2s $ease-spring;
    
    &:active {
      transform: scale(0.92);
    }
    
    &.active {
      .tab-label {
        color: $primary-color;
      }
      
      .tab-icon {
        .icon-text {
          filter: none;
          opacity: 1;
        }
      }
    }
    
    .tab-icon-wrap {
      position: relative;
    }
    
    .tab-icon {
      width: 52rpx;
      height: 52rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 6rpx;
      
      .icon-text {
        font-size: 44rpx;
        opacity: 0.5;
        transition: opacity 0.2s ease;
      }
    }
    
    &.active .tab-icon .icon-text {
      opacity: 1;
    }
    
    .tab-label {
      font-size: 22rpx;
      color: $text-hint;
      transition: color 0.2s ease;
      font-weight: 500;
    }
    
    /* 相机按钮特殊样式 */
    .camera-btn {
      width: 96rpx;
      height: 96rpx;
      border-radius: 50%;
      background: linear-gradient(135deg, $primary-light 0%, $primary-dark 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8rpx 24rpx $primary-shadow;
      margin-bottom: 4rpx;
      position: relative;
      top: -16rpx;
      border: 4rpx solid #FFFFFF;
      
      .camera-icon {
        font-size: 44rpx;
        filter: grayscale(0);
      }
    }
    
    .badge {
      position: absolute;
      top: -8rpx;
      right: -12rpx;
      min-width: 32rpx;
      height: 32rpx;
      border-radius: 16rpx;
      background: $error-color;
      color: white;
      font-size: 18rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 6rpx;
      font-weight: 600;
    }
  }
}
</style>
