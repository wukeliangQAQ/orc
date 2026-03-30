<template>
  <view class="location-page">
    <NavBar title="选择位置" bg-color="#FFFFFF" />

    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrap">
        <text class="search-icon">🔍</text>
        <input
          class="search-input"
          v-model="keyword"
          placeholder="搜索地点、地址"
          confirm-type="search"
          :focus="true"
          @input="onInput"
          @confirm="doSearch"
        />
        <view v-if="keyword" class="clear-btn" @click="clearSearch">
          <text class="clear-icon">✕</text>
        </view>
      </view>
      <view class="search-btn" @click="doSearch">
        <text>搜索</text>
      </view>
    </view>

    <!-- 内容区 -->
    <scroll-view class="results-scroll" scroll-y>
      <!-- 当前位置按钮 -->
      <view class="current-location-btn" @click="useCurrentLocation">
        <view class="loc-btn-left">
          <view class="loc-icon-wrap">
            <text class="loc-icon">📍</text>
          </view>
          <view class="loc-info">
            <text class="loc-title">当前位置</text>
            <text class="loc-address">{{ currentLocAddress || '点击获取当前位置' }}</text>
          </view>
        </view>
        <view class="loc-btn-right" :class="{ loading: isLocating }">
          <text v-if="isLocating" class="locating-text">定位中...</text>
          <text v-else class="relocate-text">重新定位</text>
        </view>
      </view>

      <!-- 搜索结果 / 附近推荐 -->
      <view class="results-section">
        <view class="section-header" v-if="searchResults.length > 0 || isSearching">
          <text class="section-title">
            {{ hasSearched ? '搜索结果' : '附近地点' }}
          </text>
          <text v-if="isSearching" class="searching-text">搜索中...</text>
        </view>

        <!-- 加载骨架 -->
        <view v-if="isSearching" class="skeleton-list">
          <view v-for="i in 5" :key="i" class="skeleton-item">
            <view class="sk-icon"></view>
            <view class="sk-content">
              <view class="sk-title"></view>
              <view class="sk-subtitle"></view>
            </view>
          </view>
        </view>

        <!-- 结果列表 -->
        <view v-else-if="searchResults.length > 0" class="result-list">
          <view
            v-for="(item, idx) in searchResults"
            :key="item.id || idx"
            class="result-item"
            @click="selectLocation(item)"
          >
            <view class="result-icon-wrap">
              <text class="result-icon">{{ getCategoryIcon(item.category) }}</text>
            </view>
            <view class="result-info">
              <text class="result-name">{{ item.name }}</text>
              <text class="result-addr">{{ item.address }}</text>
              <view class="result-tags" v-if="item.category || item.district">
                <text v-if="item.district" class="result-tag">{{ item.district }}</text>
                <text v-if="item.category" class="result-tag">{{ item.category }}</text>
              </view>
            </view>
            <text class="result-select-icon">›</text>
          </view>
        </view>

        <!-- 空状态 -->
        <view v-else-if="hasSearched && !isSearching" class="empty-state">
          <text class="empty-icon">🔍</text>
          <text class="empty-text">未找到相关地点\n换个关键词试试</text>
        </view>

        <!-- 初始提示 -->
        <view v-else-if="!hasSearched && !isSearching && searchResults.length === 0" class="initial-tip">
          <text class="tip-text">输入关键词搜索地点，或使用当前位置</text>
        </view>
      </view>

      <view class="bottom-padding"></view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import {
  getCurrentLocation,
  reverseGeocode,
  searchLocation,
  searchNearby,
  formatAddress
} from '@/utils/location'
import { useSettingsStore } from '@/store/settings'
import { setStorage } from '@/utils/storage'
import NavBar from '@/components/common/NavBar.vue'

const settingsStore = useSettingsStore()

// ===================== 状态 =====================
const keyword = ref('')
const searchResults = ref([])
const isSearching = ref(false)
const isLocating = ref(false)
const hasSearched = ref(false)
const currentLocAddress = ref('')
let currentLoc = null
let searchTimer = null

// ===================== 初始化 =====================
import { onMounted } from 'vue'
onMounted(async () => {
  await locateAndLoadNearby()
})

async function locateAndLoadNearby() {
  isLocating.value = true
  try {
    const loc = await getCurrentLocation()
    currentLoc = loc
    const addr = await reverseGeocode(loc.latitude, loc.longitude)
    currentLocAddress.value = formatAddress(addr, settingsStore.locationLevel)
    
    // 加载附近地点
    const nearby = await searchNearby(loc.latitude, loc.longitude, 1000)
    searchResults.value = nearby
  } catch (e) {
    console.warn('[location] 初始化定位失败:', e)
  } finally {
    isLocating.value = false
  }
}

