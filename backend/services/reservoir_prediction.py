from backend.services.physics_service import fit_decline_curve, monte_carlo_forecast, _future_time_array, _load_production_series

def multi_well_forecast(well_ids: list, months_ahead: int = 12):
    results = {}
    for well_id in well_ids:
        t, q = _load_production_series(well_id)
        if len(t) < 3:
            results[well_id] = {"error": "Not enough production data for forecast."}
            continue
            
        popt, pcov = fit_decline_curve(t, q)
        t_future = _future_time_array(t, months_ahead)
        forecast = monte_carlo_forecast(popt, pcov, t_future)
        
        # Convert numpy arrays to list for JSON serialization
        results[well_id] = {
            "p10": forecast["p10"].tolist(),
            "p50": forecast["p50"].tolist(),
            "p90": forecast["p90"].tolist()
        }
    return results
