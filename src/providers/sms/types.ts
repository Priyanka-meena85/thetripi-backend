export interface SmsProvider {
  readonly name: string;
  /** Deliver a one-time code to an E.164 phone number. Must throw on delivery failure. */
  sendOtp(phoneE164: string, code: string, ttlMinutes: number): Promise<void>;
}
