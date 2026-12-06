# Reader：推荐结果可视化阅读端

基于 Node.js 的 web 前端，把 rs-engine 的推荐结果渲染成电影卡片。
配合[推荐系统](https://github.com/recsyscraft/recommender-systems)、[Feeder](https://github.com/recsyscraft/feeder)、[RS Engine](https://github.com/recsyscraft/rs-engine) 使用。

## 五分钟运行

需要 Node 20 以上（`.nvmrc` 固定 22），npm 即可。

```bash
npm install
npm run dev
```

打开 <http://localhost:5173>，保留查询栏中默认的 `uid=u_1`，点「获取推荐」。

前端默认把 `/api/*` 代理到 `http://localhost:8080`，所以先起一个引擎：

```bash
# 在 rs-engine 仓库
./mvnw verify
java -jar target/rs-engine-1.0-SNAPSHOT.jar --spring.profiles.active=demo
```

换引擎地址用环境变量，不必改代码：

```bash
RS_ENGINE_TARGET=http://192.168.1.10:8080 npm run dev
```

引擎没起时点按钮会看到引擎/网络错误，不会白屏。

## 当前能力

顶部查询栏填完整 API 地址（默认 `http://localhost:8080/recommend?uid=u_1&limit=20`），点按钮后请求引擎，按一行一个卡片渲染：海报位、标题、`id`、`year`、`genres`、`score`，另加推荐序号。结果区顶部展示引擎返回的 User Profile。

地址可以整段替换（改 uid、改 limit 都行）。浏览器不会真的去连那个 host：reader 剥掉 origin，只把 path 交给 `/api` 代理，因此不需要引擎支持 CORS。

右上角「设置」里打开 TMDB 海报并填自己的 API key（存 LocalStorage，仅由浏览器发送给 TMDB API）。开启后按 `tmdb_id` 取 `poster_path` 再拼 `image.tmdb.org` 的图；取不到、没 key、没 id、图片加载失败一律退回占位图（片名首字母 + 题材色板颜色）。

默认请求 debug，结果区顶部展示画像，卡片底部可展开诊断字段。引擎关闭 debug 时自动去掉参数重试一次并提示，显式 `debug=false` 会被保留。

字段契约见 [docs/api.md](docs/api.md)，分层说明见 [docs/architecture.md](docs/architecture.md)。

## 目录结构

```
src/
  api/          # 类型、fetch 客户端、地址归一化、TMDB 取图（含单测）
  components/   # MovieCard / MoviePoster / SettingsPanel
  settings.ts   # LocalStorage 设置读写
  App.tsx       # 页面装配
  styles.css
docs/           # 接口契约、架构说明
```

## 命令

```bash
npm run dev          # 开发服务器（5173，带 /api 代理）
npm run build        # 类型检查 + 生产构建到 dist/
npm run preview      # 预览构建产物
npm run lint         # ESLint 9 flat config
npm run format       # Prettier 写入
npm run format:check # CI 用的只检查模式
npm run typecheck    # tsc --noEmit
npm run test         # Vitest 单次运行
```

CI 支持 GitHub Actions 和 GitLab（`.gitlab-ci.yml`）：lint / format / typecheck / test / build 五个任务。

## 字段来源

页面展示用的字段（`title`、`year`、`genres`、`tmdb_id`、`imdb_id`）由引擎侧的 snippet 数据统一提供，推荐链路只传 `movie_id`。要加一个展示字段，改 snippet 数据和引擎白名单即可，前端类型里已留了开放索引签名，不会因为多字段白屏。

## 版权

仓库只存电影 ID，不含海报图片。取海报需要使用者自己的 TMDB API key，本项目遵循 TMDB 条款，页脚保留：

> This product uses the TMDB API but is not endorsed or certified by TMDB.

## 许可证

[MIT](LICENSE)
