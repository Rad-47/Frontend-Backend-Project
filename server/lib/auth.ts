
import type { Request, Response, NextFunction } from "express";
import { createClient } from "@supabase/supabase-js";

export async function getUser(req: Request) {
  const auth = (req.headers["authorization"] || "").replace(/^Bearer\s+/i, "");
  if (!auth) return null;
  const supabase = createClient(
    process.env.SUPABASE_URL || "",
    process.env.SUPABASE_ANON_KEY || ""
  );
  const { data, error } = await supabase.auth.getUser(auth);
  if (error) return null;
  return data.user;
}

export async function requireUser(req: Request, res: Response, next: NextFunction) {
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  (req as any).user = user;
  next();
}

export function requireRole(role: string) {
  return async function (req: Request, res: Response, next: NextFunction) {
    const user = await getUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    const userRole = (user.app_metadata as any)?.role || (user.user_metadata as any)?.role || "user";
    if (userRole !== role) return res.status(403).json({ error: "Forbidden" });
    (req as any).user = user;
    next();
  };
}
