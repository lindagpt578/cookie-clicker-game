export interface UserStats {
  user_id: string;
  cookies: number;
  click_power: number;
  last_updated: string;
}

export interface AuthResponse {
  token: string;
}

export interface Upgrade {
  id: string;
  name: string;
  base_cost: number;
  base_multiplier: number;
  description?: string;
}
