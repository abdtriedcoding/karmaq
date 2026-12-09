import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      batchTag?: string | null;
    };
  }

  interface User {
    batchTag?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    batchTag?: string | null;
  }
}
