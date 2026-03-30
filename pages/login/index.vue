<template>
  <view class="login-page">
    <!-- 背景装饰 -->
    <view class="bg-decoration">
      <view class="circle circle-1"></view>
      <view class="circle circle-2"></view>
      <view class="circle circle-3"></view>
    </view>

    <!-- Logo 区域 -->
    <view class="hero-section">
      <view class="app-logo">
        <text class="logo-icon">📷</text>
      </view>
      <text class="app-name">水印相机</text>
      <text class="app-slogan">专业水印，一拍即得</text>
    </view>

    <!-- 特性介绍 -->
    <view class="features">
      <view class="feature-item" v-for="feat in features" :key="feat.icon">
        <view class="feat-icon-wrap">
          <text class="feat-icon">{{ feat.icon }}</text>
        </view>
        <view class="feat-info">
          <text class="feat-title">{{ feat.title }}</text>
          <text class="feat-desc">{{ feat.desc }}</text>
        </view>
      </view>
    </view>

    <!-- 登录按钮区 -->
    <view class="login-section">
      <!-- 一键登录（模拟） -->
      <view class="login-btn primary" @click="loginWithPhone">
        <text class="btn-icon">📱</text>
        <text class="btn-text">手机号快捷登录</text>
      </view>

      <!-- 访客模式 -->
      <view class="login-btn secondary" @click="enterAsGuest">
        <text class="btn-text">跳过，先体验</text>
      </view>

      <!-- 法律提示 -->
      <view class="legal-notice">
        <view class="legal-checkbox" @click="agreeToggle">
          <view class="checkbox" :class="{ checked: agreed }">
            <text v-if="agreed" class="check">✓</text>
          </view>
        </view>
        <text class="legal-text">
          我已阅读并同意
          <text class="link-text" @click.stop="openPrivacy">《隐私政策》</text>
          和
          <text class="link-text" @click.stop="openTerms">《用户协议》</text>
        </text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { useSettingsStore } from '@/store/settings'

const settingsStore = useSettingsStore()
const agreed = ref(false)

const features = [
  { icon: '🏷️', title: '丰富水印模板', desc: '考勤打卡、工程记录、物业巡查等多种场景' },
  { icon: '📍', title: '智能位置水印', desc: '自动获取位置，支持手动搜索选择' },
  { icon: '✨', title: '多种滤镜效果', desc: '暖色、冷色、复古等多种风格滤镜' },
]

function agreeToggle() {
  agreed.value = !agreed.value
}

function loginWithPhone() {
  if (!agreed.value) {
    uni.showToast({ title: '请先同意用户协议', icon: 'none' })
    return
  }
  // 模拟登录流程
  uni.showLoading({ title: '登录中...' })
  setTimeout(() => {
    uni.hideLoading()
    settingsStore.updateSettings({
      userId: 'user_' + Date.now(),
      userName: '用户' + Math.floor(Math.random() * 10000),
      privacyAccepted: true,
      firstLaunch: false,
    })
    uni.reLaunch({ url: '/pages/camera/index' })
  }, 1200)
}

function enterAsGuest() {
  if (!agreed.value) {
    uni.showModal({
      title: '温馨提示',
      content: '请先阅读并同意用户协议和隐私政策',
      confirmText: '同意并继续',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          agreed.value = true
          doEnterAsGuest()
        }
      }
    })
    return
  }
  doEnterAsGuest()
}

function doEnterAsGuest() {
  settingsStore.updateSettings({
    privacyAccepted: true,
    firstLaunch: false,
  })
  uni.reLaunch({ url: '/pages/camera/index' })
}

function openPrivacy() {
  uni.navigateTo({ url: '/pages/location/index' }) // 替换为 webview
}

