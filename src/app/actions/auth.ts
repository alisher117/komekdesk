"use server";

import { InvitedSignupSchema, LoginFormSchema, SetupFormSchema, type FormState } from "@/app/lib/definitions";
import { komekdeskConfig } from "@/komekdesk/config/config";
import { acceptInvite } from "@/komekdesk/host/invites";
import { LOGIN_WINDOW_MINUTES, allowLoginAttempt, clearLoginAttempts } from "@/komekdesk/host/login-rate-limit";
import { clientIp } from "@/komekdesk/host/public-rate-limit";
import { createFirstAccount, findUserForLogin, getUserById, type User } from "@/komekdesk/host/users";
import { DASHBOARD_PATH } from "@/komekdesk/web/routes";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import * as z from "zod";
import { createSession, deleteSession, getSession } from "../lib/session";


export async function setup(
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const values = { name, email };

  const parsed = SetupFormSchema.safeParse({
    name,
    email,
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const user = await createFirstAccount({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash,
  });
  if (!user) {
    return { message: "The setup is already complete", values };
  }

  await createSession(user.id);
  const locale = String(formData.get("locale") ?? "");
  const safeLocale = komekdeskConfig.locales.includes(locale)
    ? locale
    : komekdeskConfig.defaultLocale;
  redirect(`/${safeLocale}${DASHBOARD_PATH}`);
}


const DUMMY_HASH = '$2b$12$R9cxizC5JEiFPxtB5t.FKuCTYu1UQXymXRAZOy5BJEM648TOJIPie';

function safeLocale(value: unknown): string {
  const locale = String(value ?? "");
  return komekdeskConfig.locales.includes(locale) ? locale : komekdeskConfig.defaultLocale;
}

export async function login(state: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get('email') ?? '');
  const values = { email };

  const parsed = LoginFormSchema.safeParse({ email, password: String(formData.get('password') ?? '') });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const ip = clientIp({ headers: await headers() });
  if (!(await allowLoginAttempt(ip, parsed.data.email))) {
    return { message: `Too many attempts. Try again in ${LOGIN_WINDOW_MINUTES} minutes.`, values };
  }

  const user = await findUserForLogin(parsed.data.email);
  const password_confirm = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !password_confirm) {
    return { message: 'invalid email or password', values };
  }

  await clearLoginAttempts(ip, parsed.data.email);
  await createSession(user.id)
  redirect(`/${safeLocale(formData.get("locale"))}${DASHBOARD_PATH}`);
}

export async function signupWithInvite(
  token: string,
  locale: string,
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  const name = String(formData.get("name") ?? "");
  const values = { name };

  const parsed = InvitedSignupSchema.safeParse({ name, password: formData.get('password') });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await acceptInvite(token, { name: parsed.data.name, passwordHash });
  if (!user) {
    return { message: 'This invite is no longer valid', values }
  }

  await createSession(user.id);
  redirect(`/${safeLocale(locale)}${DASHBOARD_PATH}`);
}

export async function logout(locale: string): Promise<void> {
  await deleteSession();
  redirect(`/${safeLocale(locale)}/login`);
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const session = await getSession();
  return session ? getUserById(session.userId) : null;
});
