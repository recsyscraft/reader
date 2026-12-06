# 与 rs-engine 的接口契约

Reader 只依赖 rs-engine 的公开接口，字段定义以 [RS Engine HTTP 契约](https://github.com/recsyscraft/rs-engine/blob/HEAD/docs/contracts/v1/api-and-module-contracts.md) 为准。这里只摘出展示端用到的部分。

## GET /recommend

参数：

| 参数    | 必填 | 说明                                         |
| ------- | ---- | -------------------------------------------- |
| `uid`   | 否   | 用户 ID，例如 `u_1`，缺省走匿名请求          |
| `limit` | 否   | 返回数量，超出可用候选数时如实返回更少       |
| `scene` | 否   | 场景名，服务端配置决定是否有意义             |
| `debug` | 否   | 传 `true` 才返回调试信息，且服务端需开启开关 |

成功响应（`200`，`code` 为 `OK`）：

```json
{
  "code": "OK",
  "message": "ok",
  "data": {
    "items": [{ "id": "m_1", "score": 0.9123, "title": "Toy Story", "year": 1995, "tmdb_id": 862 }],
    "total": 1
  },
  "meta": {},
  "request_id": "…",
  "trace_id": "…"
}
```

注意事项：

- `data` 是对象，`items` 为数组、`total` 为条数；不是裸数组
- `items` 里的字段由引擎 `rsengine.output-fields` 白名单决定，展示字段来自 snippet 数据。前端对未知字段要宽容，不要因为多一个字段就白屏
- `score` 是链路融合分，不是概率，只用来做排序展示
- 错误同样走这个信封：`code` 为 `INVALID_REQUEST`(400)、`DEBUG_DISABLED`(403)、`NOT_READY`(503) 等，`message` 可直接展示给用户

## GET /health

`200` 返回 `{"status":"READY"}`；未就绪时返回 `503`，body 为 `{"status":"NOT_READY"}`。该端点用于检查引擎配置的就绪状态。

## GET /version

返回 `{"service":"rs-engine","version":"…"}`。

## 前端怎么发请求

页面允许填完整 URL（`http://localhost:8080/recommend?uid=u_1&limit=20`），但浏览器实际请求的是 `/api/recommend?uid=u_1&limit=20`：`src/api/endpoint.ts` 剥掉 origin、丢掉 hash，只保留 path 与 query。跨域由 Vite dev proxy（`RS_ENGINE_TARGET`）/ 生产反向代理消化，其它 host 只需改代理目标，不用改代码。

空输入和非法 URL 在前端拦下，不会发出请求。

## 海报

`tmdb_id` 只是 ID，海报要两步：`GET https://api.themoviedb.org/3/movie/{tmdb_id}?api_key=...` 拿 `poster_path`，再拼 `https://image.tmdb.org/t/p/w154{poster_path}`。key 保存在浏览器 LocalStorage，不经过 rs-engine。任何一步失败都退回占位图。

## 类型定义

对应 `src/api/types.ts`：`ApiResponse<T>`、`RecommendData`、`RecommendedItem`。`RecommendedItem` 带开放索引签名，白名单新增字段不需要改类型。

## 调试信息

reader 默认追加 `debug=true`，保留用户显式提供的 debug 参数。收到 `DEBUG_DISABLED` 时，仅对 debug=true 请求去掉 debug 参数重试一次；重试成功后展示「引擎未开启 debug，本次无 debug 信息」，重试失败按正常错误展示。其他错误不重试。

顶层 `user_profile` 在结果区顶部展示，空对象显示暂无画像，字段缺失则不占位。每条 `data.items[].debug` 在卡片底部默认折叠，可展开查看 `recall_sources`、`recall_scores` 和 `ranking`（model、prediction、fallback、features）。嵌套对象以格式化 JSON 展示，保留原始精度，不重新计算分数或特征；降级分数不标作 GBDT 分。无 debug 数据时隐藏该区域。没有 `debugStr` 字段。
