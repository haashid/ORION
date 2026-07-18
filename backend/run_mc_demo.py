import sys
sys.path.insert(0, '/app')

from services.physics_service import fit_decline_curve, monte_carlo_forecast, _future_time_array, _load_production_series, verdict
import numpy as np

well_id = '15/9-F-1 C'
t, q = _load_production_series(well_id)
print(f'Well: {well_id}')
print(f'Production records loaded: {len(t)}')
if len(t) >= 3:
    print(f'Most recent observed rate: {q[-1]:.1f} bbl/d')
    popt, pcov = fit_decline_curve(t, q)
    print(f'Arps hyperbolic fit: qi={popt[0]:.1f} bbl/d  Di={popt[1]:.5f}/period  b={popt[2]:.3f}')
    t_future = _future_time_array(t, 12)
    mc = monte_carlo_forecast(popt, pcov, t_future, n_sims=2000)
    print('')
    print('--- Monte Carlo P10/P50/P90 12-month forecast ---')
    for i in range(12):
        p10 = mc['p10'][i]
        p50 = mc['p50'][i]
        p90 = mc['p90'][i]
        print('  Month +%02d: P10=%.1f  P50=%.1f  P90=%.1f  bbl/d' % (i+1, p10, p50, p90))

    # Verdict demo: simulate an over-optimistic LLM claim (1.8x P50)
    llm_claim_value = mc['p50'][0] * 1.8
    v = verdict(llm_claim_value, mc['p10'][0], mc['p50'][0], mc['p90'][0])
    print('')
    print('--- Physics Verdict Demo ---')
    print('  LLM claimed: %.1f bbl/d' % llm_claim_value)
    print('  Physics range: P10=%.1f  P50=%.1f  P90=%.1f  bbl/d' % (mc['p10'][0], mc['p50'][0], mc['p90'][0]))
    print('  Verdict status: %s' % v['status'])
    print('  Explanation: %s' % v['explanation'])
else:
    print('ERROR: Not enough production data for decline curve fit')
