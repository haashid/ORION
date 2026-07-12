import pytest
import numpy as np
from backend.services.physics_service import hyperbolic_decline, fit_decline_curve, _future_time_array

def test_hyperbolic_decline():
    t = 10
    qi = 1000
    di = 0.05
    b = 0.5
    rate = hyperbolic_decline(t, qi, di, b)
    assert rate < qi
    assert rate > 0

def test_fit_decline_curve():
    t = np.arange(12)
    q = np.array([1000, 950, 910, 880, 850, 820, 790, 770, 750, 730, 710, 700])
    popt, pcov = fit_decline_curve(t, q)
    assert len(popt) == 3
    assert popt[0] > 0

def test_future_time_array():
    t = np.array([1, 2, 3])
    t_fut = _future_time_array(t, 5)
    assert len(t_fut) == 5
    assert t_fut[0] == 4
    assert t_fut[-1] == 8
