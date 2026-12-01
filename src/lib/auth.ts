import { createClient } from "./supabase/server";

export interface SessionUser {
  id: string;
  email?: string;
  role?: string;
}

export interface Session {
  user: SessionUser | null;
}

export async function auth(): Promise<Session | null> {
  // In development or if explicitly bypassed for local admin preview
  if (process.env.NODE_ENV === "development" || process.env.ADMIN_BYPASS === "true") {
    return {
      user: {
        id: "local-admin",
        email: "admin@airdex.local",
        role: "admin",
      },
    };
  }

  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        role: (user.user_metadata?.role as string) || "user",
      },
    };
  } catch {
    return null;
  }
}

