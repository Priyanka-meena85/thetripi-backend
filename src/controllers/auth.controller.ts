import { OtpSendBody, OtpVerifyBody, UpdateMeBody } from "@/contracts/requests";
import { clearSessionCookie, sessionCookie } from "@/lib/cookies";
import { clientIp, json, readJson } from "@/lib/http";
import * as auth from "@/services/auth.service";
import { userView } from "@/views/serializers";

export async function sendOtp(req: Request) {
  const { phone } = await readJson(req, OtpSendBody);
  const result = await auth.sendOtp(phone, clientIp(req));
  return json({ ok: true, ...result });
}

export async function verifyOtp(req: Request) {
  const { phone, code } = await readJson(req, OtpVerifyBody);
  const { user, token, expiresAt } = await auth.verifyOtp(phone, code, clientIp(req));
  // Token is returned too, for non-browser clients; browsers should rely on the httpOnly cookie.
  return json(
    { user: userView(user), session: { token, expiresAt: expiresAt.toISOString() } },
    { headers: { "Set-Cookie": sessionCookie(token, expiresAt) } },
  );
}

export async function me(req: Request) {
  const user = await auth.requireUser(req);
  return json({ user: userView(user) });
}

export async function updateMe(req: Request) {
  const user = await auth.requireUser(req);
  const body = await readJson(req, UpdateMeBody);
  const updated = await auth.updateProfile(user.id, body);
  return json({ user: userView(updated) });
}

export async function logout(req: Request) {
  await auth.logout(req);
  return json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
}
