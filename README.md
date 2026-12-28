# Komekdesk

An open-source support desk you host yourself. Visitors send requests through a chat-style widget that you add to any website with one script tag. Your team works them in a dashboard.

- **Widget** for any site: name, email, optional phone, category and message. No visitor account needed.
- **Dashboard** with numbered tickets, categories, priorities, assignees, due dates, internal notes, metrics and Excel export.
- **Team accounts** by invite, with operator and admin roles.
- **Email** to the requester when a ticket's status changes, and to operators when they are assigned one (optional).
- **English, Russian and Kazakh** interface.

It is one-way: requesters get a ticket number and status emails, but there is no live chat and no page for tracking a ticket.

Built with Next.js 15, React 19, Tailwind v4 and PostgreSQL.

## Quick start

You need Node.js 20.18 or newer and an empty PostgreSQL database. A free [Neon](https://neon.tech) database works.

```bash
git clone https://github.com/alisher117/komekdesk.git
cd komekdesk
npm install
cp .env.example .env.local      # then set DATABASE_URL and SESSION_SECRET
npm run migrate                 # creates the tables
npm run dev
```

Open `http://localhost:3000`. With no users yet, it takes you to the setup page, where the first account you create becomes the admin. The setup page then stops existing.

> Create the first account as soon as you deploy. Until you do, anyone who finds the address can.

## Add the widget to a website

Put this before `</body>` on any page, with your own Komekdesk address:

```html
<script src="https://support.example.com/widget.js" data-locale="en" async></script>
```

| Attribute | Values | Default |
| --- | --- | --- |
| `data-locale` | `en`, `ru`, `kk` | `en` |
| `data-position` | `right`, `left` | `right` |

To open it from your own button, call `Komekdesk.open()`:

```html
<button type="button" onclick="Komekdesk.open()">Contact support</button>
```

Any site can embed the widget by default. To limit that, set `KOMEKDESK_EMBED_ORIGINS` and rebuild.

To try it locally, keep `npm run dev` running, then in a second terminal:

```bash
python3 -m http.server 8080 --directory docs
```

Open `http://localhost:8080/embed-demo.html`. Opening the file directly from disk does not work, because browsers block the frame.

## Configuration

Set these in `.env.local`, or in your host's environment settings.

| Variable | Required | What it does |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. `KOMEKDESK_DATABASE_URL` overrides it if both are set. |
| `SESSION_SECRET` | Yes | Signs the login cookie. At least 32 characters. |
| `APP_URL` | For email | Public address of the app, used for links in emails. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | No | Email delivery over STARTTLS (port 587). Without `SMTP_HOST`, emails are skipped. |
| `KOMEKDESK_NOTIFY_EMAIL` | No | Inbox that gets a message for every new ticket. |
| `KOMEKDESK_EMBED_ORIGINS` | No | Sites allowed to embed the widget, space-separated. Read at build time. |

Name, colour, font, logo and languages are in [`src/komekdesk/config/config.ts`](src/komekdesk/config/config.ts).

## Deploy

Any host that runs Next.js with a Node.js server works. Set the variables above, then build with:

```bash
npm run migrate && npm run build
```

Migrations are applied once each, so running them on every deploy is safe. On Vercel, enter that line as the project's build command and choose a function region close to your database.

## Team and roles

Admins invite people from **Settings** in the dashboard. An invite link works once and expires after 7 days. If email is set up the link is sent for you; you can always copy it yourself.

| | Operator | Admin |
| --- | --- | --- |
| See all tickets | Yes | Yes |
| Update a ticket | Only if assigned to them | Yes |
| Assign tickets, manage categories | No | Yes |
| Invite and remove people | No | Yes |

## Rate limits

| | Limit |
| --- | --- |
| Login, one account from one IP address | 5 attempts per 15 minutes |
| Login, one IP address | 20 attempts per 15 minutes |
| Login, one account from any address | 50 attempts per 15 minutes |
| Public form, one IP address | 10 requests per 10 minutes |
| Public form, one email address | 5 requests per hour |

IP addresses are stored only as hashes. They are read from the `x-forwarded-for` header, so run the app behind a proxy that sets it, as Vercel does.

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server. |
| `npm run build` | Production build, including type checks. |
| `npm test` | Unit tests. |
| `npm run lint` | ESLint, including the import rule below. |
| `npm run migrate` | Applies pending migrations. `npm run migrate -- status` only lists them. |
| `npm run email:preview` | Writes every notification email to `email-preview-*.html`. |

```
src/
  komekdesk/
    core/      domain, services, repositories, SQL migrations
    config/    name, branding, languages, interface text
    web/       widget and dashboard (React)
    host/      users, invites, email, permissions
  app/         pages, login actions, API routes
public/
  widget.js    the embed script
```

**The one rule:** `core/`, `web/` and `config/` never import from `host/` or `app/`. ESLint enforces it. It keeps the desk separate from how you handle users, so you can replace the built-in login by rewriting [`host/identity-adapter.ts`](src/komekdesk/host/identity-adapter.ts).

To add a migration, create the next numbered `.sql` file in `src/komekdesk/core/db/migrations/` with its own `begin; ... commit;`. Ticket tables are prefixed `care_`; the account tables are `users`, `invites`, `public_submissions` and `login_attempts`, so use a separate database if another app already has tables with those names.

## Known limits

- PostgreSQL only.
- There is no password reset. An admin can remove the account and send a new invite.
- The Russian and Kazakh texts are drafts and need a native review, Kazakh especially.
- Emails to requesters use the default language, because tickets do not record the visitor's language.
- Due dates in emails, metrics and exports use the server's time zone.

## License

[MIT](LICENSE)
