export interface RegistrationResult {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  };
}
export interface LoginResult {
  token: string;

  user: {
    id: string;
    name: string;
    email: string;
  };

  organization: {
    id: string;
    name: string;
    slug: string;
  };

  role: "org_admin" | "manager" | "agent";
}