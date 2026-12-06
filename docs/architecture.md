# Reader 架构

Reader 是推荐链路的展示端：它不参与召回、排序和打分，只把 rs-engine 返回的结果渲染成人能看懂的页面。这一层独立成仓库，是因为展示形态（卡片、列表、调试面板）迭代频率远高于引擎，两者不该绑在一起发布。

## 职责边界

Reader 负责：

- 接收用户输入的 API 地址（完整 URL 或引擎 path），归一化成代理路径后发起请求
- 请求 rs-engine，处理加载、超时、错误、空结果这些状态
- 把结果渲染成可视化的卡片，并用 `tmdb_id` 取海报

Reader 不负责：召回策略、特征计算、模型打分、实验分流、结果字段白名单。这些都在引擎侧，改展示不需要重跑任何离线任务。

## 数据流

```
输入框（完整 URL）
      │ normalizeEndpoint：剥掉 origin，只留 path + query
      ▼
  /api/recommend?uid=u_1&limit=20
      │ Vite dev proxy / 反向代理
      ▼
  rs-engine :8080 ──► {code, message, data:{items, total}}
      │
      ▼
 MovieCard × N ──► MoviePoster ──► TMDB（可选，见下）
```

页面允许用户粘完整 URL，但请求本身永远同源：`src/api/endpoint.ts` 把 `http://host:port/recommend?uid=...` 归一化成 `/api/recommend?uid=...`，交给代理转发。这样引擎不需要支持 CORS，换成任意 host 只要改代理目标。生产环境由同源反向代理接收 `/api/*`，去掉 `/api` 后转发给引擎。

## 请求与状态

`src/api/client.ts` 只做传输：解析信封、把 `code` 与 HTTP 状态一起塞进 `ApiError`、把非 JSON 响应（代理错误页、HTML 502）当作可读错误抛出。页面据此渲染四种状态：请求中（骨架占位、按钮禁用）、失败（展示 `[code] message`）、空结果、正常列表。

`src/api/endpoint.ts` 负责地址归一化：空输入、无效地址和不支持的协议都在前端拦下，不会发起请求。

## 海报与版权

数据里只有 ID，没有图片。`tmdb_id` 来自 MovieLens CSV 版 `links.csv`，缺失时降级为占位卡（片名首字母 + 题材色板）。

取图走 TMDB 官方图床 `https://image.tmdb.org/t/p/w154{poster_path}`，`poster_path` 需要调用者自己的 TMDB API key 获取。一次取图是两步：`/3/movie/{tmdb_id}` 拿路径，再请求图片。路径只在内存缓存（同片并发只发一次请求），重载即失效，不写 LocalStorage。因此：

- 仓库里不存海报二进制，也不缓存 `poster_path`
- 不热链 IMDb 图片
- 页脚保留 TMDB 归属声明 `This product uses the TMDB API but is not endorsed or certified by TMDB.`

## 目录结构

```
src/
  api/          # 与引擎的传输层：类型定义、fetch 客户端、单测
  components/   # 展示组件（卡片等）
  App.tsx       # 页面装配：查询 → 请求 → 渲染
  main.tsx      # 挂载入口
  styles.css    # 全局样式
docs/           # 接口和架构文档
```

## 设置

设置存在 LocalStorage（key `reader.settings.v1`），只有两项：是否开启海报、TMDB API key。读的时候对缺失/损坏的 JSON 一律回落默认值；写失败（隐私模式、配额满）只丢持久化，不影响当次使用。API key 只用于浏览器直接调 TMDB，不经过 rs-engine。

## 诊断信息

Reader 通过 fetchReaderRecommendations 默认请求 debug，保留 user_profile 与 item.debug；DEBUG_DISABLED 时去掉参数重试一次。DebugFields 渲染画像及嵌套诊断数据，MovieCard 用 details 默认折叠诊断区域，无数据时隐藏。接口字段见 api.md。
