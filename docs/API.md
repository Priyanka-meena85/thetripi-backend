# TheTripi API: frontend integration guide

Base URL: `NEXT_PUBLIC_API_URL` (dev `http://localhost:4000`). Every request must send `credentials: "include"` so the httpOnly `tripi_session` cookie is sent along. Bodies are JSON.

Every error has this shape: `{ "error": { "code": "SOLD_OUT", "message": "human readable", "details": {...} } }`. Show `message` to the user and branch your code on `code`.

## Auth (mobile OTP)

| Call | Body | Success | Notable errors |
|---|---|---|---|
| `POST /api/auth/otp/send` | `{ phone: "9876543210" }` (any common Indian format) | `{ ok, expiresInSeconds: 300, resendInSeconds: 30 }` | `VALIDATION_FAILED` 422, `RATE_LIMITED` 429 (`details.retryAfterSeconds`) |
| `POST /api/auth/otp/verify` | `{ phone, code: "123456" }` | `{ user, session }` + sets cookie | `OTP_INVALID` (`details.attemptsLeft`), `OTP_EXPIRED`, `OTP_TOO_MANY_ATTEMPTS` |
| `GET /api/auth/me` | – | `{ user: { id, phone, name, email } }` | `UNAUTHORIZED` 401 |
| `PATCH /api/me` | `{ name?, email? }` | `{ user }` | |
| `POST /api/auth/logout` | – | `{ ok }` | |

The OTP is 6 digits and lasts 5 minutes. A user gets 5 attempts per code, must wait 30 s between resends, and can request 5 codes per hour.

## Catalogue and calendar

- `GET /api/packages?state=rajasthan|himachal-pradesh` → `{ packages: PackageSummary[] }`. Each summary has `nextDeparture` and `upcomingDepartureCount`.
- `GET /api/packages/:slug` → `{ package }` with `itinerary[]`, `highlights`, `inclusions`, `exclusions`, `gallery`, and `departures[]`.
- `GET /api/departures?from=YYYY-MM-DD&to=YYYY-MM-DD&package=slug` → `{ departures: Departure[], dates: string[] }`.
  - **The calendar must enable only the dates in `dates`.** Pass them to react-day-picker as the `disabled` complement. Departures are predefined; users never pick a free date.

`Departure` fields: `{ id, packageSlug, title, startDate, endDate, nights, days, priceInr, pricePaise, capacity, seatsLeft, status: "OPEN"|"SOLD_OUT"|"CLOSED"|"CANCELLED", image }`

## Booking and payment

1. `POST /api/bookings` (signed in) with `{ departureId, travellers: 1-10, contactName, contactEmail?, travellerDetails?: [{name, age?, gender?}], notes? }` returns **201** `{ booking }`. The seats are held for 30 min.
   - Errors: `SOLD_OUT` (`details.seatsLeft`), `DEPARTURE_UNAVAILABLE`, or `CONFLICT` (`details.bookingRef`: the user already has an unpaid booking for this departure, so resume it).
2. `POST /api/bookings/:ref/checkout` returns `{ checkoutUrl }`. Send the browser there with `window.location.href = checkoutUrl`.
3. After payment the user lands on **`/booking/:ref?payment=success|cancelled`** on the frontend. That page should call `GET /api/bookings/:ref` and show `status`. The webhook confirms the booking, so poll every 2 s for about 20 s while the status is `PENDING_PAYMENT`.
4. `GET /api/bookings` returns my bookings (for `/account#bookings`). `POST /api/bookings/:ref/cancel` cancels an unpaid booking.

`Booking` fields: `{ ref: "TTP-XXXXXX", status: "PENDING_PAYMENT"|"CONFIRMED"|"EXPIRED"|"CANCELLED", travellers, amountInr, holdExpiresAt, departure: Departure, ... }`

## Enquiries

`POST /api/enquiries` with `{ name, phone, email?, message?, context? }` returns 201. This replaces the TODO in `components/shared/enquiry-form.tsx`.

## Admin (header `x-admin-key`)

- `POST /api/admin/departures` with `{ packageSlug, dates: ["2027-04-07"], capacity, pricePaise? }`
- `PATCH /api/admin/departures/:id` with `{ capacity?, status?, pricePaise? }`
- `GET /api/admin/bookings?status=CONFIRMED`
- `GET /api/admin/enquiries`
- `POST /api/admin/packages/:slug/status` with `{ status }`
- `POST /api/admin/sweep`
