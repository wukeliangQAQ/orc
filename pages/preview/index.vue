<template>
  <view class="preview-page">
    <!-- 顶部导航 -->
    <NavBar title="编辑照片" bg-color="transparent" title-color="#FFFFFF" :show-back="false">
      <template #left>
        <view class="nav-cancel" @click="goBack">
          <text class="cancel-text">取消</text>
        </view>
      </template>
      <template #right>
        <view class="nav-save" :class="{ loading: isSaving }" @click="savePhoto">
          <text class="save-text">{{ isSaving ? '保存中...' : '保存' }}</text>
        </view>
      </template>
    </NavBar>

    <!-- 图片预览区 -->
    <view class="preview-area" @click="toggleControls">
      <!-- Canvas（用于合成水印） -->
      <canvas
        canvas-id="watermarkCanvas"
        id="watermarkCanvas"
        class="preview-canvas"
        :style="canvasStyle"
      ></canvas>
      <!-- 合成中提示 -->
      <view v-if="isRendering" class="rendering-tip">
        <view class="render-spinner"></view>
        <text class="render-text">合成中...</text>
      </view>
    </view>

    <!-- 底部：滤镜栏 + 水印编辑 -->
    <view class="bottom-section" v-show="showControls">
      <!-- 滤镜选择 -->
      <FilterBar
        v-model="currentFilter"
        :preview-src="tempImagePath"
        @change="onFilterChange"
      />

      <!-- 水印编辑面板 -->
      <WatermarkEditor
        v-model="watermarkData"
        @change="onWatermarkChange"
        @location-select="onLocationSelect"
      />
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useWatermarksStore } from '@/store/watermarks'
import { usePhotosStore } from '@/store/photos'
import { useSettingsStore } from '@/store/settings'
import {
  getImageInfo,
  calcImageDrawParams,
  buildWatermarkLines,
  drawWatermark,
  canvasToTempFile,
  saveToAlbum,
  formatDateTime,
  applyFilter
} from '@/utils/canvas'
import NavBar from '@/components/common/NavBar.vue'
import FilterBar from '@/components/FilterBar.vue'
import WatermarkEditor from '@/components/WatermarkEditor.vue'

// ===================== Store =====================
const watermarksStore = useWatermarksStore()
const photosStore = usePhotosStore()
const settingsStore = useSettingsStore()

// ===================== 状态 =====================
const tempImagePath = ref('')
const currentFilter = ref('normal')
const isSaving = ref(false)
const isRendering = ref(false)
const showControls = ref(true)
const canvasWidth = ref(750)
const canvasHeight = ref(1000)

// 水印数据（可编辑副本）
const watermarkData = reactive({ ...watermarksStore.currentWatermarkData })

// ===================== 计算属性 =====================
const activeTemplate = computed(() => watermarksStore.activeTemplate)

const canvasStyle = computed(() => ({
  width: canvasWidth.value + 'rpx',
  height: canvasHeight.value + 'rpx',
}))

// ===================== 生命周期 =====================
onMounted(async () => {
  // 获取页面参数
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  const options = currentPage.$page?.options || currentPage.options || {}

  tempImagePath.value = decodeURIComponent(options.tempPath || '')
  currentFilter.value = options.filter || 'normal'

  if (!tempImagePath.value) {
    uni.showToast({ title: '图片加载失败', icon: 'none' })
    return
  }

  // 初始化水印数据
  Object.assign(watermarkData, watermarksStore.currentWatermarkData)
  if (!watermarkData.time) {
    watermarkData.time = formatDateTime(new Date())
  }

  await nextTick()
  await renderCanvas()
})

// ===================== Canvas 绘制 =====================
let renderTimer = null

async function renderCanvas() {
  if (!tempImagePath.value) return
  isRendering.value = true

  try {
    // 获取图片信息
    const imgInfo = await getImageInfo(tempImagePath.value)
    const sysInfo = uni.getSystemInfoSync()
    const pixelRatio = sysInfo.pixelRatio || 2

    // 计算 canvas 尺寸（基于屏幕宽度，保持图片比例）
    const maxW = sysInfo.windowWidth
    const ratio = imgInfo.height / imgInfo.width
    const cW = maxW
    const cH = Math.min(maxW * ratio, sysInfo.windowHeight * 0.65)

    canvasWidth.value = cW * 2   // rpx（750设计稿换算）
    canvasHeight.value = (cH / sysInfo.windowWidth * 750) * 2

    // 实际像素尺寸
    const actualW = cW * pixelRatio
    const actualH = cH * pixelRatio

    await nextTick()

    const ctx = uni.createCanvasContext('watermarkCanvas', getCurrentInstance()?.proxy)

    // 绘制底图
    const drawParams = calcImageDrawParams(imgInfo.width, imgInfo.height, actualW, actualH, 'cover')
    ctx.drawImage(
      tempImagePath.value,
      drawParams.offsetX, drawParams.offsetY,
      drawParams.drawW, drawParams.drawH
    )

    // 绘制水印
    const lines = buildWatermarkLines(activeTemplate.value, watermarkData, watermarkData.time)
    const style = {
      ...activeTemplate.value?.style,
      ...( watermarkData._position ? { position: watermarkData._position } : {} )
    }

    drawWatermark(ctx, lines, style, actualW, actualH, pixelRatio)

    // 提交绘制
    await new Promise((resolve, reject) => {
      ctx.draw(false, (err) => {
        if (err) reject(err)
        else resolve()
      })
    })

  } catch (e) {
    console.error('[preview] renderCanvas error:', e)
    uni.showToast({ title: '预览渲染失败', icon: 'none' })
  } finally {
    isRendering.value = false
  }
}

