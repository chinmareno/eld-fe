export type User = {
  id: number;
  username: string;
  email: string;
};

export type LoginResponse = {
  detail?: string;
  user?: User;
};

export type MeResponse = {
  user: User;
};
