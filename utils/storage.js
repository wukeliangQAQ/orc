/**
 * 本地存储封装
 * 统一使用 uni.getStorageSync / uni.setStorageSync
 */

/**
 * 读取本地存储
 * @param {string} key
 * @param {*} defaultValue
 */
export function getStorage(key, defaultValue = null) {
  try {
    const value = uni.getStorageSync(key)
    if (value === '' || value === null || value === undefined) {
      return defaultValue
    }
    return typeof value === 'string' ? JSON.parse(value) : value
  } catch (e) {
    console.warn(`[storage] getStorage error for key "${key}":`, e)
    return defaultValue
  }
}

/**
 * 写入本地存储
 * @param {string} key
 * @param {*} value
 */
export function setStorage(key, value) {
  try {
    const str = typeof value === 'string' ? value : JSON.stringify(value)
    uni.setStorageSync(key, str)
    return true
  } catch (e) {
    console.warn(`[storage] setStorage error for key "${key}":`, e)
    return false
  }
}

/**
 * 删除本地存储
 * @param {string} key
 */
export function removeStorage(key) {
  try {
    uni.removeStorageSync(key)
    return true
  } catch (e) {
    console.warn(`[storage] removeStorage error for key "${key}":`, e)
    return false
  }
}

/**
 * 清空所有本地存储
 */
export function clearStorage() {
  try {
    uni.clearStorageSync()
    return true
  } catch (e) {
    console.warn('[storage] clearStorage error:', e)
    return false
  }
}
