import { audit } from "./platform.mjs";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { getServerSession } from "next-auth/next";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { pool, redis, rate } from "./store.mjs";
import { allowed } from "./identity.mjs";
export const origin = () => new URL(process.env.NEXTAUTH_URL).origin;
export const rp = () => new URL(origin()).hostname;
export function sameOrigin(req) {
  return req.headers.origin === origin();
}
const providers = [];
if (process.env.GOOGLE_CLIENT_ID)
  providers.push(
    (Google.default ?? Google)({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  );
if (process.env.GITHUB_ID)
  providers.push(
    (GitHub.default ?? GitHub)({
      clientId: process.env.GITHUB_ID,
      clientSecret: process.env.GITHUB_SECRET,
      authorization: { params: { scope: "read:user user:email" } },
    }),
  );
providers.push(
  (Credentials.default ?? Credentials)({
    id: "passkey",
    name: "Passkey",
    credentials: { ticket: {}, response: {} },
    async authorize(input) {
      if (!(await rate("verify", 120, 60))) return null;
      async function denied() {
        await audit(pool, "anonymous", "login.denied", { provider: "passkey" });
        return null;
      }
      const challenge = await (await redis()).getDel("login:" + input.ticket);
      if (!challenge) return denied();
      const response = JSON.parse(input.response);
      const row = (
        await pool.query("SELECT * FROM passkeys WHERE id=$1", [response.id])
      ).rows[0];
      if (!row || !allowed(row.identity)) return denied();
      const result = await verifyAuthenticationResponse({
        response,
        expectedChallenge: challenge,
        expectedOrigin: origin(),
        expectedRPID: rp(),
        requireUserVerification: true,
        credential: {
          id: row.id,
          publicKey: new Uint8Array(row.pub),
          counter: Number(row.counter),
          transports: row.transports,
        },
      });
      if (!result.verified) return denied();
      const update = await pool.query(
        "UPDATE passkeys SET counter=$1 WHERE id=$2 AND counter=$3",
        [result.authenticationInfo.newCounter, row.id, row.counter],
      );
      if (!update.rowCount) return null;
      return { id: row.identity.sub, identity: row.identity };
    },
  }),
);
export const options = {
  providers,
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 12 * 3600 },
  pages: { signIn: "/admin/" },
  events: {
    async signIn({ user, account }) {
      await audit(pool, user.identity?.sub || user.id, "login", {
        provider: account.provider,
      });
    },
    async signOut({ token }) {
      await audit(pool, token?.identity?.sub, "logout");
    },
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account.provider === "passkey") return allowed(user.identity);
      let email = "",
        login = "";
      if (account.provider === "google" && profile.email_verified === true)
        email = profile.email;
      if (account.provider === "github") {
        login = profile.login;
        const res = await fetch("https://api.github.com/user/emails", {
          headers: {
            Authorization: "Bearer " + account.access_token,
            Accept: "application/vnd.github+json",
          },
        });
        if (res.ok) {
          const emails = await res.json();
          email =
            emails.find((e) => e.verified && allowed({ email: e.email }))
              ?.email ||
            emails.find((e) => e.primary && e.verified)?.email ||
            "";
        }
      }
      user.identity = {
        sub: account.provider + ":" + account.providerAccountId,
        provider: account.provider,
        email,
        login,
      };
      if (!allowed(user.identity)) {
        await audit(pool, user.identity.sub, "login.denied", {
          provider: account.provider,
        });
        return false;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) token.identity = user.identity;
      return token;
    },
    async session({ session, token }) {
      session.identity = allowed(token.identity) ? token.identity : null;
      return session;
    },
  },
};
export function session(req, res) {
  return getServerSession(req, res, options);
}
export async function protect(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const who = (await session(req, res))?.identity;
  if (!who) {
    res.status(401).end();
    return null;
  }
  if (req.method !== "GET" && !sameOrigin(req)) {
    res.status(403).end();
    return null;
  }
  if (!(await rate("admin:" + who.sub, 180, 60))) {
    res.status(429).end();
    return null;
  }
  return who;
}
export const authHandler = (NextAuth.default ?? NextAuth)(options);