// ===================== 搜索 =====================
function onInput() {
  if (searchTimer) clearTimeout(searchTimer)
  if (!keyword.value.trim()) {
    hasSearched.value = false
    searchResults.value = []
    return
  }
  // 防抖 500ms 自动搜索
  searchTimer = setTimeout(() => doSearch(), 500)
}

async function doSearch() {
  const kw = keyword.value.trim()
  if (!kw) return

  isSearching.value = true
  hasSearched.value = true
  searchResults.value = []

  try {
    const region = currentLoc ? '' : ''
    const results = await searchLocation(kw, region, currentLoc)
    searchResults.value = results
  } catch (e) {
    console.error('[location] 搜索失败:', e)
    uni.showToast({ title: '搜索失败', icon: 'none' })
  } finally {
    isSearching.value = false
  }
}

function clearSearch() {
  keyword.value = ''
  searchResults.value = []
  hasSearched.value = false
  // 重新加载附近
  if (currentLoc) {
    searchNearby(currentLoc.latitude, currentLoc.longitude, 1000)
      .then(r => searchResults.value = r)
  }
}

// ===================== 选择位置 =====================
function selectLocation(item) {
  // 格式化地址
  const locationStr = item.name
  const addressStr = item.address

  // 通过本地存储传递选中数据（跨页面通信）
  setStorage('_selected_location', {
    name: locationStr,
    address: addressStr,
    lat: item.lat,
    lng: item.lng,
    city: item.city,
    district: item.district
  })

  uni.showToast({ title: `已选择：${locationStr}`, icon: 'none', duration: 1000 })
  setTimeout(() => uni.navigateBack(), 800)
}

async function useCurrentLocation() {
  if (isLocating.value) return
  isLocating.value = true

  try {
    const loc = await getCurrentLocation()
    currentLoc = loc
    const addr = await reverseGeocode(loc.latitude, loc.longitude)
    const locStr = formatAddress(addr, settingsStore.locationLevel)
    currentLocAddress.value = locStr

    // 直接使用当前位置
    selectLocation({
      name: locStr,
      address: addr.address,
      lat: loc.latitude,
      lng: loc.longitude,
      city: addr.city,
      district: addr.district
    })
  } catch (e) {
    uni.showToast({ title: '定位失败，请重试', icon: 'none' })
  } finally {
    isLocating.value = false
  }
}

// ===================== 工具函数 =====================
function getCategoryIcon(category) {
  if (!category) return '📍'
  const iconMap = {
    '购物': '🛍️', '餐饮': '🍜', '住宿': '🏨',
    '交通': '🚇', '教育': '🏫', '医疗': '🏥',
    '金融': '🏦', '娱乐': '🎭', '地标': '🗽',
    '公司': '🏢', '商业': '🏬', '公园': '🌿',
    '住宅': '🏠', '政府': '🏛️',
  }
  for (const [key, val] of Object.entries(iconMap)) {
    if (category.includes(key)) return val
  }
  return '📍'
}
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.location-page {
  min-height: 100vh;
  background: $bg-color;
}

/* ---- 搜索栏 ---- */
.search-bar {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  background: $card-bg;
  border-bottom: 1rpx solid $border-color;

  .search-input-wrap {
    flex: 1;
    display: flex;
    align-items: center;
    background: $bg-color;
    border-radius: 20rpx;
    padding: 0 20rpx;
    height: 72rpx;
    border: 1rpx solid $border-color;
    gap: 12rpx;
    
    .search-icon { font-size: 30rpx; }
    
    .search-input {
      flex: 1;
      height: 100%;
      font-size: 28rpx;
      color: $text-primary;
    }
    
    .clear-btn {
      padding: 8rpx;
      .clear-icon { font-size: 24rpx; color: $text-hint; }
    }
  }
  
  .search-btn {
    height: 72rpx;
    padding: 0 30rpx;
    background: $primary-color;
    border-radius: 20rpx;
    display: flex;
    align-items: center;
    font-size: 28rpx;
    color: white;
    font-weight: 600;
    box-shadow: 0 4rpx 12rpx $primary-shadow;
  }
}

/* ---- 滚动区 ---- */
.results-scroll {
  height: calc(100vh - 220rpx);
}

