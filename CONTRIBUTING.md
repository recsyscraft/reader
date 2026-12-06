# 参与贡献

欢迎提 issue 和合并请求。改动请保持和现有代码一致的风格。

## 开发流程

```bash
npm install
npm run dev        # 起开发服务器，需要 rs-engine 在 8080
```

提交前本地跑一遍 CI 会跑的命令：

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run build
```

格式问题直接 `npm run format` 修。

## 代码约定

- TypeScript 严格模式，`exactOptionalPropertyTypes` 和 `noUncheckedIndexedAccess` 是开着的，可选属性不要显式赋 `undefined`
- 类型导入统一用 `import type`
- 网络请求和渲染分开：`src/api/` 只做传输与解析，不感知 UI
- 组件里不要硬编码引擎地址，由 Vite 的 `RS_ENGINE_TARGET` 或生产反向代理选择目标
- 新增依赖前先说清必要性，前端能不加库就不加

## 提交信息

用英文，一句话说清做了什么：

```
add poster placeholder fallback in movie card
fix request timeout swallowing engine error message
```

## 许可证

提交即表示同意以 [MIT](LICENSE) 许可发布。
