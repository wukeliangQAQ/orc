<template>
  <view class="camera-page">
    <!-- ===== 权限被拒绝时的引导界面 ===== -->
    <view v-if="permDenied" class="perm-denied-wrap">
      <text class="perm-icon">📷</text>
      <text class="perm-title">需要相机权限</text>
      <text class="perm-desc">请在手机设置中允许「水印相机」访问您的相机</text>
      <view class="perm-btn" @click="retryPermission">
        <text class="perm-btn-text">重新授权</text>
      </view>
      <view class="perm-btn perm-btn-secondary" @click="openAppSetting">
        <text class="perm-btn-text">前往设置</text>
      </view>
    </view>

    <!-- ===== 正常相机界面 ===== -->
    <template v-else>
    <!-- 相机预览区域 -->
    <view class="camera-container">
      <!-- 直接渲染相机，系统会自动触发权限弹窗 -->
      <camera
        :device-position="devicePosition"
        :flash="flashMode"
        :zoom="zoomValue"
        mode="normal"
        class="camera-view"
        @error="onCameraError"
        @initdone="onCameraInit"
      ></camera>

      <!-- 顶部控制栏 -->
      <view class="top-controls glass-dark">
        <!-- 闪光灯 -->
        <view class="ctrl-btn" @click="toggleFlash">
          <text class="ctrl-icon">{{ flashIcons[flashMode] }}</text>
        </view>
        <!-- 当前水印名称 -->
        <view class="watermark-tag" @click="goWatermarks">
          <text class="wm-tag-text">{{ activeTemplate?.name || '选择水印' }}</text>
          <text class="wm-tag-arrow">›</text>
        </view>
        <!-- 翻转镜头 -->
        <view class="ctrl-btn" @click="flipCamera">
          <text class="ctrl-icon">🔄</text>
        </view>
      </view>

      <!-- 水印信息预览（叠加在相机画面上） -->
      <view class="watermark-preview" :class="'pos-' + watermarkPosition">
        <view class="wm-content" :style="watermarkBgStyle">
          <view v-for="line in watermarkLines" :key="line.key" class="wm-line">
            <text class="wm-text" :style="watermarkTextStyle">
              {{ line.label }}：{{ line.value || '未设置' }}
            </text>
          </view>
        </view>
      </view>

      <!-- 变焦滑条 -->
      <view class="zoom-control" v-if="showZoom">
        <slider
          class="zoom-slider"
          :min="10"
          :max="60"
          :value="zoomValue * 10"
          block-size="28"
          activeColor="#2A6DFF"
          backgroundColor="rgba(255,255,255,0.3)"
          @change="onZoomChange"
          @changing="onZoomChange"
        />
        <text class="zoom-label">{{ zoomValue.toFixed(1) }}x</text>
      </view>

      <!-- 倒计时覆盖层 -->
      <view v-if="countdownActive" class="countdown-overlay">
        <text class="countdown-number">{{ countdownNum }}</text>
      </view>

      <!-- 对焦动画 -->
      <view
        v-if="showFocusAnim"
        class="focus-anim"
        :style="{ left: focusX + 'px', top: focusY + 'px' }"
      ></view>
    </view>

    <!-- 底部操作栏 -->
    <view class="bottom-bar glass-dark safe-bottom">
      <!-- 左侧工具 -->
      <view class="bottom-left">
        <!-- 倒计时选择器 -->
        <view class="tool-btn" @click="toggleCountdownPicker">
          <text class="tool-icon">⏱️</text>
          <text class="tool-label" v-if="countdownSecs > 0">{{ countdownSecs }}s</text>
        </view>
        <!-- 变焦开关 -->
        <view class="tool-btn" @click="showZoom = !showZoom">
          <text class="tool-icon">🔍</text>
        </view>
      </view>

      <!-- 中间：快门按钮 -->
      <view class="shutter-wrap">
        <view
          class="shutter-btn"
          :class="{ shooting: isShooting }"
          @click="takePhoto"
        >
          <view class="shutter-inner"></view>
        </view>
      </view>

      <!-- 右侧工具 -->
      <view class="bottom-right">
        <!-- 相册入口（显示最近一张） -->
        <view class="album-thumb" @click="goAlbum">
          <image
            v-if="latestPhoto"
            :src="latestPhoto.path"
            mode="aspectFill"
            class="thumb-image"
          />
          <view v-else class="thumb-placeholder">
            <text class="thumb-icon">🖼️</text>
          </view>
        </view>
        <!-- 滤镜按钮 -->
        <view class="tool-btn" @click="showFilterBar = !showFilterBar">
          <text class="tool-icon">✨</text>
        </view>
      </view>
    </view>

    <!-- 滤镜选择栏 -->
    <view v-if="showFilterBar" class="filter-bar-wrap">
      <FilterBar v-model="currentFilter" @change="onFilterChange" />
    </view>

    <!-- 倒计时秒数选择 -->
    <view v-if="showCountdownPicker" class="countdown-picker glass-bg">
      <view
        v-for="sec in [0, 3, 5, 10]"
        :key="sec"
        class="cd-option"
        :class="{ active: countdownSecs === sec }"
        @click="setCountdown(sec)"
      >
        <text class="cd-text">{{ sec === 0 ? '关' : sec + 's' }}</text>
      </view>
    </view>

    <!-- TabBar -->
    <TabBar :current="1" />
    </template>  <!-- end v-else -->
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useWatermarksStore } from '@/store/watermarks'
import { usePhotosStore } from '@/store/photos'
import { useSettingsStore } from '@/store/settings'
import { getCurrentLocation, reverseGeocode } from '@/utils/location'
import { formatDateTime, buildWatermarkLines } from '@/utils/canvas'
import TabBar from '@/components/common/TabBar.vue'
import FilterBar from '@/components/FilterBar.vue'

