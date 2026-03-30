/**
 * Canvas 绘制辅助函数
 * 用于将照片与水印合成为最终图片
 */

/**
 * 获取图片信息（宽高）
 * @param {string} src
 * @returns {Promise<{width, height, path}>}
 */
export function getImageInfo(src) {
  return new Promise((resolve, reject) => {
    uni.getImageInfo({
      src,
      success: resolve,
      fail: reject
    })
  })
}

/**
 * 计算图片在 Canvas 中的绘制参数（保持比例居中）
 * @param {number} imgW - 图片原始宽
 * @param {number} imgH - 图片原始高
 * @param {number} canvasW - Canvas 宽
 * @param {number} canvasH - Canvas 高
 * @param {string} mode - 'cover'（裁剪填满）| 'contain'（缩放适应）
 */
export function calcImageDrawParams(imgW, imgH, canvasW, canvasH, mode = 'cover') {
  const imgRatio = imgW / imgH
  const canvasRatio = canvasW / canvasH

  let drawW, drawH, offsetX, offsetY

  if (mode === 'cover') {
    if (imgRatio > canvasRatio) {
      drawH = canvasH
      drawW = canvasH * imgRatio
      offsetX = (canvasW - drawW) / 2
      offsetY = 0
    } else {
      drawW = canvasW
      drawH = canvasW / imgRatio
      offsetX = 0
      offsetY = (canvasH - drawH) / 2
    }
  } else {
    if (imgRatio > canvasRatio) {
      drawW = canvasW
      drawH = canvasW / imgRatio
      offsetX = 0
      offsetY = (canvasH - drawH) / 2
    } else {
      drawH = canvasH
      drawW = canvasH * imgRatio
      offsetX = (canvasW - drawW) / 2
      offsetY = 0
    }
  }

  return { drawW, drawH, offsetX, offsetY }
}

/**
 * 获取水印要显示的文本行数组
 * @param {object} template - 水印模板
 * @param {object} watermarkData - 水印字段值
 * @param {string} currentTime - 当前时间字符串
 */
export function buildWatermarkLines(template, watermarkData, currentTime) {
  const lines = []
  if (!template || !template.fields) return lines
  
  template.fields.forEach(field => {
    let value = watermarkData[field.key]
    if (!value && field.key === 'time') {
      value = currentTime || formatDateTime(new Date())
    }
    if (value && value.toString().trim()) {
      lines.push({
        label: field.label,
        value: value.toString().trim(),
        key: field.key
      })
    }
  })
  return lines
}

/**
 * 在 Canvas 上绘制水印
 * @param {object} ctx - Canvas 2D Context
 * @param {object[]} lines - 文本行数组
 * @param {object} style - 水印样式配置
 * @param {number} canvasW
 * @param {number} canvasH
 * @param {number} pixelRatio - 设备像素比
 */
export function drawWatermark(ctx, lines, style, canvasW, canvasH, pixelRatio = 1) {
  if (!lines || lines.length === 0) return

  const {
    position = 'bottom-left',
    fontSize = 24,
    color = '#FFFFFF',
    bgColor = 'rgba(0,0,0,0.45)',
    padding = 16,
    lineHeight = 1.6,
  } = style

  const scaledFontSize = fontSize * pixelRatio
  const scaledPadding = padding * pixelRatio
  const scaledLineHeight = scaledFontSize * lineHeight

  ctx.save()
  ctx.font = `${scaledFontSize}px -apple-system, sans-serif`

  // 计算文本区域宽高
  let maxTextWidth = 0
  const textLines = lines.map(line => {
    const text = `${line.label}：${line.value}`
    const w = ctx.measureText(text).width
    if (w > maxTextWidth) maxTextWidth = w
    return text
  })

  const bgW = maxTextWidth + scaledPadding * 2
  const bgH = textLines.length * scaledLineHeight + scaledPadding * 2

  // 计算水印位置
  let x = 0, y = 0
  const margin = 20 * pixelRatio
  switch (position) {
    case 'top-left':
      x = margin
      y = margin
      break
    case 'top-right':
      x = canvasW - bgW - margin
      y = margin
      break
    case 'bottom-right':
      x = canvasW - bgW - margin
      y = canvasH - bgH - margin
      break
    case 'center':
      x = (canvasW - bgW) / 2
      y = (canvasH - bgH) / 2
      break
    case 'bottom-left':
    default:
      x = margin
      y = canvasH - bgH - margin
      break
  }

  // 绘制背景
  if (bgColor && bgColor !== 'transparent') {
    ctx.fillStyle = bgColor
    const radius = 8 * pixelRatio
    roundRect(ctx, x, y, bgW, bgH, radius)
    ctx.fill()
  }

  // 绘制文字
  ctx.fillStyle = color
  ctx.textBaseline = 'top'
  textLines.forEach((text, i) => {
    ctx.fillText(
      text,
      x + scaledPadding,
      y + scaledPadding + i * scaledLineHeight
    )
  })

  ctx.restore()
}

