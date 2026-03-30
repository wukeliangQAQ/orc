<template>
  <view class="settings-page">
    <NavBar title="设置" bg-color="#FFFFFF" :show-back="false" />

    <scroll-view class="settings-scroll" scroll-y>
      <!-- 用户信息卡片 -->
      <view class="user-card" @click="editProfile">
        <view class="user-avatar">
          <image
            v-if="settings.userAvatar"
            :src="settings.userAvatar"
            mode="aspectFill"
            class="avatar-img"
          />
          <view v-else class="avatar-placeholder">
            <text class="avatar-text">{{ settings.userName?.charAt(0) || '用' }}</text>
          </view>
        </view>
        <view class="user-info">
          <text class="user-name">{{ settings.userName || '未设置昵称' }}</text>
          <text class="user-id">ID: {{ settings.userId || '未登录' }}</text>
        </view>
        <text class="user-arrow">›</text>
      </view>

      <!-- 拍照设置 -->
      <view class="settings-group">
        <text class="group-title">拍照设置</text>

        <view class="settings-card">
          <!-- 快门声 -->
          <view class="setting-item">
            <view class="item-left">
              <text class="item-icon">🔔</text>
              <text class="item-label">快门声</text>
            </view>
            <switch
              :checked="settings.shutterSound"
              color="#2A6DFF"
              @change="onSwitchChange('shutterSound', $event)"
            />
          </view>

          <view class="divider" />

          <!-- 保存原图 -->
          <view class="setting-item">
            <view class="item-left">
              <text class="item-icon">🖼️</text>
              <view class="item-info">
                <text class="item-label">保存原图</text>
                <text class="item-desc">同时保存无水印原图</text>
              </view>
            </view>
            <switch
              :checked="settings.saveOriginal"
              color="#2A6DFF"
              @change="onSwitchChange('saveOriginal', $event)"
            />
          </view>

          <view class="divider" />

          <!-- 照片方向校正 -->
          <view class="setting-item">
            <view class="item-left">
              <text class="item-icon">🔄</text>
              <text class="item-label">照片方向校正</text>
            </view>
            <switch
              :checked="settings.orientationCorrect"
              color="#2A6DFF"
              @change="onSwitchChange('orientationCorrect', $event)"
            />
          </view>

          <view class="divider" />

          <!-- Logo 水印 -->
          <view class="setting-item">
            <view class="item-left">
              <text class="item-icon">💎</text>
              <view class="item-info">
                <text class="item-label">Logo 水印</text>
                <text class="item-desc">在照片右下角添加 App 标志</text>
              </view>
            </view>
            <switch
              :checked="settings.logoWatermark"
              color="#2A6DFF"
              @change="onSwitchChange('logoWatermark', $event)"
            />
          </view>

          <view class="divider" />

          <!-- 照片分辨率 -->
          <view class="setting-item" @click="showResolutionPicker = true">
            <view class="item-left">
              <text class="item-icon">📐</text>
              <text class="item-label">照片分辨率</text>
            </view>
            <view class="item-right">
              <text class="item-value">{{ settings.photoResolution }}</text>
              <text class="item-arrow">›</text>
            </view>
          </view>

          <view class="divider" />

          <!-- 保存路径 -->
          <view class="setting-item">
            <view class="item-left">
              <text class="item-icon">📁</text>
              <text class="item-label">相册分组名称</text>
            </view>
            <view class="item-right">
              <input
                class="item-input"
                :value="settings.savePath"
                placeholder="水印相机"
                @blur="onSavePathChange"
              />
            </view>
          </view>
        </view>
      </view>

      <!-- 水印设置 -->
      <view class="settings-group">
        <text class="group-title">水印设置</text>

        <view class="settings-card">
          <!-- 位置显示级别 -->
          <view class="setting-item" @click="showLocationLevelPicker = true">
            <view class="item-left">
              <text class="item-icon">📍</text>
              <view class="item-info">
                <text class="item-label">位置显示精度</text>
                <text class="item-desc">控制水印中地址的详细程度</text>
              </view>
            </view>
            <view class="item-right">
              <text class="item-value">{{ currentLocationLevelLabel }}</text>
              <text class="item-arrow">›</text>
            </view>
          </view>

          <view class="divider" />

          <!-- 水印字体大小 -->
          <view class="setting-item">
            <view class="item-left">
              <text class="item-icon">🔤</text>
              <text class="item-label">水印字体大小</text>
            </view>
            <view class="font-size-ctrl">
              <view class="fs-btn" @click="changeFontSize(-2)"><text>－</text></view>
              <text class="fs-value">{{ settings.watermarkFontSize }}</text>
              <view class="fs-btn" @click="changeFontSize(2)"><text>＋</text></view>
            </view>
          </view>
        </view>
      </view>

      <!-- 关于 -->
      <view class="settings-group">
        <text class="group-title">其他</text>

        <view class="settings-card">
          <view class="setting-item" @click="goFeedback">
            <view class="item-left">
              <text class="item-icon">💬</text>
              <text class="item-label">问题反馈</text>
            </view>
            <text class="item-arrow">›</text>
          </view>

          <view class="divider" />

          <view class="setting-item" @click="goTips">
            <view class="item-left">
              <text class="item-icon">💡</text>
              <text class="item-label">使用技巧</text>
            </view>
            <text class="item-arrow">›</text>
          </view>

          <view class="divider" />

          <view class="setting-item" @click="clearCache">
            <view class="item-left">
              <text class="item-icon">🗑️</text>
              <text class="item-label">清除缓存</text>
            </view>
            <view class="item-right">
              <text class="item-value">{{ cacheSize }}</text>
              <text class="item-arrow">›</text>
            </view>
          </view>

          <view class="divider" />

          <view class="setting-item">
            <view class="item-left">
              <text class="item-icon">ℹ️</text>
              <text class="item-label">版本信息</text>
            </view>
            <text class="version-text">v1.0.0</text>
          </view>
        </view>
      </view>

      <!-- 法律文档 -->
      <view class="settings-group">
        <view class="settings-card">
          <view class="setting-item" @click="openUrl('privacy')">
            <text class="item-label gray">隐私政策</text>
            <text class="item-arrow">›</text>
          </view>
          <view class="divider" />
          <view class="setting-item" @click="openUrl('terms')">
            <text class="item-label gray">用户服务协议</text>
            <text class="item-arrow">›</text>
          </view>
        </view>
      </view>

      <view class="bottom-padding"></view>
    </scroll-view>

    <!-- 分辨率选择器 -->
    <view v-if="showResolutionPicker" class="modal-overlay" @click="showResolutionPicker = false">
      <view class="picker-sheet" @click.stop>
        <view class="picker-header">
          <text class="picker-title">选择分辨率</text>
        </view>
        <view
          v-for="opt in settingsStore.resolutionOptions"
          :key="opt.value"
          class="picker-item"
          :class="{ selected: settings.photoResolution === opt.value }"
          @click="selectResolution(opt.value)"
        >
          <text class="picker-item-label">{{ opt.label }}</text>
          <text v-if="settings.photoResolution === opt.value" class="picker-check">✓</text>
        </view>
        <view class="picker-cancel" @click="showResolutionPicker = false">取消</view>
      </view>
    </view>

    <!-- 位置精度选择器 -->
    <view v-if="showLocationLevelPicker" class="modal-overlay" @click="showLocationLevelPicker = false">
      <view class="picker-sheet" @click.stop>
        <view class="picker-header">
          <text class="picker-title">位置显示精度</text>
        </view>
        <view
          v-for="opt in settingsStore.locationLevelOptions"
          :key="opt.value"
          class="picker-item"
          :class="{ selected: settings.locationLevel === opt.value }"
          @click="selectLocationLevel(opt.value)"
        >
          <text class="picker-item-label">{{ opt.label }}</text>
          <text v-if="settings.locationLevel === opt.value" class="picker-check">✓</text>
        </view>
        <view class="picker-cancel" @click="showLocationLevelPicker = false">取消</view>
      </view>
    </view>

    <!-- TabBar -->
    <TabBar :current="2" />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useSettingsStore } from '@/store/settings'