// ===================== 权限申请 =====================
/**
 * 主动申请相机权限
 * uni.authorize 只在微信小程序生效；App 端需要走 plus.android/ios 权限 API
 * 这里用 uni.authorize + fallback 到 plus 方式兼容两端
 */
// ===================== Store =====================
const watermarksStore = useWatermarksStore()
const photosStore = usePhotosStore()
const settingsStore = useSettingsStore()

// ===================== 相机状态 =====================
const devicePosition = ref('back')   // back / front
const flashMode = ref('off')         // off / on / auto / torch
const zoomValue = ref(1.0)
const showZoom = ref(false)
const isShooting = ref(false)
const showFilterBar = ref(false)
const currentFilter = ref('normal')

const flashIcons = { off: '⚡️', on: '🔆', auto: '⚡', torch: '🔦' }
const flashModes = ['off', 'auto', 'on', 'torch']

// ===================== 倒计时 =====================
const countdownSecs = ref(0)
const countdownActive = ref(false)
const countdownNum = ref(0)
const showCountdownPicker = ref(false)
let countdownTimer = null

// ===================== 对焦动画 =====================
const showFocusAnim = ref(false)
const focusX = ref(0)
const focusY = ref(0)
let focusTimer = null

// ===================== 水印相关 =====================
const activeTemplate = computed(() => watermarksStore.activeTemplate)
const watermarkData = computed(() => watermarksStore.currentWatermarkData)
const watermarkPosition = computed(() => activeTemplate.value?.style?.position || 'bottom-left')

const watermarkBgStyle = computed(() => {
  const s = activeTemplate.value?.style || {}
  return `background: ${s.bgColor || 'rgba(0,0,0,0.45)'}; padding: ${s.padding || 16}rpx;`
})

const watermarkTextStyle = computed(() => {
  const s = activeTemplate.value?.style || {}
  return `font-size: ${(s.fontSize || 24) * 2}rpx; color: ${s.color || '#FFFFFF'};`
})

const watermarkLines = computed(() => {
  return buildWatermarkLines(
    activeTemplate.value,
    { ...watermarkData.value, time: watermarkData.value.time || formatDateTime(new Date()) },
    formatDateTime(new Date())
  )
})

// ===================== 相册 =====================
const latestPhoto = computed(() => photosStore.latestPhoto)

// ===================== 权限状态 =====================
const permDenied = ref(false)    // 权限被拒绝

