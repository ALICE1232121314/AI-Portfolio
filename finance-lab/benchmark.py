"""Time-ordered model comparison, extracted from two coursework analyses."""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import TimeSeriesSplit
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import Ridge, Lasso, ElasticNet
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import r2_score, mean_squared_error, mean_absolute_error


def _check_time(frame):
    if not frame.index.is_unique or not frame.index.is_monotonic_increasing:
        raise ValueError("Expected increasing, unique local timestamps in ts_et")


def intraday(PROC):
    df_ret = pd.read_csv(PROC / "hf_5min_intraday_logret_wide.csv", index_col="ts_et")
    _check_time(df_ret)
    factors = ["QQQ", "NVDA", "GOOGL", "AMZN", "MSFT", "SOXX", "SPCX"]
    sub = df_ret[["ANT"] + factors].dropna().copy()
    X_ret = sub[factors].values
    y_ret = sub["ANT"].values

    # Build lagged volatility prediction frame
    df_vol = pd.read_csv(PROC / "hf_5min_volume_wide.csv", index_col="ts_et").loc[sub.index]
    vol_feat = pd.DataFrame(index=sub.index)
    vol_feat["ant_abs_lag1"] = sub["ANT"].abs().shift(1)
    vol_feat["ant_abs_ma6"] = sub["ANT"].abs().rolling(6).mean().shift(1)
    vol_feat["ant_abs_ma12"] = sub["ANT"].abs().rolling(12).mean().shift(1)
    vol_feat["ant_logvol_lag1"] = np.log1p(df_vol["ANT"].shift(1))
    for f in factors:
        vol_feat[f"{f}_abs_lag1"] = sub[f].abs().shift(1)
    vol_feat["target_abs_ret"] = sub["ANT"].abs()
    vol_feat = vol_feat.dropna()

    tscv = TimeSeriesSplit(n_splits=5)
    ml_models = {
        "Ridge": make_pipeline(StandardScaler(), Ridge(alpha=10.0)),
        "Lasso": make_pipeline(StandardScaler(), Lasso(alpha=1e-4, max_iter=5000)),
        "ElasticNet": make_pipeline(StandardScaler(), ElasticNet(alpha=1e-4, l1_ratio=0.5, max_iter=5000)),
        "RandomForest": RandomForestRegressor(n_estimators=150, max_depth=6, random_state=42, n_jobs=-1),
        "GradientBoosting": GradientBoostingRegressor(n_estimators=150, max_depth=3, learning_rate=0.05, random_state=42),
    }

    ml_rows = []
    # Return attribution CV
    for name, mdl in ml_models.items():
        r2s, rmses, maes = [], [], []
        for tr, te in tscv.split(X_ret):
            mdl.fit(X_ret[tr], y_ret[tr])
            pred = mdl.predict(X_ret[te])
            r2s.append(r2_score(y_ret[te], pred))
            rmses.append(np.sqrt(mean_squared_error(y_ret[te], pred)) * 10000.0)
            maes.append(mean_absolute_error(y_ret[te], pred) * 10000.0)
        ml_rows.append({
            "task": "5m_Return_Attribution",
            "model": name,
            "cv_r2_mean": float(np.mean(r2s)),
            "cv_rmse_bps": float(np.mean(rmses)),
            "cv_mae_bps": float(np.mean(maes)),
        })

    # Next-5m Volatility forecasting CV
    feat_cols = [c for c in vol_feat.columns if c != "target_abs_ret"]
    Xv = vol_feat[feat_cols].values
    yv = vol_feat["target_abs_ret"].values
    for name, mdl in ml_models.items():
        r2s, rmses, maes = [], [], []
        for tr, te in tscv.split(Xv):
            mdl.fit(Xv[tr], yv[tr])
            pred = mdl.predict(Xv[te])
            r2s.append(r2_score(yv[te], pred))
            rmses.append(np.sqrt(mean_squared_error(yv[te], pred)) * 10000.0)
            maes.append(mean_absolute_error(yv[te], pred) * 10000.0)
        ml_rows.append({
            "task": "Next_5m_Volatility_Forecast",
            "model": name,
            "cv_r2_mean": float(np.mean(r2s)),
            "cv_rmse_bps": float(np.mean(rmses)),
            "cv_mae_bps": float(np.mean(maes)),
        })

    df_ml = pd.DataFrame(ml_rows)
    return df_ml


