import "server-only";
import { getPool } from "../core";
import { hashIp } from "./public-rate-limit";

export const LOGIN_WINDOW_MINUTES = 15;
// One person mistyping one account.
const MAX_PER_EMAIL_AND_IP = 5;
// One address trying many accounts. Higher, because an office shares one IP.
const MAX_PER_IP = 20;
// Many addresses trying one account. Highest, so that a stranger cannot
// easily lock someone out of their own account.
const MAX_PER_EMAIL = 50;

/**
 * Records a login attempt and says whether it may go ahead. Call it before
 * checking the password. The lock makes simultaneous attempts on one account
 * wait for each other, so they cannot all slip through before being counted.
 */
export async function allowLoginAttempt(ip: string, email: string): Promise<boolean> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtextextended('login:' || $1, 0))", [email]);
    const { rows } = await client.query(
      `with recent as (
         select
           count(*) filter (where email = $2 and ip_hash = $1) as by_both,
           count(*) filter (where ip_hash = $1) as by_ip,
           count(*) filter (where email = $2) as by_email
         from login_attempts
         where (ip_hash = $1 or email = $2)
           and created_at > now() - make_interval(mins => $3::int)
       )
       insert into login_attempts (ip_hash, email)
       select $1, $2 from recent
       where by_both < $4::int and by_ip < $5::int and by_email < $6::int
       returning id`,
      [hashIp(ip), email, LOGIN_WINDOW_MINUTES, MAX_PER_EMAIL_AND_IP, MAX_PER_IP, MAX_PER_EMAIL],
    );
    await client.query("delete from login_attempts where created_at < now() - interval '1 day'");
    await client.query("commit");
    return rows.length > 0;
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** After a correct password, forget this person's earlier mistakes. */
export async function clearLoginAttempts(ip: string, email: string): Promise<void> {
  await getPool().query("delete from login_attempts where ip_hash = $1 and email = $2", [
    hashIp(ip),
    email,
  ]);
}
