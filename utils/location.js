/**
 * 位置服务封装
 * 集成腾讯地图 WebService API
 * 注意：请将 TENCENT_MAP_KEY 替换为你自己的腾讯地图 Key
 * 申请地址：https://lbs.qq.com/
 */

// ⚠️ 请替换为你自己的腾讯地图 Key
const TENCENT_MAP_KEY = 'YOUR_TENCENT_MAP_KEY'

// 腾讯地图 API 基础 URL
const MAP_API_BASE = 'https://apis.map.qq.com'

/**
 * 请求位置权限并获取当前位置
 * @returns {Promise<{latitude, longitude}>}
 */
export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    // 先检查权限
    uni.authorize({
      scope: 'scope.userLocation',
      success: () => {
        uni.getLocation({
          type: 'gcj02',  // 国内常用 gcj02 坐标系
          altitude: false,
          success: (res) => {
            resolve({
              latitude: res.latitude,
              longitude: res.longitude,
              speed: res.speed,
              accuracy: res.accuracy
            })
          },
          fail: (err) => {
            console.error('[location] getLocation error:', err)
            // 返回模拟数据
            resolve(getMockLocation())
          }
        })
      },
      fail: () => {
        // 权限被拒绝，使用模拟数据
        console.warn('[location] 定位权限被拒绝，使用模拟数据')
        resolve(getMockLocation())
      }
    })
  })
}

/**
 * 逆地理编码：经纬度 → 地址
 * @param {number} lat
 * @param {number} lng
 * @returns {Promise<{name, address, city, district}>}
 */
export function reverseGeocode(lat, lng) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${MAP_API_BASE}/ws/geocoder/v1/`,
      method: 'GET',
      data: {
        location: `${lat},${lng}`,
        key: TENCENT_MAP_KEY,
        get_poi: 1
      },
      success: (res) => {
        if (res.data && res.data.status === 0) {
          const result = res.data.result
          const adInfo = result.address_component || {}
          const pois = result.pois || []
          resolve({
            name: pois.length > 0 ? pois[0].title : (result.formatted_addresses?.recommend || result.address),
            address: result.address,
            city: adInfo.city || '',
            district: adInfo.district || '',
            province: adInfo.province || '',
            street: adInfo.street || '',
            lat,
            lng
          })
        } else {
          console.warn('[location] reverseGeocode API error:', res.data)
          resolve(getMockAddress(lat, lng))
        }
      },
      fail: (err) => {
        console.error('[location] reverseGeocode request fail:', err)
        resolve(getMockAddress(lat, lng))
      }
    })
  })
}

/**
 * 关键词搜索地点
 * @param {string} keyword
 * @param {string} region - 城市名称（可选）
 * @param {object} nearbyLocation - { lat, lng, radius }（可选，附近搜索）
 * @returns {Promise<Array>}
 */
export function searchLocation(keyword, region = '', nearbyLocation = null) {
  return new Promise((resolve, reject) => {
    const params = {
      keyword,
      key: TENCENT_MAP_KEY,
      output: 'json',
      page_size: 20,
    }
    
    if (region) {
      params.region = region
      params.region_fix = 0
    }
    
    if (nearbyLocation) {
      params.nearby = `${nearbyLocation.lat},${nearbyLocation.lng},${nearbyLocation.radius || 1000}`
    }

    uni.request({
      url: `${MAP_API_BASE}/ws/place/v1/search`,
      method: 'GET',
      data: params,
      success: (res) => {
        if (res.data && res.data.status === 0) {
          const places = (res.data.data || []).map(item => ({
            id: item.id,
            name: item.title,
            address: item.address,
            city: item.ad_info?.city || '',
            district: item.ad_info?.district || '',
            lat: item.location?.lat || 0,
            lng: item.location?.lng || 0,
            category: item.category || ''
          }))
          resolve(places)
        } else {
          console.warn('[location] searchLocation API error:', res.data)
          resolve(getMockSearchResults(keyword))
        }
      },
      fail: (err) => {
        console.error('[location] searchLocation request fail:', err)
        resolve(getMockSearchResults(keyword))
      }
    })
  })
}

/**
 * 附近 POI 搜索
 * @param {number} lat
 * @param {number} lng
 * @param {number} radius - 搜索半径（米）
 * @returns {Promise<Array>}
 */
export function searchNearby(lat, lng, radius = 1000) {
  return searchLocation('', '', { lat, lng, radius })
}

/**
 * 格式化地址（根据显示级别）
 * @param {object} locationInfo - { province, city, district, street, name }
 * @param {string} level - 'province' | 'city' | 'district' | 'street'
 */
export function formatAddress(locationInfo, level = 'district') {
  if (!locationInfo) return ''
  
  const { province, city, district, street, name } = locationInfo
  
  switch (level) {
    case 'province':
      return province || city || name
    case 'city':
      return `${city || ''}${district || ''}`.trim() || name
    case 'district':
      return `${district || city || ''}`.trim() || name || locationInfo.address
    case 'street':
    default:
      return name || `${district || ''}${street || ''}`.trim() || locationInfo.address
  }
}

// ============ 模拟数据（开发调试用）============

function getMockLocation() {
  return {
    latitude: 39.9042,
    longitude: 116.4074,
    speed: 0,
    accuracy: 65
  }
}

function getMockAddress(lat, lng) {
  return {
    name: '北京市朝阳区望京街道',
    address: '北京市朝阳区望京街道望京东园4区',
    city: '北京市',
    district: '朝阳区',
    province: '北京市',
    street: '望京街道',
    lat,
    lng
  }
}

function getMockSearchResults(keyword) {
  return [
    {
      id: 'mock_1',
      name: `${keyword}相关地点1`,
      address: '北京市朝阳区某某街道123号',
      city: '北京市',
      district: '朝阳区',
      lat: 39.9042,
      lng: 116.4074,
      category: '地标'
    },
    {
      id: 'mock_2',
      name: `${keyword}相关地点2`,
      address: '北京市朝阳区某某路456号',
      city: '北京市',
      district: '朝阳区',
      lat: 39.9052,
      lng: 116.4084,
      category: '商业'
    },
    {
      id: 'mock_3',
      name: `${keyword}附近位置`,
      address: '北京市海淀区中关村',
      city: '北京市',
      district: '海淀区',
      lat: 39.9890,
      lng: 116.3043,
      category: '商圈'
    }
  ]
}