// 防抖触发重新绘制
function scheduleRender() {
  if (renderTimer) clearTimeout(renderTimer)
  renderTimer = setTimeout(() => renderCanvas(), 400)
}

onUnmounted(() => {
  if (renderTimer) clearTimeout(renderTimer)
})

// ===================== 事件处理 =====================
function onWatermarkChange({ key, value }) {
  if (key === '_position') {
    watermarkData._position = value
  } else {
    watermarkData[key] = value
    watermarksStore.updateWatermarkField(key, value)
  }
  scheduleRender()
}

function onFilterChange(filter) {
  currentFilter.value = filter
  scheduleRender()
}

function onLocationSelect() {
  // 跳转位置搜索页
  uni.navigateTo({ url: '/pages/location/index?from=preview' })
}

function toggleControls() {
  showControls.value = !showControls.value
}

// ===================== 保存 =====================
async function savePhoto() {
  if (isSaving.value) return
  isSaving.value = true

  try {
    const sysInfo = uni.getSystemInfoSync()
    const pixelRatio = sysInfo.pixelRatio || 2
    const w = (canvasWidth.value / 2) * pixelRatio
    const h = (canvasHeight.value / 2) * pixelRatio

    // 导出 canvas 为临时文件
    const tempFilePath = await canvasToTempFile(
      'watermarkCanvas',
      getCurrentInstance()?.proxy,
      w, h
    )

    // 保存到相册
    await saveToAlbum(tempFilePath)

    // 记录到 store
    photosStore.addPhoto({
      path: tempFilePath,
      tempPath: tempImagePath.value,
      watermarkData: { ...watermarkData },
      templateId: activeTemplate.value?.id,
      filter: currentFilter.value
    })

    uni.showToast({ title: '已保存到相册', icon: 'success' })

    setTimeout(() => {
      uni.switchTab({ url: '/pages/camera/index' })
    }, 1200)

  } catch (err) {
    console.error('[preview] savePhoto error:', err)
    if (err?.errMsg?.includes('auth')) {
      uni.showModal({
        title: '需要相册权限',
        content: '请在设置中允许访问相册',
        confirmText: '去设置',
        success: (res) => {
          if (res.confirm) uni.openSetting()
        }
      })
    } else {
      uni.showToast({ title: '保存失败，请重试', icon: 'none' })
    }
  } finally {
    isSaving.value = false
  }
}

function goBack() {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
  } else {
    uni.switchTab({ url: '/pages/camera/index' })
  }
}

// 处理从位置页面返回（接收选中的地点）
import { onShow } from '@dcloudio/uni-app'
onShow(() => {
  // 检查是否有从位置页面传回的数据
  const locationResult = getStorage('_selected_location')
  if (locationResult) {
    watermarkData.location = locationResult.name || locationResult.address
    watermarksStore.updateWatermarkField('location', watermarkData.location)
    removeStorage('_selected_location')
    scheduleRender()
  }
})

import { getStorage, removeStorage } from '@/utils/storage'
import { getCurrentInstance } from 'vue'
</script>

<style lang="scss" scoped>
@import '@/uni.scss';

.preview-page {
  min-height: 100vh;
  background: #000;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ---- 顶部导航 ---- */
.nav-cancel {
  padding: 12rpx 20rpx;
  
  .cancel-text {
    font-size: 30rpx;
    color: rgba(255, 255, 255, 0.9);
  }
}

.nav-save {
  padding: 12rpx 20rpx;
  background: $primary-color;
  border-radius: $radius-full;
  
  &.loading {
    opacity: 0.6;
  }
  
  .save-text {
    font-size: 28rpx;
    color: white;
    font-weight: 600;
  }
}

/* ---- 预览区 ---- */
.preview-area {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #111;
  position: relative;
  overflow: hidden;
  
  .preview-canvas {
    display: block;
    max-width: 100%;
  }
  
  .rendering-tip {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20rpx;
    
    .render-spinner {
      width: 60rpx;
      height: 60rpx;
      border: 4rpx solid rgba(255,255,255,0.2);
      border-top-color: $primary-color;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    
    .render-text {
      font-size: 28rpx;
      color: rgba(255, 255, 255, 0.8);
    }
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ---- 底部控件 ---- */
.bottom-section {
  background: $card-bg;
  border-radius: 28rpx 28rpx 0 0;
  overflow: hidden;
  box-shadow: 0 -8rpx 32rpx rgba(0, 0, 0, 0.15);
  max-height: 65vh;
  overflow-y: auto;
}
</style>
