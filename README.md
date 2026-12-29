# Senbet

A management system for a **Senbet Timhirt Bet** (ሰንበት ትምህርት ቤት), the Sunday school of an
Ethiopian Orthodox Tewahedo parish church.

It will manage:

- members, from application to full membership, and follow-up of those who stop coming
- pre-school and grades 1–12: lessons, attendance, exams and promotion
- service departments (education, hymn, arts, member affairs and others)
- hymns and choir practice
- events, announcements and a library
- monthly contributions and reports for the parish council

## Status

Being built, step by step. Working so far: register and sign-in, member profile, roles,
grades, academic years, service departments, subjects.

**Technology:** one Next.js app running on Node.js (TypeScript), PostgreSQL with Prisma.

| Folder | What is in it |
|---|---|
| `web/` | The Senbet app: screens, API and database design. See `web/README.md` |
| `docs/` | The requirements document |

## Documents

- [Requirements](docs/SENBET_DOCUMENTATION.md)
