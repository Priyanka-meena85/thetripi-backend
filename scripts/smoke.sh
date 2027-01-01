#!/usr/bin/env bash
# End-to-end smoke test against a running API (dev mode, SMS_PROVIDER=console, PAYMENT_PROVIDER=mock).
#   scripts/smoke.sh http://localhost:4000 /path/to/server.log
set -euo pipefail
API="${1:-http://localhost:4000}"; LOG="${2:?server log path (OTP is read from it)}"
PHONE="${SMOKE_PHONE:-9$(date +%s | tail -c 10)}"; PHONE="${PHONE:0:10}"
JAR="$(mktemp)"; trap 'rm -f "$JAR"' EXIT
j() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const o=JSON.parse(s);console.log(eval("o"+process.argv[1]))})' "$1"; }

echo "1. health";       curl -fsS "$API/api/health" | j .ok
echo "2. packages";     curl -fsS "$API/api/packages" | j '.packages.map(p=>p.slug+" "+p.priceInr).join("\n")'
SLUG=$(curl -fsS "$API/api/packages" | j '.packages[0].slug')
echo "3. calendar";     curl -fsS "$API/api/departures?package=$SLUG" | j '.dates.join(", ")'
DEP=$(curl -fsS "$API/api/departures?package=$SLUG" | j '.departures[0].id')
echo "4. send OTP to $PHONE"; curl -fsS -X POST "$API/api/auth/otp/send" -H 'content-type: application/json' -d "{\"phone\":\"$PHONE\"}" | j .ok
sleep 1
OTP=$(grep '"dev_otp"' "$LOG" | tail -1 | sed -E 's/.*"code":"([0-9]{6})".*/\1/')
echo "5. verify OTP";   curl -fsS -c "$JAR" -X POST "$API/api/auth/otp/verify" -H 'content-type: application/json' -d "{\"phone\":\"$PHONE\",\"code\":\"$OTP\"}" | j .user.phone
echo "6. book 2 seats"; REF=$(curl -fsS -b "$JAR" -X POST "$API/api/bookings" -H 'content-type: application/json' -d "{\"departureId\":\"$DEP\",\"travellers\":2,\"contactName\":\"Smoke Test\"}" | j .booking.ref); echo "$REF"
echo "7. checkout";     URL=$(curl -fsS -b "$JAR" -X POST "$API/api/bookings/$REF/checkout" | j .checkoutUrl); echo "$URL"
echo "8. pay (mock)";   curl -fsS -o /dev/null -w '%{http_code} -> %{redirect_url}\n' "$URL"
echo "9. booking";      curl -fsS -b "$JAR" "$API/api/bookings/$REF" | j '.booking.status+" seatsLeft="+o.booking.departure.seatsLeft'
echo "10. CORS preflight"; curl -s -o /dev/null -w '%{http_code}\n' -X OPTIONS "$API/api/bookings" -H 'Origin: http://localhost:3000' -H 'Access-Control-Request-Method: POST'
echo "SMOKE OK"
