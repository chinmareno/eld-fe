import { Navigate, Outlet } from "react-router-dom";
import type { User } from "../types/auth";

type ProtectedRouteProps = {
  user: User | null;
  redirectTo?: string;
};

function ProtectedRoute({ user, redirectTo = "/login" }: ProtectedRouteProps) {
  if (!user) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
