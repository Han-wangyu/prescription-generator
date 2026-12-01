# prescription-generator

生成可下载的演示处方 JPEG。表单默认留空，预览和图片均标注「仅供演示」。

填写用药信息后，可在「常用药品」中选择「保存当前用药」。选择一条记录后，可将它填入用药栏或移除。常用药品记录保存在当前浏览器的站点数据中，清除站点数据会移除这些记录。

## Agent 草稿导入

在「Agent 草稿导入」中复制说明，让你使用的 Agent 整理已经提供的演示数据。将 Agent 返回的 JSON 粘贴回来，依次选择「检查草稿」和「填入表单」。检查时可以看到哪些字段会被覆盖。导入只在当前页面处理，下载图片仍由你操作。

JSON 需包含 `"version": 1` 和至少一个已提供的字段，例如 `{"version":1,"name":"演示用户","date":"2026-01-15"}`。`bornYear` 和 `count` 使用数字，其余字段使用字符串。省略的字段保留表单原值。完整字段和格式见页面中的 Agent 指令。

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur) + [TypeScript Vue Plugin (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.vscode-typescript-vue-plugin).

## Customize configuration

See [Vite Configuration Reference](https://vitejs.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```
