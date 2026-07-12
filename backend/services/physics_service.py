import numpy as np
from scipy.optimize import curve_fit

def hyperbolic_decline(t, qi, di, b):
    # Avoid negative or extremely close to 0 denominators or powers
    # t is typically in months or days.
    return qi / (1.0 + b * di * t) ** (1.0 / b)

def fit_decline_curve(t, q):
    """
    Fit Arps hyperbolic decline curve.
    bounds=([0, 0, 0], [np.inf, 1, 2])
    """
    if len(t) == 0 or len(q) == 0:
        raise ValueError("Empty time or rate series")
        
    p0 = [q[0] if q[0] > 0 else 1.0, 0.001, 0.5]
    # In case of perfect linear or problematic data, curve_fit might fail, handle with try-except
    try:
        popt, pcov = curve_fit(hyperbolic_decline, t, q, p0=p0,
                                bounds=([1e-5, 1e-5, 1e-5], [np.inf, 1.0, 2.0]), maxfev=5000)
    except RuntimeError:
        # Fallback if optimal parameters not found
        popt = np.array(p0)
        pcov = np.eye(3) * 0.1
    return popt, pcov

def _future_time_array(t, months_ahead=12):
    if len(t) == 0:
        return np.arange(1, months_ahead + 1)
    last_t = t[-1]
    # Assuming t is in months, just add months_ahead
    return np.arange(last_t + 1, last_t + 1 + months_ahead)

def monte_carlo_forecast(popt, pcov, t_future, n_sims=2000):
    # Ensure pcov is symmetric positive-semidefinite
    # Add a small epsilon to the diagonal to avoid numerical issues
    epsilon = 1e-8
    pcov_adjusted = pcov + np.eye(len(pcov)) * epsilon

    samples = np.random.multivariate_normal(popt, pcov_adjusted, size=n_sims)
    
    # Clip samples to valid bounds (qi>0, di>0, b>0)
    samples = np.clip(samples, [1e-5, 1e-5, 1e-5], [np.inf, 1.0, 2.0])

    forecasts = np.array([hyperbolic_decline(t_future, *s) for s in samples])
    
    return {
        "p10": np.percentile(forecasts, 10, axis=0),
        "p50": np.percentile(forecasts, 50, axis=0),
        "p90": np.percentile(forecasts, 90, axis=0)
    }

def verdict(llm_value, p10, p50, p90):
    if p10 <= llm_value <= p90:
        status = "validated"
        explanation = f"LLM estimate ({llm_value}) within physics range ({p10:.1f}-{p90:.1f})."
    else:
        status = "corrected"
        explanation = f"LLM estimate ({llm_value}) outside physics range ({p10:.1f}-{p90:.1f}); using P50 ({p50:.1f})."
    
    return {
        "status": status, 
        "llm_claim": llm_value, 
        "physics_p50": p50,
        "physics_p10": p10, 
        "physics_p90": p90, 
        "explanation": explanation
    }

def _load_production_series(well_id):
    # This function will fetch data from PostgreSQL.
    from backend.db.session import get_session
    from backend.db.models import ProductionHistory
    
    session = get_session()
    # Query ordered by date
    records = session.query(ProductionHistory).filter(ProductionHistory.well_id == well_id).order_by(ProductionHistory.date).all()
    session.close()
    
    if not records:
        return np.array([]), np.array([])
    
    # Return time in months (index) and oil rate
    t = np.arange(len(records))
    q = np.array([r.oil_rate_bbl_day for r in records])
    
    # Filter out NaNs or <= 0
    valid_idx = (q > 0) & (~np.isnan(q))
    return t[valid_idx], q[valid_idx]

def validate_claim(well_id, claim):
    t, q = _load_production_series(well_id)
    if len(t) < 3:
        # Not enough data points to fit a curve
        return {
            "status": "flagged",
            "llm_claim": claim.get("value"),
            "explanation": f"Not enough production data to validate claim for well {well_id}."
        }
        
    popt, pcov = fit_decline_curve(t, q)
    forecast = monte_carlo_forecast(popt, pcov, _future_time_array(t, 12))
    
    # We compare against the first month of forecast
    return verdict(claim["value"], forecast["p10"][0], forecast["p50"][0], forecast["p90"][0])
