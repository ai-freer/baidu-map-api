---
name: baidu-map-api
description: |
  百度地图 Web 服务 API。当用户询问地点搜索、地址查询、路线规划、天气查询、坐标转换时使用。
  支持：地点搜索(place_search)、地理编码(geocode)、逆地理编码(reverse_geocode)、路线规划(route_plan)、天气查询(weather)。
---

# 百度地图 API

使用百度地图 Web 服务 API 进行地点搜索、天气查询、路线规划和地理编码。

## 环境变量

- `BAIDU_MAP_AK`：服务端 AK
- `BAIDU_MAP_SK`：SN 校验 SK

## 工具调用

```bash
node skills/baidu-map-api/baidu-map.js <command> '<json-params>'
```

### place_search — 地点搜索
```json
{ "query": "咖啡厅", "region": "北京", "location": "39.9,116.4", "radius": 1000 }
```

### geocode — 地址转坐标
```json
{ "address": "北京市天安门", "city": "北京" }
```

### reverse_geocode — 坐标转地址
```json
{ "lat": 39.9, "lng": 116.4 }
```

### route_plan — 路线规划
```json
{ "origin": "39.9,116.4", "destination": "39.95,116.45", "mode": "driving" }
```
mode: driving / walking / transit / riding

### weather — 天气查询
```json
{ "district_id": "110000" }
```
