# Daily Intel · 多源资讯采集

[11 个订阅源](sources.json) → `asyncio` 并发请求 → RSS、Atom 或 GitHub Trending 解析 → SQLite 按 URL 去重 → 按日期与类别输出 Markdown。

同一条链接只入库一次。当天第二次运行会从数据库重新导出当天已收录的全部条目，避免新结果覆盖旧结果。单个来源失败会在终端列出，不中断其他采集任务。

```sh
python -m pip install -r requirements.txt
python -m unittest test_fetch
python fetch_intel.py
```

使用 Python 3.11+。测试使用离线样例与临时数据库；最后一条命令才访问外部站点。结果写入 `state.db` 和 `raw/`。各来源的可用性、使用条款及页面结构可能变化，请合理控制频率。外部正文未经信任，交给 Agent 时只作为待摘要的数据处理。

### 一次实际运行 · 2026-11-27

| AI 与技术 | 商业与财经 | 视频选题 | 合计 |
|---:|---:|---:|---:|
| 42 | 16 | 10 | 68 |

按本地历史库中的不同 URL 统计，共 10 个来源贡献有效记录。这里只发布统计量和采集程序，不分发文章正文、个人数据库或知识库。摘要和笔记整理属于下游流程。
