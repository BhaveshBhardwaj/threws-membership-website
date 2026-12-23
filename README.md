# THREWS membership website

The public website, member portal and admin area of the organisation, built with Next.js, MongoDB and Auth.js.

- **Public:** pages, blog, members, membership application, contact, newsletter, member verification
- **Portal:** members see their application, edit their profile and get their organisation address
- **Admin:** applications, members, blog, page content, media, newsletter and settings

## Setup

You need Node.js 22 and a MongoDB database. Create `.env.local`:

| Variable | |
| --- | --- |
| `MONGODB_URI` | Database address |
| `AUTH_SECRET` | Signs the sessions. Make one with `npx auth secret` |
| `AUTH_URL`, `NEXT_PUBLIC_APP_URL` | Address of the site, such as `https://example.org` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Mail account. Gmail needs an app password |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin, created by the seed script |
| `ADMIN_NOTIFICATION_EMAIL` | Receives notices of new applications |

```bash
npm ci
npx tsx scripts/seed.ts    # creates the first admin
npm run dev
```

`npm run test:smtp` checks the mail settings. `node clear-db.js` deletes members, applications, projects and
publications from the database in `.env.local`, after asking for `--yes`.

## Permissions

Anyone can call a server action, and anyone can create an account. So each admin action in `src/actions` starts with
`requireAdmin()`. `npm test` fails if a new action is neither protected nor on the list of public ones.

## Limits

- `orgEmailPassword` is stored as plain text, because admins can view and resend it, and it also works as a login.
  Anyone who can read the database can read these passwords. Store a hash and send a reset link instead.
- The portal generates an organisation address and password, but doesn't create the mailbox.
- Uploads are written to `public/uploads`. Hosts without a permanent disk, such as Vercel, lose or refuse them.
- Request limits are kept in memory for each server, and trust the proxy's `x-forwarded-for` header.