/**
 * 绘制圆角矩形路径
 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

/**
 * Canvas 导出为临时文件
 * @param {string} canvasId
 * @param {object} component - 页面实例（this）
 * @param {number} width - px
 * @param {number} height - px
 * @param {number} quality - 0~1
 */
export function canvasToTempFile(canvasId, component, width, height, quality = 0.95) {
  return new Promise((resolve, reject) => {
    uni.canvasToTempFilePath(
      {
        canvasId,
        width,
        height,
        destWidth: width,
        destHeight: height,
        fileType: 'jpg',
        quality,
        success: (res) => resolve(res.tempFilePath),
        fail: reject
      },
      component
    )
  })
}

/**
 * 保存图片到相册
 * @param {string} filePath
 */
export function saveToAlbum(filePath) {
  return new Promise((resolve, reject) => {
    uni.saveImageToPhotosAlbum({
      filePath,
      success: resolve,
      fail: reject
    })
  })
}

/**
 * 格式化日期时间
 * @param {Date} date
 * @param {string} format - 'datetime' | 'date' | 'time'
 */
export function formatDateTime(date = new Date(), format = 'datetime') {
  const pad = (n) => String(n).padStart(2, '0')
  const y = date.getFullYear()
  const M = pad(date.getMonth() + 1)
  const d = pad(date.getDate())
  const h = pad(date.getHours())
  const m = pad(date.getMinutes())
  const s = pad(date.getSeconds())
  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  const w = weekDays[date.getDay()]

  switch (format) {
    case 'date':
      return `${y}-${M}-${d}`
    case 'time':
      return `${h}:${m}:${s}`
    case 'week':
      return `${y}-${M}-${d} 周${w}`
    case 'datetime':
    default:
      return `${y}-${M}-${d} ${h}:${m}:${s}`
  }
}

/**
 * 应用滤镜到 Canvas（简单颜色调整）
 * @param {object} ctx
 * @param {string} filterType - 'normal'|'warm'|'cool'|'vintage'|'gray'
 */
export function applyFilter(ctx, imageData, filterType) {
  if (filterType === 'normal' || !filterType) return imageData
  const data = imageData.data
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    switch (filterType) {
      case 'warm':
        data[i] = Math.min(255, r * 1.15)
        data[i + 1] = Math.min(255, g * 1.05)
        data[i + 2] = Math.min(255, b * 0.85)
        break
      case 'cool':
        data[i] = Math.min(255, r * 0.85)
        data[i + 1] = Math.min(255, g * 1.0)
        data[i + 2] = Math.min(255, b * 1.2)
        break
      case 'vintage':
        data[i] = Math.min(255, r * 1.1 + 20)
        data[i + 1] = Math.min(255, g * 0.95 + 10)
        data[i + 2] = Math.min(255, b * 0.8)
        break
      case 'gray':
        const gray = 0.299 * r + 0.587 * g + 0.114 * b
        data[i] = data[i + 1] = data[i + 2] = gray
        break
      case 'vivid':
        data[i] = Math.min(255, r * 1.1)
        data[i + 1] = Math.min(255, g * 1.1)
        data[i + 2] = Math.min(255, b * 1.1)
        break
    }
  }
  return imageData
}