import NavBar from '@/components/common/NavBar.vue'
import TabBar from '@/components/common/TabBar.vue'

const settingsStore = useSettingsStore()
const settings = computed(() => settingsStore.$state)

const showResolutionPicker = ref(false)
const showLocationLevelPicker = ref(false)
const cacheSize = ref('计算中...')

// 计算缓存大小（模拟）
setTimeout(() => { cacheSize.value = '12.4 MB' }, 500)

const currentLocationLevelLabel = computed(() => {
  const opt = settingsStore.locationLevelOptions.find(o => o.value === settings.value.locationLevel)
  return opt?.label || '区县级'
})

// ---- 开关变更 ----
function onSwitchChange(key, e) {
  settingsStore.updateSetting(key, e.detail.value)
}

// ---- 保存路径 ----
function onSavePathChange(e) {
  const val = e.detail.value.trim()
  if (val) settingsStore.updateSetting('savePath', val)
}

// ---- 分辨率选择 ----
function selectResolution(val) {
  settingsStore.updateSetting('photoResolution', val)
  showResolutionPicker.value = false
}

// ---- 位置精度 ----
function selectLocationLevel(val) {
  settingsStore.updateSetting('locationLevel', val)
  showLocationLevelPicker.value = false
}

// ---- 字体大小 ----
function changeFontSize(delta) {
  const cur = settings.value.watermarkFontSize || 24
  const next = Math.max(14, Math.min(40, cur + delta))
  settingsStore.updateSetting('watermarkFontSize', next)
}