// ===================== 生命周期 =====================
onMounted(async () => {
  // 初始化时间
  watermarksStore.updateWatermarkField('time', formatDateTime(new Date()))

  // 获取当前位置（不阻塞相机启动）
  getCurrentLocation()
    .then(loc => reverseGeocode(loc.latitude, loc.longitude))
    .then(addr => watermarksStore.setCurrentLocation(addr))
    .catch(e => console.warn('[camera] 获取位置失败:', e))
})

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer)
  if (focusTimer) clearTimeout(focusTimer)
})

// ===================== 相机操作 =====================
function onCameraInit() {
  console.log('[camera] 相机初始化完成')
}

function onCameraError(e) {
  console.error('[camera] 相机错误:', e)
  const errMsg = e?.detail?.errMsg || e?.errMsg || ''
  // 权限被拒绝或未授权
  if (errMsg.includes('auth') || errMsg.includes('denied') || errMsg.includes('permission')) {
    permDenied.value = true
  } else {
    uni.showModal({
      title: '相机启动失败',
      content: '请检查相机权限设置后重试',
      confirmText: '去设置',
      success: (res) => { if (res.confirm) uni.openSetting() }
    })
  }
}

/** 重试获取权限 */
function retryPermission() {
  permDenied.value = false
  // 重新尝试使用相机，系统会再次弹权限请求
  uni.showToast({ title: '请重新尝试使用相机', icon: 'none' })
}

/** 打开 App 系统设置 */
function openAppSetting() {
  // #ifdef APP-PLUS
  if (plus.os.name === 'Android') {
    try {
      const Intent = plus.android.importClass('android.content.Intent')
      const Settings = plus.android.importClass('android.provider.Settings')
      const Uri = plus.android.importClass('android.net.Uri')
      const intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
      intent.setData(Uri.parse('package:' + plus.runtime.appid))
      plus.android.currentActivity().startActivity(intent)
    } catch (err) {
      uni.showToast({ title: '请手动前往系统设置', icon: 'none' })
    }
  } else {
    // iOS: 只能打开通用设置
    uni.showToast({ title: '请在【设置 > 隐私 > 相机】中开启权限', icon: 'none', duration: 3000 })
  }
  // #endif
  // #ifdef MP-WEIXIN
  uni.openSetting()
  // #endif
}

function toggleFlash() {
  const idx = flashModes.indexOf(flashMode.value)
  flashMode.value = flashModes[(idx + 1) % flashModes.length]
  uni.showToast({ title: `闪光灯：${flashMode.value}`, icon: 'none', duration: 800 })
}

function flipCamera() {
  devicePosition.value = devicePosition.value === 'back' ? 'front' : 'back'
}

function onZoomChange(e) {
  zoomValue.value = parseFloat((e.detail.value / 10).toFixed(1))
}

function toggleCountdownPicker() {
  showCountdownPicker.value = !showCountdownPicker.value
}

function setCountdown(sec) {
  countdownSecs.value = sec
  showCountdownPicker.value = false
}

// ===================== 拍照 =====================
async function takePhoto() {
  if (isShooting.value) return
  
  if (countdownSecs.value > 0) {
    await startCountdown()
  }
  
  await doTakePhoto()
}

function startCountdown() {
  return new Promise((resolve) => {
    countdownActive.value = true
    countdownNum.value = countdownSecs.value
    countdownTimer = setInterval(() => {
      countdownNum.value--
      if (countdownNum.value <= 0) {
        clearInterval(countdownTimer)
        countdownActive.value = false
        resolve()
      }
    }, 1000)
  })
}

async function doTakePhoto() {
  isShooting.value = true
  
  // 播放快门音效
  if (settingsStore.shutterSound) {
    // uni.playVoice({ filePath: '/static/shutter.mp3' }) // 需要添加音效文件
  }

  const cameraContext = uni.createCameraContext()
  cameraContext.takePhoto({
    quality: 'high',
    success: (res) => {
      const tempPath = res.tempImagePath
      // 更新时间到拍摄时刻
      const shotTime = formatDateTime(new Date())
      watermarksStore.updateWatermarkField('time', shotTime)
      
      // 跳转预览页面
      uni.navigateTo({
        url: `/pages/preview/index?tempPath=${encodeURIComponent(tempPath)}&filter=${currentFilter.value}`
      })
    },
    fail: (err) => {
      console.error('[camera] 拍照失败:', err)
      uni.showToast({ title: '拍照失败', icon: 'none' })
    },
    complete: () => {
      isShooting.value = false
    }
  })
}