function openTerms() {
  uni.navigateTo({ url: '/pages/location/index' }) // 替换为 webview
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.login-page {
  min-height: 100vh;
  background: $card-bg;
  display: flex;
  flex-direction: column;
  padding: 0 48rpx;
  overflow: hidden;
  position: relative;
}

/* ---- 背景装饰圆 ---- */
.bg-decoration {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  
  .circle {
    position: absolute;
    border-radius: 50%;
    opacity: 0.06;
  }
  
  .circle-1 {
    width: 600rpx;
    height: 600rpx;
    background: $primary-color;
    top: -200rpx;
    right: -200rpx;
  }
  
  .circle-2 {
    width: 400rpx;
    height: 400rpx;
    background: $secondary-color;
    top: 300rpx;
    left: -150rpx;
  }
  
  .circle-3 {
    width: 300rpx;
    height: 300rpx;
    background: $primary-color;
    bottom: 100rpx;
    right: -100rpx;
  }
}

/* ---- Hero 区域 ---- */
.hero-section {
  padding-top: 140rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 60rpx;
  
  .app-logo {
    width: 160rpx;
    height: 160rpx;
    border-radius: 40rpx;
    background: linear-gradient(135deg, $primary-light 0%, $primary-dark 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 20rpx 60rpx $primary-shadow;
    margin-bottom: 32rpx;
    
    .logo-icon {
      font-size: 80rpx;
    }
  }
  
  .app-name {
    font-size: 52rpx;
    font-weight: 800;
    color: $text-primary;
    letter-spacing: 4rpx;
    margin-bottom: 16rpx;
  }
  
  .app-slogan {
    font-size: 30rpx;
    color: $text-secondary;
    letter-spacing: 2rpx;
  }
}

/* ---- 特性列表 ---- */
.features {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  margin-bottom: 48rpx;
  
  .feature-item {
    display: flex;
    align-items: center;
    gap: 24rpx;
    background: $bg-color;
    border-radius: $radius-lg;
    padding: 28rpx 32rpx;
    
    .feat-icon-wrap {
      width: 80rpx;
      height: 80rpx;
      border-radius: 20rpx;
      background: rgba(42, 109, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      
      .feat-icon { font-size: 40rpx; }
    }
    
    .feat-info {
      flex: 1;
      
      .feat-title {
        display: block;
        font-size: 30rpx;
        font-weight: 600;
        color: $text-primary;
        margin-bottom: 6rpx;
      }
      
      .feat-desc {
        font-size: 24rpx;
        color: $text-hint;
      }
    }
  }
}

/* ---- 登录按钮区 ---- */
.login-section {
  padding-bottom: calc(60rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(60rpx + env(safe-area-inset-bottom));
  
  .login-btn {
    height: 96rpx;
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16rpx;
    margin-bottom: 20rpx;
    transition: transform 0.15s ease;
    
    &:active { transform: scale(0.97); }
    
    &.primary {
      background: $primary-color;
      box-shadow: 0 12rpx 32rpx $primary-shadow;
      
      .btn-icon { font-size: 36rpx; }
      .btn-text {
        font-size: 32rpx;
        color: white;
        font-weight: 600;
        letter-spacing: 2rpx;
      }
    }
    
    &.secondary {
      background: $bg-color;
      border: 1rpx solid $border-color;
      
      .btn-text {
        font-size: 30rpx;
        color: $text-secondary;
      }
    }
  }
  
  .legal-notice {
    display: flex;
    align-items: center;
    gap: 12rpx;
    justify-content: center;
    margin-top: 24rpx;
    
    .legal-checkbox {
      .checkbox {
        width: 36rpx;
        height: 36rpx;
        border-radius: 8rpx;
        border: 2rpx solid $border-color;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        
        &.checked {
          background: $primary-color;
          border-color: $primary-color;
        }
        
        .check {
          font-size: 22rpx;
          color: white;
          font-weight: 700;
        }
      }
    }
    
    .legal-text {
      font-size: 24rpx;
      color: $text-hint;
      
      .link-text {
        color: $primary-color;
        font-weight: 500;
      }
    }
  }
}
</style>
