<script>
import { useSettingsStore } from '@/store/settings'
import { useWatermarksStore } from '@/store/watermarks'
import { usePhotosStore } from '@/store/photos'

export default {
  onLaunch() {
    console.log('App Launch - 水印相机启动')
    // 初始化各 Store 数据
    const settingsStore = useSettingsStore()
    const watermarksStore = useWatermarksStore()
    const photosStore = usePhotosStore()
    settingsStore.init()
    watermarksStore.init()
    photosStore.init()
  },
  onShow() {
    console.log('App Show')
  },
  onHide() {
    console.log('App Hide')
  }
}
</script>

<style lang="scss">
/* 全局基础样式 */
@import '@/uni.scss';

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

page {
  background-color: $bg-color;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  color: $text-primary;
  -webkit-font-smoothing: antialiased;
}

/* 禁用长按弹出菜单 */
image {
  -webkit-user-select: none;
  user-select: none;
}

/* 统一按钮样式 */
button {
  border: none;
  outline: none;
  background: none;
  padding: 0;
  margin: 0;
  font-size: inherit;
  color: inherit;
  cursor: pointer;
  
  &::after {
    border: none;
  }
}

/* 滚动条隐藏 */
::-webkit-scrollbar {
  display: none;
}

/* 通用卡片 */
.card {
  background: $card-bg;
  border-radius: 16rpx;
  box-shadow: $shadow;
  overflow: hidden;
}

/* 通用主按钮 */
.btn-primary {
  background: $primary-color;
  color: #ffffff;
  border-radius: 30rpx;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
  box-shadow: 0 8rpx 24rpx rgba(42, 109, 255, 0.35);
  transition: all 0.2s ease;
  
  &:active {
    transform: scale(0.96);
    box-shadow: 0 4rpx 12rpx rgba(42, 109, 255, 0.25);
  }
}

/* 通用次按钮 */
.btn-secondary {
  background: rgba(42, 109, 255, 0.1);
  color: $primary-color;
  border-radius: 30rpx;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  font-weight: 500;
}

/* 通用标签 */
.tag {
  background: rgba(42, 109, 255, 0.1);
  color: $primary-color;
  border-radius: 20rpx;
  padding: 6rpx 16rpx;
  font-size: 22rpx;
  font-weight: 500;
}

/* 通用分割线 */
.divider {
  height: 1rpx;
  background: $border-color;
  margin: 0 30rpx;
}

/* 通用空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 60rpx;
  color: $text-hint;
  
  .empty-icon {
    font-size: 100rpx;
    margin-bottom: 24rpx;
    opacity: 0.4;
  }
  
  .empty-text {
    font-size: 28rpx;
    text-align: center;
    line-height: 1.6;
  }
}

/* 毛玻璃效果 */
.glass-bg {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
}

/* 深色毛玻璃 */
.glass-dark {
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
}

/* 页面入场动画 */
.page-enter-active,
.page-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.page-enter-from,
.page-leave-to {
  opacity: 0;
  transform: translateY(20rpx);
}

/* 弹框遮罩 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  display: flex;
  align-items: flex-end;
}

/* 通用底部安全区 */
.safe-bottom {
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
