<template>
  <view class="navbar" :style="{ paddingTop: statusBarHeight + 'px' }">
    <view class="navbar-inner">
      <!-- 左侧：返回按钮或自定义左侧内容 -->
      <view class="navbar-left" @click="handleLeft">
        <slot name="left">
          <view v-if="showBack" class="back-btn">
            <text class="back-icon">‹</text>
            <text v-if="backText" class="back-text">{{ backText }}</text>
          </view>
        </slot>
      </view>
      
      <!-- 中间：标题 -->
      <view class="navbar-title">
        <slot name="title">
          <text class="title-text" :style="{ color: titleColor }">{{ title }}</text>
        </slot>
      </view>
      
      <!-- 右侧：操作按钮 -->
      <view class="navbar-right">
        <slot name="right"></slot>
      </view>
    </view>
  </view>
  <!-- 占位高度（防止内容被遮挡） -->
  <view :style="{ height: navbarHeight + 'px' }"></view>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const props = defineProps({
  title: {
    type: String,
    default: ''
  },
  titleColor: {
    type: String,
    default: '#1F2937'
  },
  showBack: {
    type: Boolean,
    default: true
  },
  backText: {
    type: String,
    default: ''
  },
  bgColor: {
    type: String,
    default: '#FFFFFF'
  },
  transparent: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['back'])

const statusBarHeight = ref(20)
const navbarHeight = ref(88)

onMounted(() => {
  const sysInfo = uni.getSystemInfoSync()
  statusBarHeight.value = sysInfo.statusBarHeight || 20
  navbarHeight.value = statusBarHeight.value + 44
})

function handleLeft() {
  emit('back')
  if (props.showBack) {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      uni.navigateBack()
    } else {
      uni.switchTab({ url: '/pages/camera/index' })
    }
  }
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: $z-sticky;
  background: v-bind('props.transparent ? "transparent" : props.bgColor');
  
  &-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 88rpx;
    padding: 0 30rpx;
  }
  
  &-left {
    flex: 1;
    display: flex;
    align-items: center;
    
    .back-btn {
      display: flex;
      align-items: center;
      padding: 10rpx;
      margin: -10rpx;
      
      .back-icon {
        font-size: 48rpx;
        color: v-bind('props.titleColor');
        line-height: 1;
        margin-top: -4rpx;
      }
      
      .back-text {
        font-size: 28rpx;
        color: v-bind('props.titleColor');
        margin-left: 4rpx;
      }
    }
  }
  
  &-title {
    flex: 2;
    text-align: center;
    
    .title-text {
      font-size: 34rpx;
      font-weight: 600;
      line-height: 1;
    }
  }
  
  &-right {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }
}
</style>