def daily(PROC):
    hf_ret = pd.read_csv(PROC / "hf_5min_intraday_logret_wide.csv", index_col="ts_et")
    _check_time(hf_ret)
    hf_ret["trade_date"] = hf_ret.index.str[:10]
    rv_dict = {}
    for col in ["SPCX", "QQQ", "NVDA", "TSLA", "RKLB"]:
        rv_dict[col] = hf_ret.groupby("trade_date")[col].apply(
            lambda s: np.sqrt(252.0 * np.sum(s.dropna() ** 2)) * 100.0 if len(s.dropna()) >= 20 else np.nan
        )
    rv_df = pd.DataFrame(rv_dict).dropna()

    # HAR-RV features + Cross-market RV features + VIX
    daily_prices = pd.read_csv(PROC / "daily_prices_panel.csv", index_col="trade_date")
    feat = pd.DataFrame(index=rv_df.index)
    feat["rv_lag1"] = rv_df["SPCX"].shift(1)
    feat["rv_lag5"] = rv_df["SPCX"].rolling(5).mean().shift(1)
    feat["rv_lag10"] = rv_df["SPCX"].rolling(10).mean().shift(1)
    feat["nvda_rv_lag1"] = rv_df["NVDA"].shift(1)
    feat["tsla_rv_lag1"] = rv_df["TSLA"].shift(1)
    feat["rklb_rv_lag1"] = rv_df["RKLB"].shift(1)
    feat["qqq_rv_lag1"] = rv_df["QQQ"].shift(1)
    feat["vix_lag1"] = daily_prices["VIX"].reindex(rv_df.index).shift(1)
    feat["target_rv"] = rv_df["SPCX"]
    feat = feat.dropna()

    har_cols = ["rv_lag1", "rv_lag5", "rv_lag10"]
    all_cols = [c for c in feat.columns if c != "target_rv"]
    tscv = TimeSeriesSplit(n_splits=4)

    cv_rows = []
    specs = [
        ("HAR-RV (OLS)", har_cols, make_pipeline(StandardScaler(), Ridge(alpha=1e-6))),
        ("HAR-RV + Cross-Asset Ridge", all_cols, make_pipeline(StandardScaler(), Ridge(alpha=5.0))),
        ("RandomForest RV", all_cols, RandomForestRegressor(n_estimators=200, max_depth=4, random_state=42, n_jobs=-1)),
        ("GradientBoosting RV", all_cols, GradientBoostingRegressor(n_estimators=100, max_depth=2, learning_rate=0.05, random_state=42)),
    ]
    for mname, cols, mdl in specs:
        X = feat[cols].values
        y = feat["target_rv"].values
        preds, trues = [], []
        for tr, te in tscv.split(X):
            mdl.fit(X[tr], y[tr])
            preds.extend(mdl.predict(X[te]))
            trues.extend(y[te])
        preds = np.array(preds)
        trues = np.array(trues)
        cv_rows.append({
            "model": mname,
            "n_oos": int(len(trues)),
            "oos_r2": float(r2_score(trues, preds)),
            "oos_rmse_pct": float(np.sqrt(mean_squared_error(trues, preds))),
            "oos_mae_pct": float(mean_absolute_error(trues, preds)),
            "corr_pred_true": float(np.corrcoef(trues, preds)[0, 1]),
        })
    df_rv_cv = pd.DataFrame(cv_rows)
    return df_rv_cv


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("data", type=Path, help="Folder of authorized return, volume and daily-price panels")
    cli.add_argument("--out", type=Path, default=Path("outputs"))
    args = cli.parse_args()
    ant = intraday(args.data)
    spcx = daily(args.data)
    args.out.mkdir(parents=True, exist_ok=True)
    ant.to_csv(args.out / "ant_ml_cv_benchmark.csv", index=False)
    spcx.to_csv(args.out / "spcx_hf_rv_ml_benchmark.csv", index=False)
    print(ant.round(4).to_string(index=False))
    print(spcx.round(4).to_string(index=False))


if __name__ == "__main__":
    main()
