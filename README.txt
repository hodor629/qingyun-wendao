青云问道 · 初入青山
当前线上版本导出
源码版本 65458e041cbea26fd97fa6b4396bc9671351c4ae

解压整个 ZIP，保留 index.html、脚本、样式和资源目录的相对位置。
可先在电脑浏览器打开 index.html。推荐用本地 HTTP 服务运行，
以确保浏览器允许加载场景贴图并使用独立的本地存档。

在解压后的 Qingyun-Wendao 文件夹内执行：
  Windows: py -m http.server 8080 --bind 127.0.0.1
  macOS / Linux: python3 -m http.server 8080 --bind 127.0.0.1
用浏览器访问 http://127.0.0.1:8080/ 。游戏不需要联网或安装依赖。
也可将整个文件夹上传到静态网站托管，用 iPhone 的 Safari 访问托管地址。

线上角色存档在各自的浏览器内。若要继续原进度，
在线上游戏点「行囊 → 导出存档」，再在新地址的行囊导入。
classic/ 是归档的旧版，使用单独存档。
字体许可见 fonts/license.txt。
