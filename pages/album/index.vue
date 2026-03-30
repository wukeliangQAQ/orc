<template>
  <view class="album-page">
    <NavBar :title="isSelecting ? `已选 ${selectedIds.length} 张` : '相册'" bg-color="#FFFFFF">
      <template #right>
        <view class="nav-action-btn" @click="toggleSelect">
          <text class="nav-action">{{ isSelecting ? '取消' : '选择' }}</text>
        </view>
      </template>
    </NavBar>

    <!-- 顶部统计 -->
    <view class="stats-bar">
      <text class="stats-text">共 {{ photosStore.totalCount }} 张照片</text>
      <view v-if="isSelecting && selectedIds.length > 0" class="batch-actions">
        <view class="batch-btn delete" @click="batchDelete">
          <text>删除 {{ selectedIds.length }} 张</text>
        </view>
      </view>
    </view>

    <!-- 按日期分组 -->
    <scroll-view class="album-scroll" scroll-y @scrolltolower="loadMore">
      <view v-if="photosStore.totalCount === 0" class="empty-wrap">
        <view class="empty-state">
          <text class="empty-icon">📷</text>
          <text class="empty-text">还没有照片\n拍摄第一张带水印的照片吧</text>
          <view class="take-photo-btn" @click="goCamera">
            <text>去拍照</text>
          </view>
        </view>
      </view>

      <view v-else>
        <view
          v-for="group in photosStore.photosByDate"
          :key="group.date"
          class="date-group"
        >
          <!-- 日期标题 -->
          <view class="date-header">
            <text class="date-text">{{ formatGroupDate(group.date) }}</text>
            <text class="date-count">{{ group.photos.length }} 张</text>
          </view>

          <!-- 瀑布流网格（3列） -->
          <view class="photo-grid">
            <view
              v-for="photo in group.photos"
              :key="photo.id"
              class="photo-item"
              :class="{ selected: selectedIds.includes(photo.id) }"
              @click="onPhotoClick(photo)"
              @longpress="onPhotoLongPress(photo)"
            >
              <image
                :src="photo.path"
                mode="aspectFill"
                class="photo-img"
                lazy-load
              />
              <!-- 选择遮罩 -->
              <view v-if="isSelecting" class="select-overlay">
                <view class="select-circle" :class="{ checked: selectedIds.includes(photo.id) }">
                  <text v-if="selectedIds.includes(photo.id)" class="check-icon">✓</text>
                </view>
              </view>
              <!-- 时间戳 -->
              <view class="photo-time">
                <text class="time-text">{{ formatPhotoTime(photo.time) }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="bottom-padding"></view>
    </scroll-view>

    <!-- 底部操作栏（选择模式） -->
    <view v-if="isSelecting" class="select-toolbar safe-bottom">
      <view class="toolbar-btn" @click="selectAll">
        <text>{{ isAllSelected ? '取消全选' : '全选' }}</text>
      </view>
      <view class="toolbar-btn share" @click="shareSelected" :class="{ disabled: selectedIds.length === 0 }">
        <text>分享</text>
      </view>
      <view class="toolbar-btn delete" @click="batchDelete" :class="{ disabled: selectedIds.length === 0 }">
        <text>删除</text>
      </view>
    </view>

    <!-- 图片操作菜单 -->
    <view v-if="showActionMenu" class="modal-overlay" @click="showActionMenu = false">
      <view class="action-sheet" @click.stop>
        <view class="action-preview-thumb">
          <image :src="actionTarget?.path" mode="aspectFill" class="action-thumb-img" />
        </view>
        <view class="action-item" @click="previewPhoto(actionTarget)">
          <text class="action-icon">👁️</text>
          <text class="action-text">查看大图</text>
        </view>
        <view class="action-item" @click="sharePhoto(actionTarget)">
          <text class="action-icon">📤</text>
          <text class="action-text">分享</text>
        </view>
        <view class="action-item danger" @click="deletePhoto(actionTarget)">
          <text class="action-icon">🗑️</text>
          <text class="action-text danger">删除</text>
        </view>
        <view class="action-cancel" @click="showActionMenu = false">
          <text>取消</text>
        </view>
      </view>
    </view>

    <!-- TabBar -->
    <TabBar :current="0" />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { usePhotosStore } from '@/store/photos'
import NavBar from '@/components/common/NavBar.vue'
import TabBar from '@/components/common/TabBar.vue'

const photosStore = usePhotosStore()

// ===================== 状态 =====================
const isSelecting = ref(false)
const selectedIds = ref([])
const showActionMenu = ref(false)
const actionTarget = ref(null)

// ===================== 计算 =====================
const isAllSelected = computed(() => {
  const allIds = photosStore.photos.map(p => p.id)
  return allIds.length > 0 && allIds.every(id => selectedIds.value.includes(id))
})

// ===================== 交互 =====================
function toggleSelect() {
  isSelecting.value = !isSelecting.value
  selectedIds.value = []
}

function onPhotoClick(photo) {
  if (isSelecting.value) {
    toggleSelectPhoto(photo.id)
  } else {
    previewPhoto(photo)
  }
}

function onPhotoLongPress(photo) {
  if (!isSelecting.value) {
    actionTarget.value = photo
    showActionMenu.value = true
  }
}

function toggleSelectPhoto(id) {
  const idx = selectedIds.value.indexOf(id)
  if (idx >= 0) {
    selectedIds.value.splice(idx, 1)
  } else {
    selectedIds.value.push(id)
  }
}

function selectAll() {
  if (isAllSelected.value) {
    selectedIds.value = []
  } else {
    selectedIds.value = photosStore.photos.map(p => p.id)
  }
}

// ===================== 预览 =====================
function previewPhoto(photo) {
  if (!photo) return
  const urls = photosStore.photos.map(p => p.path)
  const current = photo.path
  uni.previewImage({ urls, current })
  showActionMenu.value = false
}

// ===================== 分享 =====================
function sharePhoto(photo) {
  if (!photo) return
  uni.shareWithSystem({
    type: 'image',
    imageUrl: photo.path,
    fail: () => {
      uni.showToast({ title: '分享失败', icon: 'none' })
    }
  })
  showActionMenu.value = false
}

function shareSelected() {
  if (selectedIds.value.length === 0) return
  const photo = photosStore.photos.find(p => p.id === selectedIds.value[0])
  if (photo) sharePhoto(photo)
}

// ===================== 删除 =====================
function deletePhoto(photo) {
  if (!photo) return
  showActionMenu.value = false
  uni.showModal({
    title: '确认删除',
    content: '删除后将无法恢复，确定删除这张照片吗？',
    confirmText: '删除',
    confirmColor: '#EF4444',
    success: (res) => {
      if (res.confirm) {
        photosStore.deletePhoto(photo.id)
        uni.showToast({ title: '已删除', icon: 'success' })
      }
    }
  })
}

function batchDelete() {
  if (selectedIds.value.length === 0) return
  uni.showModal({
    title: '确认删除',
    content: `确定删除选中的 ${selectedIds.value.length} 张照片吗？`,
    confirmText: '删除',
    confirmColor: '#EF4444',
    success: (res) => {
      if (res.confirm) {
        photosStore.deletePhotos([...selectedIds.value])
        selectedIds.value = []
        isSelecting.value = false
        uni.showToast({ title: '已删除', icon: 'success' })
      }
    }
  })
}

// ===================== 其他 =====================
function goCamera() {
  uni.switchTab({ url: '/pages/camera/index' })
}

function loadMore() {
  // 分页加载（如有后端可在此实现）
}

// ===================== 格式化 =====================
function formatGroupDate(dateStr) {
  const today = new Date()
  const d = new Date(dateStr)
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  const yestStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`
  
  if (dateStr === todayStr) return '今天'
  if (dateStr === yestStr) return '昨天'
  return `${d.getMonth()+1}月${d.getDate()}日`
}

function formatPhotoTime(isoStr) {
  const d = new Date(isoStr)
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.album-page {
  min-height: 100vh;
  background: $bg-color;
}

.nav-action-btn {
  padding: 8rpx 16rpx;
  
  .nav-action {
    font-size: 28rpx;
    color: $primary-color;
    font-weight: 500;
  }
}

/* ---- 统计栏 ---- */
.stats-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 30rpx;
  background: $card-bg;
  border-bottom: 1rpx solid $border-color;
  
  .stats-text {
    font-size: 26rpx;
    color: $text-hint;
  }
  
  .batch-actions {
    .batch-btn {
      padding: 10rpx 24rpx;
      border-radius: $radius-full;
      font-size: 26rpx;
      font-weight: 500;
      
      &.delete {
        background: rgba(239, 68, 68, 0.1);
        color: $error-color;
      }
    }
  }
}

/* ---- 滚动容器 ---- */
.album-scroll {
  height: calc(100vh - 180rpx);
}

/* ---- 空状态 ---- */
.empty-wrap {
  padding-top: 160rpx;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
  padding: 80rpx 60rpx;
  
  .empty-icon {
    font-size: 120rpx;
    opacity: 0.3;
  }
  
  .empty-text {
    font-size: 30rpx;
    color: $text-hint;
    text-align: center;
    line-height: 1.7;
  }
  
  .take-photo-btn {
    margin-top: 16rpx;
    height: 80rpx;
    padding: 0 60rpx;
    background: $primary-color;
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 30rpx;
    color: white;
    font-weight: 600;
    box-shadow: 0 8rpx 20rpx $primary-shadow;
  }
}

/* ---- 日期分组 ---- */
.date-group {
  margin-bottom: 8rpx;
}

.date-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 30rpx 12rpx;
  
  .date-text {
    font-size: 28rpx;
    font-weight: 700;
    color: $text-primary;
  }
  
  .date-count {
    font-size: 24rpx;
    color: $text-hint;
  }
}

/* ---- 照片网格（3列） ---- */
.photo-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4rpx;
  padding: 0 4rpx;
}

.photo-item {
  aspect-ratio: 1;
  position: relative;
  overflow: hidden;
  border-radius: 6rpx;
  transition: transform 0.15s ease;
  
  &:active {
    transform: scale(0.96);
  }
  
  &.selected {
    .photo-img {
      opacity: 0.75;
    }
  }
  
  .photo-img {
    width: 100%;
    height: 100%;
    display: block;
    transition: opacity 0.2s ease;
  }
  
  /* 选择遮罩 */
  .select-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.15);
    
    .select-circle {
      position: absolute;
      top: 12rpx;
      right: 12rpx;
      width: 48rpx;
      height: 48rpx;
      border-radius: 50%;
      border: 3rpx solid rgba(255, 255, 255, 0.9);
      background: rgba(0, 0, 0, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s $ease-spring;
      
      &.checked {
        background: $primary-color;
        border-color: $primary-color;
      }
      
      .check-icon {
        font-size: 24rpx;
        color: white;
        font-weight: 700;
      }
    }
  }
  
  /* 时间戳 */
  .photo-time {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: linear-gradient(transparent, rgba(0,0,0,0.5));
    padding: 16rpx 12rpx 8rpx;
    
    .time-text {
      font-size: 18rpx;
      color: rgba(255, 255, 255, 0.85);
    }
  }
}

/* ---- 底部工具栏（选择模式） ---- */
.select-toolbar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: $card-bg;
  border-top: 1rpx solid $border-color;
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 20rpx 30rpx;
  padding-bottom: calc(20rpx + constant(safe-area-inset-bottom));
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -4rpx 20rpx rgba(0,0,0,0.06);
  z-index: 50;
  
  .toolbar-btn {
    flex: 1;
    height: 80rpx;
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28rpx;
    font-weight: 500;
    margin: 0 12rpx;
    background: $bg-color;
    color: $text-primary;
    
    &.share {
      background: rgba(42, 109, 255, 0.1);
      color: $primary-color;
    }
    
    &.delete {
      background: rgba(239, 68, 68, 0.1);
      color: $error-color;
    }
    
    &.disabled {
      opacity: 0.4;
    }
  }
}

/* ---- 操作菜单 ---- */
.action-sheet {
  width: 100%;
  background: $card-bg;
  border-radius: 28rpx 28rpx 0 0;
  overflow: hidden;
  
  .action-preview-thumb {
    height: 200rpx;
    overflow: hidden;
    
    .action-thumb-img {
      width: 100%;
      height: 100%;
    }
  }
  
  .action-item {
    display: flex;
    align-items: center;
    gap: 20rpx;
    padding: 36rpx 40rpx;
    border-bottom: 1rpx solid $border-color;
    
    .action-icon { font-size: 36rpx; }
    
    .action-text {
      font-size: 32rpx;
      color: $text-primary;
      
      &.danger { color: $error-color; }
    }
  }
  
  .action-cancel {
    padding: 40rpx;
    text-align: center;
    font-size: 32rpx;
    color: $text-secondary;
  }
}

.bottom-padding {
  height: 200rpx;
}
</style>
