# 金融时间序列实验 · 归因不等于预测

从 Anthropic 与 SpaceX 课程研究中抽取了两段可复用的模型比较代码。重点是保持时间顺序：**同期特征可以用于解释同一时段的收益，但不能当成提前知道的预测变量。**

| 数据切片 | 验证方法 | 当次实验中观察到的结果 |
| :-- | :-- | :-- |
| [ANT · 5 分钟](results/ant_ml_cv_benchmark.csv) | 5 折 `TimeSeriesSplit`，比较 Ridge、Lasso、ElasticNet、随机森林和梯度提升 | 下一时段绝对收益预测中 Lasso 的平均 RMSE 为 40.82 bp，Ridge 为 40.84 bp，差距很小 |
| [SPCX · 日度](results/spcx_hf_rv_ml_benchmark.csv) | 4 折时序切分，比较 4 种已实现波动率模型 | 40 个样本外观测中，随机森林 RMSE 最低，但样本外 R² 仍为负，不宜宣称预测稳定 |

### 在已获授权的数据上复现

```sh
python -m pip install -r requirements.txt
python benchmark.py data --out outputs
```

Python 3.11+。在本目录自备 `data/`，三份 CSV 使用同一交易日标准，时间按升序去重，列名如下：

- `hf_5min_intraday_logret_wide.csv`：索引 `ts_et` 使用可排序的时间字符串（以 `YYYY-MM-DD` 开头），列为 `ANT,QQQ,NVDA,GOOGL,AMZN,MSFT,SOXX,SPCX,TSLA,RKLB`。对数收益以小数计。
- `hf_5min_volume_wide.csv`：同样的 `ts_et`，至少包含 `ANT` 成交量，需覆盖前表使用的记录。
- `daily_prices_panel.csv`：`trade_date` 和 `VIX`。需有足够的完整交易日供滚动窗口及交叉验证使用。

[分析脚本](benchmark.py) 只写入汇总指标。`results/` 是原实验留存的指标，不含行情数据、课程作业或个人信息。样本区间与缺失值处理都会影响结果；本项目不构成投资建议。