// ===================== 导航 =====================
function goAlbum() {
  uni.switchTab({ url: '/pages/album/index' })
}

function goWatermarks() {
  uni.navigateTo({ url: '/pages/watermarks/index' })
}

function onFilterChange(filter) {
  currentFilter.value = filter
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

/* ---- 权限拒绝引导界面 ---- */
.perm-denied-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60rpx 60rpx 120rpx;
  gap: 24rpx;

  .perm-icon {
    font-size: 120rpx;
    margin-bottom: 16rpx;
  }

  .perm-title {
    font-size: 40rpx;
    font-weight: 700;
    color: #fff;
    letter-spacing: 2rpx;
  }

  .perm-desc {
    font-size: 28rpx;
    color: rgba(255, 255, 255, 0.65);
    text-align: center;
    line-height: 1.7;
  }

  .perm-btn {
    margin-top: 16rpx;
    width: 480rpx;
    height: 88rpx;
    border-radius: 44rpx;
    background: $primary-color;
    display: flex;
    align-items: center;
    justify-content: center;
    active-background-color: darken(#2A6DFF, 10%);

    &.perm-btn-secondary {
      background: rgba(255, 255, 255, 0.15);
      border: 2rpx solid rgba(255, 255, 255, 0.3);
    }

    .perm-btn-text {
      font-size: 32rpx;
      font-weight: 600;
      color: #fff;
    }

    &:active { opacity: 0.8; }
  }
}

/* ---- 相机占位 ---- */
.camera-placeholder {
  width: 100%;
  height: 100%;
  background: #111;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20rpx;

  .placeholder-icon { font-size: 80rpx; }
  .placeholder-text {
    font-size: 28rpx;
    color: rgba(255, 255, 255, 0.5);
  }
}

.camera-page {
  width: 100vw;
  height: 100vh;
  background: #000;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

/* ---- 相机预览 ---- */
.camera-container {
  flex: 1;
  position: relative;
  overflow: hidden;

  .camera-view {
    width: 100%;
    height: 100%;
  }
}

/* ---- 顶部控制栏 ---- */
.top-controls {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 60rpx 30rpx 24rpx;

  .ctrl-btn {
    width: 72rpx;
    height: 72rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.3);
    transition: transform 0.15s ease;

    &:active { transform: scale(0.9); }

    .ctrl-icon { font-size: 36rpx; }
  }

  .watermark-tag {
    display: flex;
    align-items: center;
    gap: 8rpx;
    background: rgba(42, 109, 255, 0.7);
    border-radius: 30rpx;
    padding: 12rpx 24rpx;
    backdrop-filter: blur(10px);
    max-width: 340rpx;

    .wm-tag-text {
      font-size: 26rpx;
      color: #fff;
      font-weight: 500;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      max-width: 280rpx;
    }

    .wm-tag-arrow {
      font-size: 28rpx;
      color: rgba(255,255,255,0.7);
    }
  }
}

/* ---- 水印信息预览 ---- */
.watermark-preview {
  position: absolute;
  z-index: 8;
  margin: 24rpx;

  &.pos-bottom-left   { bottom: 0; left: 0; }
  &.pos-bottom-right  { bottom: 0; right: 0; }
  &.pos-top-left      { top: 80rpx; left: 0; }
  &.pos-top-right     { top: 80rpx; right: 0; }
  &.pos-center        { top: 50%; left: 50%; transform: translate(-50%, -50%); }

  .wm-content {
    border-radius: 12rpx;
    max-width: 480rpx;

    .wm-line {
      .wm-text {
        line-height: 1.6;
        font-weight: 500;
      }
    }
  }
}

/* ---- 变焦控制 ---- */
.zoom-control {
  position: absolute;
  right: 20rpx;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  z-index: 10;

  .zoom-slider {
    width: 6rpx;
    height: 200rpx;
    transform: rotate(180deg);
  }

  .zoom-label {
    font-size: 22rpx;
    color: rgba(255, 255, 255, 0.9);
    background: rgba(0,0,0,0.4);
    padding: 6rpx 12rpx;
    border-radius: 20rpx;
  }
}

/* ---- 倒计时覆盖层 ---- */
.countdown-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.35);
  z-index: 20;

  .countdown-number {
    font-size: 240rpx;
    color: white;
    font-weight: 800;
    text-shadow: 0 0 60rpx rgba(42, 109, 255, 0.8);
    animation: countPulse 1s ease infinite;
  }
}