// ---- 编辑用户资料 ----
function editProfile() {
  uni.showActionSheet({
    itemList: ['修改昵称', '更换头像'],
    success: (res) => {
      if (res.tapIndex === 0) {
        uni.showModal({
          title: '修改昵称',
          editable: true,
          placeholderText: settingsStore.userName || '请输入昵称',
          success: (r) => {
            if (r.confirm && r.content.trim()) {
              settingsStore.updateSetting('userName', r.content.trim())
            }
          }
        })
      } else if (res.tapIndex === 1) {
        uni.chooseImage({
          count: 1,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera'],
          success: (imgRes) => {
            settingsStore.updateSetting('userAvatar', imgRes.tempFilePaths[0])
          }
        })
      }
    }
  })
}

// ---- 清除缓存 ----
function clearCache() {
  uni.showModal({
    title: '清除缓存',
    content: '确定清除应用缓存吗？照片数据不会丢失。',
    success: (res) => {
      if (res.confirm) {
        setTimeout(() => {
          cacheSize.value = '0 MB'
          uni.showToast({ title: '缓存已清除', icon: 'success' })
        }, 600)
      }
    }
  })
}

// ---- 外部链接 ----
function goFeedback() {
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

function goTips() {
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

function openUrl(type) {
  // 可替换为实际 URL
  const urls = {
    privacy: 'https://example.com/privacy',
    terms: 'https://example.com/terms'
  }
  uni.navigateTo({
    url: `/pages/webview/index?url=${encodeURIComponent(urls[type])}&title=${type === 'privacy' ? '隐私政策' : '用户服务协议'}`
  })
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.settings-page {
  min-height: 100vh;
  background: $bg-color;
}

/* ---- 滚动 ---- */
.settings-scroll {
  height: calc(100vh - 180rpx);
}

/* ---- 用户卡片 ---- */
.user-card {
  display: flex;
  align-items: center;
  padding: 32rpx 30rpx;
  background: $card-bg;
  margin: 24rpx 24rpx 0;
  border-radius: $radius-lg;
  box-shadow: $shadow;
  gap: 24rpx;
  
  .user-avatar {
    width: 100rpx;
    height: 100rpx;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
    
    .avatar-img {
      width: 100%;
      height: 100%;
    }
    
    .avatar-placeholder {
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, $primary-light, $primary-dark);
      display: flex;
      align-items: center;
      justify-content: center;
      
      .avatar-text {
        font-size: 40rpx;
        color: white;
        font-weight: 700;
      }
    }
  }
  
  .user-info {
    flex: 1;
    
    .user-name {
      display: block;
      font-size: 34rpx;
      font-weight: 700;
      color: $text-primary;
      margin-bottom: 8rpx;
    }
    
    .user-id {
      font-size: 24rpx;
      color: $text-hint;
    }
  }
  
  .user-arrow {
    font-size: 36rpx;
    color: $text-hint;
  }
}

/* ---- 设置分组 ---- */
.settings-group {
  margin: 24rpx 24rpx 0;
  
  .group-title {
    display: block;
    font-size: 24rpx;
    color: $text-hint;
    font-weight: 500;
    padding: 0 4rpx 16rpx;
    letter-spacing: 1rpx;
  }
}

/* ---- 设置卡片 ---- */
.settings-card {
  background: $card-bg;
  border-radius: $radius-lg;
  box-shadow: $shadow;
  overflow: hidden;
}

/* ---- 设置项 ---- */
.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 30rpx;
  min-height: 96rpx;
  
  .item-left {
    display: flex;
    align-items: center;
    gap: 20rpx;
    flex: 1;
    
    .item-icon {
      font-size: 36rpx;
      width: 44rpx;
      text-align: center;
    }
    
    .item-info {
      flex: 1;
    }
    
    .item-label {
      font-size: 30rpx;
      color: $text-primary;
      font-weight: 500;
      
      &.gray { color: $text-secondary; }
    }
    
    .item-desc {
      display: block;
      font-size: 22rpx;
      color: $text-hint;
      margin-top: 4rpx;
    }
  }
  
  .item-right {
    display: flex;
    align-items: center;
    gap: 8rpx;
    
    .item-value {
      font-size: 28rpx;
      color: $text-secondary;
    }
    
    .item-arrow {
      font-size: 36rpx;
      color: $text-hint;
    }
  }
  
  .item-arrow {
    font-size: 36rpx;
    color: $text-hint;
  }
  
  .item-input {
    text-align: right;
    font-size: 28rpx;
    color: $text-secondary;
    max-width: 240rpx;
  }
  
  .version-text {
    font-size: 26rpx;
    color: $text-hint;
  }
}

/* ---- 字体大小控件 ---- */
.font-size-ctrl {
  display: flex;
  align-items: center;
  gap: 24rpx;
  
  .fs-btn {
    width: 60rpx;
    height: 60rpx;
    border-radius: 50%;
    background: $bg-color;
    border: 1rpx solid $border-color;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32rpx;
    color: $text-primary;
    
    &:active {
      background: rgba(42, 109, 255, 0.1);
    }
  }
  
  .fs-value {
    font-size: 32rpx;
    font-weight: 600;
    color: $primary-color;
    min-width: 50rpx;
    text-align: center;
  }
}

/* ---- Picker 底部弹框 ---- */
.picker-sheet {
  width: 100%;
  background: $card-bg;
  border-radius: 28rpx 28rpx 0 0;
  overflow: hidden;
  
  .picker-header {
    padding: 32rpx 30rpx 20rpx;
    border-bottom: 1rpx solid $border-color;
    
    .picker-title {
      font-size: 30rpx;
      font-weight: 600;
      color: $text-primary;
    }
  }
  
  .picker-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 36rpx 40rpx;
    border-bottom: 1rpx solid $border-color;
    
    .picker-item-label {
      font-size: 30rpx;
      color: $text-primary;
    }
    
    .picker-check {
      font-size: 32rpx;
      color: $primary-color;
      font-weight: 700;
    }
    
    &.selected .picker-item-label {
      color: $primary-color;
      font-weight: 600;
    }
  }
  
  .picker-cancel {
    padding: 36rpx;
    text-align: center;
    font-size: 30rpx;
    color: $text-secondary;
  }
}

.bottom-padding {
  height: 200rpx;
}
</style>
