import datetime

# NOTE on Dataset Provenance:
# The "Oil-and-gas-pipeline-leakage" repository from GitHub (Abimbola-ai) was evaluated 
# as a potential real-world dataset to replace this synthetic approach. However, it was 
# rejected because the data is also randomly generated synthetic data (as stated in its 
# README) and models a completely different problem (corrosion wall-thickness loss).
# Therefore, we retain the synthetic equipment failure approach below as a fallback.

def failure_probability(equipment_history: list):
    """
    equipment_history should be a list of dictionaries, ordered by date.
    Each dict should have:
      - days_since_maintenance (int)
      - historical_incident_rate (float)
    """
    if not equipment_history:
        return {
            "failure_probability": 0.0,
            "explanation": "No equipment history available to calculate failure probability."
        }
        
    latest = equipment_history[-1]
    days_since_maintenance = latest.get("days_since_maintenance", 0)
    historical_incident_rate = latest.get("historical_incident_rate", 0.0)
    
    # Calculate probability. Cap at 1.0.
    probability = min(1.0, (days_since_maintenance / 365.0) * historical_incident_rate)
    
    return {
        "failure_probability": round(probability, 3),
        "explanation": f"Based on {days_since_maintenance} days since last maintenance and a historical incident rate of {historical_incident_rate:.3f}."
    }
