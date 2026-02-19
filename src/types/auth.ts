export type User = {
  id: number;
  username: string;
  driver_name?: string;
  email: string;
  home_terminal_tz?: string;
  current_cycle_used?: string;
};

export type LoginResponse = {
  detail?: string;
  user?: User;
};

export type MeResponse = {
  user: User;
};