@keyframes countPulse {
  0%   { transform: scale(1); opacity: 1; }
  50%  { transform: scale(1.1); opacity: 0.8; }
  100% { transform: scale(1); opacity: 1; }
}

/* ---- 对焦动画 ---- */
.focus-anim {
  position: absolute;
  width: 100rpx;
  height: 100rpx;
  border: 3rpx solid #FFD700;
  border-radius: 8rpx;
  transform: translate(-50%, -50%);
  z-index: 15;
  animation: focusFade 0.6s ease forwards;
}

@keyframes focusFade {
  0%   { opacity: 1; transform: translate(-50%, -50%) scale(1.3); }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1); }
}

/* ---- 底部操作栏 ---- */
.bottom-bar {
  position: relative;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 40rpx 20rpx;
  padding-bottom: calc(20rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));

  .bottom-left,
  .bottom-right {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 24rpx;
  }

  .bottom-right {
    justify-content: flex-end;
  }

  .tool-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4rpx;
    padding: 12rpx;

    .tool-icon { font-size: 40rpx; }
    .tool-label {
      font-size: 20rpx;
      color: rgba(255, 255, 255, 0.85);
      background: $primary-color;
      border-radius: 10rpx;
      padding: 2rpx 8rpx;
    }
  }
}

/* ---- 快门按钮 ---- */
.shutter-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
}

.shutter-btn {
  width: 144rpx;
  height: 144rpx;
  border-radius: 50%;
  border: 6rpx solid rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.1s ease;

  &:active, &.shooting {
    transform: scale(0.92);

    .shutter-inner {
      transform: scale(0.88);
      background: rgba(255, 255, 255, 0.7);
    }
  }

  .shutter-inner {
    width: 116rpx;
    height: 116rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.95);
    transition: all 0.1s ease;
    box-shadow: 0 4rpx 20rpx rgba(255, 255, 255, 0.3);
  }
}

/* ---- 相册缩略图 ---- */
.album-thumb {
  width: 88rpx;
  height: 88rpx;
  border-radius: 12rpx;
  overflow: hidden;
  border: 3rpx solid rgba(255, 255, 255, 0.6);

  .thumb-image {
    width: 100%;
    height: 100%;
  }

  .thumb-placeholder {
    width: 100%;
    height: 100%;
    background: rgba(255, 255, 255, 0.15);
    display: flex;
    align-items: center;
    justify-content: center;

    .thumb-icon { font-size: 40rpx; }
  }
}

/* ---- 滤镜栏 ---- */
.filter-bar-wrap {
  position: absolute;
  bottom: 200rpx;
  left: 0;
  right: 0;
  z-index: 15;
}

/* ---- 倒计时选择器 ---- */
.countdown-picker {
  position: absolute;
  bottom: 240rpx;
  left: 40rpx;
  border-radius: 20rpx;
  padding: 16rpx;
  display: flex;
  gap: 12rpx;
  z-index: 20;
  border: 1rpx solid $border-color;
  box-shadow: $shadow-md;

  .cd-option {
    width: 72rpx;
    height: 72rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2rpx solid $border-color;
    transition: all 0.2s ease;

    &.active {
      background: $primary-color;
      border-color: $primary-color;

      .cd-text { color: white; }
    }

    .cd-text {
      font-size: 24rpx;
      font-weight: 600;
      color: $text-primary;
    }
  }
}
</style>
