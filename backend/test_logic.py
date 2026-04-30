import pandas as pd
import numpy as np
import os
import sys

# Simulation of backend functions to test core logic
def test_quality_logic():
    print("Testing Quality Logic...")
    from backend.routers.quality import _compute_health_score, _data_quality_checks, _detect_outliers, _detect_imbalance, _detect_time_series
    
    # Mock a "perfect" dataframe
    df_good = pd.DataFrame({
        'a': range(600), # > 500 rows
        'b': range(600, 1200),
        'target': [0, 1] * 300
    })
    
    q = _data_quality_checks(df_good)
    o = _detect_outliers(df_good)
    i = _detect_imbalance(df_good, 'target')
    ts = _detect_time_series(df_good)
    
    health = _compute_health_score(q, o, i, ts)
    print(f"Good Data Score: {health['score']} Grade: {health['grade']}")
    assert health['score'] >= 90
    
    # Mock a "bad" dataframe
    df_bad = pd.DataFrame({
        'a': [np.nan] * 50 + list(range(50)), # 50% missing
        'b': [1] * 100, # constant
        'target': [0] * 95 + [1] * 5 # imbalanced
    })
    
    q2 = _data_quality_checks(df_bad)
    o2 = _detect_outliers(df_bad)
    i2 = _detect_imbalance(df_bad, 'target')
    ts2 = _detect_time_series(df_bad)
    
    health2 = _compute_health_score(q2, o2, i2, ts2)
    print(f"Bad Data Score: {health2['score']} Grade: {health2['grade']}")
    assert health2['score'] < 70
    print("Logic Test: Quality Checks Passed")

def test_feature_eng_logic():
    print("Testing Feature Engineering Logic...")
    from backend.routers.features import _date_decompose, _log_transform
    
    # Test date decompose
    df_date = pd.DataFrame({
        'date_col': pd.date_range('2023-01-01', periods=5)
    })
    df_date['date_col'] = df_date['date_col'].astype(str)
    df_enriched, new_cols = _date_decompose(df_date)
    print(f"New Date Columns: {new_cols}")
    assert len(new_cols) >= 4
    
    # Test log transform
    df_skewed = pd.DataFrame({
        'skewed': [1, 10, 100, 1000, 10000]
    })
    df_log, new_log = _log_transform(df_skewed, None)
    print(f"New Log Columns: {new_log}")
    assert 'skewed_log' in df_log.columns
    print("Logic Test: Feature Engineering Passed")

if __name__ == "__main__":
    # Ensure current directory is project root
    sys.path.append(os.getcwd())
    
    try:
        test_quality_logic()
        test_feature_eng_logic()
        print("\nSUCCESS: ALL CORE LOGIC TESTS PASSED!")
    except Exception as e:
        print(f"\nFAILURE: {e}")
        sys.exit(1)