/* ---- 当前位置按钮 ---- */
.current-location-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 30rpx;
  background: $card-bg;
  margin: 20rpx 24rpx;
  border-radius: $radius-lg;
  box-shadow: $shadow;
  border: 2rpx solid rgba(42, 109, 255, 0.15);
  
  .loc-btn-left {
    display: flex;
    align-items: center;
    gap: 20rpx;
    flex: 1;
    
    .loc-icon-wrap {
      width: 72rpx;
      height: 72rpx;
      border-radius: 50%;
      background: rgba(42, 109, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      
      .loc-icon { font-size: 36rpx; }
    }
    
    .loc-info {
      flex: 1;
      overflow: hidden;
      
      .loc-title {
        display: block;
        font-size: 30rpx;
        font-weight: 600;
        color: $text-primary;
        margin-bottom: 6rpx;
      }
      
      .loc-address {
        font-size: 24rpx;
        color: $text-hint;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        display: block;
        max-width: 380rpx;
      }
    }
  }
  
  .loc-btn-right {
    flex-shrink: 0;
    
    .locating-text,
    .relocate-text {
      font-size: 24rpx;
      color: $primary-color;
    }
  }
}

/* ---- 搜索结果区 ---- */
.results-section {
  padding: 0 24rpx;
  
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16rpx 4rpx;
    
    .section-title {
      font-size: 26rpx;
      color: $text-hint;
      font-weight: 500;
    }
    
    .searching-text {
      font-size: 24rpx;
      color: $primary-color;
    }
  }
}

/* ---- 骨架屏 ---- */
.skeleton-list {
  background: $card-bg;
  border-radius: $radius-lg;
  overflow: hidden;
  
  .skeleton-item {
    display: flex;
    align-items: center;
    padding: 28rpx 24rpx;
    gap: 20rpx;
    border-bottom: 1rpx solid $border-color;
    
    .sk-icon {
      width: 64rpx;
      height: 64rpx;
      border-radius: 50%;
      background: $border-color;
      animation: shimmer 1.5s infinite;
    }
    
    .sk-content {
      flex: 1;
      
      .sk-title {
        height: 28rpx;
        background: $border-color;
        border-radius: 8rpx;
        margin-bottom: 12rpx;
        width: 60%;
        animation: shimmer 1.5s infinite;
      }
      
      .sk-subtitle {
        height: 22rpx;
        background: $border-light;
        border-radius: 8rpx;
        width: 85%;
        animation: shimmer 1.5s infinite 0.2s;
      }
    }
  }
}

@keyframes shimmer {
  0%   { opacity: 1; }
  50%  { opacity: 0.5; }
  100% { opacity: 1; }
}

/* ---- 结果列表 ---- */
.result-list {
  background: $card-bg;
  border-radius: $radius-lg;
  box-shadow: $shadow;
  overflow: hidden;
  
  .result-item {
    display: flex;
    align-items: center;
    padding: 24rpx;
    gap: 20rpx;
    border-bottom: 1rpx solid $border-color;
    transition: background 0.15s ease;
    
    &:last-child { border-bottom: none; }
    
    &:active { background: rgba(42, 109, 255, 0.04); }
    
    .result-icon-wrap {
      width: 72rpx;
      height: 72rpx;
      border-radius: 16rpx;
      background: $bg-color;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      
      .result-icon { font-size: 36rpx; }
    }
    
    .result-info {
      flex: 1;
      overflow: hidden;
      
      .result-name {
        display: block;
        font-size: 30rpx;
        font-weight: 600;
        color: $text-primary;
        margin-bottom: 6rpx;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      
      .result-addr {
        display: block;
        font-size: 24rpx;
        color: $text-hint;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        margin-bottom: 8rpx;
      }
      
      .result-tags {
        display: flex;
        gap: 8rpx;
        flex-wrap: wrap;
        
        .result-tag {
          font-size: 20rpx;
          color: $primary-color;
          background: rgba(42, 109, 255, 0.08);
          padding: 4rpx 12rpx;
          border-radius: 20rpx;
        }
      }
    }
    
    .result-select-icon {
      font-size: 36rpx;
      color: $text-hint;
    }
  }
}

/* ---- 提示 ---- */
.initial-tip {
  padding: 60rpx 30rpx;
  text-align: center;
  
  .tip-text {
    font-size: 28rpx;
    color: $text-hint;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
  padding: 80rpx 40rpx;
  
  .empty-icon { font-size: 100rpx; opacity: 0.3; }
  .empty-text {
    font-size: 28rpx;
    color: $text-hint;
    text-align: center;
    line-height: 1.7;
  }
}

.bottom-padding { height: 40rpx; }
</style>
