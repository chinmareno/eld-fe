export type User = {
  id: number;
  username: string;
  driver_name?: string;
  email: string;
  home_terminal_tz?: string;
};

export type LoginResponse = {
  detail?: string;
  user?: User;
  access?: string;
  refresh?: string;
};

export type MeResponse = {
  user: User;
};
