export interface Worker {
  id: string;
  name: string;
  phone: string;
  occupation: string;
  location: string;
  latitude: number;
  longitude: number;
  daily_income: number;
  working_hours_start: number;
  working_hours_end: number;
  upi_id: string;
  aadhaar_last4?: string;
  document_type: string;
  verification_status: 'pending' | 'verified' | 'rejected' | 'review';
  is_active: boolean;
  created_at: string;
  income_assessment_basis?: {
    estimated_daily_income: number;
    confidence: number;
    basis: string;
    methodology: string;
  };
}

export interface WeatherData {
  location: string;
  latitude: number;
  longitude: number;
  temperature: number;
  heat_index: number;
  humidity: number;
  rainfall_mmh: number;
  wind_speed_kmh: number;
  weather_code: number;
  risk_level: 'safe' | 'warning' | 'extreme';
  recorded_at: string;
  is_simulated: boolean;
}

export interface Trigger {
  id: string;
  event_type: 'extreme_heat' | 'heavy_rain' | 'cyclone';
  location: string;
  trigger_value: number;
  threshold_value: number;
  duration_hours: number;
  affected_worker_count: number;
  status: 'active' | 'resolved';
  triggered_at: string;
  is_simulated: boolean;
}

export interface Claim {
  id: string;
  worker_id: string;
  trigger_id: string;
  hazard_type: string;
  trigger_value: number;
  claim_amount: number;
  fraud_score: number;
  fraud_flags: string[];
  status: 'pending' | 'approved' | 'rejected' | 'review';
  payout_status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  created_at: string;
  reviewed_at?: string;
  is_simulated: boolean;
  // enriched
  worker_name?: string;
  worker_occupation?: string;
  worker_location?: string;
  worker_upi_id?: string;
}

export interface Payout {
  id: string;
  claim_id: string;
  worker_id: string;
  amount: number;
  upi_id: string;
  transaction_ref?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  initiated_at: string;
  completed_at?: string;
  is_simulated: boolean;
  // enriched
  worker_name?: string;
  worker_occupation?: string;
}

export interface AdminStats {
  total_workers: number;
  verified_workers: number;
  active_triggers: number;
  total_claims: number;
  approved_claims: number;
  pending_review: number;
  fraud_cases: number;
  total_payout_amount: number;
  recent_payout_amount_7d: number;
  recent_payouts_count_7d: number;
  claims_by_status: Record<string, number>;
  claims_by_hazard: Record<string, number>;
  daily_payouts: Array<{ date: string; amount: number; count: number }>;
}

export interface SimulationResult {
  success: boolean;
  trigger: {
    id: string;
    event_type: string;
    location: string;
    trigger_value: number;
    threshold_value: number;
    duration_hours: number;
    status: string;
  };
  weather: WeatherData;
  pipeline_steps: Array<{ step: number; name: string; status: string; detail: string }>;
  affected_workers_count: number;
  claims_created: number;
  claims_auto_approved: number;
  claims_for_review: number;
  payouts_initiated: number;
  total_payout_amount: number;
  claims: Array<{ claim_id: string; worker: string; amount: number; status: string; fraud_score: number }>;
  payouts: Array<{ worker: string; upi_id: string; amount: number; status: string; ref?: string }>;
}
